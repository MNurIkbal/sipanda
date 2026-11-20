const userRepository = require('../repositories/user.repository');
const { validatePasswordSecurity, hashPassword, verifyPassword } = require('../utils/password.util');

class UserService {
  async authenticate(loginIdentifier, password) {
    if (!loginIdentifier || !password) {
      throw new Error('Email dan password wajib diisi!');
    }

    // Cari user berdasarkan email
    const user = await userRepository.findByEmail(loginIdentifier);
    if (!user) {
      throw new Error('Email atau password tidak sesuai!');
    }

    const isValid = verifyPassword(password, user.password_hash);
    if (!isValid) {
      throw new Error('Email atau password tidak sesuai!');
    }

    return {
      user: user.toSafeObject(),
      token: `jwt-token-sipandu-${user.id}-${Date.now()}`,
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
    // Validasi field wajib: email, password, full_name, role
    if (!userData.email || !userData.email.trim()) {
      throw new Error('Email akun wajib diisi!');
    }

    // Validasi format email dasar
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

    // Validasi role valid
    const allowedRoles = ['biro_01', 'ppk', 'superadmin', 'delegate'];
    if (!allowedRoles.includes(userData.role)) {
      throw new Error(`Role "${userData.role}" tidak valid!`);
    }

    // Validasi aturan password: min 8 karakter, huruf besar & kecil
    const passwordCheck = validatePasswordSecurity(userData.password);
    if (!passwordCheck.valid) {
      throw new Error(passwordCheck.message);
    }

    // Periksa keunikan email (Email tidak boleh sama / harus unik)
    const existingEmail = await userRepository.findByEmail(userData.email);
    if (existingEmail) {
      throw new Error(`Email "${userData.email}" sudah terdaftar di sistem! Silakan gunakan email lain.`);
    }

    // Periksa keunikan nama lengkap (Nama tidak boleh sama / harus unik)
    const existingName = await userRepository.findByName(userData.full_name);
    if (existingName) {
      throw new Error(`Nama pengguna "${userData.full_name}" sudah terdaftar di sistem! Silakan gunakan nama lengkap lain.`);
    }

    // Validasi khusus Role Delegate:
    // Wajib memilih akun Biro 01 yang didelegasikan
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

      // Aturan: 1 akun delegate hanya untuk 1 biro 01, dan 1 akun biro 01 hanya boleh memiliki 1 delegate (tidak boleh 2 atau lebih)
      const existingDelegate = await userRepository.findDelegateByBiro01Id(delegate_for_user_id);
      if (existingDelegate) {
        throw new Error(`Akun Biro 01 "${targetBiro.full_name}" sudah memiliki akun delegate (${existingDelegate.full_name}). 1 akun Biro 01 hanya boleh memiliki 1 akun delegate!`);
      }
    }

    // Enkripsi password menggunakan SHA-256 salted hash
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

    // Periksa keunikan email jika diubah
    if (userData.email && userData.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(userData.email.trim())) {
        throw new Error('Format email tidak valid!');
      }

      const existing = await userRepository.findByEmail(userData.email);
      if (existing && existing.id !== parseInt(id, 10)) {
        throw new Error(`Email "${userData.email}" sudah digunakan oleh pengguna lain!`);
      }
    }

    // Periksa keunikan nama jika diubah
    if (userData.full_name && userData.full_name.trim().toLowerCase() !== user.full_name.toLowerCase()) {
      const existingName = await userRepository.findByName(userData.full_name);
      if (existingName && existingName.id !== parseInt(id, 10)) {
        throw new Error(`Nama pengguna "${userData.full_name}" sudah digunakan oleh pengguna lain!`);
      }
    }

    // Validasi jika role diubah ke delegate atau delegate_for_user_id diubah
    const targetRole = userData.role || user.role;
    let delegate_for_user_id = user.delegate_for_user_id;

    if (targetRole === 'delegate') {
      const selectedDelegateFor = userData.delegate_for_user_id || user.delegate_for_user_id;
      if (!selectedDelegateFor) {
        throw new Error('Untuk role Delegate, akun Biro 01 yang didelegasikan wajib dipilih!');
      }

      delegate_for_user_id = parseInt(selectedDelegateFor, 10);
      const targetBiro = await userRepository.findById(delegate_for_user_id);
      if (!targetBiro || targetBiro.role !== 'biro_01') {
        throw new Error('Akun yang didelegasikan harus merupakan pengguna dengan role Biro 01!');
      }

      const existingDelegate = await userRepository.findDelegateByBiro01Id(delegate_for_user_id);
      if (existingDelegate && existingDelegate.id !== parseInt(id, 10)) {
        throw new Error(`Akun Biro 01 "${targetBiro.full_name}" sudah memiliki akun delegate (${existingDelegate.full_name}). 1 akun Biro 01 hanya boleh memiliki 1 akun delegate!`);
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

    // Generate secure random token untuk link reset password
    const crypto = require('crypto');
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresInMinutes = 15;
    const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;

    // Simpan di in-memory store token (key: resetToken)
    if (!global.sipanduResetTokens) {
      global.sipanduResetTokens = new Map();
    }

    // Hapus token lama untuk email yang sama jika ada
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

    // Buat URL reset password menuju frontend
    const frontendBase = process.env.FRONTEND_URL || 'https://sipanda.asiasistem.com';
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

    // Verifikasi token
    await this.verifyResetToken(token, email);

    const record = global.sipanduResetTokens.get(token);

    // Validasi aturan password baru
    const passwordCheck = validatePasswordSecurity(newPassword);
    if (!passwordCheck.valid) {
      throw new Error(passwordCheck.message);
    }

    const newHash = hashPassword(newPassword);
    const updated = await userRepository.updatePassword(record.userId, newHash);

    // Hapus token setelah berhasil digunakan
    global.sipanduResetTokens.delete(token);

    return {
      success: true,
      user: updated.toSafeObject(),
    };
  }
}

module.exports = new UserService();
