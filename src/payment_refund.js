const cybersourceRestApi = require('cybersource-rest-client');
const { envConfigsCyberSRC } = require('./configs/cyber_source_configs');
const { TLV, TXT_TRX_TYPES } = require('./configs/constants');
const ERRORS = require('./configs/errors');
const { log_error, debug } = require('./helpers/logger');
const db = require('./db');
const cs_proxy = require('./helpers/cyber_source_proxy');

// Refund API / Follow-on Refund API

module.exports.process = async (res, paymentLog, originalTrx, merchant, tlv) => {
  let requestObj = {};
  try {
    const { THIRDPARTY_CERT_NO } = merchant.payment_meta;
    const requestObj = {
      orderInformation: {
        amountDetails: {
          currency: paymentLog.meta.currency_short_code,
          totalAmount: Number.parseFloat(tlv[TLV.T9F02_AMOUNT] / 100).toFixed(2)
        },
      },
      processingInformation: {
        reconciliationId: originalTrx.data.rrn,
      },
      clientReferenceInformation: {
        code: originalTrx.data.meta.client_app_rrn,
        partner: {
          solutionId:  paymentLog.meta.PARTNER_SOLUTION_ID || envConfigsCyberSRC.PARTNER_SOLUTION_ID,
          thirdPartyCertificationNumber: THIRDPARTY_CERT_NO || envConfigsCyberSRC.THIRDPARTY_CERT_NO,
          developerId: paymentLog.meta.DEVELOPER_ID || envConfigsCyberSRC.DEVELOPER_ID,
        },
        transactionId: paymentLog.rrn,
      },
    };

    const instance = await cs_proxy.create_auth_instance(TXT_TRX_TYPES.REFUND, paymentLog);
    const id = originalTrx.data.payment_tx_ref;
    debug(`POSTING TO CYBER SOURCE `, JSON.stringify({ id, requestObj }));
    const created_at = new Date().toLocaleString();

    instance.refundPayment(requestObj, id, async function (error, data, response) {
      const { responseObj, paymentResponse } = await cs_proxy.handle_response(error, data, response, res, ['PENDING']);
      db.log_trx({ id, ...requestObj }, responseObj, paymentResponse, paymentLog, merchant, tlv, created_at);
    });
  } catch (error) {
    log_error('Error processing payment: ', error.message);
    const paymentResponse = ERRORS.DEFAULT;
    res.status(500).json(paymentResponse);
    db.log_trx(requestObj, {}, paymentResponse, paymentLog, merchant, tlv);
  }
};
