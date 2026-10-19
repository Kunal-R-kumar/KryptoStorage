import dotenv from 'dotenv';

dotenv.config();

const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'PASSWORD_PEPPER'];

if (process.env.NODE_ENV === 'production') {
  for (const key of required) {
    if (!process.env[key]) throw new Error(`Missing required environment variable ${key}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/kryptostorage',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-before-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-before-production',
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || '7d',
  passwordPepper: process.env.PASSWORD_PEPPER || 'dev-pepper',
  storageDriver: process.env.STORAGE_DRIVER || 'local',
  maxFileMb: Number(process.env.MAX_FILE_MB || 25),
  mysterySpellHash: process.env.MYSTERY_SPELL_HASH || '',
  youtube: {
    clientId: process.env.YOUTUBE_OAUTH_CLIENT_ID || '',
    clientSecret: process.env.YOUTUBE_OAUTH_CLIENT_SECRET || '',
    refreshToken: process.env.YOUTUBE_OAUTH_REFRESH_TOKEN || '',
    playlistId: process.env.MYSTERY_YOUTUBE_PLAYLIST_ID || ''
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET
  }
};
