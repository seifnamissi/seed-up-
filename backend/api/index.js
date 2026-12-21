require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { app } = require('../src/app');

module.exports = app;
