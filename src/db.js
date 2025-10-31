const { Pool } = require('pg');
const { atlas_db } = require('./configs/app_configs'); // Ensure atlas_db config is correctly imported
const { log_info, log_error } = require('./helpers/logger');
const { TLV } = require('./configs/constants');

// Manage Database Connection
// --------------------------------------------------------------------------------------------------------------------
// Initialize connection pool
const { user, password, database, port, host } = atlas_db;
const pg_connection_params = {
  user,
  password,
  host,
  database,
  port,
  client_encoding: 'utf8',
  idleTimeoutMillis: 30000, // Close idle clients after 30s
  connectionTimeoutMillis: 1000, // Wait 1s for a new connection before throwing an error
};


// Initialize connection pool
let pool = new Pool(pg_connection_params);

// Handle connection errors
pool.on('error', error => {
  log_error(`Unexpected database ${database} connection error:`, error.message);
  reconnect();
});

// Function to reconnect when the pool goes down
async function reconnect() {
  try {
    await pool.end(); // Close the current pool
    pool = new Pool(pg_connection_params);
    log_info(`Database ${JSON.stringify(pool)} reconnection successful.`);
    log_info(`Database ${database} connection established.`);
  } catch (error) {
    log_error(`Database ${database} reconnection failed try in 5 seconds:`, error.message);
    setTimeout(reconnect, 5000); // Retry after 5 seconds
  }
}

// Functions to comunicate to the database
// --------------------------------------------------------------------------------------------------------------------

function init_db() {
  reconnect();
}

const query = async (text, params) => {
  try {
    return await pool.query(text, params);
  } catch (error) {
    log_error(`Database ${database} query error:`, error.message);
    return { rows: [] };
  }
};

function log_trx(requestObj, responseObj, paymentResponse, paymentLog, merchant, tlv, createdAt) {
  if (!createdAt) {
    createdAt = new Date().toLocaleString();
  }
  const values = [
    paymentLog.rrn, // trx_rrn
    createdAt, // trx_datetime
    'CP', // trx_payment_type
    paymentLog.payment_tx_type_id, // trx_type
    'TOP', // trx_terminal_type
    paymentLog.amount, // trx_amt
    (paymentLog.currency_code || '').slice(-3), // trx_terminal_currency_code
    (merchant.country_code || '').slice(-3), // trx_terminal_country_code
    (tlv[TLV.T5F28_ISSUER_COUNTRY_CODE] || '').slice(-3), // trx_card_country_code
    (tlv[TLV.T5F2A_TRANSACTION_CURRENCY_CODE] || '').slice(-3), // trx_card_currency_code
    JSON.stringify(requestObj), // trx_snd
    JSON.stringify(responseObj), // trx_recv
    paymentResponse.status, // trx_rsp_code
    paymentResponse.code, // trx_auth_code
    merchant.merchant_category_code, // trx_mcc
    merchant.merchant_name, // trx_merchant_name
    paymentLog.device_id, // trx_device_id
    paymentLog.payment_tx_log_id, // trx_payment_tx_log_id
    paymentLog.merchant_code, // trx_bank_merchant_id
    paymentLog.terminal_id, // trx_bank_terminal_id
    paymentLog.merchant_id, // trx_merchant_id
    paymentLog.bin_id, // trx_card_bin_id
    paymentLog.pan_id, // trx_card_pan_id
    createdAt, // created_at
    paymentLog.payment_provider_id, // trx_payment_provider_id
    paymentLog.stan, // trx_stan
  ];

  query(QUERY_LOG_TRX, values);
}

// Queries
// --------------------------------------------------------------------------------------------------------------------
const QUERY_ORIGINAL_TRX = 'SELECT * FROM iso_trx WHERE trx_payment_tx_log_id = $1';

const QUERY_LOG_TRX = `
  INSERT INTO iso_trx (
    trx_rrn, trx_datetime, trx_payment_type, trx_type, trx_terminal_type, trx_amt, trx_terminal_currency_code,
    trx_terminal_country_code, trx_card_country_code, trx_card_currency_code, trx_snd, trx_recv, trx_rsp_code,
    trx_auth_code, trx_mcc, trx_merchant_name, trx_device_id, trx_payment_tx_log_id, trx_bank_merchant_id,
    trx_bank_terminal_id, trx_merchant_id, trx_card_bin_id, trx_card_pan_id, created_at, trx_payment_provide, trx_stan
  ) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26
  )
  RETURNING *;
`;

const QUERY_DB_STATUS = `
  SELECT
    NOW() AS datetime,  date_trunc('second', current_timestamp - pg_postmaster_start_time())::TEXT AS uptime,
    pg_size_pretty(pg_database_size(current_database())) AS db_size, version();`;

const QUERY_GET_CURRENCY = 'SELECT curr_short FROM currency WHERE curr_code = $1';

module.exports = {
  init_db,
  query,
  get_client: async () => await pool.connect(),
  log_trx,

  QUERY_LOG_TRX,
  QUERY_ORIGINAL_TRX,
  QUERY_DB_STATUS,
  QUERY_GET_CURRENCY,
};
