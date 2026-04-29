const { HelpInfo, HELP_INFO_STATUS } = require('../models/HelpInfo');
const logger = require('../utils/logger');

/**
 * 互助信息数据访问层
 * 使用内存存储，可轻松替换为真实数据库
 */
class HelpInfoRepository {
  constructor() {
    this.storage = new Map();
    this._initializeSampleData();
  }
  
  /**
   * 初始化示例数据
   */
  _initializeSampleData() {
    const sampleData = [
      {
        title: '求助：周末帮忙搬一下东西',
        content: '大家好，我住在阳光小区3号楼，这周末准备搬家，东西不多但需要两个人帮忙搬一下家具。有时间的邻居麻烦联系我，中午请吃饭！',
        contact: '138****8888 微信同号',
        publisher: '张小明',
        category: '生活帮助',
        expireDays: 3
      },
      {
        title: '免费辅导小学生数学作业',
        content: '本人是在职数学老师，周末有空，可以免费辅导小区内小学生的数学作业。有需要的家长可以联系我，仅限周末上午。',
        contact: '李老师 139****6666',
        publisher: '李老师',
        category: '技能互助',
        expireDays: 14
      },
      {
        title: '求借电钻用一下',
        content: '家里需要挂几幅画，需要用电钻打孔。哪位邻居家有电钻可以借用一下？用完马上归还，谢谢！',
        contact: '王女士 158****5555',
        publisher: '王女士',
        category: '物品借用',
        expireDays: 2
      }
    ];
    
    sampleData.forEach(data => {
      const helpInfo = new HelpInfo(data);
      this.storage.set(helpInfo.id, helpInfo);
    });
    
    logger.info('初始化示例数据完成');
  }
  
  /**
   * 创建互助信息
   * @param {Object} data - 互助信息数据
   * @returns {HelpInfo} 创建的互助信息对象
   */
  create(data) {
    const helpInfo = new HelpInfo(data);
    this.storage.set(helpInfo.id, helpInfo);
    logger.info(`创建互助信息成功: ${helpInfo.id}`);
    return helpInfo;
  }
  
  /**
   * 根据ID查询互助信息
   * @param {string} id - 互助信息ID
   * @returns {HelpInfo|null} 互助信息对象，不存在返回null
   */
  findById(id) {
    const helpInfo = this.storage.get(id);
    if (helpInfo) {
      helpInfo.ensureStatusSync();
    }
    return helpInfo || null;
  }
  
  /**
   * 查询所有互助信息
   * @param {Object} filters - 过滤条件
   * @returns {Array} 互助信息列表
   */
  findAll(filters = {}) {
    let results = Array.from(this.storage.values());
    
    results.forEach(info => info.ensureStatusSync());
    
    if (filters.category) {
      results = results.filter(info => info.category === filters.category);
    }
    
    if (filters.status && filters.status !== 'all') {
      results = results.filter(info => info.status === filters.status);
    }
    
    if (filters.keyword) {
      const keyword = filters.keyword.toLowerCase();
      results = results.filter(info => 
        info.title.toLowerCase().includes(keyword) || 
        info.content.toLowerCase().includes(keyword)
      );
    }
    
    if (filters.publisher) {
      results = results.filter(info => info.publisher === filters.publisher);
    }
    
    results.sort((a, b) => b.createdAt - a.createdAt);
    
    return results;
  }
  
  /**
   * 分页查询互助信息
   * @param {Object} filters - 过滤条件
   * @param {number} page - 页码
   * @param {number} pageSize - 每页大小
   * @returns {Object} { list, total }
   */
  findPaginated(filters = {}, page = 1, pageSize = 10) {
    const allResults = this.findAll(filters);
    const total = allResults.length;
    
    const startIndex = (page - 1) * pageSize;
    const list = allResults.slice(startIndex, startIndex + pageSize);
    
    return {
      list,
      total
    };
  }
  
  /**
   * 更新互助信息
   * @param {string} id - 互助信息ID
   * @param {Object} updateData - 更新数据
   * @returns {HelpInfo|null} 更新后的互助信息对象，不存在返回null
   */
  update(id, updateData) {
    const helpInfo = this.findById(id);
    if (!helpInfo) {
      logger.warn(`尝试更新不存在的互助信息: ${id}`);
      return null;
    }
    
    if (!helpInfo.canEdit()) {
      logger.warn(`尝试更新已过期的互助信息: ${id}, 当前状态: ${helpInfo.status}`);
      return null;
    }
    
    if (updateData.title !== undefined) helpInfo.title = updateData.title;
    if (updateData.content !== undefined) helpInfo.content = updateData.content;
    if (updateData.contact !== undefined) helpInfo.contact = updateData.contact;
    if (updateData.category !== undefined) helpInfo.category = updateData.category;
    
    if (updateData.expireDays !== undefined) {
      try {
        helpInfo.extendExpiration(updateData.expireDays);
      } catch (error) {
        logger.warn(`更新互助信息时延长过期时间失败: ${id}, 错误: ${error.message}`);
        return null;
      }
    } else {
      helpInfo.updatedAt = new Date();
    }
    
    helpInfo.ensureStatusSync();
    
    logger.info(`更新互助信息成功: ${id}`);
    return helpInfo;
  }
  
  /**
   * 删除互助信息
   * @param {string} id - 互助信息ID
   * @returns {boolean} 是否成功删除
   */
  delete(id) {
    const existed = this.storage.has(id);
    if (existed) {
      this.storage.delete(id);
      logger.info(`删除互助信息成功: ${id}`);
    } else {
      logger.warn(`尝试删除不存在的互助信息: ${id}`);
    }
    return existed;
  }
  
  /**
   * 下架（标记为过期）互助信息
   * @param {string} id - 互助信息ID
   * @returns {HelpInfo|null} 下架后的互助信息对象，不存在返回null
   */
  takeDown(id) {
    const helpInfo = this.findById(id);
    if (!helpInfo) {
      logger.warn(`尝试下架不存在的互助信息: ${id}`);
      return null;
    }
    
    if (helpInfo.status === HELP_INFO_STATUS.EXPIRED) {
      logger.info(`互助信息已处于下架状态: ${id}`);
      return helpInfo;
    }
    
    const success = helpInfo.takeDown();
    if (success) {
      logger.info(`下架互助信息成功: ${id}`);
    } else {
      logger.warn(`下架互助信息失败: ${id}, 当前状态: ${helpInfo.status}`);
    }
    
    return helpInfo;
  }
  
  /**
   * 批量处理过期内容
   * @returns {number} 处理的过期内容数量
   */
  processExpired() {
    let count = 0;
    this.storage.forEach((helpInfo) => {
      const wasActive = helpInfo.status === HELP_INFO_STATUS.ACTIVE;
      helpInfo.ensureStatusSync();
      if (wasActive && helpInfo.status === HELP_INFO_STATUS.EXPIRED) {
        count++;
      }
    });
    
    if (count > 0) {
      logger.info(`批量处理过期内容完成，共下架 ${count} 条`);
    }
    
    return count;
  }
  
  /**
   * 检查ID是否存在
   * @param {string} id - 互助信息ID
   * @returns {boolean} 是否存在
   */
  exists(id) {
    return this.storage.has(id);
  }
  
  /**
   * 获取总数
   * @param {Object} filters - 过滤条件
   * @returns {number} 总数
   */
  count(filters = {}) {
    const results = this.findAll(filters);
    return results.length;
  }
}

module.exports = new HelpInfoRepository();