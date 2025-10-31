const cybersourceRestApi = require('cybersource-rest-client');
const { TXT_TRX_TYPES } = require('./configs/constants');
const ERRORS = require('./configs/errors');
const { log_error, debug } = require('./helpers/logger');
const db = require('./db');
const cs_proxy = require('./helpers/cyber_source_proxy');
const { envConfigsCyberSRC } = require('./configs/cyber_source_configs');

// Purchase / Payment CAPTURE REFUND API
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------

module.exports.process = async (res, pre_auth_request, paymentLog, merchant) => {
  let requestObj = {};
  try {
    requestObj = new cybersourceRestApi.RefundCaptureRequest();

    const clientReferenceInformation = new cybersourceRestApi.Ptsv2paymentsidrefundsClientReferenceInformation();
    clientReferenceInformation.code = pre_auth_request.rrn;
    clientReferenceInformation.partner = {
      solutionId: merchant.payment_meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID,
      developerId: paymentLog.meta.DEVELOPER_ID || envConfigsCyberSRC.DEVELOPER_ID,
    };
    requestObj.clientReferenceInformation = clientReferenceInformation;

    const orderInformation = new cybersourceRestApi.Ptsv2paymentsidrefundsOrderInformation();
    const orderInformationAmountDetails = new cybersourceRestApi.Ptsv2paymentsidcapturesOrderInformationAmountDetails();
    orderInformationAmountDetails.totalAmount = (parseInt(pre_auth_request.refund_amount) / 100).toFixed(2);
    orderInformationAmountDetails.currency = paymentLog.meta.currency_short_code;
    orderInformation.amountDetails = orderInformationAmountDetails;

    requestObj.orderInformation = orderInformation;

    const id = pre_auth_request.payment_tx_ref;
    const instance = await cs_proxy.create_auth_instance(TXT_TRX_TYPES.REFUND, paymentLog);

    debug(`POSTING TO CYBER SOURCE `, JSON.stringify({ requestObj }));
    const created_at = new Date().toLocaleString();
    instance.refundCapture(requestObj, id, async function (error, data, response) {
      const { responseObj, paymentResponse } = await cs_proxy.handle_response(error, data, response, res, ['PENDING']);
      db.log_trx({ id, ...requestObj }, responseObj, paymentResponse, paymentLog, merchant, {}, created_at);
    });
  } catch (error) {
    log_error('Error processing payment: ', error.message);
    const paymentResponse = ERRORS.DEFAULT;
    res.status(500).json(paymentResponse);
    db.log_trx(requestObj, {}, paymentResponse, paymentLog, merchant, {});
  }
};
