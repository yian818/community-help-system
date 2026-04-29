const helpInfoService = require('../services/HelpInfoService');
const response = require('../utils/response');
const logger = require('../utils/logger');

/**
 * 互助信息控制器
 * 处理HTTP请求和响应
 */
class HelpInfoController {
  /**
   * 创建互助信息
   * POST /api/help-info
   */
  async createHelpInfo(req, res, next) {
    try {
      const data = req.validatedBody;
      logger.info(`接收到创建互助信息请求, 标题: ${data.title}`);
      
      const result = await helpInfoService.createHelpInfo(data);
      
      if (result.success) {
        return res.status(201).json(
          response.success(result.data, result.message, 201)
        );
      }
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * 根据ID获取互助信息
   * GET /api/help-info/:id
   */
  async getHelpInfoById(req, res, next) {
    try {
      const { id } = req.validatedParams;
      logger.info(`接收到查询互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.getHelpInfoById(id);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * 获取互助信息列表
   * GET /api/help-info
   */
  async getHelpInfoList(req, res, next) {
    try {
      const params = req.validatedQuery;
      logger.info(`接收到查询互助信息列表请求, 参数: ${JSON.stringify(params)}`);
      
      const result = await helpInfoService.getHelpInfoList(params);
      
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
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * 更新互助信息
   * PUT /api/help-info/:id
   */
  async updateHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      const updateData = req.validatedBody;
      logger.info(`接收到更新互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.updateHelpInfo(id, updateData);
      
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
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * 删除互助信息
   * DELETE /api/help-info/:id
   */
  async deleteHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      logger.info(`接收到删除互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.deleteHelpInfo(id);
      
      if (result.success) {
        return res.json(response.success(null, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * 下架互助信息
   * POST /api/help-info/:id/take-down
   */
  async takeDownHelpInfo(req, res, next) {
    try {
      const { id } = req.validatedParams;
      logger.info(`接收到下架互助信息请求, ID: ${id}`);
      
      const result = await helpInfoService.takeDownHelpInfo(id);
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      if (result.code === 'NOT_FOUND') {
        return res.status(404).json(
          response.error(result.message, 404)
        );
      }
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * 批量处理过期内容
   * POST /api/help-info/process-expired
   */
  async processExpiredContent(req, res, next) {
    try {
      logger.info('接收到批量处理过期内容请求');
      
      const result = await helpInfoService.processExpiredContent();
      
      if (result.success) {
        return res.json(response.success(result.data, result.message));
      }
      
      return res.status(500).json(
        response.error(result.message, 500)
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new HelpInfoController();