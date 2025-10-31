module.exports = {
  TXT_TRX_TYPES: {
    CAPTURE: 'CAPTURE',
    VOID: 'VOID',
    REFUND: 'REFUND',
    PURCHASE: 'PURCHASE',
    PAYMENT: 'PAYMENT',
  },

  CARD_TYPES: {
    VISA: '001',
    MASTERCARD: '002',
  },

  TLV_TRX_TYPES: {
    PAYMENT: '00',
    REFUND: '20',
  },

  TLV: {
    T57_TRACK_2: '57', // Track 2 Equivalent Data
    T5F34_CARD_SEQUENCE_NUMBER: '5F34', // Card Sequence Number
    T84_APPLICATION_IDENTIFIER: '84', // Application Identifier
    T9A_TRANSACTION_DATE: '9A', // Transaction Date
    T9F21_TRANSACTION_TIME: '9F21', // Transaction Time
    T9C_TRANSACTION_TYPE: '9C', // Transaction Type
    T9F1A_TERMINAL_CAPABILITIES: '9F1A', // Terminal Capabilities
    T9F06_APPLICATION_IDENTIFIER: '9F06', // Application Identifier
    T9F27_CRYPTO_CONDITIONS: '9F27', // Cryptogram Information Data
    T9F6E_CVM_RESULTS: '9F6E', // CVM Results
    T5F28_ISSUER_COUNTRY_CODE: '5F28', // Issuer Country Code
    T5F2A_TRANSACTION_CURRENCY_CODE: '5F2A', // Transaction Currency Code
    T9F02_AMOUNT: '9F02', // Amount, Authorized (Numeric)
  },
};
