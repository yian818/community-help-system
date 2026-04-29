const crypto = require('crypto');
const config = require('../config/config');
const logger = require('../utils/logger');

/**
 * 滑动窗口限流器
 */
class SlidingWindowRateLimiter {
  constructor(options = {}) {
    this.windowMs = options.windowMs || 60000;
    this.maxRequests = options.maxRequests || 100;
    this.message = options.message || '请求过于频繁';
    this.requests = new Map();
  }
  
  /**
   * 获取用户标识
   * @param {Object} req - Express请求对象
   * @returns {string} 用户标识
   */
  _getUserIdentifier(req) {
    const userId = req.headers['x-user-id'];
    if (userId) {
      return `user:${userId}`;
    }
    
    const forwardedFor = req.headers['x-forwarded-for'];
    if (forwardedFor) {
      return `ip:${forwardedFor.split(',')[0].trim()}`;
    }
    
    const realIp = req.headers['x-real-ip'];
    if (realIp) {
      return `ip:${realIp}`;
    }
    
    return `ip:${req.ip || req.connection?.remoteAddress || 'unknown'}`;
  }
  
  /**
   * 清理过期的请求记录
   * @param {string} key - 用户标识
   * @param {number} now - 当前时间戳
   */
  _cleanupOldRequests(key, now) {
    const requests = this.requests.get(key);
    if (!requests) return;
    
    const cutoff = now - this.windowMs;
    const filtered = requests.filter(timestamp => timestamp > cutoff);
    
    if (filtered.length === 0) {
      this.requests.delete(key);
    } else {
      this.requests.set(key, filtered);
    }
  }
  
  /**
   * 检查是否允许请求
   * @param {Object} req - Express请求对象
   * @returns {Object} { allowed: boolean, remaining: number, resetTime: number }
   */
  check(req) {
    const key = this._getUserIdentifier(req);
    const now = Date.now();
    
    this._cleanupOldRequests(key, now);
    
    const requests = this.requests.get(key) || [];
    const remaining = this.maxRequests - requests.length;
    
    if (requests.length >= this.maxRequests) {
      const oldestRequest = Math.min(...requests);
      const resetTime = oldestRequest + this.windowMs;
      
      logger.warn(`请求被限流: ${key}, 窗口: ${this.windowMs}ms, 限制: ${this.maxRequests}`, {
        context: {
          key,
          windowMs: this.windowMs,
          maxRequests: this.maxRequests,
          resetTime: new Date(resetTime).toISOString()
        }
      });
      
      return {
        allowed: false,
        remaining: 0,
        resetTime,
        message: this.message
      };
    }
    
    return {
      allowed: true,
      remaining: remaining - 1,
      resetTime: now + this.windowMs,
      message: 'OK'
    };
  }
  
  /**
   * 记录请求
   * @param {Object} req - Express请求对象
   */
  increment(req) {
    const key = this._getUserIdentifier(req);
    const now = Date.now();
    
    const requests = this.requests.get(key) || [];
    requests.push(now);
    this.requests.set(key, requests);
    
    if (requests.length === 1) {
      setTimeout(() => {
        this.requests.delete(key);
      }, this.windowMs + 1000);
    }
  }
  
  /**
   * 获取当前统计
   * @param {Object} req - Express请求对象
   * @returns {Object} 统计信息
   */
  getStats(req) {
    const key = this._getUserIdentifier(req);
    const now = Date.now();
    
    this._cleanupOldRequests(key, now);
    
    const requests = this.requests.get(key) || [];
    
    return {
      key,
      currentCount: requests.length,
      maxRequests: this.maxRequests,
      windowMs: this.windowMs,
      remaining: Math.max(0, this.maxRequests - requests.length)
    };
  }
  
  /**
   * 重置指定用户的限流计数
   * @param {string} key - 用户标识
   */
  reset(key) {
    this.requests.delete(key);
  }
  
  /**
   * 清空所有限流数据
   */
  clear() {
    this.requests.clear();
  }
}

/**
 * 令牌桶限流器（用于更精细的流量控制）
 */
class TokenBucketRateLimiter {
  constructor(options = {}) {
    this.capacity = options.capacity || 10;
    this.refillRate = options.refillRate || 1;
    this.refillIntervalMs = options.refillIntervalMs || 1000;
    this.buckets = new Map();
  }
  
  _getBucket(key) {
    let bucket = this.buckets.get(key);
    
    if (!bucket) {
      bucket = {
        tokens: this.capacity,
        lastRefill: Date.now()
      };
      this.buckets.set(key, bucket);
    }
    
    return bucket;
  }
  
  _refill(bucket) {
    const now = Date.now();
    const elapsedMs = now - bucket.lastRefill;
    
    if (elapsedMs >= this.refillIntervalMs) {
      const tokensToAdd = Math.floor(elapsedMs / this.refillIntervalMs) * this.refillRate;
      bucket.tokens = Math.min(this.capacity, bucket.tokens + tokensToAdd);
      bucket.lastRefill = now;
    }
  }
  
  tryAcquire(key, tokens = 1) {
    const bucket = this._getBucket(key);
    this._refill(bucket);
    
    if (bucket.tokens >= tokens) {
      bucket.tokens -= tokens;
      return {
        allowed: true,
        remainingTokens: bucket.tokens
      };
    }
    
    return {
      allowed: false,
      remainingTokens: bucket.tokens
    };
  }
}

/**
 * 限流管理器
 */
class RateLimitManager {
  constructor() {
    this.limiters = {
      create: new SlidingWindowRateLimiter(config.rateLimit.create),
      update: new SlidingWindowRateLimiter(config.rateLimit.update),
      global: new SlidingWindowRateLimiter(config.rateLimit.global)
    };
  }
  
  /**
   * 检查创建操作是否允许
   */
  checkCreate(req) {
    return this.limiters.create.check(req);
  }
  
  /**
   * 记录创建操作
   */
  incrementCreate(req) {
    this.limiters.create.increment(req);
  }
  
  /**
   * 检查更新操作是否允许
   */
  checkUpdate(req) {
    return this.limiters.update.check(req);
  }
  
  /**
   * 记录更新操作
   */
  incrementUpdate(req) {
    this.limiters.update.increment(req);
  }
  
  /**
   * 检查全局请求是否允许
   */
  checkGlobal(req) {
    return this.limiters.global.check(req);
  }
  
  /**
   * 记录全局请求
   */
  incrementGlobal(req) {
    this.limiters.global.increment(req);
  }
  
  /**
   * 获取指定限流器
   */
  getLimiter(type) {
    return this.limiters[type];
  }
}

const rateLimitManager = new RateLimitManager();

module.exports = {
  SlidingWindowRateLimiter,
  TokenBucketRateLimiter,
  RateLimitManager,
  rateLimitManager
};