
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'https://smartbussystem-6zch.onrender.com',
  qrSecret: process.env.QR_SECRET,
};

if (!env.mongoUri) {
  throw new Error('MONGO_URI is missing');
}

if (!env.jwtSecret || !env.qrSecret) {
  throw new Error('JWT_SECRET or QR_SECRET is missing');
}

module.exports = env;
