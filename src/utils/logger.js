const winston = require('winston');
const config = require('../config/config');

// 定义日志格式
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// 定义控制台输出格式
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    if (stack) {
      return `${timestamp} [${level}]: ${message}\n${stack}`;
    }
    return `${timestamp} [${level}]: ${message}`;
  })
);

// 创建日志实例
const logger = winston.createLogger({
  level: config.log.level,
  format: logFormat,
  defaultMeta: { service: 'community-help-service' },
  transports: [
    // 错误日志单独存储
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }),
    // 所有日志
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    })
  ]
});

// 开发环境添加控制台输出
if (config.env !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

// 扩展日志方法，支持记录请求信息
logger.logRequest = function(req, res, responseTime) {
  const { method, url, ip, headers } = req;
  const userAgent = headers['user-agent'];
  
  this.info(`HTTP ${method} ${url}`, {
    method,
    url,
    ip,
    userAgent,
    statusCode: res.statusCode,
    responseTime: `${responseTime}ms`
  });
};

module.exports = logger;