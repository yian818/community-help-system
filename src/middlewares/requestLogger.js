const logger = require('../utils/logger');

/**
 * 请求日志中间件
 * 记录所有HTTP请求的详细信息
 */
function requestLogger(req, res, next) {
  const startTime = Date.now();
  
  // 在响应结束时记录日志
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logger.logRequest(req, res, responseTime);
  });
  
  next();
}

module.exports = requestLogger;