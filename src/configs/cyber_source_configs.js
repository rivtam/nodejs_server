'use strict';

/*
 * Merchant configuration properties are taken from Configuration module
 */

// common parameters
const AuthenticationType = 'http_signature';
const RunEnvironment = process.env.CYBER_SRC_ENV || 'apitest.cybersource.com';
const MerchantId = process.env.CYBER_SRC_MID
const MerchantKeyId = process.env.CYBER_SRC_API_KEY
const MerchantSecretKey = process.env.CYBER_SRC_SECRET_KEY 

// jwt parameters
const KeysDirectory = 'Resource';
const KeyFileName = 'testrest';
const KeyAlias = 'testrest';
const KeyPass = 'testrest';

//meta key parameters
const UseMetaKey = false;
const PortfolioID = process.env.CYBER_SRC_PORTFOLIO_ID || '';

// logging parameters
const EnableLog = true;
const LogFileName = 'cybs';
const LogDirectory = 'log';
const LogfileMaxSize = '5242880'; //10 MB In Bytes
const EnableMasking = true;

// Constructor for Configuration
function apiConfigCyberSRC(data, merchantID) {
  let authConfig = {
    merchantKeyId: MerchantKeyId,
    merchantsecretKey: MerchantSecretKey,
    portfolioID: PortfolioID,
    useMetaKey: true,
  };

  if (data.api_key !== undefined && data.shared_secret !== undefined) {
    authConfig.merchantKeyId = data.api_key;
    authConfig.merchantsecretKey = data.shared_secret;
    const portfolio_id = data.portfolio_id;
    authConfig.useMetaKey = portfolio_id === undefined ? false : true;
    authConfig.portfolioID = portfolio_id;
    authConfig.merchantID = data.src_mid || merchantID;
  }

  return {
    authenticationType: AuthenticationType,
    runEnvironment: RunEnvironment,

    merchantID: merchantID,
    ...authConfig,

    keyAlias: KeyAlias,
    keyPass: KeyPass,
    keyFileName: KeyFileName,
    keysDirectory: KeysDirectory,

    logConfiguration: {
      enableLog: EnableLog,
      logFileName: LogFileName,
      logDirectory: LogDirectory,
      logFileMaxSize: LogfileMaxSize,
      loggingLevel: 'debug',
      enableMasking: EnableMasking,
    },
  };
}

const envConfigsCyberSRC = {
  DEVELOPER_ID: process.env.CYBER_SRC_DEVELOPER_ID || 'NQEOCAVU',
  THIRD_PARTY_CERT_NO: process.env.THIRD_PARTY_CERT_NO,
  BDK: process.env.CYBER_SRC_BDK,
  KSI: process.env.CYBER_SRC_KSI,
  DEVICE_ID: process.env.CYBER_SRC_DEVICE_ID,
  PARTNER_SOLUTION_ID: process.env.CYBER_SRC_PARTNER_SOLUTION_ID,
};

module.exports = { apiConfigCyberSRC, envConfigsCyberSRC };
