const express = require('express');
const router = express.Router();
const helpInfoController = require('../controllers/HelpInfoController');
const { validateRequest, schemas } = require('../middlewares/validateRequest');

/**
 * 互助信息路由
 */

// 创建互助信息
router.post(
  '/',
  validateRequest(schemas.createHelpInfo, 'body'),
  helpInfoController.createHelpInfo
);

// 获取互助信息列表
router.get(
  '/',
  validateRequest(schemas.queryHelpInfo, 'query'),
  helpInfoController.getHelpInfoList
);

// 根据ID获取互助信息
router.get(
  '/:id',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.getHelpInfoById
);

// 更新互助信息
router.put(
  '/:id',
  validateRequest(schemas.idParam, 'params'),
  validateRequest(schemas.updateHelpInfo, 'body'),
  helpInfoController.updateHelpInfo
);

// 删除互助信息
router.delete(
  '/:id',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.deleteHelpInfo
);

// 下架互助信息
router.post(
  '/:id/take-down',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.takeDownHelpInfo
);

// 批量处理过期内容
router.post(
  '/process-expired',
  helpInfoController.processExpiredContent
);

module.exports = router;