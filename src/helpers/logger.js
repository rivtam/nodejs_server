const wlogger = require('wizzit-logger');
const configs = require('../configs/app_configs');

const logInfo = wlogger.levels.INFO;
const logError = wlogger.levels.ERROR;

const log_info = (desc, meta) => wlogger.log_console(logInfo, configs.appName, desc, meta);
const log_error = (desc, meta) => wlogger.log_console(logError, configs.appName, desc, meta);
const debug = (desc, meta) => wlogger.debug(`${configs.appName} ${desc}`, meta);

module.exports = {
  log_info,
  log_error,
  debug,
};