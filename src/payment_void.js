const cybersourceRestApi = require('cybersource-rest-client');
const { apiConfigCyberSRC: envConfigsCyberSRC } = require('./configs/cyber_source_configs');
const ERRORS = require('./configs/errors');
const { log_error, debug } = require('./helpers/utils');
const db = require('./db');
const cs_proxy = require('./helpers/cyber_source_proxy');
const { TXT_TRX_TYPES } = require('./configs/constants');

const VOID_SUCCESS_STATUS = ['VOIDED', 'CANCELED', 'REVERSED'];

module.exports.process = async (res, paymentLog, originalTrx, merchant) => {
  let requestObj = {};

  try {
    requestObj = new cybersourceRestApi.VoidPaymentRequest();
    const { THIRDPARTY_CERT_NO } = merchant.payment_meta;

    const clientReferenceInformation = new cybersourceRestApi.Ptsv2paymentsidreversalsClientReferenceInformation();
    clientReferenceInformation.code = originalTrx.data.meta.client_app_rrn;
    clientReferenceInformation.partner = {
      thirdPartyCertificationNumber: THIRDPARTY_CERT_NO || envConfigsCyberSRC.THIRDPARTY_CERT_NO,
      solutionId: merchant.payment_meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID,
      developerId: paymentLog.meta.DEVELOPER_ID || envConfigsCyberSRC.DEVELOPER_ID,
    };
    requestObj.clientReferenceInformation = clientReferenceInformation;
    requestObj.paymentInformation = { reconciliationId: originalTrx.data.rrn };

    const id = originalTrx.data.payment_tx_ref;
    const instance = await cs_proxy.create_auth_instance(TXT_TRX_TYPES.VOID, paymentLog);
    const created_at = new Date().toLocaleString();
    instance.voidPayment(requestObj, id, async function (error, data, response) {
      const { responseObj, paymentResponse } = await cs_proxy.handle_response(error, data, response, res, VOID_SUCCESS_STATUS);
      db.log_trx({ id, ...requestObj }, responseObj, paymentResponse, paymentLog, merchant, {}, created_at);
    });
  } catch (error) {
    log_error('Error processing payment: ', error.message);
    console.error('Error processing payment: ', error);
    const paymentResponse = ERRORS.DEFAULT;
    res.status(500).json(paymentResponse);
    db.log_trx(requestObj, {}, paymentResponse, paymentLog, merchant, {});
  }
};
