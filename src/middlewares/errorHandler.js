const response = require('../utils/response');
const logger = require('../utils/logger');
const { isBusinessError, BUSINESS_ERRORS } = require('../utils/validation');

/**
 * 全局错误处理中间件
 */
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let errorCode = 'INTERNAL_ERROR';
  let message = '服务器内部错误';
  let userMessage = '服务器繁忙，请稍后再试';
  let details = null;
  let isExpected = false;
  
  if (isBusinessError(err)) {
    statusCode = err.statusCode || 400;
    errorCode = err.code;
    message = err.message;
    userMessage = err.userMessage || message;
    details = err.details;
    isExpected = true;
    
    logger.warn(`业务错误: ${errorCode} - ${message}`, {
      context: {
        errorCode,
        statusCode,
        message,
        url: req.originalUrl,
        method: req.method
      }
    });
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    errorCode = BUSINESS_ERRORS.VALIDATION_ERROR.code;
    message = '数据校验失败';
    userMessage = BUSINESS_ERRORS.VALIDATION_ERROR.userMessage;
    details = err.details || err.message;
    isExpected = true;
    
    logger.warn(`参数校验错误: ${err.message}`, {
      context: {
        errorCode,
        url: req.originalUrl,
        method: req.method
      }
    });
  } else if (err.name === 'SyntaxError' && err.status === 400) {
    statusCode = 400;
    errorCode = 'INVALID_JSON';
    message = '请求体JSON格式错误';
    userMessage = '请求格式错误，请检查输入';
    isExpected = true;
    
    logger.warn(`JSON解析错误: ${err.message}`, {
      context: { url: req.originalUrl, method: req.method }
    });
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    errorCode = 'PAYLOAD_TOO_LARGE';
    message = '请求体过大';
    userMessage = '请求内容超出大小限制';
    isExpected = true;
    
    logger.warn(`请求体过大: ${err.message}`, {
      context: { url: req.originalUrl, method: req.method }
    });
  } else if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
    statusCode = 504;
    errorCode = 'TIMEOUT';
    message = '请求超时';
    userMessage = BUSINESS_ERRORS.TIMEOUT.userMessage;
    isExpected = true;
  } else if (err.statusCode || err.status) {
    statusCode = err.statusCode || err.status;
    message = err.message || message;
    errorCode = err.code || 'HTTP_ERROR';
    userMessage = err.userMessage || message;
    
    if (statusCode >= 400 && statusCode < 500) {
      isExpected = true;
      logger.warn(`HTTP错误 ${statusCode}: ${message}`, {
        context: { url: req.originalUrl, method: req.method }
      });
    }
  }
  
  if (!isExpected) {
    logger.logError('未预期的错误', err, req, {
      errorName: err.name,
      errorCode: err.code
    });
  }
  
  if (process.env.NODE_ENV === 'development' && !isExpected) {
    details = {
      stack: err.stack,
      name: err.name,
      code: err.code
    };
  }
  
  res.status(statusCode).json({
    code: errorCode,
    message: message,
    userMessage: userMessage,
    statusCode: statusCode,
    details: details,
    timestamp: new Date().toISOString()
  });
}

/**
 * 404处理中间件
 */
function notFoundHandler(req, res) {
  logger.warn(`未找到路由: ${req.method} ${req.originalUrl}`, {
    context: {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip
    }
  });
  
  res.status(404).json({
    code: 'NOT_FOUND',
    message: `请求的资源不存在: ${req.method} ${req.originalUrl}`,
    userMessage: '您访问的页面不存在',
    statusCode: 404,
    timestamp: new Date().toISOString()
  });
}

/**
 * 异步错误包装器
 * 用于捕获async路由处理器中的未处理Promise拒绝
 * @param {Function} handler - 路由处理器函数
 * @returns {Function} 包装后的函数
 */
function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

/**
 * 创建自定义错误
 * @param {string} message - 错误消息
 * @param {number} statusCode - HTTP状态码
 * @param {string} code - 错误码
 * @returns {Error} 错误对象
 */
function createHttpError(message, statusCode = 500, code = 'UNKNOWN_ERROR') {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  createHttpError
};