const express = require('express');
const auditController = require('../controllers/audit.controller');
const { requireRoles } = require('../middleware/rbac.middleware');

const router = express.Router();

router.use(requireRoles('superadmin', 'biro_01', 'delegate'));

router.get('/', (req, res) => auditController.getAuditLogs(req, res));

module.exports = router;
