const userRepository = require('../repositories/user.repository');
const { validatePasswordSecurity, hashPassword, verifyPassword } = require('../utils/password.util');

class UserService {
  async authenticate(loginIdentifier, password) {
    if (!loginIdentifier || !password) {
      throw new Error('Email/Username dan password wajib diisi!');
    }

    const ssoUrl =
      process.env.SSO_TOKEN_URL ;
    const params = new URLSearchParams();
    params.append('client_id', process.env.SSO_CLIENT_ID);
    params.append('client_secret', process.env.SSO_CLIENT_SECRET);
    params.append('grant_type', 'password');
    params.append('username', loginIdentifier);
    params.append('password', password);
    params.append('scope', 'openid');

    console.log('[SSO Login] Requesting:', ssoUrl, 'client_id:', process.env.SSO_CLIENT_ID, 'user:', params.get('username'));

    const ssoRes = await fetch(ssoUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(15000),
    });
    console.log('[SSO Login] Response status:', ssoRes.status);
    console.log(ssoRes);

    
    if (!ssoRes.ok) {
      const errBody = await ssoRes.text().catch(() => '');
      console.error('SSO Error:', ssoRes.status, errBody);
      throw new Error('Username/Email atau password tidak sesuai!');
    }

    const ssoData = await ssoRes.json();
    let ssoEmail = loginIdentifier;
    let ssoName = loginIdentifier;
    let ssoRole = 'ppk';
    let ssoSub = null;
    try {
      const payloadPart = ssoData.access_token?.split('.')[1];
      if (payloadPart) {
        const decoded = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
        ssoEmail = decoded.email || decoded.preferred_username || loginIdentifier;
        ssoName = decoded.name || decoded.preferred_username || ssoEmail;
        ssoSub = decoded.sub || null;
        const roles = [
          ...(Array.isArray(decoded.realm_access?.roles) ? decoded.realm_access.roles : []),
          ...(Array.isArray(decoded.groups) ? decoded.groups : []),
        ];
        const matchedRole = roles.find((r) => ['superadmin', 'biro_01', 'ppk', 'delegate'].includes(r));
        if (matchedRole) ssoRole = matchedRole;
      }
    } catch (e) {}

    // Jika email belum ada di database lokal, simpan user baru tanpa menyimpan password
    let user =
      (await userRepository.findByEmail(ssoEmail)) ||
      (await userRepository.findByEmail(loginIdentifier));

    if (!user) {
      user = await userRepository.create({
        email: ssoEmail,
        password_hash: null,
        full_name: ssoName,
        nip: null,
        role: ssoRole,
        unit_kerja: null,
        phone: null,
      });
    }

    if (user.role === 'delegate' && !user.delegate_for_user_id) {
      throw new Error(
        'Akun Delegate belum memiliki akun Biro 01 yang didelegasikan. Silakan hubungi Administrator.'
      );
    }

