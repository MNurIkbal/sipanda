const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function run() {
  try {
    // 1. Cek constraint CHECK pada kolom role
    console.log('--- Checking constraint on users.role ---');
    await db.query(`
      ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
      ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('biro_01', 'ppk', 'superadmin', 'delegate'));
    `);
    console.log('✅ users_role_check updated to include "delegate"');

    // 2. Tambah kolom delegate_for_user_id (referensi ke user biro_01) jika belum ada
    await db.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS delegate_for_user_id INT REFERENCES users(id) ON DELETE SET NULL;
    `);
    console.log('✅ Column delegate_for_user_id added or verified');

    // 3. Tambah UNIQUE constraint agar 1 akun biro_01 hanya boleh memiliki 1 akun delegate
    // Dan 1 akun delegate hanya untuk 1 biro_01
    // Menggunakan partial unique index: UNIQUE (delegate_for_user_id) WHERE delegate_for_user_id IS NOT NULL
    await db.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_unique_delegate_for 
      ON users (delegate_for_user_id) 
      WHERE delegate_for_user_id IS NOT NULL;
    `);
    console.log('✅ Unique index idx_users_unique_delegate_for verified');

    // 4. Pastikan full_name juga memiliki indeks/aturan unique jika diminta
    await db.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_unique_full_name 
      ON users (LOWER(TRIM(full_name)));
    `);
    console.log('✅ Unique index idx_users_unique_full_name verified');

    const cols = await db.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users'");
    console.log('Columns of users:', cols.rows.map(c => c.column_name));

    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

run();
