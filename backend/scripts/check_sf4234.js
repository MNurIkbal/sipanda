const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function run() {
  const res = await db.query('SELECT id, nomor_surat, bast_generated, bap_generated, bapp_generated, official_docs_data FROM payment_documents WHERE nomor_surat = $1', ['sf4234']);
  console.log('DOC:', JSON.stringify(res.rows[0], null, 2));
  process.exit(0);
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});
