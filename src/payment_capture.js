const cybersourceRestApi = require('cybersource-rest-client');
const { TXT_TRX_TYPES } = require('./configs/constants');
const ERRORS = require('./configs/errors');
const db = require('./db');
const cs_proxy = require('./helpers/cyber_source_proxy');
const { debug, log_error } = require('./helpers/logger');
const { envConfigsCyberSRC } = require('./configs/cyber_source_configs');


// Purchase / Payment CAPTURE API
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const CONST_CAPTURE_STATUS = ['PENDING', 'TRANSMITTED'];
module.exports.process = async (res, pre_auth_request, paymentLog, merchant) => {
  let requestObj = {};
  try {
    requestObj = new cybersourceRestApi.CapturePaymentRequest();
    const clientReferenceInformation = new cybersourceRestApi.Ptsv2paymentsClientReferenceInformation();
    clientReferenceInformation.code = pre_auth_request.rrn;
    clientReferenceInformation.partner = {
      solutionId: paymentLog.meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID,
      developerId: paymentLog.meta.DEVELOPER_ID || envConfigsCyberSRC.DEVELOPER_ID,
    };
    requestObj.clientReferenceInformation = clientReferenceInformation;

    const orderInformation = new cybersourceRestApi.Ptsv2paymentsidcapturesOrderInformation();
    const orderInformationAmountDetails = new cybersourceRestApi.Ptsv2paymentsidcapturesOrderInformationAmountDetails();
    orderInformationAmountDetails.totalAmount = (parseInt(pre_auth_request.capture_amount) / 100).toFixed(2);
    orderInformationAmountDetails.currency = paymentLog.meta.currency_short_code;
    orderInformation.amountDetails = orderInformationAmountDetails;

    requestObj.orderInformation = orderInformation;

    const id = pre_auth_request.payment_tx_ref;
    const instance = await cs_proxy.create_auth_instance(TXT_TRX_TYPES.CAPTURE, paymentLog);
    debug(`POSTING TO CYBER SOURCE `, JSON.stringify({ requestObj }));
    const created_at = new Date().toLocaleString();
    instance.capturePayment(requestObj, id, async function (error, data, response) {
      const { responseObj, paymentResponse } = await cs_proxy.handle_response(error, data, response, res, CONST_CAPTURE_STATUS);
      db.log_trx({ id, ...requestObj }, responseObj, paymentResponse, paymentLog, merchant, {}, created_at);
    });
  } catch (error) {
    log_error('Error processing payment: ', error.message);
    console.error(error);
    const paymentResponse = ERRORS.DEFAULT;
    res.status(500).json(paymentResponse);
    db.log_trx(requestObj, {}, paymentResponse, paymentLog, merchant, {});
  }
};
