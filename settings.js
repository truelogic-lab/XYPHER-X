import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.API_KEY;

if (!apiKey || apiKey.length < 32) {
  throw new Error('API_KEY must be configured and contain at least 32 characters.');
}

export default {
  botName: process.env.BOT_NAME || 'XYPHER-X',
  prefix: process.env.BOT_PREFIX || '.',
  port: Number(process.env.PORT || 3000),
  apiKey,
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
};
