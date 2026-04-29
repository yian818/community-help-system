const helpInfoRepository = require('../repositories/HelpInfoRepository');
const logger = require('../utils/logger');

/**
 * 互助信息服务层
 * 处理业务逻辑
 */
class HelpInfoService {
  /**
   * 创建互助信息
   * @param {Object} data - 互助信息数据
   * @returns {Object} 创建结果
   */
  async createHelpInfo(data) {
    try {
      logger.info(`创建互助信息, 标题: ${data.title}, 发布者: ${data.publisher}`);
      
      const helpInfo = helpInfoRepository.create(data);
      
      return {
        success: true,
        data: helpInfo.toJSON(),
        message: '发布成功'
      };
    } catch (error) {
      logger.error('创建互助信息失败', error);
      return {
        success: false,
        message: '发布失败，请稍后重试'
      };
    }
  }
  
  /**
   * 根据ID查询互助信息
   * @param {string} id - 互助信息ID
   * @returns {Object} 查询结果
   */
  async getHelpInfoById(id) {
    try {
      logger.info(`查询互助信息, ID: ${id}`);
      
      const helpInfo = helpInfoRepository.findById(id);
      
      if (!helpInfo) {
        return {
          success: false,
          message: '互助信息不存在',
          code: 'NOT_FOUND'
        };
      }
      
      return {
        success: true,
        data: helpInfo.toJSON(),
        message: '查询成功'
      };
    } catch (error) {
      logger.error('查询互助信息失败', error);
      return {
        success: false,
        message: '查询失败，请稍后重试'
      };
    }
  }
  
  /**
   * 分页查询互助信息
   * @param {Object} params - 查询参数
   * @returns {Object} 查询结果
   */
  async getHelpInfoList(params) {
    try {
      logger.info(`查询互助信息列表, 参数: ${JSON.stringify(params)}`);
      
      const { page, pageSize, ...filters } = params;
      
      const result = helpInfoRepository.findPaginated(
        filters,
        page,
        pageSize
      );
      
      const list = result.list.map(helpInfo => helpInfo.toJSON());
      
      return {
        success: true,
        data: {
          list,
          total: result.total,
          page,
          pageSize
        },
        message: '查询成功'
      };
    } catch (error) {
      logger.error('查询互助信息列表失败', error);
      return {
        success: false,
        message: '查询失败，请稍后重试'
      };
    }
  }
  
  /**
   * 更新互助信息
   * @param {string} id - 互助信息ID
   * @param {Object} updateData - 更新数据
   * @returns {Object} 更新结果
   */
  async updateHelpInfo(id, updateData) {
    try {
      logger.info(`更新互助信息, ID: ${id}, 更新字段: ${JSON.stringify(Object.keys(updateData))}`);
      
      // 先检查是否存在
      const existResult = await this.getHelpInfoById(id);
      if (!existResult.success) {
        return existResult;
      }
      
      // 检查是否已过期
      if (existResult.data.status === 'expired') {
        return {
          success: false,
          message: '该互助信息已过期，无法编辑',
          code: 'EXPIRED'
        };
      }
      
      const helpInfo = helpInfoRepository.update(id, updateData);
      
      if (!helpInfo) {
        return {
          success: false,
          message: '更新失败'
        };
      }
      
      return {
        success: true,
        data: helpInfo.toJSON(),
        message: '更新成功'
      };
    } catch (error) {
      logger.error('更新互助信息失败', error);
      return {
        success: false,
        message: '更新失败，请稍后重试'
      };
    }
  }
  
  /**
   * 删除互助信息
   * @param {string} id - 互助信息ID
   * @returns {Object} 删除结果
   */
  async deleteHelpInfo(id) {
    try {
      logger.info(`删除互助信息, ID: ${id}`);
      
      // 先检查是否存在
      const existResult = await this.getHelpInfoById(id);
      if (!existResult.success) {
        return existResult;
      }
      
      const deleted = helpInfoRepository.delete(id);
      
      if (!deleted) {
        return {
          success: false,
          message: '删除失败'
        };
      }
      
      return {
        success: true,
        message: '删除成功'
      };
    } catch (error) {
      logger.error('删除互助信息失败', error);
      return {
        success: false,
        message: '删除失败，请稍后重试'
      };
    }
  }
  
  /**
   * 下架互助信息
   * @param {string} id - 互助信息ID
   * @returns {Object} 下架结果
   */
  async takeDownHelpInfo(id) {
    try {
      logger.info(`下架互助信息, ID: ${id}`);
      
      // 先检查是否存在
      const existResult = await this.getHelpInfoById(id);
      if (!existResult.success) {
        return existResult;
      }
      
      // 检查是否已经下架
      if (existResult.data.status === 'expired') {
        return {
          success: true,
          message: '该互助信息已下架',
          data: existResult.data
        };
      }
      
      const helpInfo = helpInfoRepository.takeDown(id);
      
      if (!helpInfo) {
        return {
          success: false,
          message: '下架失败'
        };
      }
      
      return {
        success: true,
        data: helpInfo.toJSON(),
        message: '下架成功'
      };
    } catch (error) {
      logger.error('下架互助信息失败', error);
      return {
        success: false,
        message: '下架失败，请稍后重试'
      };
    }
  }
  
  /**
   * 批量处理过期内容
   * @returns {Object} 处理结果
   */
  async processExpiredContent() {
    try {
      logger.info('开始批量处理过期内容');
      
      const count = helpInfoRepository.processExpired();
      
      return {
        success: true,
        data: {
          processedCount: count
        },
        message: `批量处理完成，共下架 ${count} 条过期内容`
      };
    } catch (error) {
      logger.error('批量处理过期内容失败', error);
      return {
        success: false,
        message: '批量处理失败，请稍后重试'
      };
    }
  }
}

module.exports = new HelpInfoService();