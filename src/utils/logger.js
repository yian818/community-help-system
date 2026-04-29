const winston = require('winston');
const config = require('../config/config');
const { OperationContext } = require('../utils/validation');

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, context, stack }) => {
    let logMessage = `${timestamp} [${level}]: ${message}`;
    
    if (context) {
      if (context.requestId) {
        logMessage += ` [requestId: ${context.requestId}]`;
      }
      if (context.user?.ip) {
        logMessage += ` [ip: ${context.user.ip}]`;
      }
      if (context.user?.userId) {
        logMessage += ` [userId: ${context.user.userId}]`;
      }
      if (context.resource) {
        logMessage += ` [${context.resource.type}: ${context.resource.id}]`;
      }
      if (context.operation) {
        logMessage += ` [operation: ${context.operation}]`;
      }
    }
    
    if (stack) {
      logMessage += `\n${stack}`;
    }
    
    return logMessage;
  })
);

const logger = winston.createLogger({
  level: config.log.level,
  format: logFormat,
  defaultMeta: { service: 'community-help-service' },
  transports: [
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 10485760,
      maxFiles: 5
    })
  ]
});

if (config.env !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

/**
 * 创建带上下文的日志记录器
 * @param {Object|OperationContext} context - 操作上下文
 * @returns {Object} 带上下文的日志方法
 */
logger.withContext = function(context) {
  const logContext = context instanceof OperationContext 
    ? context.toLogObject() 
    : context;
  
  return {
    info: (message, meta = {}) => {
      logger.info(message, { ...meta, context: logContext });
    },
    warn: (message, meta = {}) => {
      logger.warn(message, { ...meta, context: logContext });
    },
    error: (message, meta = {}) => {
      logger.error(message, { ...meta, context: logContext });
    },
    debug: (message, meta = {}) => {
      logger.debug(message, { ...meta, context: logContext });
    },
    verbose: (message, meta = {}) => {
      logger.verbose(message, { ...meta, context: logContext });
    }
  };
};

/**
 * 记录请求日志（带完整上下文）
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {number} responseTime - 响应时间（毫秒）
 */
logger.logRequest = function(req, res, responseTime) {
  const context = new OperationContext(req);
  
  const logData = {
    method: req.method,
    url: req.originalUrl || req.url,
    statusCode: res.statusCode,
    responseTime: `${responseTime}ms`,
    ...context.toLogObject()
  };
  
  if (res.statusCode >= 400) {
    logger.warn(`HTTP ${req.method} ${req.originalUrl || req.url}`, logData);
  } else {
    logger.info(`HTTP ${req.method} ${req.originalUrl || req.url}`, logData);
  }
};

/**
 * 记录操作日志
 * @param {string} operation - 操作类型
 * @param {string} resourceType - 资源类型
 * @param {string} resourceId - 资源ID
 * @param {Object} req - Express请求对象（可选）
 * @param {Object} extra - 额外信息（可选）
 */
logger.logOperation = function(operation, resourceType, resourceId, req = null, extra = {}) {
  const context = new OperationContext(req);
  context.setOperation(operation);
  context.setResource(resourceType, resourceId);
  
  const logContext = context.toLogObject();
  
  logger.info(`${operation} ${resourceType}: ${resourceId}`, {
    ...extra,
    context: logContext
  });
};

/**
 * 记录错误日志（带上下文）
 * @param {string} message - 错误消息
 * @param {Error} error - 错误对象
 * @param {Object} req - Express请求对象（可选）
 * @param {Object} extra - 额外信息（可选）
 */
logger.logError = function(message, error, req = null, extra = {}) {
  const context = new OperationContext(req);
  const logContext = context.toLogObject();
  
  logger.error(message, {
    error: {
      name: error?.name,
      message: error?.message,
      stack: error?.stack
    },
    ...extra,
    context: logContext
  });
};

/**
 * 记录安全事件
 * @param {string} eventType - 事件类型
 * @param {string} description - 描述
 * @param {Object} req - Express请求对象
 * @param {Object} details - 详细信息
 */
logger.logSecurity = function(eventType, description, req = null, details = {}) {
  const context = new OperationContext(req);
  const logContext = context.toLogObject();
  
  logger.warn(`[SECURITY] ${eventType}: ${description}`, {
    security: {
      eventType,
      description,
      details
    },
    context: logContext
  });
};

module.exports = logger;