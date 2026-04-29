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
 * 格式规范：
 * - 4xx: 客户端错误
 * - 5xx: 服务端错误
 */
const BUSINESS_ERRORS = {
  NOT_FOUND: {
    code: 'NOT_FOUND',
    message: '资源不存在',
    statusCode: 404,
    userMessage: '您访问的资源不存在，请检查是否正确'
  },
  HELP_INFO_NOT_FOUND: {
    code: 'HELP_INFO_NOT_FOUND',
    message: '互助信息不存在',
    statusCode: 404,
    userMessage: '该互助信息不存在或已被删除'
  },
  EXPIRED: {
    code: 'EXPIRED',
    message: '资源已过期',
    statusCode: 400,
    userMessage: '该互助信息已过期，无法编辑'
  },
  INVALID_INPUT: {
    code: 'INVALID_INPUT',
    message: '输入参数无效',
    statusCode: 400,
    userMessage: '请检查您的输入是否正确'
  },
  INVALID_TITLE: {
    code: 'INVALID_TITLE',
    message: '标题格式无效',
    statusCode: 400,
    userMessage: '标题长度应在2-100个字符之间'
  },
  INVALID_CONTENT: {
    code: 'INVALID_CONTENT',
    message: '内容格式无效',
    statusCode: 400,
    userMessage: '内容长度应在10-5000个字符之间'
  },
  INVALID_CONTACT: {
    code: 'INVALID_CONTACT',
    message: '联系方式格式无效',
    statusCode: 400,
    userMessage: '请提供有效的联系方式'
  },
  INVALID_CATEGORY: {
    code: 'INVALID_CATEGORY',
    message: '分类无效',
    statusCode: 400,
    userMessage: '请选择有效的分类'
  },
  DANGEROUS_CONTENT: {
    code: 'DANGEROUS_CONTENT',
    message: '内容包含危险字符或恶意代码',
    statusCode: 400,
    userMessage: '内容包含不安全字符，请检查后重新提交'
  },
  RATE_LIMIT_EXCEEDED: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: '请求频率超限',
    statusCode: 429,
    userMessage: '您的操作过于频繁，请稍后再试'
  },
  CREATE_RATE_LIMIT: {
    code: 'CREATE_RATE_LIMIT',
    message: '发布频率超限',
    statusCode: 429,
    userMessage: '发布过于频繁，请稍后再试（每分钟最多5条）'
  },
  UPDATE_RATE_LIMIT: {
    code: 'UPDATE_RATE_LIMIT',
    message: '更新频率超限',
    statusCode: 429,
    userMessage: '操作过于频繁，请稍后再试'
  },
  DUPLICATE_CONTENT: {
    code: 'DUPLICATE_CONTENT',
    message: '检测到重复内容',
    statusCode: 409,
    userMessage: '您发布的内容与近期发布的内容过于相似，请修改后重试'
  },
  CONTENT_TOO_SHORT: {
    code: 'CONTENT_TOO_SHORT',
    message: '内容过短',
    statusCode: 400,
    userMessage: '请提供更详细的内容描述'
  },
  CONTENT_TOO_LONG: {
    code: 'CONTENT_TOO_LONG',
    message: '内容过长',
    statusCode: 400,
    userMessage: '内容超出最大长度限制，请精简后再试'
  },
  UNAUTHORIZED: {
    code: 'UNAUTHORIZED',
    message: '未授权访问',
    statusCode: 401,
    userMessage: '请先登录后再操作'
  },
  FORBIDDEN: {
    code: 'FORBIDDEN',
    message: '禁止访问',
    statusCode: 403,
    userMessage: '您没有权限执行此操作'
  },
  CONFLICT: {
    code: 'CONFLICT',
    message: '资源冲突',
    statusCode: 409,
    userMessage: '操作冲突，请刷新后重试'
  },
  TOO_MANY_REQUESTS: {
    code: 'TOO_MANY_REQUESTS',
    message: '请求过多',
    statusCode: 429,
    userMessage: '服务器繁忙，请稍后再试'
  },
  SERVICE_UNAVAILABLE: {
    code: 'SERVICE_UNAVAILABLE',
    message: '服务不可用',
    statusCode: 503,
    userMessage: '服务暂时不可用，请稍后再试'
  },
  TIMEOUT: {
    code: 'TIMEOUT',
    message: '请求超时',
    statusCode: 504,
    userMessage: '请求超时，请稍后再试'
  },
  OPERATION_FAILED: {
    code: 'OPERATION_FAILED',
    message: '操作失败',
    statusCode: 500,
    userMessage: '操作失败，请稍后重试'
  },
  DATABASE_ERROR: {
    code: 'DATABASE_ERROR',
    message: '数据库错误',
    statusCode: 500,
    userMessage: '数据操作失败，请稍后重试'
  },
  VALIDATION_ERROR: {
    code: 'VALIDATION_ERROR',
    message: '数据校验失败',
    statusCode: 400,
    userMessage: '请检查您的输入是否正确'
  },
  INVALID_ID: {
    code: 'INVALID_ID',
    message: 'ID格式无效',
    statusCode: 400,
    userMessage: '无效的资源ID格式'
  }
};

/**
 * 自定义业务错误类
 */
class BusinessError extends Error {
  constructor(errorDef, details = null) {
    super(errorDef.message);
    this.name = 'BusinessError';
    this.code = errorDef.code;
    this.statusCode = errorDef.statusCode;
    this.userMessage = errorDef.userMessage;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
  
  toJSON() {
    return {
      code: this.code,
      message: this.message,
      userMessage: this.userMessage,
      statusCode: this.statusCode,
      details: this.details,
      timestamp: this.timestamp
    };
  }
}

/**
 * 创建业务错误的便捷方法
 * @param {Object} errorDef - 错误定义
 * @param {Object} details - 详细信息
 * @returns {BusinessError} 业务错误对象
 */
function createError(errorDef, details = null) {
  return new BusinessError(errorDef, details);
}

/**
 * 检查是否为业务错误
 * @param {Error} error - 错误对象
 * @returns {boolean} 是否为业务错误
 */
function isBusinessError(error) {
  return error instanceof BusinessError || error.name === 'BusinessError';
}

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
  BusinessError,
  contentValidator,
  businessValidator,
  BUSINESS_ERRORS,
  SPECIAL_CHAR_PATTERNS,
  createError,
  isBusinessError
};