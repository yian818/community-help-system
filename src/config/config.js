require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV || 'development',
  log: {
    level: process.env.LOG_LEVEL || 'info'
  },
  helpInfo: {
    defaultExpireDays: 7,
    maxContentLength: 5000,
    maxTitleLength: 100
  }
};