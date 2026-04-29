const { helpInfoService } = require('../services/HelpInfoService');
const response = require('../utils/response');
const logger = require('../utils/logger');
const { BUSINESS_ERRORS } = require('../utils/validation');

/**
 * 互助信息控制器
 */
class HelpInfoController {
  async createHelpInfo(req, res, next) {
    try {
      const data = req.validatedBody;
      logger.info(`接收到创建互助信息请求, 标题: ${data.title}`, {
        context: { method: 'POST', url: req.originalUrl }
      });
      
      const result = await helpInfoService.createHelpInfo(data, req);
      
      if (result.success) {
        return res.status(201).json(
          response.success(result.data, result.message, 201)
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async getHelpInfoById(req, res, next) {
    try {
      const { id } = req.validatedParams;
      logger.info(`接收到查询互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.getHelpInfoById(id, req);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async getHelpInfoList(req, res, next) {
    try {
      const params = req.validatedQuery;
      logger.info(`接收到查询互助信息列表请求`);
      
      const result = await helpInfoService.getHelpInfoList(params, req);
      
      if (result.success) {
        return res.json(
          response.paginate(
            result.data.list,
            result.data.total,
            result.data.page,
            result.data.pageSize,
            result.message
          )
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async updateHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      const updateData = req.validatedBody;
      logger.info(`接收到更新互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.updateHelpInfo(id, updateData, req);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      if (result.code === 'EXPIRED') {
        return res.status(400).json(
          response.error(result.message, 400)
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async deleteHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      logger.info(`接收到删除互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.deleteHelpInfo(id, req);
      
      if (result.success) {
        return res.json(response.success(null, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async takeDownHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      logger.info(`接收到下架互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.takeDownHelpInfo(id, req);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async processExpiredContent(req, res, next) {
    try {
      logger.info('接收到批量处理过期内容请求');
      
      const result = await helpInfoService.processExpiredContent(req);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async extendExpiration(req, res, next) {
    try {
      const { id } = req.validatedParams;
      const { days } = req.validatedBody || req.body;
      
      if (!days || typeof days !== 'number' || days <= 0) {
        return res.status(400).json(
          response.error('请提供有效的延长天数（必须大于0）', 400)
        );
      }
      
      logger.info(`接收到延长过期时间请求, ID: ${id}, 天数: ${days}`);
      
      const result = await helpInfoService.extendExpiration(id, days, req);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
  
  async getStatistics(req, res, next) {
    try {
      logger.info('接收到获取统计信息请求');
      
      const result = await helpInfoService.getStatistics(req);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      const statusCode = result.statusCode || 500;
      return res.status(statusCode).json(
        response.error(result.message, statusCode)
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new HelpInfoController();