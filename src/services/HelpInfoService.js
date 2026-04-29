const helpInfoRepository = require('../repositories/HelpInfoRepository');
const logger = require('../utils/logger');
const { businessValidator, BUSINESS_ERRORS } = require('../utils/validation');
const { HELP_INFO_STATUS } = require('../models/HelpInfo');

/**
 * 互助信息查询服务
 */
class HelpInfoQueryService {
  constructor(repository) {
    this.repository = repository;
  }
  
  async getById(id, req = null) {
    logger.logOperation('QUERY', 'HelpInfo', id, req);
    
    const helpInfo = this.repository.findById(id);
    
    const validation = businessValidator.validateExists(helpInfo);
    if (!validation.isValid) {
      logger.warn(`查询互助信息失败: ${id} 不存在`, {
        context: { method: 'GET', resourceId: id }
      });
      return {
        success: false,
        ...validation.error
      };
    }
    
    return {
      success: true,
      data: helpInfo.toJSON(),
      message: '查询成功'
    };
  }
  
  async getList(params, req = null) {
    logger.logOperation('QUERY_LIST', 'HelpInfo', null, req, { params });
    
    const { page, pageSize, ...filters } = params;
    
    const result = this.repository.findPaginated(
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
  }
  
  async getStatistics(req = null) {
    logger.logOperation('QUERY_STATISTICS', 'HelpInfo', null, req);
    
    const total = this.repository.count();
    const activeCount = this.repository.count({ status: 'active' });
    const expiredCount = this.repository.count({ status: 'expired' });
    
    const categories = ['生活帮助', '技能互助', '物品借用', '信息咨询', '其他'];
    const categoryStats = {};
    
    categories.forEach(category => {
      categoryStats[category] = this.repository.count({ category });
    });
    
    return {
      success: true,
      data: {
        total,
        activeCount,
        expiredCount,
        categoryStats
      },
      message: '统计查询成功'
    };
  }
}

/**
 * 互助信息命令服务（创建、更新、删除）
 */
class HelpInfoCommandService {
  constructor(repository) {
    this.repository = repository;
  }
  
  async create(data, req = null) {
    logger.logOperation('CREATE', 'HelpInfo', null, req, { title: data.title });
    
    try {
      const helpInfo = this.repository.create(data);
      
      logger.info(`创建互助信息成功: ${helpInfo.id}`, {
        context: { resourceId: helpInfo.id, title: data.title }
      });
      
      return {
        success: true,
        data: helpInfo.toJSON(),
        message: '发布成功'
      };
    } catch (error) {
      logger.logError('创建互助信息失败', error, req);
      
      return {
        success: false,
        message: '发布失败，请稍后重试',
        code: BUSINESS_ERRORS.OPERATION_FAILED.code
      };
    }
  }
  
  async update(id, updateData, req = null) {
    logger.logOperation('UPDATE', 'HelpInfo', id, req, { fields: Object.keys(updateData) });
    
    const helpInfo = this.repository.findById(id);
    
    const existValidation = businessValidator.validateExists(helpInfo);
    if (!existValidation.isValid) {
      logger.warn(`更新互助信息失败: ${id} 不存在`, {
        context: { resourceId: id }
      });
      return {
        success: false,
        ...existValidation.error
      };
    }
    
    const editValidation = businessValidator.validateCanEdit(helpInfo);
    if (!editValidation.isValid) {
      logger.warn(`更新互助信息失败: ${id} 无法编辑，当前状态: ${helpInfo.status}`, {
        context: { resourceId: id, status: helpInfo.status }
      });
      return {
        success: false,
        ...editValidation.error
      };
    }
    
    const updatedHelpInfo = this.repository.update(id, updateData);
    
    if (!updatedHelpInfo) {
      logger.error(`更新互助信息失败: ${id}`, {
        context: { resourceId: id }
      });
      
      return {
        success: false,
        message: '更新失败',
        code: BUSINESS_ERRORS.OPERATION_FAILED.code
      };
    }
    
    logger.info(`更新互助信息成功: ${id}`);
    
    return {
      success: true,
      data: updatedHelpInfo.toJSON(),
      message: '更新成功'
    };
  }
  
  async delete(id, req = null) {
    logger.logOperation('DELETE', 'HelpInfo', id, req);
    
    const helpInfo = this.repository.findById(id);
    
    const validation = businessValidator.validateExists(helpInfo);
    if (!validation.isValid) {
      logger.warn(`删除互助信息失败: ${id} 不存在`, {
        context: { resourceId: id }
      });
      return {
        success: false,
        ...validation.error
      };
    }
    
    const deleted = this.repository.delete(id);
    
    if (!deleted) {
      logger.error(`删除互助信息失败: ${id}`, {
        context: { resourceId: id }
      });
      
      return {
        success: false,
        message: '删除失败',
        code: BUSINESS_ERRORS.OPERATION_FAILED.code
      };
    }
    
    logger.info(`删除互助信息成功: ${id}`);
    
    return {
      success: true,
      message: '删除成功'
    };
  }
}

/**
 * 互助信息状态管理服务
 */
class HelpInfoStatusService {
  constructor(repository) {
    this.repository = repository;
  }
  
