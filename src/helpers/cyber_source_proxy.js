const cybersourceRestApi = require('cybersource-rest-client');
const { TLV, CARD_TYPES, TXT_TRX_TYPES } = require('../configs/constants');
const { log_info } = require('./logger');
const ERRORS = require('../configs/errors');
const { apiConfigCyberSRC: cyberConfig, envConfigsCyberSRC } = require('../configs/cyber_source_configs');
const utils = require('./utils');

async function create_auth_instance(trxType, paymentLog) {
  const configObject = new cyberConfig(paymentLog.meta, paymentLog.merchant_code);
  const apiClient = new cybersourceRestApi.ApiClient();
  switch (trxType) {
    case TXT_TRX_TYPES.PAYMENT:
      return await new cybersourceRestApi.PaymentsApi(configObject, apiClient);
    case TXT_TRX_TYPES.REFUND:
      return await new cybersourceRestApi.RefundApi(configObject, apiClient);
    case TXT_TRX_TYPES.VOID:
      return await new cybersourceRestApi.VoidApi(configObject, apiClient);
    case TXT_TRX_TYPES.CAPTURE:
      return await new cybersourceRestApi.CaptureApi(configObject, apiClient);
    default:
      throw new Error('Invalid transaction type');
  }
}

async function create_payment_object(merchant, paymentLog, tlv, cardType, pin, track2Data) {
  const requestObj = new cybersourceRestApi.CreatePaymentRequest();
  requestObj.clientReferenceInformation = await create_client_reference_information(paymentLog);
  requestObj.processingInformation = await create_processing_information(paymentLog);
  requestObj.paymentInformation = await create_payment_information(cardType, tlv, paymentLog);
  requestObj.orderInformation = await create_order_information(tlv);
  requestObj.pointOfSaleInformation = await create_point_of_sale_information(merchant, tlv, track2Data, cardType, pin, paymentLog);
  // requestObj.installmentInformation = await create_installment_information(emvMetaData);
  requestObj.merchantInformation = await get_merchant_info();
  return requestObj;
}

// Client Reference Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_client_reference_information({ meta, rrn }) {
  const clientReferenceInformation = new cybersourceRestApi.Ptsv2paymentsClientReferenceInformation();
  const thirdPartyCertificationNumber = meta.THIRDPARTY_CERT_NO || envConfigsCyberSRC.THIRD_PARTY_CERT_NO;
  const solutionId = meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID;
  clientReferenceInformation.partner = { thirdPartyCertificationNumber, solutionId };
  clientReferenceInformation.code = rrn;
  clientReferenceInformation.transactionId = rrn;
  return clientReferenceInformation;
}

// Processing Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_processing_information({ meta, rrn }) {
  const processingInformation = new cybersourceRestApi.Ptsv2paymentsProcessingInformation();

  if (meta.is_pre_auth === 'true') {
    const authOptions = new cybersourceRestApi.Ptsv2paymentsProcessingInformationAuthorizationOptions();
    authOptions.authIndicator = '0'; // 0 = Pre-authorization, the non preauth flag 1 doesnt have to be passed
    authOptions.partialAuthIndicator = true;
    processingInformation.capture = false;
    processingInformation.authorizationOptions = authOptions;
  } else {
    processingInformation.capture = true;
  }

  processingInformation.reconciliationId = rrn;
  processingInformation.commerceIndicator = 'retail';
  // if (emvMetaData.account_type !== undefined) {
  //   processingInformation.card = { sourceAccountType: meta.account_type };
  // }
  return processingInformation;
}

// Payment Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_payment_information(cardType, tlv, { rrn }) {
  const paymentInformationCard = new cybersourceRestApi.Ptsv2paymentsidcapturesPaymentInformationCard();
  paymentInformationCard.type = cardType;
  const Body = { card: paymentInformationCard, reconciliationId: rrn };
  if (!(cardType === CARD_TYPES.VISA)) {
    const tag9F6E = tlv[TLV.T9F6E_CVM_RESULTS];
    if (tag9F6E !== undefined && tag9F6E.length >= 12) {
      let initiationChannel = String.fromCharCode(parseInt(tag9F6E.substring(8, 10), 16));
      initiationChannel += String.fromCharCode(parseInt(tag9F6E.substring(10, 12), 16));
      Body.initiationChannel = initiationChannel;
    }
  }
  return Body;
}

