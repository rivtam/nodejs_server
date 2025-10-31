const wlogger = require('wizzit-logger');
const configs = require('../configs/app_configs');
const forge = require('node-forge');
const dukpt = require('dukpt');
const { CARD_TYPES } = require('../configs/constants');
const { envConfigsCyberSRC } = require('../configs/cyber_source_configs');

const logInfo = wlogger.levels.INFO;
const logError = wlogger.levels.ERROR;

const log_info = (desc, meta) => wlogger.log_console(logInfo, configs.appName, desc, meta);
const log_error = (desc, meta) => wlogger.log_console(logError, configs.appName, desc, meta);
const debug = (desc, meta) => wlogger.debug(`${configs.appName} ${desc}`, meta);

function encryptUsingDukpt(pinBlock, { BDK, KSI, DEVICE }) {
  KSI = KSI === undefined ? envConfigsCyberSRC.KSI : KSI;
  BDK = BDK === undefined ? envConfigsCyberSRC.BDK : BDK;
  DEVICE = DEVICE === undefined ? envConfigsCyberSRC.DEVICE_ID : DEVICE;
  const ksn = `${KSI}${DEVICE}${getIncrementedHex()}`.toUpperCase();
  const keyMode = 'pinkey'; // optional: defaults to 'datakey'
  const dukptInstance = new dukpt(BDK, ksn, keyMode);

  const options = {
    inputEncoding: 'hex',
    outputEncoding: 'hex',
    encryptionMode: '3DES',
  };
  const encPIN = dukptInstance.dukptEncrypt(pinBlock, options);
  return { encPIN, ksn };
}

let trxhexCounter = 0x00001;
let hexValue;

function getIncrementedHex() {
  if (trxhexCounter > 0xff) {
    trxhexCounter = 0x00001;
  }
  hexValue = trxhexCounter.toString(16);
  trxhexCounter++;
  return '0000'.substring(0, 5 - hexValue.length) + hexValue;
}

function decryptAES(key, data) {
  const bufferValues = Array(32);
  bufferValues.fill(0);

  const iv = forge.util.createBuffer(new Buffer.from(bufferValues).toString('binary'));
  const buffer = forge.util.binary.hex.decode(key);
  const newkey = forge.util.createBuffer(buffer);

  const decipher = forge.cipher.createDecipher('AES-CBC', newkey);
  decipher.start({ iv: iv });

  const buffdata = forge.util.binary.hex.decode(data);
  const newMsg = forge.util.createBuffer(buffdata);
  decipher.update(newMsg);

  decipher.finish();
  return decipher.output.data;
}

get_card_type_by_aid = (AID, track2Data = '') => {
  // TODO: remove this after innovation ensures that AID is always present
  if (AID === undefined) return track2Data.startsWith('4') ? CARD_TYPES.VISA : CARD_TYPES.MASTERCARD; // fallback to track2 data if AID is not present
  const aidPrefix = AID.slice(0, 10).toUpperCase();
  if (aidPrefix.startsWith('A000000003')) return CARD_TYPES.VISA;
  if (aidPrefix.startsWith('A000000004')) return CARD_TYPES.MASTERCARD;
  return track2Data.startsWith('4') ? CARD_TYPES.VISA : CARD_TYPES.MASTERCARD; // fallback to track2 data if AID is not present
};
//   if (aidPrefix.startsWith('A000000025')) return CARD_TYPES.AMEX;
//   if (aidPrefix.startsWith('A000000152')) return CARD_TYPES.DISCOVER;

function rndIntBetween(lowerBound, upperBound) {
  return Math.floor(Math.random() * (upperBound - lowerBound + 1)) + lowerBound;
}

function gen_rrn() {
  return (
    hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)] + hexchars[rndIntBetween(0, 15)]
  );
}

module.exports = {
  log_info,
  log_error,
  debug,
  encryptUsingDukpt, // TODO: be consisten with naming, also this can be a util on its own
  decryptAES,
  get_card_type_by_aid,
  gen_rrn,
};
