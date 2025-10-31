const payment = require('../../payment');
const payment_refund = require('../../payment_refund');
const payment_void = require('../../payment_void');
const { TLV, TLV_TRX_TYPES } = require('../../configs/constants');
const ERRORS = require('../../configs/errors');
const { log_info, log_error } = require('../../helpers/logger');

// PAYMENT NFC API HANDLER
// --------------------------------------------------------------------------------------------------------------------
function nfc_payment(req, res) {
  try {
    const { pin, merchant, tlv, payment_api_log, original_payment_log } = req.body;
    log_info('POST /payment/nfc called.', { payment_id: payment_api_log.payment_tx_log_id });

    if (tlv[TLV.T57_TRACK_2] === undefined) {
      log_error('EMV Tag 57 not found in TLV data', tlv);
      return res.status(ERRORS.CARD_READ.status).json(ERRORS.CARD_READ);
    }

    switch (tlv[TLV.T9C_TRANSACTION_TYPE]) {
      case TLV_TRX_TYPES.PAYMENT:
        log_info('Processing payment transaction', { payment_id: payment_api_log.payment_tx_log_id });
        return payment.process(res, pin, merchant, tlv, payment_api_log);
      case TLV_TRX_TYPES.REFUND:
        log_info('Processing refund transaction', { payment_id: payment_api_log.payment_tx_log_id });
        return payment_refund.process(res, payment_api_log, original_payment_log, merchant, tlv);

      default:
        log_error('Invalid transaction type', tlv[TLV.T9C_TRANSACTION_TYPE]);
        return res.status(ERRORS.TRX_TYPE.status).json(ERRORS.TRX_TYPE);
    }
  } catch (error) {
    console.log(error);
    log_error('Error processing payment', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// PAYMENT VOID API HANDLER
// --------------------------------------------------------------------------------------------------------------------

function nfc_payment_void(req, res) {
  try {
    const { payment_api_log, original_payment_log, merchant } = req.body;
    log_info('POST /payment/void called.', { payment_id: payment_api_log.payment_tx_log_id });
    payment_void.process(res, payment_api_log, original_payment_log, merchant);
  } catch (error) {
    debug(error);
    log_error('Error processing payment void', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// --------------------------------------------------------------------------------------------------------------------
module.exports = {
  nfc_payment,
  nfc_payment_void,
};