// Payment Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_payment_information_card(cardType, tlv) {
  const paymentInformationCard = new cybersourceRestApi.Ptsv2paymentsidcapturesPaymentInformationCard();
  paymentInformationCard.type = cardType;
  const [cardNo, CardData] = tlv[TLV.T57_TRACK_2].split('D');
  paymentInformationCard.number = cardNo;
  paymentInformationCard.expirationMonth = CardData.substring(2, 4);
  paymentInformationCard.expirationYear = `20${CardData.substring(0, 2)}`;
  return { card: paymentInformationCard };
}

// Order Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_order_information(tlv) {
  const orderInformation = new cybersourceRestApi.Ptsv2paymentsOrderInformation();
  const orderInformationAmountDetails = new cybersourceRestApi.Ptsv2paymentsOrderInformationAmountDetails();
  orderInformationAmountDetails.totalAmount = (parseInt(tlv[TLV.T9F02_AMOUNT]) / 100).toFixed(2);
  orderInformationAmountDetails.currency = CURRENCY_CODES[tlv[TLV.T5F2A_TRANSACTION_CURRENCY_CODE]];
  orderInformation.amountDetails = orderInformationAmountDetails;
  return orderInformation;
}

// Order Information Bill To
// ------------------------------------------------------------------------------------------------------------------------------
async function create_order_information_bill_to(billTo) {
  const orderInformationBillTo = new cybersourceRestApi.Ptsv2paymentsOrderInformationBillTo();
  orderInformationBillTo.firstName = billTo.first_name;
  orderInformationBillTo.lastName = billTo.last_name;
  orderInformationBillTo.address1 = billTo.address1;
  orderInformationBillTo.locality = billTo.city;
  orderInformationBillTo.administrativeArea = billTo.state;
  orderInformationBillTo.country = billTo.country;
  orderInformationBillTo.postalCode = billTo.postaCode;
  orderInformationBillTo.email = billTo.email;
  return orderInformationBillTo;
}

// Point of Sale Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_point_of_sale_information(merchant, tlv, track2Data, cardType, pin, { meta, terminal_id }) {
  const pointOfSaleInformation = new cybersourceRestApi.Ptsv2paymentsPointOfSaleInformation();
  pointOfSaleInformation.terminalId = terminal_id.slice(-8);
  pointOfSaleInformation.catLevel = 6;
  pointOfSaleInformation.entryMode = 'contactless';
  pointOfSaleInformation.terminalCapability = 5;
  pointOfSaleInformation.terminalPinCapability = 9; // is for DE 22 / DE22,
  pointOfSaleInformation.trackData = get_track_data(track2Data);

  if (cardType === CARD_TYPES.MASTERCARD) {
    pointOfSaleInformation.pinEntrySolution = 'PCI-SPoC';
    pointOfSaleInformation.isDedicatedHardwareTerminal = '1'; // is for DE 22 / DE22
    pointOfSaleInformation.serviceCode = track2Data.split('D')[1].substring(4, 7);
  }

  if (pin !== undefined && pin !== '') {
    pin = await utils.decryptAES(merchant.merchant_key, pin);
    let pinBlock = create_pinblock_fmt0(pin, track2Data);
    pinData = utils.encryptUsingDukpt(pinBlock, merchant.payment_meta);
    pointOfSaleInformation.pinBlockEncodingFormat = 0;
    pointOfSaleInformation.encryptedPin = pinData.encPIN;
    pointOfSaleInformation.encryptedKeySerialNumber = pinData.ksn;
  }

  // Point of Sale Information EMV
  const pointOfSaleInformationEmv = new cybersourceRestApi.Ptsv2paymentsPointOfSaleInformationEmv();
  pointOfSaleInformationEmv.tags = pack_emv_tags(tlv, cardType);
  pointOfSaleInformationEmv.cardSequenceNumber = tlv[TLV.T5F34_CARD_SEQUENCE_NUMBER];
  meta.sca_follow_up === true ? (pointOfSaleInformationEmv.isRepeat = true) : undefined;
  pointOfSaleInformation.emv = pointOfSaleInformationEmv;

  return pointOfSaleInformation;
}

// Installment Information
// ------------------------------------------------------------------------------------------------------------------------------
async function create_installment_information(emvMetaData) {
  var installments = await get_installments(emvMetaData.installment_plan);
  if (installments.isInstallment !== undefined) {
    var installmentInformation = new cybersourceRestApi.PtsV2PaymentsPost201ResponseInstallmentInformation();
    installmentInformation.planType = '1';
    installmentInformation.totalCount = installments.total_installments;
    return (installmentInformation = installmentInformation);
  }
  return undefined;
}

// Merchant Information
// ------------------------------------------------------------------------------------------------------------------------------
async function get_merchant_info() {
  const dt = new Date();
  return {
    transactionLocalDateTime: dt.toISOString().replace(/[-:T]/g, '').slice(0, 14),
  };
}

