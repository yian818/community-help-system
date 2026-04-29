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
  },
  rateLimit: {
    create: {
      windowMs: 60000,
      maxRequests: 5,
      message: '发布过于频繁，请稍后再试'
    },
    update: {
      windowMs: 60000,
      maxRequests: 10,
      message: '操作过于频繁，请稍后再试'
    },
    global: {
      windowMs: 60000,
      maxRequests: 100,
      message: '请求过于频繁，请稍后再试'
    }
  },
  duplicateCheck: {
    windowMs: 300000,
    similarityThreshold: 0.9,
    checkFields: ['title', 'content', 'publisher']
  },
  cache: {
    enabled: true,
    ttl: 60000,
    maxItems: 100
  }
};