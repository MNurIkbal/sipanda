const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    connectionString: process.env.DATABASE_URL ,
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "PasswordBaru123!",
    name: process.env.DB_NAME || "sipanda",
  },
  jwtSecret: process.env.JWT_SECRET || 'sipandu_super_secret_jwt_key_2027',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxFileSize: 25 * 1024 * 1024, // 25 MB
  frontendUrl: process.env.FRONTEND_URL || 'http://10.52.132.10:3000'
};