// Handle Response From CyberSource
// ------------------------------------------------------------------------------------------------------------------------------

async function handle_response(error, data, response, res, successStatusList) {
  responseObj = { ...data, ...JSON.parse(response.text), ...response.body, header: response.header };

  const processorInformation = responseObj.processorInformation || {};
  const authCode = processorInformation.approvalCode;
  const responseCode = processorInformation.responseCode;

  const paymentResponse = ERRORS.DEFAULT;
  paymentResponse.payment_tx_ref = responseObj.id;
  const isSuccess = response.status === 201 && successStatusList.includes(responseObj.status);

  if (isSuccess) {
    paymentResponse.status = '00';
    paymentResponse.code = authCode || responseCode || response.status;
    paymentResponse.description = 'SUCCESS';
  } else {
    paymentResponse.code = responseCode || response.status;
    paymentResponse.status = "error";
    let errorMessage = (responseObj.errorInformation || {}).message || responseObj.message || '';
    errorMessage = errorMessage.replace(/(Error|Decline) - /, '');
    paymentResponse.description = errorMessage || TECHNICAL_ERROR;
  }
  log_info('CyberSource Response', paymentResponse);
  res.status(200).json(paymentResponse); // respond to the API calling this system

  return { responseObj, paymentResponse };
}

// --------------------------------------------------------------------------------------------------------------------------------------------------
// INTERNAL FUNCTIONS
// --------------------------------------------------------------------------------------------------------------------------------------------------

// According to API these tags are not mandatory and thus excluded to reduce the payload size
// const excludedTags = ['56', '57', '5A', '99', '5F20', '5F24', '9F0B', '9F1F', '9F20', '9F4E'];
//9F10

function pack_emv_tags(emvObject, cardType) {
  var emvTags = '';

  for (const key in emvObject) {
    // "Important The following tags contain sensitive information and must not be included in this field:"
    // https://developer.cybersource.com/api-reference-assets/index.html#payments_payments_process-a-payment
    switch (key) {
      case '5F2A':
      case '9F1A':
      case '9A':
      case '9C':
      case '9F02':
      case '9F03':
      case '5F34':
      case '9F36':
      case '82':
      case '84':
      case '95':
      case '9F10':
      case '9F26':
      case '9F27':
      case '9F33':
      case '9F34':
      case '9F37':
      case '9F6D':
      case '9F35':
        var value = emvObject[key];
        emvTags += key + to_hex_length(value) + value;
        break;
      case '9F6E':
        var value = emvObject[key];
        value = cardType === CARD_TYPES.VISA ? value.slice(0, -2) + '80' : value;
        emvTags += key + to_hex_length(value) + value;
        break;
      case '56':
      case '57':
      case '5A':
      case '99':
      case '5F20':
      case '5F24':
      case '9F0B':
      case '9F1F':
      case '9F20':
      case '9F4E': // removed to reduce the size of tags
        break;
      default:
        break;
    }
  }

  return emvTags;
}

async function get_installments(InstallmentObj = '{}') {
  InstallmentObj = JSON.parse(InstallmentObj);
  if (isNaN(InstallmentObj.total_installments)) {
    return { ...InstallmentObj, isInstallment: false };
  } else {
    return { ...InstallmentObj, isInstallment: parseInt(InstallmentObj.total_installments) > 1 };
  }
}

function create_pinblock_fmt0(pin, cardData) {
  const pin16Byte = ('0' + pin.length + pin).padEnd(16, 'F');
  const cardNumber = cardData.split('D')[0];
  const cardPAN = '0000' + cardNumber.slice(0, -1).slice(-12);

  let i = 16;
  let res = '';
  while (i-- > 0) {
    res = (parseInt(pin16Byte.charAt(i), 16) ^ parseInt(cardPAN.charAt(i), 16)).toString(16) + res;
  }
  return res;
}

function to_hex_length(val) {
  let len = Math.round(val.length / 2);
  let hex = len.toString(16).toUpperCase();
  return ('00' + hex).slice(-2);
}

function get_track_data(track2Data) {
  let de57 = track2Data.split('F')[0].replace('D', '=');
  return ';' + de57 + '?';
}

