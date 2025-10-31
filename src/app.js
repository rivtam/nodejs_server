require('./db').init_db(); // Initialize the database connection
const app = require('./api'); // Import the Express app
const configs = require('./configs/app_configs');
const { log_info } = require('./helpers/logger');

// Create a listener for the Express app
// This will start the server and listen for incoming requests
// The reason we separate this from the app.js file is to keep the server configuration and initialization clean and modular.
// Allowing us to have a single entry point for the server, making it easier to manage and test without starting the entire application.

app.listen(configs.port, () => {
  log_info('Initializing Listener', { api: `${configs.hostUrl}` });
});
