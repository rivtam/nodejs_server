const { TLV, TXT_TRX_TYPES } = require('./configs/constants');
const ERRORS = require('./configs/errors');
const { log_error, debug } = require('./helpers/logger');
const db = require('./db');
const cs_proxy = require('./helpers/cyber_source_proxy');
const { get_card_type_by_aid } = require('./helpers/utils');
const { CARD_TYPES } = require('./configs/constants');

// Purchase / Payment API
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------

module.exports.process = async (res, pin, merchant, tlv, paymentLog) => {
  let requestObj = {};

  try {
    if (tlv[TLV.T9F27_CRYPTO_CONDITIONS] === '00') {
      return res.status(ERRORS.DECLINE_OFFLINE.status).json(ERRORS.DECLINE_OFFLINE);
    }

    const track2Data = tlv[TLV.T57_TRACK_2];

    // AID = AID || tlv[TLV.T84_APPLICATION_IDENTIFIER]; // fallback to tag84 if tag9f06 is not present
    const cardType = get_card_type_by_aid(tlv[TLV.T9F06_APPLICATION_IDENTIFIER]);

    if (cardType === undefined) {
      // if card type cannot be determined by AID, fail trx
      log_error('Card type not found in TLV data', tlv);
      return res.status(ERRORS.CARD_TYPE.status).json(ERRORS.CARD_TYPE);
    }

    tlv[TLV.T84_APPLICATION_IDENTIFIER] = tlv[TLV.T84_APPLICATION_IDENTIFIER] || tlv[TLV.T9F06_APPLICATION_IDENTIFIER]; // ensure AID is always there on tag84
    // requestObj = await cs_proxy.create_payment_object(merchant, paymentLog, tlv, cardType, pin, track2Data);
    console.log('Creating payment object JSON', { merchant, paymentLog, tlv, cardType, pin, track2Data });
    requestObj = await cs_proxy.create_payment_object_json(merchant, paymentLog, tlv, cardType, pin, track2Data);
    console.log(`POSTING TO CYBER SOURCE `, JSON.stringify(requestObj));
    const instance = await cs_proxy.create_auth_instance(TXT_TRX_TYPES.PAYMENT, paymentLog);
    const created_at = new Date().toLocaleString();
    instance.createPayment(requestObj, async (error, data, response = {}) => {
      const { responseObj, paymentResponse } = await cs_proxy.handle_response(error, data, response, res, ['AUTHORIZED']);
      db.log_trx(requestObj, responseObj, paymentResponse, paymentLog, merchant, tlv, created_at);
    });
  } catch (error) {
    console.error('Error processing payment: ', error);
    log_error('Error processing payment: ', error.message);
    const paymentResponse = { status: 400, code: '812', description: error.message };
    res.status(500).json(paymentResponse);
    db.log_trx(requestObj, {}, paymentResponse, paymentLog, merchant, tlv);
  }
};
