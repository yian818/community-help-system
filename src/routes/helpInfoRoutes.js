const express = require('express');
const router = express.Router();
const helpInfoController = require('../controllers/HelpInfoController');
const { validateRequest, validateContentSecurity, schemas } = require('../middlewares/validateRequest');

router.post(
  '/',
  validateRequest(schemas.createHelpInfo, 'body'),
  validateContentSecurity(['title', 'content', 'contact', 'publisher']),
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
  validateRequest(schemas.idParam, 'params'),
  validateRequest(schemas.updateHelpInfo, 'body'),
  validateContentSecurity(['title', 'content', 'contact']),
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