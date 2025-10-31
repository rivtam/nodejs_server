const cybersourceRestApi = require('cybersource-rest-client');
const { TXT_TRX_TYPES } = require('./configs/constants');
const ERRORS = require('./configs/errors');
const db = require('./db');
const cs_proxy = require('./helpers/cyber_source_proxy');
const { log_error, debug } = require('./helpers/logger');
const { envConfigsCyberSRC } = require('./configs/cyber_source_configs');

// Purchase / Payment CAPTURE  VOID API
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Update the document that this voids the capture request
// and not the original purchase request
const VOID_SUCCESS_STATUS = ['VOIDED', 'CANCELED'];
module.exports.process = async (res, pre_auth_request, paymentLog, merchant) => {
  let requestObj = {};
  try {
    requestObj = new cybersourceRestApi.VoidCaptureRequest();

    const clientReferenceInformation = new cybersourceRestApi.Ptsv2paymentsidreversalsClientReferenceInformation();
    clientReferenceInformation.code = pre_auth_request.rrn;
    clientReferenceInformation.partner = {
      solutionId: paymentLog.meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID,
      developerId: paymentLog.meta.DEVELOPER_ID || envConfigsCyberSRC.DEVELOPER_ID,
    };
    requestObj.clientReferenceInformation = clientReferenceInformation;

    const id = pre_auth_request.payment_tx_ref;

    debug(`POSTING TO CYBER SOURCE `, JSON.stringify({ requestObj }));
    const instance = await cs_proxy.create_auth_instance(TXT_TRX_TYPES.VOID, paymentLog);
    const created_at = new Date().toLocaleString();
    instance.voidCapture(requestObj, id, async function (error, data, response) {
      const { responseObj, paymentResponse } = await cs_proxy.handle_response(error, data, response, res, VOID_SUCCESS_STATUS);
      db.log_trx({ id, ...requestObj }, responseObj, paymentResponse, paymentLog, merchant, {}, created_at);
    });
  } catch (error) {
    log_error('Error processing payment: ', error.message);
    const paymentResponse = ERRORS.DEFAULT;
    res.status(500).json(paymentResponse);
    db.log_trx(requestObj, {}, paymentResponse, paymentLog, merchant, {});
  }
};
