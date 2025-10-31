const os = require('os');
const { uptime } = require('process');
const db = require('../../db');
const { log_info, log_error } = require('../../helpers/logger');

const healthResult = {
  status: 500,
  nodeUptime: uptime(),
  atlas_db: {},
  external_apis: [],
  system: {},
  timestamp: new Date(),
  docker_image: {
    name: process.env.DOCKER_IMAGE_NAME,
    version: process.env.DOCKER_IMAGE_VERSION,
    uptime: uptime,
  },
};

async function health(req, res, next) {
  log_info('GET /health called.');
  let step = 'atlas_db';

  try {
    const db_result = await db.query(db.QUERY_DB_STATUS);
    healthResult.atlas_db = db_result.rows[0];

    step = 'external_apis';

    step = 'system';
    healthResult.system = {
      avg_load: os.loadavg(),
      mem_available: os.freemem(),
      hostname: os.hostname(),
      platform: os.platform(),
      release: os.release(),
      uptime: os.uptime(),
      version: os.version(),
    };
    healthResult.status = 200;
    res.status(healthResult.status).json(healthResult);
  } catch (error) {
    log_error('Error in health check', error);
    const error_message = error.message || 'Internal server error';
    healthResult[step] = { ...error };
    res.status(healthResult.status).json({ error_message, ...healthResult });
  }
}


module.exports = {
  health,
};
