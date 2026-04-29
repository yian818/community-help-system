const { duplicateChecker } = require('../utils/duplicateChecker');
const logger = require('../utils/logger');
const { BUSINESS_ERRORS } = require('../utils/validation');

/**
 * 重复内容检测中间件
 * 用于创建和更新操作时检测重复内容
 * @param {Object} options - 配置选项
 * @returns {Function} Express中间件
 */
function duplicateCheckMiddleware(options = {}) {
  return (req, res, next) => {
    const data = req.validatedBody || req.body;
    
    if (!data || (Object.keys(data).length === 0 && !data.title && !data.content)) {
      return next();
    }
    
    const checkResult = duplicateChecker.check(data, req);
    
    if (checkResult.isDuplicate) {
      const errorDef = BUSINESS_ERRORS.DUPLICATE_CONTENT;
      
      const matches = checkResult.matches.map(m => ({
        timestamp: new Date(m.timestamp).toISOString(),
        similarity: m.similarity,
        similarityDetails: m.similarityDetails
      }));
      
      logger.logSecurity(
        'DUPLICATE_CONTENT_DETECTED',
        '检测到重复内容提交',
        req,
        {
          signature: checkResult.details.signature,
          matchCount: matches.length,
          matches: matches.slice(0, 3)
        }
      );
      
      return res.status(errorDef.statusCode).json({
        code: errorDef.code,
        message: errorDef.message,
        userMessage: errorDef.userMessage,
        statusCode: errorDef.statusCode,
        details: {
          signature: checkResult.details.signature,
          matchCount: matches.length,
          threshold: checkResult.details.threshold,
          similarContent: matches.slice(0, 3).map(m => ({
            timestamp: m.timestamp,
            similarity: m.similarity
          }))
        },
        timestamp: new Date().toISOString()
      });
    }
    
    const originalEnd = res.end;
    
    res.end = function(...args) {
      if (res.statusCode < 400 && res.locals.helpInfoId) {
        duplicateChecker.record(data, res.locals.helpInfoId);
        
        logger.debug('记录内容到重复检测历史', {
          context: {
            id: res.locals.helpInfoId,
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
 * 创建用于更新操作的重复检测中间件
 * 更新时也需要检测是否与其他内容重复
 * @returns {Function} Express中间件
 */
function duplicateCheckForUpdate() {
  return (req, res, next) => {
    const data = req.validatedBody || req.body;
    
    if (!data || (Object.keys(data).length === 0 && !data.title && !data.content)) {
      return next();
    }
    
    const checkResult = duplicateChecker.check(data, req);
    
    if (checkResult.isDuplicate) {
      const currentId = req.validatedParams?.id || req.params?.id;
      
      const otherMatches = checkResult.matches.filter(m => m.data.id !== currentId);
      
      if (otherMatches.length > 0) {
        const errorDef = BUSINESS_ERRORS.DUPLICATE_CONTENT;
        
        return res.status(errorDef.statusCode).json({
          code: errorDef.code,
          message: '更新内容与其他内容重复',
          userMessage: '您更新的内容与其他已发布的内容过于相似',
          statusCode: errorDef.statusCode,
          details: {
            matchCount: otherMatches.length,
            threshold: checkResult.details.threshold
          },
          timestamp: new Date().toISOString()
        });
      }
    }
    
    next();
  };
}

/**
 * 获取重复检测统计信息的中间件
 * 用于管理接口
 * @returns {Function} Express中间件
 */
function getDuplicateCheckStats() {
  return (req, res) => {
    const stats = duplicateChecker.getStats();
    
    res.json({
      code: 'SUCCESS',
      message: '获取重复检测统计成功',
      data: stats,
      timestamp: new Date().toISOString()
    });
  };
}

/**
 * 清空重复检测历史的中间件
 * 用于管理接口（应限制访问）
 * @returns {Function} Express中间件
 */
function clearDuplicateCheckHistory() {
  return (req, res) => {
    duplicateChecker.clear();
    
    res.json({
      code: 'SUCCESS',
      message: '重复检测历史已清空',
      timestamp: new Date().toISOString()
    });
  };
}

module.exports = {
  duplicateCheckMiddleware,
  duplicateCheckForUpdate,
  getDuplicateCheckStats,
  clearDuplicateCheckHistory
};