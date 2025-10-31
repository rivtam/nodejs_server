const purchase_capture = require('../../payment_capture');
const purchase_capture_refund = require('../../payment_capture_refund');
const purchase_capture_void = require('../../payment_capture_void');
const { log_info, log_error } = require('../../helpers/logger');
const { TXT_TRX_TYPES } = require('../../configs/constants');
const ERRORS = require('../../configs/errors');

// PRE-AUTH API HANDLER
// --------------------------------------------------------------------------------------------------------------------
function handle_pre_auth(req, res) {
  const { pre_auth_action, payment_api_log, merchant, pre_auth_request } = req.body;
  log_info('POST /api/v1/pre-auth called.', { pre_auth_action, pre_auth_request, payment_api_log, merchant });

  switch (pre_auth_action) {
    case TXT_TRX_TYPES.CAPTURE:
      return purchase_capture.process(res, pre_auth_request, payment_api_log, merchant);
    case TXT_TRX_TYPES.VOID:
      return purchase_capture_void.process(res, pre_auth_request, payment_api_log, merchant);
    case TXT_TRX_TYPES.REFUND:
      return purchase_capture_refund.process(res, pre_auth_request, payment_api_log, merchant);
    default:
      log_error('Invalid pre-auth action', { pre_auth_action });
      return res.status(ERRORS.INVALID_PRE_AUTH_ACTION.status).json(ERRORS.INVALID_PRE_AUTH_ACTION);
  }
}

// ----------------------

module.exports = {
  handle_pre_auth,
};
