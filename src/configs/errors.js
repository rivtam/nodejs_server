module.exports = {
  DEFAULT: { description: 'An error occurred, try again', status: 'error', code: '801' },
  CARD_READ: { description: 'Card read error, try again', status: 400, code: '805' },
  TRX_TYPE: { description: 'Invalid transaction type', status: 400, code: '806' },
  DECLINE_OFFLINE: { description: 'Transaction declined offline', status: 400, code: '807' },
  INVALID_TRX_REFUND: { description: 'Invalid transaction to refund', status: 400, code: '808' },
  INVALID_PRE_AUTH_ACTION: { description: 'Invalid pre-auth action', status: 400, code: '809' },
  INVALID_PRE_AUTH: { description: 'Invalid pre-auth transaction', status: 400, code: '810' },
  PAYMENT_RESPONSE: { description: 'Transaction Declined', status: 'error', code: '999' },
  CARD_TYPE: { description: 'Card type not found in TLV data', status: 400, code: '811' },
  INVALID_CURRENCY: { description: 'Invalid currency code', status: 400, code: '812' },
};