const express = require('express');
const userController = require('../controllers/user.controller');
const { requireRoles } = require('../middleware/rbac.middleware');

const router = express.Router();

router.get('/', (req, res) => userController.getAllUsers(req, res));
router.get('/:id', requireRoles('superadmin'), (req, res) => userController.getUserById(req, res));
router.put('/:id', requireRoles('superadmin'), (req, res) => userController.updateUser(req, res));
// Route ganti password dihapus sesuai permintaan

module.exports = router;
