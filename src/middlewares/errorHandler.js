const response = require('../utils/response');
const logger = require('../utils/logger');

/**
 * 全局错误处理中间件
 */
function errorHandler(err, req, res, next) {
  logger.error(`请求处理错误: ${err.message}`, err);
  
  // 默认错误信息
  let statusCode = 500;
  let message = '服务器内部错误';
  let errors = null;
  
  // 根据错误类型设置不同的响应
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = '数据校验失败';
    errors = err.details || err.message;
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = '未授权访问';
  } else if (err.name === 'ForbiddenError') {
    statusCode = 403;
    message = '禁止访问';
  } else if (err.name === 'NotFoundError') {
    statusCode = 404;
    message = err.message || '资源不存在';
  } else if (err.name === 'ConflictError') {
    statusCode = 409;
    message = err.message || '资源冲突';
  } else if (err.statusCode || err.status) {
    statusCode = err.statusCode || err.status;
    message = err.message || message;
  } else if (process.env.NODE_ENV === 'development') {
    // 开发环境显示详细错误信息
    message = err.message;
    errors = {
      stack: err.stack,
      name: err.name
    };
  }
  
  res.status(statusCode).json(response.error(message, statusCode, errors));
}

/**
 * 404处理中间件
 */
function notFoundHandler(req, res) {
  logger.warn(`未找到路由: ${req.method} ${req.originalUrl}`);
  
  res.status(404).json(
    response.error(`请求的资源不存在: ${req.method} ${req.originalUrl}`, 404)
  );
}

module.exports = {
  errorHandler,
  notFoundHandler
};