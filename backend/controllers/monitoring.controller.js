const monitoringService = require('../services/monitoring.service');
const { successResponse, errorResponse } = require('../utils/response.util');

class MonitoringController {
  async getStats(req, res) {
    try {
      const { user_role, ppk_id, verifikator_id } = req.query;
      const stats = await monitoringService.getStats({ user_role, ppk_id, verifikator_id });
      return successResponse(res, 'Berhasil memuat statistik monitoring', stats);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }
}

module.exports = new MonitoringController();
