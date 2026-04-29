const crypto = require('crypto');
const config = require('../config/config');
const logger = require('../utils/logger');

/**
 * 内容哈希计算工具
 */
class ContentHasher {
  /**
   * 计算内容的MD5哈希
   * @param {string} content - 内容
   * @returns {string} 哈希值
   */
  static md5(content) {
    return crypto.createHash('md5').update(content).digest('hex');
  }
  
  /**
   * 计算内容的SHA256哈希
   * @param {string} content - 内容
   * @returns {string} 哈希值
   */
  static sha256(content) {
    return crypto.createHash('sha256').update(content).digest('hex');
  }
  
  /**
   * 计算内容的简单哈希（用于快速比较）
   * @param {string} content - 内容
   * @returns {string} 哈希值
   */
  static quickHash(content) {
    const normalized = this.normalizeContent(content);
    return this.md5(normalized);
  }
  
  /**
   * 标准化内容（去除空格、标点、大小写统一等）
   * @param {string} content - 原始内容
   * @returns {string} 标准化后的内容
   */
  static normalizeContent(content) {
    if (!content || typeof content !== 'string') {
      return '';
    }
    
    return content
      .toLowerCase()
      .replace(/[\s\u3000\u00A0]+/g, '')
      .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '')
      .trim();
  }
  
  /**
   * 计算内容指纹（用于相似度比较）
   * @param {string} content - 内容
   * @returns {Object} 指纹信息
   */
  static computeFingerprint(content) {
    const normalized = this.normalizeContent(content);
    const words = this.tokenize(normalized);
    const wordCounts = {};
    
    words.forEach(word => {
      wordCounts[word] = (wordCounts[word] || 0) + 1;
    });
    
    const sortedWords = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word)
      .join('');
    
    return {
      hash: this.quickHash(content),
      fingerprintHash: this.md5(sortedWords),
      wordCount: words.length,
      uniqueWordCount: Object.keys(wordCounts).length,
      normalizedLength: normalized.length
    };
  }
  
  /**
   * 简单分词（按字符分割）
   * @param {string} content - 内容
   * @returns {string[]} 词列表
   */
  static tokenize(content) {
    if (!content) return [];
    
    const tokens = [];
    
    for (let i = 0; i < content.length; i++) {
      tokens.push(content[i]);
    }
    
    for (let i = 0; i < content.length - 1; i++) {
      tokens.push(content.substring(i, i + 2));
    }
    
    return tokens;
  }
}

/**
 * 相似度计算工具
 */
class SimilarityCalculator {
  /**
   * 计算两个字符串的Levenshtein距离
   * @param {string} s1 - 字符串1
   * @param {string} s2 - 字符串2
   * @returns {number} 编辑距离
   */
  static levenshteinDistance(s1, s2) {
    const m = s1.length;
    const n = s2.length;
    
    if (m === 0) return n;
    if (n === 0) return m;
    
    const dp = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
    
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }
    
    return dp[m][n];
  }
  
  /**
   * 计算两个字符串的相似度（0-1）
   * @param {string} s1 - 字符串1
   * @param {string} s2 - 字符串2
   * @returns {number} 相似度
   */
  static stringSimilarity(s1, s2) {
    if (!s1 || !s2) return 0;
    
    const normalized1 = ContentHasher.normalizeContent(s1);
    const normalized2 = ContentHasher.normalizeContent(s2);
    
    if (normalized1 === normalized2) return 1;
    
    const maxLength = Math.max(normalized1.length, normalized2.length);
    if (maxLength === 0) return 1;
    
    const distance = this.levenshteinDistance(normalized1, normalized2);
    return 1 - (distance / maxLength);
  }
  
  /**
   * 计算两个对象的整体相似度
   * @param {Object} obj1 - 对象1
   * @param {Object} obj2 - 对象2
   * @param {string[]} fields - 要比较的字段
   * @returns {Object} { overall: number, details: Object }
   */
  static objectSimilarity(obj1, obj2, fields = ['title', 'content', 'publisher']) {
    const details = {};
    let totalWeight = 0;
    let weightedSimilarity = 0;
    
    const weights = {
      title: 0.4,
      content: 0.4,
      publisher: 0.2
    };
    
    fields.forEach(field => {
      const weight = weights[field] || 0.1;
      const value1 = obj1[field] || '';
      const value2 = obj2[field] || '';
      
      const similarity = this.stringSimilarity(value1, value2);
      details[field] = similarity;
      
      weightedSimilarity += similarity * weight;
      totalWeight += weight;
    });
    
    const overall = totalWeight > 0 ? weightedSimilarity / totalWeight : 0;
    
    return {
      overall,
      details
    };
  }
}

