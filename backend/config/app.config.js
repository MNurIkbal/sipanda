const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    connectionString: process.env.DATABASE_URL ,
    host: process.env.DB_HOST ,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER ,
    password: process.env.DB_PASSWORD ,
    name: process.env.DB_NAME ,
  },
  jwtSecret: process.env.JWT_SECRET || 'sipandu_super_secret_jwt_key_2027',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxFileSize: 25 * 1024 * 1024, // 25 MB
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000'
};
