const moment = require('moment');

/**
 * 互助信息状态枚举
 */
const HELP_INFO_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  TAKEN: 'taken'
};

/**
 * 互助信息数据模型
 */
class HelpInfo {
  constructor(data) {
    this.id = data.id || this.generateId();
    this.title = data.title;
    this.content = data.content;
    this.contact = data.contact;
    this.publisher = data.publisher;
    this.category = data.category || '其他';
    this.status = data.status || HELP_INFO_STATUS.ACTIVE;
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
    this.expireAt = data.expireAt ? new Date(data.expireAt) : this.calculateExpireAt(data.expireDays || 7);
    
    this.ensureStatusSync();
  }
  
  /**
   * 生成唯一ID
   */
  generateId() {
    return 'help_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  /**
   * 计算过期时间
   * @param {number} days - 有效天数
   */
  calculateExpireAt(days) {
    return moment().add(days, 'days').toDate();
  }
  
  /**
   * 检查是否过期（只读）
   */
  isExpired() {
    return moment().isAfter(this.expireAt);
  }
  
  /**
   * 确保状态同步
   * 在任何访问对象状态的操作前调用，确保status与实际过期状态一致
   */
  ensureStatusSync() {
    if (this.status === HELP_INFO_STATUS.ACTIVE && this.isExpired()) {
      this.status = HELP_INFO_STATUS.EXPIRED;
      this.updatedAt = new Date();
    }
  }
  
  /**
   * 更新过期状态（已废弃，使用 ensureStatusSync 代替）
   * 保留此方法以兼容现有代码
   */
  updateStatus() {
    return this.ensureStatusSync();
  }
  
  /**
   * 检查是否可以编辑
   * @returns {boolean} 是否可以编辑
   */
  canEdit() {
    this.ensureStatusSync();
    return this.status === HELP_INFO_STATUS.ACTIVE;
  }
  
  /**
   * 手动下架
   * @returns {boolean} 是否成功下架
   */
  takeDown() {
    this.ensureStatusSync();
    if (this.status === HELP_INFO_STATUS.ACTIVE) {
      this.status = HELP_INFO_STATUS.EXPIRED;
      this.updatedAt = new Date();
      return true;
    }
    return false;
  }
  
  /**
   * 延长过期时间
   * @param {number} days - 延长的天数
   */
  extendExpiration(days) {
    if (days <= 0) {
      throw new Error('延长天数必须大于0');
    }
    
    this.ensureStatusSync();
    
    if (this.status === HELP_INFO_STATUS.EXPIRED) {
      this.status = HELP_INFO_STATUS.ACTIVE;
    }
    
    this.expireAt = moment(this.expireAt).isAfter(moment())
      ? moment(this.expireAt).add(days, 'days').toDate()
      : moment().add(days, 'days').toDate();
    
    this.updatedAt = new Date();
    this.ensureStatusSync();
  }
  
  /**
   * 转换为普通对象
   * 确保返回前状态已同步
   */
  toJSON() {
    this.ensureStatusSync();
    
    return {
      id: this.id,
      title: this.title,
      content: this.content,
      contact: this.contact,
      publisher: this.publisher,
      category: this.category,
      status: this.status,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      expireAt: this.expireAt.toISOString(),
      isExpired: this.isExpired(),
      canEdit: this.canEdit()
    };
  }
}

module.exports = {
  HelpInfo,
  HELP_INFO_STATUS
};