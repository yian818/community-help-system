const Joi = require('joi');
const response = require('../utils/response');
const logger = require('../utils/logger');
const { contentValidator, businessValidator, BUSINESS_ERRORS } = require('../utils/validation');

/**
 * 请求参数校验中间件
 * @param {Object} schema - Joi校验规则对象
 * @param {string} location - 参数位置：'body', 'query', 'params'
 * @param {Object} options - 额外选项
 */
function validateRequest(schema, location = 'body', options = {}) {
  return (req, res, next) => {
    const data = location === 'body' ? req.body : 
                 location === 'query' ? req.query : 
                 req.params;
    
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      logger.warn(`参数校验失败: ${JSON.stringify(errors)}`, {
        context: {
          method: req.method,
          url: req.originalUrl,
          ip: req.ip
        }
      });
      
      return res.status(400).json(
        response.error('参数校验失败', 400, errors)
      );
    }
    
    if (location === 'body') {
      req.validatedBody = value;
    } else if (location === 'query') {
      req.validatedQuery = value;
    } else {
      req.validatedParams = value;
    }
    
    next();
  };
}

/**
 * 内容安全校验中间件
 * 检查并清理危险字符
 * @param {string[]} fields - 要校验的字段
 */
function validateContentSecurity(fields = ['title', 'content', 'contact', 'publisher']) {
  return (req, res, next) => {
    const data = req.validatedBody || req.body;
    
    if (!data || Object.keys(data).length === 0) {
      return next();
    }
    
    const validationResult = contentValidator.validateAndSanitize(data, fields);
    
    if (!validationResult.isValid) {
      logger.logSecurity(
        'DANGEROUS_CONTENT_DETECTED',
        '检测到潜在危险内容',
        req,
        { threats: validationResult.threats }
      );
      
      return res.status(400).json(
        response.error(
          BUSINESS_ERRORS.DANGEROUS_CONTENT.message,
          BUSINESS_ERRORS.DANGEROUS_CONTENT.statusCode,
          { threats: validationResult.threats }
        )
      );
    }
    
    if (req.validatedBody) {
      req.validatedBody = validationResult.sanitizedData;
    } else {
      req.body = validationResult.sanitizedData;
    }
    
    next();
  };
}

/**
 * 分类参数校验中间件
 */
function validateCategoryParam(req, res, next) {
  const category = req.query?.category || req.body?.category;
  
  if (category && !businessValidator.validateCategory(category)) {
    logger.warn(`无效的分类参数: ${category}`, {
      context: { method: req.method, url: req.originalUrl }
    });
    
    return res.status(400).json(
      response.error('无效的分类参数', 400)
    );
  }
  
  next();
}

/**
 * 状态参数校验中间件
 */
function validateStatusParam(req, res, next) {
  const status = req.query?.status;
  
  if (status && !businessValidator.validateStatusParam(status)) {
    logger.warn(`无效的状态参数: ${status}`, {
      context: { method: req.method, url: req.originalUrl }
    });
    
    return res.status(400).json(
      response.error('无效的状态参数', 400)
    );
  }
  
  next();
}

/**
 * 预定义的校验规则
 */
const schemas = {
  createHelpInfo: Joi.object({
    title: Joi.string()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.base': '标题必须是字符串',
        'string.min': '标题至少2个字符',
        'string.max': '标题最多100个字符',
        'any.required': '标题不能为空'
      }),
    content: Joi.string()
      .min(10)
      .max(5000)
      .required()
      .messages({
        'string.base': '内容必须是字符串',
        'string.min': '内容至少10个字符',
        'string.max': '内容最多5000个字符',
        'any.required': '内容不能为空'
      }),
    contact: Joi.string()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.base': '联系方式必须是字符串',
        'string.min': '联系方式至少2个字符',
        'string.max': '联系方式最多50个字符',
        'any.required': '联系方式不能为空'
      }),
    publisher: Joi.string()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.base': '发布者名称必须是字符串',
        'string.min': '发布者名称至少2个字符',
        'string.max': '发布者名称最多50个字符',
        'any.required': '发布者名称不能为空'
      }),
    category: Joi.string()
      .valid('生活帮助', '技能互助', '物品借用', '信息咨询', '其他')
      .default('其他')
      .messages({
        'any.only': '分类必须是以下选项之一：生活帮助、技能互助、物品借用、信息咨询、其他'
      }),
    expireDays: Joi.number()
      .integer()
      .min(1)
      .max(30)
      .default(7)
      .messages({
        'number.base': '有效天数必须是数字',
        'number.integer': '有效天数必须是整数',
        'number.min': '有效天数至少1天',
        'number.max': '有效天数最多30天'
      })
  }),
  
  updateHelpInfo: Joi.object({
    title: Joi.string()
      .min(2)
      .max(100)
      .messages({
        'string.base': '标题必须是字符串',
        'string.min': '标题至少2个字符',
        'string.max': '标题最多100个字符'
      }),
    content: Joi.string()
      .min(10)
      .max(5000)
      .messages({
        'string.base': '内容必须是字符串',
        'string.min': '内容至少10个字符',
        'string.max': '内容最多5000个字符'
      }),
    contact: Joi.string()
      .min(2)
      .max(50)
      .messages({
        'string.base': '联系方式必须是字符串',
        'string.min': '联系方式至少2个字符',
        'string.max': '联系方式最多50个字符'
      }),
    category: Joi.string()
      .valid('生活帮助', '技能互助', '物品借用', '信息咨询', '其他')
      .messages({
        'any.only': '分类必须是以下选项之一：生活帮助、技能互助、物品借用、信息咨询、其他'
      }),
    expireDays: Joi.number()
      .integer()
      .min(1)
      .max(30)
      .messages({
        'number.base': '有效天数必须是数字',
        'number.integer': '有效天数必须是整数',
        'number.min': '有效天数至少1天',
        'number.max': '有效天数最多30天'
      })
  }),
  
  queryHelpInfo: Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .messages({
        'number.base': '页码必须是数字',
        'number.integer': '页码必须是整数',
        'number.min': '页码至少为1'
      }),
    pageSize: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.base': '每页数量必须是数字',
        'number.integer': '每页数量必须是整数',
        'number.min': '每页数量至少为1',
        'number.max': '每页数量最多为100'
      }),
    category: Joi.string()
      .valid('生活帮助', '技能互助', '物品借用', '信息咨询', '其他')
      .messages({
        'any.only': '分类必须是以下选项之一：生活帮助、技能互助、物品借用、信息咨询、其他'
      }),
    status: Joi.string()
      .valid('active', 'expired', 'all')
      .default('active')
      .messages({
        'any.only': '状态必须是以下选项之一：active、expired、all'
      }),
    keyword: Joi.string()
      .max(100)
      .messages({
        'string.base': '关键词必须是字符串',
        'string.max': '关键词最多100个字符'
      }),
    publisher: Joi.string()
      .max(50)
      .messages({
        'string.base': '发布者必须是字符串',
        'string.max': '发布者最多50个字符'
      })
  }),
  
  idParam: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F_-]+$/)
      .required()
      .messages({
        'string.base': 'ID必须是字符串',
        'string.pattern.base': 'ID格式不正确',
        'any.required': 'ID不能为空'
      })
  })
};

module.exports = {
  validateRequest,
  validateContentSecurity,
  validateCategoryParam,
  validateStatusParam,
  schemas
};