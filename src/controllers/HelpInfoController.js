const { helpInfoService } = require('../services/HelpInfoService');
const response = require('../utils/response');
const logger = require('../utils/logger');
const { BUSINESS_ERRORS, createError, isBusinessError } = require('../utils/validation');

/**
 * 互助信息控制器
 */
class HelpInfoController {
  async createHelpInfo(req, res, next) {
    try {
      const data = req.validatedBody;
      
      logger.logOperation('CREATE', 'HelpInfo', null, req, {
        title: data.title,
        publisher: data.publisher
      });
      
      const result = await helpInfoService.createHelpInfo(data, req);
      
      if (result.success) {
        res.locals.helpInfoId = result.data.id;
        
        return res.status(201).json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 201,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async getHelpInfoById(req, res, next) {
    try {
      const { id } = req.validatedParams;
      
      logger.logOperation('QUERY', 'HelpInfo', id, req);
      
      const result = await helpInfoService.getHelpInfoById(id, req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      if (result.code === 'NOT_FOUND' || result.code === 'HELP_INFO_NOT_FOUND') {
        return res.status(404).json({
          code: result.code,
          message: result.message,
          userMessage: result.message,
          statusCode: 404,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async getHelpInfoList(req, res, next) {
    try {
      const params = req.validatedQuery;
      
      logger.logOperation('QUERY_LIST', 'HelpInfo', null, req, {
        params: {
          page: params.page,
          pageSize: params.pageSize,
          category: params.category,
          status: params.status
        }
      });
      
      const result = await helpInfoService.getHelpInfoList(params, req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: {
            list: result.data.list,
            pagination: {
              page: result.data.page,
              pageSize: result.data.pageSize,
              total: result.data.total,
              totalPages: Math.ceil(result.data.total / result.data.pageSize) || 0
            }
          },
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async updateHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      const updateData = req.validatedBody;
      
      logger.logOperation('UPDATE', 'HelpInfo', id, req, {
        fields: Object.keys(updateData)
      });
      
      const result = await helpInfoService.updateHelpInfo(id, updateData, req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      if (result.code === 'NOT_FOUND' || result.code === 'HELP_INFO_NOT_FOUND') {
        return res.status(404).json({
          code: result.code,
          message: result.message,
          userMessage: result.message,
          statusCode: 404,
          timestamp: new Date().toISOString()
        });
      }
      
      if (result.code === 'EXPIRED') {
        return res.status(400).json({
          code: result.code,
          message: result.message,
          userMessage: result.message,
          statusCode: 400,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async deleteHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      
      logger.logOperation('DELETE', 'HelpInfo', id, req);
      
      const result = await helpInfoService.deleteHelpInfo(id, req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: null,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      if (result.code === 'NOT_FOUND' || result.code === 'HELP_INFO_NOT_FOUND') {
        return res.status(404).json({
          code: result.code,
          message: result.message,
          userMessage: result.message,
          statusCode: 404,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async takeDownHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      
      logger.logOperation('TAKE_DOWN', 'HelpInfo', id, req);
      
      const result = await helpInfoService.takeDownHelpInfo(id, req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      if (result.code === 'NOT_FOUND' || result.code === 'HELP_INFO_NOT_FOUND') {
        return res.status(404).json({
          code: result.code,
          message: result.message,
          userMessage: result.message,
          statusCode: 404,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async processExpiredContent(req, res, next) {
    try {
      logger.logOperation('PROCESS_EXPIRED', 'HelpInfo', null, req);
      
      const result = await helpInfoService.processExpiredContent(req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async extendExpiration(req, res, next) {
    try {
      const { id } = req.validatedParams;
      const { days } = req.validatedBody || req.body;
      
      if (!days || typeof days !== 'number' || days <= 0) {
        const err = createError(BUSINESS_ERRORS.INVALID_INPUT, {
          field: 'days',
          reason: '必须提供大于0的整数'
        });
        return res.status(err.statusCode).json(err.toJSON());
      }
      
      logger.logOperation('EXTEND_EXPIRATION', 'HelpInfo', id, req, { days });
      
      const result = await helpInfoService.extendExpiration(id, days, req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      if (result.code === 'NOT_FOUND' || result.code === 'HELP_INFO_NOT_FOUND') {
        return res.status(404).json({
          code: result.code,
          message: result.message,
          userMessage: result.message,
          statusCode: 404,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
  
  async getStatistics(req, res, next) {
    try {
      logger.logOperation('QUERY_STATISTICS', 'HelpInfo', null, req);
      
      const result = await helpInfoService.getStatistics(req);
      
      if (result.success) {
        return res.json({
          code: 'SUCCESS',
          message: result.message,
          data: result.data,
          statusCode: 200,
          timestamp: new Date().toISOString()
        });
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json({
        code: result.code || 'OPERATION_FAILED',
        message: result.message,
        userMessage: result.message,
        statusCode: statusCode,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (isBusinessError(error)) {
        return res.status(error.statusCode).json(error.toJSON());
      }
      next(error);
    }
  }
}

module.exports = new HelpInfoController();