async function create_payment_object_json(merchant, paymentLog, tlv, cardType, pin, track2Data) {
  const requestObj = {
    orderInformation: {
      amountDetails: {
        currency: paymentLog.meta.currency_short_code,
        totalAmount: (parseInt(tlv[TLV.T9F02_AMOUNT]) / 100).toFixed(2),
      },
    },
    paymentInformation: {
      card: {
        type: cardType,
      },
    },
    merchantInformation: {
      transactionLocalDateTime: get_local_date_time(tlv),
    },
    processingInformation: {
      capture: true,
      commerceIndicator: 'retail',
      reconciliationId: paymentLog.rrn,
      authorizationOptions: {
        partialAuthIndicator: true, // remove for live
      },
    },
    pointOfSaleInformation: {
      emv: {
        tags: pack_emv_tags(tlv, cardType),
        cardSequenceNumber: tlv[TLV.T5F34_CARD_SEQUENCE_NUMBER] || '00',
      },
      catLevel: 6,
      entryMode: 'contactless',
      trackData: get_track_data(track2Data),
      terminalId: paymentLog.terminal_id.slice(-8),
      terminalCapability: 5,
      terminalPinCapability: 9,
    },
    clientReferenceInformation: {
      code: paymentLog.meta.client_app_rrn,
      transactionId: paymentLog.rrn,
      partner: {
        thirdPartyCertificationNumber: paymentLog.meta.THIRDPARTY_CERT_NO || envConfigsCyberSRC.THIRDPARTY_CERT_NO,
        solutionId: paymentLog.meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID,
        developerId: paymentLog.meta.DEVELOPER_ID || envConfigsCyberSRC.DEVELOPER_ID,
      },
    },
  };

  if (paymentLog.meta.is_pre_auth === 'true') {
    requestObj.processingInformation.authorizationOptions.authIndicator = '0'; // 0 = Pre-authorization, the non preauth flag 1 doesnt have to be passed
    requestObj.processingInformation.capture = false;
  }

  if (cardType === CARD_TYPES.MASTERCARD) {
    requestObj.pointOfSaleInformation.pinEntrySolution = 'PCI-SPoC';
    requestObj.pointOfSaleInformation.isDedicatedHardwareTerminal = '1';
    requestObj.pointOfSaleInformation.serviceCode = track2Data.split('D')[1].substring(4, 7);

    // Initiation Channel on paymentInformation
    const tag9F6E = tlv[TLV.T9F6E_CVM_RESULTS];
    if (tag9F6E !== undefined && tag9F6E.length >= 12) {
      let initiationChannel = String.fromCharCode(parseInt(tag9F6E.substring(8, 10), 16));
      initiationChannel += String.fromCharCode(parseInt(tag9F6E.substring(10, 12), 16));
      requestObj.paymentInformation.initiationChannel = initiationChannel;
    }
  }

  if (pin !== undefined && pin !== '') {
    pin = await utils.decryptAES(merchant.merchant_key, pin);
    let pinBlock = create_pinblock_fmt0(pin, track2Data);
    pinData = utils.encryptUsingDukpt(pinBlock, merchant.payment_meta);
    requestObj.pointOfSaleInformation.pinBlockEncodingFormat = 0;
    requestObj.pointOfSaleInformation.encryptedPin = pinData.encPIN;
    requestObj.pointOfSaleInformation.encryptedKeySerialNumber = pinData.ksn;
  }

  // SCA
  if (paymentLog.meta.sca_follow_up === true) {
    requestObj.pointOfSaleInformation.emv.isRepeat = true;
  }

  // Installment Information
  if (paymentLog.meta.account_type !== undefined) {
    requestObj.processingInformation.card = { sourceAccountType: paymentLog.meta.account_type };
  }
  var installments = await get_installments(paymentLog.meta.installment_plan);
  if (installments.isInstallment) {
    requestObj.installmentInformation = { planType: '1', totalCount: installments.total_installments };
  }

  return requestObj;
}

// it appears that the local date time is not always passed from sdk.
function get_local_date_time(tlv) {
  let localDate = `20${tlv[TLV.T9A_TRANSACTION_DATE]}` || new Date().toISOString().replace(/[-:T]/g, '').slice(0, 8);
  let localTime = tlv[TLV.T9F21_TRANSACTION_TIME] || new Date().toISOString().replace(/[-:T]/g, '').slice(8, 14);
  return `${localDate}${localTime}`;
}

async function get_installments(InstallmentObj = '{}') {
  InstallmentObj = JSON.parse(InstallmentObj);
  if (isNaN(InstallmentObj.total_installments)) {
    return { ...InstallmentObj, isInstallment: false };
  } else {
    return { ...InstallmentObj, isInstallment: parseInt(InstallmentObj.total_installments) > 1 };
  }
}

module.exports = {
  create_payment_object,
  create_client_reference_information,
  create_processing_information,
  create_payment_information,
  create_order_information,
  create_point_of_sale_information,
  get_merchant_info,
  handle_response,
  create_auth_instance,
  create_payment_object_json,
};
