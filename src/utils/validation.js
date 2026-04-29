const { HELP_INFO_STATUS } = require('../models/HelpInfo');

/**
 * 特殊字符过滤和验证工具
 */
const SPECIAL_CHAR_PATTERNS = {
  DANGEROUS_HTML: /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  DANGEROUS_TAGS: /<\/?(script|iframe|form|input|button|select|textarea|style|link|meta|object|embed|applet)[^>]*>/gi,
  DANGEROUS_EVENTS: /\bon\w+\s*=/gi,
  DANGEROUS_PROTOCOLS: /\b(javascript|vbscript|data):/gi,
  SQL_INJECTION: /(\b(ALTER|CREATE|DELETE|DROP|EXEC(UTE)?|INSERT( +INTO)?|MERGE|SELECT|UPDATE|UNION( +ALL)?)\b|[\'\";\\])/gi,
  CONTROL_CHARS: /[\x00-\x1F\x7F]/g,
  EXCESSIVE_WHITESPACE: /\s{2,}/g
};

/**
 * 业务错误码
 */
const BUSINESS_ERRORS = {
  NOT_FOUND: {
    code: 'NOT_FOUND',
    message: '互助信息不存在',
    statusCode: 404
  },
  EXPIRED: {
    code: 'EXPIRED',
    message: '该互助信息已过期，无法编辑',
    statusCode: 400
  },
  INVALID_INPUT: {
    code: 'INVALID_INPUT',
    message: '输入参数无效',
    statusCode: 400
  },
  DANGEROUS_CONTENT: {
    code: 'DANGEROUS_CONTENT',
    message: '内容包含危险字符或恶意代码',
    statusCode: 400
  },
  OPERATION_FAILED: {
    code: 'OPERATION_FAILED',
    message: '操作失败，请稍后重试',
    statusCode: 500
  }
};

/**
 * 输入内容安全验证器
 */
class ContentValidator {
  /**
   * 检查是否包含危险内容
   * @param {string} content - 要检查的内容
   * @returns {Object} { isValid: boolean, threats: string[] }
   */
  checkDangerousContent(content) {
    if (!content || typeof content !== 'string') {
      return { isValid: true, threats: [] };
    }
    
    const threats = [];
    
    if (SPECIAL_CHAR_PATTERNS.DANGEROUS_HTML.test(content)) {
      threats.push('包含危险的script标签');
    }
    
    if (SPECIAL_CHAR_PATTERNS.DANGEROUS_TAGS.test(content)) {
      threats.push('包含危险的HTML标签');
    }
    
    if (SPECIAL_CHAR_PATTERNS.DANGEROUS_EVENTS.test(content)) {
      threats.push('包含危险的事件处理器');
    }
    
    if (SPECIAL_CHAR_PATTERNS.DANGEROUS_PROTOCOLS.test(content)) {
      threats.push('包含危险的协议');
    }
    
    if (SPECIAL_CHAR_PATTERNS.SQL_INJECTION.test(content)) {
      threats.push('包含可能的SQL注入字符');
    }
    
    return {
      isValid: threats.length === 0,
      threats
    };
  }
  
  /**
   * 清理和净化内容
   * @param {string} content - 要清理的内容
   * @returns {string} 清理后的内容
   */
  sanitizeContent(content) {
    if (!content || typeof content !== 'string') {
      return content;
    }
    
    let sanitized = content;
    
    sanitized = sanitized.replace(SPECIAL_CHAR_PATTERNS.DANGEROUS_HTML, '');
    sanitized = sanitized.replace(SPECIAL_CHAR_PATTERNS.DANGEROUS_TAGS, '');
    sanitized = sanitized.replace(SPECIAL_CHAR_PATTERNS.DANGEROUS_EVENTS, '');
    sanitized = sanitized.replace(SPECIAL_CHAR_PATTERNS.DANGEROUS_PROTOCOLS, '');
    sanitized = sanitized.replace(SPECIAL_CHAR_PATTERNS.CONTROL_CHARS, '');
    sanitized = sanitized.replace(SPECIAL_CHAR_PATTERNS.EXCESSIVE_WHITESPACE, ' ');
    
    return sanitized.trim();
  }
  
  /**
   * 验证并清理所有字符串字段
   * @param {Object} data - 要验证的数据对象
   * @param {string[]} fields - 要验证的字段名
   * @returns {Object} { isValid: boolean, threats: Object, sanitizedData: Object }
   */
  validateAndSanitize(data, fields = ['title', 'content', 'contact', 'publisher']) {
    const threats = {};
    const sanitizedData = { ...data };
    let isValid = true;
    
    fields.forEach(field => {
      if (data[field] !== undefined && typeof data[field] === 'string') {
        const checkResult = this.checkDangerousContent(data[field]);
        
        if (!checkResult.isValid) {
          threats[field] = checkResult.threats;
          isValid = false;
        }
        
        sanitizedData[field] = this.sanitizeContent(data[field]);
      }
    });
    
    return {
      isValid,
      threats,
      sanitizedData
    };
  }
}

/**
 * 业务规则验证器
 */
class BusinessValidator {
  /**
   * 验证互助信息是否可以编辑
   * @param {Object} helpInfo - 互助信息对象
   * @returns {Object} { isValid: boolean, error: Object|null }
   */
  validateCanEdit(helpInfo) {
    if (!helpInfo) {
      return {
        isValid: false,
        error: BUSINESS_ERRORS.NOT_FOUND
      };
    }
    
    helpInfo.ensureStatusSync();
    
    if (helpInfo.status === HELP_INFO_STATUS.EXPIRED) {
      return {
        isValid: false,
        error: BUSINESS_ERRORS.EXPIRED
      };
    }
    
    return {
      isValid: true,
      error: null
    };
  }
  
  /**
   * 验证互助信息是否存在
   * @param {Object} helpInfo - 互助信息对象
   * @returns {Object} { isValid: boolean, error: Object|null }
   */
  validateExists(helpInfo) {
    if (!helpInfo) {
      return {
        isValid: false,
        error: BUSINESS_ERRORS.NOT_FOUND
      };
    }
    
    return {
      isValid: true,
      error: null
    };
  }
  
  /**
   * 验证分类是否有效
   * @param {string} category - 分类
   * @returns {boolean} 是否有效
   */
  validateCategory(category) {
    const validCategories = ['生活帮助', '技能互助', '物品借用', '信息咨询', '其他'];
    return !category || validCategories.includes(category);
  }
  
  /**
   * 验证状态参数
   * @param {string} status - 状态
   * @returns {boolean} 是否有效
   */
  validateStatusParam(status) {
    const validStatuses = ['active', 'expired', 'all'];
    return !status || validStatuses.includes(status);
  }
}

/**
 * 操作上下文构建器
 * 用于收集请求环境信息和用户标识
 */
class OperationContext {
  constructor(req = null) {
    this.timestamp = new Date().toISOString();
    this.requestId = this._generateRequestId();
    this.userInfo = {};
    this.requestInfo = {};
    this.environmentInfo = {};
    
    if (req) {
      this.fromRequest(req);
    }
  }
  
  _generateRequestId() {
    return 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  /**
   * 从Express请求对象构建上下文
   * @param {Object} req - Express请求对象
   */
  fromRequest(req) {
    this.userInfo = {
      ip: this._getClientIp(req),
      userAgent: req.get('User-Agent') || 'unknown',
      userId: req.headers['x-user-id'] || null,
      sessionId: req.headers['x-session-id'] || null
    };
    
    this.requestInfo = {
      method: req.method,
      url: req.originalUrl || req.url,
      path: req.path,
      query: { ...req.query },
      headers: this._filterHeaders(req.headers),
      referer: req.get('Referer') || null
    };
    
    this.environmentInfo = {
      nodeEnv: process.env.NODE_ENV || 'development',
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version
    };
  }
  
  _getClientIp(req) {
    const forwardedFor = req.headers['x-forwarded-for'];
    if (forwardedFor) {
      return forwardedFor.split(',')[0].trim();
    }
    
    const realIp = req.headers['x-real-ip'];
    if (realIp) {
      return realIp;
    }
    
    return req.ip || req.connection?.remoteAddress || 'unknown';
  }
  
  _filterHeaders(headers) {
    const sensitiveHeaders = ['authorization', 'cookie', 'set-cookie', 'proxy-authorization'];
    const filtered = {};
    
    Object.keys(headers).forEach(key => {
      if (!sensitiveHeaders.includes(key.toLowerCase())) {
        filtered[key] = headers[key];
      }
    });
    
    return filtered;
  }
  
  /**
   * 转换为日志对象
   * @returns {Object} 适合日志记录的对象
   */
  toLogObject() {
    return {
      requestId: this.requestId,
      timestamp: this.timestamp,
      user: {
        ip: this.userInfo.ip,
        userAgent: this.userInfo.userAgent,
        userId: this.userInfo.userId
      },
      request: {
        method: this.requestInfo.method,
        url: this.requestInfo.url,
        path: this.requestInfo.path
      },
      environment: {
        nodeEnv: this.environmentInfo.nodeEnv
      }
    };
  }
  
  /**
   * 设置额外的用户信息
   * @param {Object} info - 用户信息
   */
  setUserInfo(info) {
    this.userInfo = { ...this.userInfo, ...info };
  }
  
  /**
   * 设置操作类型
   * @param {string} operation - 操作类型
   */
  setOperation(operation) {
    this.operation = operation;
  }
  
  /**
   * 设置目标资源
   * @param {string} resourceType - 资源类型
   * @param {string} resourceId - 资源ID
   */
  setResource(resourceType, resourceId) {
    this.resource = {
      type: resourceType,
      id: resourceId
    };
  }
}

const contentValidator = new ContentValidator();
const businessValidator = new BusinessValidator();

module.exports = {
  ContentValidator,
  BusinessValidator,
  OperationContext,
  contentValidator,
  businessValidator,
  BUSINESS_ERRORS,
  SPECIAL_CHAR_PATTERNS
};