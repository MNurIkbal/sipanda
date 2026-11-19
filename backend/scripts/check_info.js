const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function check() {
  const kat = await db.query('SELECT * FROM master_kategori ORDER BY id');
  console.log('KATEGORI:', kat.rows);
  const tag = await db.query('SELECT * FROM master_jenis_tagihan ORDER BY id');
  console.log('TAGIHAN:', tag.rows);
  const cols = await db.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'payment_documents'");
  console.log('COLS OF payment_documents:', cols.rows.map(c => c.column_name));
  await db.end();
}

check().catch(console.error);
