const atlas_db = {
  host: process.env.ATLAS_DB_HOST,
  user: process.env.ATLAS_DB_USER,
  password: process.env.ATLAS_DB_PASSWORD,
  database: process.env.ATLAS_DB_NAME,
  port: process.env.ATLAS_DB_PORT,
};

const port = process.env.DOCKER_IMAGE_PORT || 12026;
module.exports = {
  atlas_db,
  port,
  hostUrl: `http://localhost:${port}`,
  appName: process.env.DOCKER_IMAGE_NAME || 'Atlas-CS',
};