  async takeDown(id, req = null) {
    logger.logOperation('TAKE_DOWN', 'HelpInfo', id, req);
    
    const helpInfo = this.repository.findById(id);
    
    const validation = businessValidator.validateExists(helpInfo);
    if (!validation.isValid) {
      logger.warn(`下架互助信息失败: ${id} 不存在`, {
        context: { resourceId: id }
      });
      return {
        success: false,
        ...validation.error
      };
    }
    
    if (helpInfo.status === HELP_INFO_STATUS.EXPIRED) {
      logger.info(`互助信息已处于下架状态: ${id}`);
      
      return {
        success: true,
        message: '该互助信息已下架',
        data: helpInfo.toJSON()
      };
    }
    
    const takenDown = this.repository.takeDown(id);
    
    if (!takenDown) {
      logger.error(`下架互助信息失败: ${id}`, {
        context: { resourceId: id }
      });
      
      return {
        success: false,
        message: '下架失败',
        code: BUSINESS_ERRORS.OPERATION_FAILED.code
      };
    }
    
    logger.info(`下架互助信息成功: ${id}`);
    
    return {
      success: true,
      data: takenDown.toJSON(),
      message: '下架成功'
    };
  }
  
  async processExpired(req = null) {
    logger.logOperation('PROCESS_EXPIRED', 'HelpInfo', null, req);
    
    try {
      const count = this.repository.processExpired();
      
      logger.info(`批量处理过期内容完成，共下架 ${count} 条`);
      
      return {
        success: true,
        data: {
          processedCount: count
        },
        message: `批量处理完成，共下架 ${count} 条过期内容`
      };
    } catch (error) {
      logger.logError('批量处理过期内容失败', error, req);
      
      return {
        success: false,
        message: '批量处理失败，请稍后重试',
        code: BUSINESS_ERRORS.OPERATION_FAILED.code
      };
    }
  }
  
  async extendExpiration(id, days, req = null) {
    logger.logOperation('EXTEND_EXPIRATION', 'HelpInfo', id, req, { days });
    
    const helpInfo = this.repository.findById(id);
    
    const validation = businessValidator.validateExists(helpInfo);
    if (!validation.isValid) {
      return {
        success: false,
        ...validation.error
      };
    }
    
    if (days <= 0) {
      return {
        success: false,
        message: '延长天数必须大于0',
        code: BUSINESS_ERRORS.INVALID_INPUT.code,
        statusCode: 400
      };
    }
    
    try {
      helpInfo.extendExpiration(days);
      
      logger.info(`延长互助信息过期时间成功: ${id}, 延长 ${days} 天`);
      
      return {
        success: true,
        data: helpInfo.toJSON(),
        message: `已成功延长 ${days} 天有效期`
      };
    } catch (error) {
      logger.logError('延长过期时间失败', error, req);
      
      return {
        success: false,
        message: error.message || '操作失败',
        code: BUSINESS_ERRORS.OPERATION_FAILED.code
      };
    }
  }
}

/**
 * 统一的互助信息服务门面
 */
class HelpInfoService {
  constructor() {
    this.queryService = new HelpInfoQueryService(helpInfoRepository);
    this.commandService = new HelpInfoCommandService(helpInfoRepository);
    this.statusService = new HelpInfoStatusService(helpInfoRepository);
  }
  
  async createHelpInfo(data, req = null) {
    return this.commandService.create(data, req);
  }
  
  async getHelpInfoById(id, req = null) {
    return this.queryService.getById(id, req);
  }
  
  async getHelpInfoList(params, req = null) {
    return this.queryService.getList(params, req);
  }
  
  async updateHelpInfo(id, updateData, req = null) {
    return this.commandService.update(id, updateData, req);
  }
  
  async deleteHelpInfo(id, req = null) {
    return this.commandService.delete(id, req);
  }
  
  async takeDownHelpInfo(id, req = null) {
    return this.statusService.takeDown(id, req);
  }
  
  async processExpiredContent(req = null) {
    return this.statusService.processExpired(req);
  }
  
  async extendExpiration(id, days, req = null) {
    return this.statusService.extendExpiration(id, days, req);
  }
  
  async getStatistics(req = null) {
    return this.queryService.getStatistics(req);
  }
}

module.exports = {
  HelpInfoService,
  HelpInfoQueryService,
  HelpInfoCommandService,
  HelpInfoStatusService,
  helpInfoService: new HelpInfoService()
};