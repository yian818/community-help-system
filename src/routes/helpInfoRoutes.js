const express = require('express');
const router = express.Router();
const helpInfoController = require('../controllers/HelpInfoController');
const { validateRequest, validateContentSecurity, schemas } = require('../middlewares/validateRequest');
const { createRateLimit, updateRateLimit } = require('../middlewares/rateLimit');
const { duplicateCheckMiddleware, duplicateCheckForUpdate } = require('../middlewares/duplicateCheck');

router.post(
  '/',
  ...createRateLimit,
  validateRequest(schemas.createHelpInfo, 'body'),
  validateContentSecurity(['title', 'content', 'contact', 'publisher']),
  duplicateCheckMiddleware(),
  helpInfoController.createHelpInfo
);

router.get(
  '/',
  validateRequest(schemas.queryHelpInfo, 'query'),
  helpInfoController.getHelpInfoList
);

router.get(
  '/statistics',
  helpInfoController.getStatistics
);

router.get(
  '/:id',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.getHelpInfoById
);

router.put(
  '/:id',
  ...updateRateLimit,
  validateRequest(schemas.idParam, 'params'),
  validateRequest(schemas.updateHelpInfo, 'body'),
  validateContentSecurity(['title', 'content', 'contact']),
  duplicateCheckForUpdate(),
  helpInfoController.updateHelpInfo
);

router.delete(
  '/:id',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.deleteHelpInfo
);

router.post(
  '/:id/take-down',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.takeDownHelpInfo
);

router.post(
  '/:id/extend-expiration',
  validateRequest(schemas.idParam, 'params'),
  helpInfoController.extendExpiration
);

router.post(
  '/process-expired',
  helpInfoController.processExpiredContent
);

module.exports = router;