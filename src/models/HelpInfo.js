const moment = require('moment');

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
    this.status = 'active'; // active: 有效, expired: 已过期, taken: 已接单
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.expireAt = data.expireAt || this.calculateExpireAt(data.expireDays || 7);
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
   * 检查是否过期
   */
  isExpired() {
    return moment().isAfter(this.expireAt);
  }
  
  /**
   * 更新过期状态
   */
  updateStatus() {
    if (this.status === 'active' && this.isExpired()) {
      this.status = 'expired';
      this.updatedAt = new Date();
    }
    return this.status;
  }
  
  /**
   * 转换为普通对象
   */
  toJSON() {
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
      isExpired: this.isExpired()
    };
  }
}

module.exports = HelpInfo;