/**
 * 重复内容检测器
 */
class DuplicateChecker {
  constructor(options = {}) {
    this.windowMs = options.windowMs || config.duplicateCheck.windowMs;
    this.similarityThreshold = options.similarityThreshold || config.duplicateCheck.similarityThreshold;
    this.checkFields = options.checkFields || config.duplicateCheck.checkFields;
    this.history = new Map();
  }
  
  /**
   * 生成内容签名
   * @param {Object} data - 内容数据
   * @returns {string} 签名
   */
  _generateSignature(data) {
    const parts = this.checkFields.map(field => {
      return ContentHasher.normalizeContent(data[field] || '');
    });
    
    return ContentHasher.quickHash(parts.join('|'));
  }
  
  /**
   * 清理过期的历史记录
   * @param {number} now - 当前时间戳
   */
  _cleanupOldRecords(now) {
    const cutoff = now - this.windowMs;
    
    for (const [signature, records] of this.history.entries()) {
      const filtered = records.filter(record => record.timestamp > cutoff);
      
      if (filtered.length === 0) {
        this.history.delete(signature);
      } else {
        this.history.set(signature, filtered);
      }
    }
  }
  
  /**
   * 检查内容是否重复
   * @param {Object} data - 内容数据
   * @param {Object} req - 请求对象（可选）
   * @returns {Object} { isDuplicate: boolean, matches: Array, details: Object }
   */
  check(data, req = null) {
    const now = Date.now();
    this._cleanupOldRecords(now);
    
    const signature = this._generateSignature(data);
    const historyRecords = this.history.get(signature) || [];
    
    if (historyRecords.length === 0) {
      return {
        isDuplicate: false,
        matches: [],
        details: {
          signature,
          historyCount: 0,
          windowMs: this.windowMs
        }
      };
    }
    
    const matches = [];
    
    for (const record of historyRecords) {
      const similarity = SimilarityCalculator.objectSimilarity(
        data,
        record.data,
        this.checkFields
      );
      
      if (similarity.overall >= this.similarityThreshold) {
        matches.push({
          timestamp: record.timestamp,
          data: record.data,
          similarity: similarity.overall,
          similarityDetails: similarity.details
        });
      }
    }
    
    if (matches.length > 0) {
      logger.warn(`检测到可能的重复内容`, {
        context: {
          signature,
          matchCount: matches.length,
          threshold: this.similarityThreshold,
          matches: matches.map(m => ({
            timestamp: new Date(m.timestamp).toISOString(),
            similarity: m.similarity
          }))
        }
      });
    }
    
    return {
      isDuplicate: matches.length > 0,
      matches,
      details: {
        signature,
        historyCount: historyRecords.length,
        threshold: this.similarityThreshold,
        windowMs: this.windowMs
      }
    };
  }
  
  /**
   * 记录内容到历史
   * @param {Object} data - 内容数据
   * @param {string} id - 内容ID（可选）
   */
  record(data, id = null) {
    const now = Date.now();
    const signature = this._generateSignature(data);
    
    const record = {
      timestamp: now,
      data: { ...data },
      id
    };
    
    const historyRecords = this.history.get(signature) || [];
    historyRecords.push(record);
    this.history.set(signature, historyRecords);
    
    logger.debug(`记录内容到重复检测历史`, {
      context: {
        signature,
        id,
        timestamp: new Date(now).toISOString()
      }
    });
  }
  
  /**
   * 从历史中移除记录
   * @param {string} id - 内容ID
   */
  remove(id) {
    for (const [signature, records] of this.history.entries()) {
      const filtered = records.filter(record => record.id !== id);
      
      if (filtered.length === 0) {
        this.history.delete(signature);
      } else {
        this.history.set(signature, filtered);
      }
    }
  }
  
  /**
   * 获取统计信息
   * @returns {Object} 统计信息
   */
  getStats() {
    const now = Date.now();
    this._cleanupOldRecords(now);
    
    let totalRecords = 0;
    this.history.forEach(records => {
      totalRecords += records.length;
    });
    
    return {
      uniqueSignatures: this.history.size,
      totalRecords,
      windowMs: this.windowMs,
      threshold: this.similarityThreshold
    };
  }
  
  /**
   * 清空历史记录
   */
  clear() {
    this.history.clear();
    logger.info('重复检测历史已清空');
  }
}

const duplicateChecker = new DuplicateChecker();

module.exports = {
  ContentHasher,
  SimilarityCalculator,
  DuplicateChecker,
  duplicateChecker
};