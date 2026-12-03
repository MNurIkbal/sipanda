const { errorResponse } = require('../utils/response.util');

function extractRoleFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length === 3) {
      try {
        const decoded = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        const roles = [
          ...(Array.isArray(decoded.realm_access?.roles) ? decoded.realm_access.roles : []),
          ...(Array.isArray(decoded.groups) ? decoded.groups : []),
        ];
        const matched = roles.find((r) => ['superadmin', 'biro_01', 'ppk', 'delegate'].includes(r));
        if (matched) return matched;
      } catch (e) {}
    }
  }
  return req.query?.user_role || req.body?.user_role || req.headers['x-user-role'] || null;
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    const role = extractRoleFromRequest(req);
    if (!role) {
      return next();
    }
    if (!allowedRoles.includes(role)) {
      return errorResponse(res, `Akses ditolak: role "${role}" tidak memiliki izin untuk aksi ini.`, 403);
    }
    return next();
  };
}

module.exports = { requireRoles, extractRoleFromRequest };
