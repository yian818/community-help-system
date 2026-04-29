const express = require('express');
const cors = require('cors');
require('dotenv').config();

const config = require('./config/config');
const logger = require('./utils/logger');
const response = require('./utils/response');
const requestLogger = require('./middlewares/requestLogger');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');

// 路由
const helpInfoRoutes = require('./routes/helpInfoRoutes');

// 创建Express应用
const app = express();

// 中间件配置
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 请求日志中间件
app.use(requestLogger);

// 健康检查路由
app.get('/health', (req, res) => {
  res.json(response.success({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  }, '服务正常'));
});

// API路由
app.use('/api/help-info', helpInfoRoutes);

// 根路径欢迎信息
app.get('/', (req, res) => {
  res.json(response.success({
    name: '社区互助信息服务',
    version: '1.1.0',
    description: '基于Node.js+Express搭建的社区互助信息后端服务 - 已优化架构',
    features: [
      '分层架构设计',
      '请求参数校验',
      '特殊字符安全过滤',
      '全局日志记录',
      '统一接口响应格式',
      '过期内容自动下架'
    ],
    endpoints: {
      health: 'GET /health',
      helpInfo: {
        statistics: 'GET /api/help-info/statistics',
        list: 'GET /api/help-info',
        detail: 'GET /api/help-info/:id',
        create: 'POST /api/help-info',
        update: 'PUT /api/help-info/:id',
        delete: 'DELETE /api/help-info/:id',
        takeDown: 'POST /api/help-info/:id/take-down',
        extendExpiration: 'POST /api/help-info/:id/extend-expiration',
        processExpired: 'POST /api/help-info/process-expired'
      }
    }
  }, '欢迎使用社区互助信息服务'));
});

// 404处理
app.use(notFoundHandler);

// 全局错误处理
app.use(errorHandler);

// 启动服务器
const server = app.listen(config.port, () => {
  logger.info(`
╔═══════════════════════════════════════════════════════════════╗
║                                                                   ║
║   社区互助信息后端服务已启动 (v1.1.0)                             ║
║                                                                   ║
║   服务地址: http://localhost:${config.port}                        ║
║   环境: ${config.env}                                              ║
║   日志级别: ${config.log.level}                                     ║
║                                                                   ║
║   新增功能:                                                        ║
║   - 特殊字符安全过滤 (XSS/SQL注入防护)                            ║
║   - 完善的日志记录 (用户标识/请求环境)                             ║
║   - 优化的分层架构 (查询/命令/状态服务分离)                        ║
║   - 新增统计接口 (/api/help-info/statistics)                      ║
║   - 新增延长有效期接口 (/api/help-info/:id/extend-expiration)    ║
║                                                                   ║
║   API文档:                                                        ║
║   - GET  /                                          服务信息      ║
║   - GET  /health                                    健康检查      ║
║   - GET  /api/help-info/statistics                 统计信息      ║
║   - GET  /api/help-info                             获取列表      ║
║   - GET  /api/help-info/:id                         获取详情      ║
║   - POST /api/help-info                             创建信息      ║
║   - PUT  /api/help-info/:id                         更新信息      ║
║   - DELETE /api/help-info/:id                       删除信息      ║
║   - POST /api/help-info/:id/take-down               下架信息      ║
║   - POST /api/help-info/:id/extend-expiration       延长有效期    ║
║   - POST /api/help-info/process-expired             批量处理过期  ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('接收到SIGTERM信号，开始优雅关闭');
  server.close(() => {
    logger.info('服务已关闭');
    process.exit(0);
  });
  
  // 强制关闭
  setTimeout(() => {
    logger.error('强制关闭服务');
    process.exit(1);
  }, 10000);
});

process.on('SIGINT', () => {
  logger.info('接收到SIGINT信号，开始优雅关闭');
  server.close(() => {
    logger.info('服务已关闭');
    process.exit(0);
  });
  
  setTimeout(() => {
    logger.error('强制关闭服务');
    process.exit(1);
  }, 10000);
});

// 未捕获的异常
process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常:', error);
  process.exit(1);
});

// 未处理的Promise拒绝
process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝:', reason);
});

module.exports = app;