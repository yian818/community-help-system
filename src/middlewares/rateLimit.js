const { rateLimitManager } = require('../utils/rateLimiter');
const logger = require('../utils/logger');
const { BUSINESS_ERRORS } = require('../utils/validation');

/**
 * 创建限流中间件
 * @param {string} type - 限流类型：'create' | 'update' | 'global'
 * @returns {Function} Express中间件
 */
function createRateLimitMiddleware(type = 'global') {
  return (req, res, next) => {
    let checkResult;
    
    switch (type) {
      case 'create':
        checkResult = rateLimitManager.checkCreate(req);
        break;
      case 'update':
        checkResult = rateLimitManager.checkUpdate(req);
        break;
      default:
        checkResult = rateLimitManager.checkGlobal(req);
    }
    
    if (!checkResult.allowed) {
      const errorDef = type === 'create' 
        ? BUSINESS_ERRORS.CREATE_RATE_LIMIT 
        : type === 'update' 
          ? BUSINESS_ERRORS.UPDATE_RATE_LIMIT 
          : BUSINESS_ERRORS.RATE_LIMIT_EXCEEDED;
      
      res.setHeader('X-RateLimit-Limit', checkResult.resetTime ? '0' : '1');
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', Math.ceil((checkResult.resetTime - Date.now()) / 1000));
      
      return res.status(errorDef.statusCode).json({
        code: errorDef.code,
        message: errorDef.message,
        userMessage: errorDef.userMessage,
        statusCode: errorDef.statusCode,
        details: {
          resetTime: new Date(checkResult.resetTime).toISOString(),
          retryAfter: Math.ceil((checkResult.resetTime - Date.now()) / 1000)
        },
        timestamp: new Date().toISOString()
      });
    }
    
    res.locals.rateLimit = {
      type,
      remaining: checkResult.remaining,
      resetTime: checkResult.resetTime
    };
    
    next();
  };
}

/**
 * 记录请求计数的中间件
 * 应该在请求处理成功后调用
 * @param {string} type - 限流类型
 * @returns {Function} Express中间件
 */
function incrementRateLimit(type = 'global') {
  return (req, res, next) => {
    const originalEnd = res.end;
    
    res.end = function(...args) {
      if (res.statusCode < 400) {
        switch (type) {
          case 'create':
            rateLimitManager.incrementCreate(req);
            break;
          case 'update':
            rateLimitManager.incrementUpdate(req);
            break;
          default:
            rateLimitManager.incrementGlobal(req);
        }
        
        logger.debug(`记录限流计数: ${type}`, {
          context: {
            type,
            url: req.originalUrl,
            method: req.method
          }
        });
      }
      
      originalEnd.apply(this, args);
    };
    
    next();
  };
}

/**
 * 创建操作限流中间件组合
 * 检查限流并在成功后记录计数
 * @param {string} type - 限流类型
 * @returns {Function[]} 中间件数组
 */
function rateLimitWithIncrement(type) {
  return [
    createRateLimitMiddleware(type),
    incrementRateLimit(type)
  ];
}

/**
 * 创建操作的限流中间件
 */
const createRateLimit = rateLimitWithIncrement('create');
const updateRateLimit = rateLimitWithIncrement('update');
const globalRateLimit = rateLimitWithIncrement('global');

module.exports = {
  createRateLimitMiddleware,
  incrementRateLimit,
  rateLimitWithIncrement,
  createRateLimit,
  updateRateLimit,
  globalRateLimit
};