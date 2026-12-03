const express = require('express');
const masterController = require('../controllers/master.controller');
const { requireRoles } = require('../middleware/rbac.middleware');

const router = express.Router();

router.use((req, res, next) => {
  if (req.method === 'GET') return next();
  return requireRoles('superadmin')(req, res, next);
});

// Master Units Routes
router.get('/units', (req, res) => masterController.getUnits(req, res));
router.post('/units', (req, res) => masterController.createUnit(req, res));
router.put('/units/:id', (req, res) => masterController.updateUnit(req, res));
router.delete('/units/:id', (req, res) => masterController.deleteUnit(req, res));

// Master Jenis Dokumen Routes
router.get('/jenis-dokumen', (req, res) => masterController.getJenisDokumen(req, res));
router.post('/jenis-dokumen', (req, res) => masterController.createJenisDokumen(req, res));
router.put('/jenis-dokumen/:id', (req, res) => masterController.updateJenisDokumen(req, res));
router.delete('/jenis-dokumen/:id', (req, res) => masterController.deleteJenisDokumen(req, res));

// Master Jenis Pembayaran Routes
router.get('/jenis-pembayaran', (req, res) => masterController.getJenisPembayaran(req, res));
router.post('/jenis-pembayaran', (req, res) => masterController.createJenisPembayaran(req, res));
router.put('/jenis-pembayaran/:id', (req, res) => masterController.updateJenisPembayaran(req, res));
router.delete('/jenis-pembayaran/:id', (req, res) => masterController.deleteJenisPembayaran(req, res));

// Master Jenis Tagihan Routes
router.get('/jenis-tagihan', (req, res) => masterController.getJenisTagihan(req, res));
router.post('/jenis-tagihan', (req, res) => masterController.createJenisTagihan(req, res));
router.put('/jenis-tagihan/:id', (req, res) => masterController.updateJenisTagihan(req, res));
router.delete('/jenis-tagihan/:id', (req, res) => masterController.deleteJenisTagihan(req, res));

// Master Kategori Routes
router.get('/kategori', (req, res) => masterController.getKategori(req, res));
router.post('/kategori', (req, res) => masterController.createKategori(req, res));
router.put('/kategori/:id', (req, res) => masterController.updateKategori(req, res));
router.delete('/kategori/:id', (req, res) => masterController.deleteKategori(req, res));

// Master Dokumen Routes
router.get('/dokumen', (req, res) => masterController.getDokumen(req, res));
router.post('/dokumen', (req, res) => masterController.createDokumen(req, res));
router.put('/dokumen/:id', (req, res) => masterController.updateDokumen(req, res));
router.delete('/dokumen/:id', (req, res) => masterController.deleteDokumen(req, res));

module.exports = router;
