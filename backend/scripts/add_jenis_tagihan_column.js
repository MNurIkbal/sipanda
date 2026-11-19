const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function run() {
  await db.query('ALTER TABLE payment_documents ADD COLUMN IF NOT EXISTS jenis_tagihan VARCHAR(150)');
  console.log('✅ ALTER TABLE SUCCESS: jenis_tagihan added');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