    return {
      user: user.toSafeObject(),
      token: ssoData.access_token,
      refresh_token: ssoData.refresh_token,
    };
  }

  async logoutSso(refreshToken) {
    const logoutUrl =
      process.env.SSO_LOGOUT_URL ||
      'https://demoiam.synxchro.co.id/auth/realms/ASISGO/protocol/openid-connect/logout';
    const params = new URLSearchParams();
    params.append('client_id', process.env.SSO_CLIENT_ID || 'applicationA');
    params.append('client_secret', process.env.SSO_CLIENT_SECRET || 'YTxn455r1U55HKphDZ6tO1P4yXh5gStU');
    if (refreshToken) {
      params.append('refresh_token', refreshToken);
    }

    await fetch(logoutUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(10000),
    }).catch(() => {});

    return { loggedOut: true };
  }

  async refreshSsoToken(refreshToken) {
    if (!refreshToken) {
      throw Object.assign(new Error('Refresh token wajib diisi.'), { statusCode: 400 });
    }

    const tokenUrl =
      process.env.SSO_TOKEN_URL ||
      'https://demoiam.synxchro.co.id/auth/realms/ASISGO/protocol/openid-connect/token';
      // 'http:/10.52.132.139:9080/auth/realms/ASISGO/protocol/openid-connect/token';
    const params = new URLSearchParams();
    params.append('grant_type', 'refresh_token');
    params.append('refresh_token', refreshToken);
    params.append('client_id', process.env.SSO_CLIENT_ID || 'applicationA');
    params.append('client_secret', process.env.SSO_CLIENT_SECRET || 'YTxn455r1U55HKphDZ6tO1P4yXh5gStU');

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(10000),
    });

    const ssoData = await response.json().catch(() => ({}));
    console.log(ssoData);
    
    if (!response.ok || !ssoData.access_token) {
      throw Object.assign(
        new Error(ssoData.error_description || 'Sesi SSO telah berakhir. Silakan login kembali.'),
        { statusCode: 401 }
      );
    }

    return {
      token: ssoData.access_token,
      refresh_token: ssoData.refresh_token || refreshToken,
    };
  }

  async getAllUsers(filters = {}) {
    const result = await userRepository.findAll(filters);
    return {
      users: result.users.map(u => u.toSafeObject()),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  async getUserById(id) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error('Pengguna tidak ditemukan!');
    return user.toSafeObject();
  }

  async createUser(userData) {
    if (!userData.email || !userData.email.trim()) {
      throw new Error('Email akun wajib diisi!');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email.trim())) {
      throw new Error('Format email tidak valid (contoh: user@example.com)!');
    }

    if (!userData.full_name || !userData.full_name.trim()) {
      throw new Error('Nama lengkap wajib diisi!');
    }

    if (!userData.role) {
      throw new Error('Role akses wajib dipilih!');
    }

    const allowedRoles = ['biro_01', 'ppk', 'superadmin', 'delegate'];
    if (!allowedRoles.includes(userData.role)) {
      throw new Error(`Role "${userData.role}" tidak valid!`);
    }

    const passwordCheck = validatePasswordSecurity(userData.password);
    if (!passwordCheck.valid) {
      throw new Error(passwordCheck.message);
    }

    const existingEmail = await userRepository.findByEmail(userData.email);
    if (existingEmail) {
      throw new Error('Akun ini sudah pernah terdaftar!');
    }

    let delegate_for_user_id = null;
    if (userData.role === 'delegate') {
      if (!userData.delegate_for_user_id) {
        throw new Error('Untuk role Delegate, akun Biro 01 yang didelegasikan wajib dipilih!');
      }

      delegate_for_user_id = parseInt(userData.delegate_for_user_id, 10);
      const targetBiro = await userRepository.findById(delegate_for_user_id);
      if (!targetBiro || targetBiro.role !== 'biro_01') {
        throw new Error('Akun yang didelegasikan harus merupakan pengguna dengan role Biro 01!');
      }
    }

    const password_hash = hashPassword(userData.password);

    const created = await userRepository.create({
      ...userData,
      delegate_for_user_id,
      password_hash,
    });

    return created.toSafeObject();
  }

  async updateUser(id, userData) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error('Pengguna tidak ditemukan!');

    if (userData.email && userData.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(userData.email.trim())) {
        throw new Error('Format email tidak valid!');
      }

      const existing = await userRepository.findByEmail(userData.email);
      if (existing && existing.id !== parseInt(id, 10)) {
        throw new Error('Akun ini sudah pernah terdaftar!');
      }
    }

    if (userData.full_name && userData.full_name.trim().toLowerCase() !== user.full_name.toLowerCase()) {
      const existingName = await userRepository.findByName(userData.full_name);
      if (existingName && existingName.id !== parseInt(id, 10)) {
        throw new Error(`Nama pengguna "${userData.full_name}" sudah digunakan oleh pengguna lain!`);
      }
    }

    const targetRole = userData.role || user.role;
    let delegate_for_user_id = user.delegate_for_user_id;

    if (targetRole === 'delegate') {
      const hasExplicitEmpty =
        userData.delegate_for_user_id === null || userData.delegate_for_user_id === '';
      const selectedDelegateFor = hasExplicitEmpty
        ? null
        : userData.delegate_for_user_id || user.delegate_for_user_id;

      if (!selectedDelegateFor) {
        delegate_for_user_id = null;
      } else {
        delegate_for_user_id = parseInt(selectedDelegateFor, 10);
        const targetBiro = await userRepository.findById(delegate_for_user_id);
        if (!targetBiro || targetBiro.role !== 'biro_01') {
          throw new Error('Akun yang didelegasikan harus merupakan pengguna dengan role Biro 01!');
        }

        const existingDelegate = await userRepository.findDelegateByBiro01Id(delegate_for_user_id);
        if (existingDelegate && existingDelegate.id !== parseInt(id, 10)) {
          throw new Error(`Akun Biro 01 "${targetBiro.full_name}" sudah memiliki akun delegate (${existingDelegate.full_name}). 1 akun Biro 01 hanya boleh memiliki 1 akun delegate!`);
        }
      }
    } else {
      delegate_for_user_id = null;
    }

    let password_hash = undefined;
    if (userData.password && userData.password.trim() !== '') {
      const passwordCheck = validatePasswordSecurity(userData.password);
      if (!passwordCheck.valid) {
        throw new Error(passwordCheck.message);
      }
      password_hash = hashPassword(userData.password);
    }

    const updated = await userRepository.update(id, {
      ...userData,
      delegate_for_user_id,
      password_hash,
    });
    return updated.toSafeObject();
  }

  async changePassword(id, { currentPassword, newPassword }) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error('Pengguna tidak ditemukan!');

    const isValidCurrent = verifyPassword(currentPassword, user.password_hash);
    if (!isValidCurrent) {
      throw new Error('Password saat ini tidak sesuai!');
    }

    const passwordCheck = validatePasswordSecurity(newPassword);
    if (!passwordCheck.valid) {
      throw new Error(passwordCheck.message);
    }

    const newHash = hashPassword(newPassword);
    const updated = await userRepository.updatePassword(id, newHash);
    return updated.toSafeObject();
  }

  async deleteUser(id) {
    const deleted = await userRepository.delete(id);
    if (!deleted) throw new Error('Pengguna tidak ditemukan atau gagal dihapus!');
    return deleted.toSafeObject();
  }

  async requestPasswordReset(email) {
    if (!email || !email.trim()) {
      throw new Error('Alamat email wajib diisi!');
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await userRepository.findByEmail(cleanEmail);
    if (!user) {
      throw new Error(`Email "${cleanEmail}" tidak terdaftar di sistem SIPANDA!`);
    }

    const crypto = require('crypto');
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresInMinutes = 15;
    const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;

    if (!global.sipanduResetTokens) {
      global.sipanduResetTokens = new Map();
    }

    for (const [key, val] of global.sipanduResetTokens.entries()) {
      if (val.email === cleanEmail) {
        global.sipanduResetTokens.delete(key);
      }
    }

    global.sipanduResetTokens.set(resetToken, {
      userId: user.id,
      email: cleanEmail,
      expiresAt,
    });

    const frontendBase = process.env.FRONTEND_URL || 'sipanda.asiasistem.com';
    const resetUrl = `${frontendBase}/login/reset-password?token=${resetToken}&email=${encodeURIComponent(cleanEmail)}`;

    const emailService = require('./email.service');
    const sendResult = await emailService.sendResetPasswordLinkEmail(cleanEmail, resetUrl, user.full_name);

    return {
      email: cleanEmail,
      expiresInMinutes,
      mode: sendResult.mode,
    };
  }

  async verifyResetToken(token, email) {
    if (!token || !email) {
      throw new Error('Token dan email tidak valid!');
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!global.sipanduResetTokens || !global.sipanduResetTokens.has(token)) {
      throw new Error('Tautan reset password tidak valid atau sudah digunakan!');
    }

    const record = global.sipanduResetTokens.get(token);
    if (record.email !== cleanEmail) {
      throw new Error('Tautan reset password tidak cocok dengan email ini!');
    }

    if (Date.now() > record.expiresAt) {
      global.sipanduResetTokens.delete(token);
      throw new Error('Tautan reset password telah kedaluwarsa! Silakan ajukan tautan baru.');
    }

    return { valid: true, email: cleanEmail };
  }

  async resetPasswordWithToken(token, email, newPassword) {
    if (!token || !email || !newPassword) {
      throw new Error('Token, email, dan password baru wajib diisi!');
    }

    await this.verifyResetToken(token, email);

    const record = global.sipanduResetTokens.get(token);

    const passwordCheck = validatePasswordSecurity(newPassword);
    if (!passwordCheck.valid) {
      throw new Error(passwordCheck.message);
    }

    const newHash = hashPassword(newPassword);
    const updated = await userRepository.updatePassword(record.userId, newHash);

    global.sipanduResetTokens.delete(token);

    return {
      success: true,
      user: updated.toSafeObject(),
    };
  }
}

module.exports = new UserService();
