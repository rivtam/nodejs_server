const express = require('express');
const cors = require('cors');

const { swagger_2_express_initialize, swagger_2_express } = require('./swagger/swagger_2_express');

swagger_2_express_initialize();
const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(swagger_2_express);

module.exports = app;
