import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env file from backend directory or project root
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendEnvPath = path.resolve(__dirname, '../../.env');
const rootEnvPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: backendEnvPath });
dotenv.config({ path: rootEnvPath });

/**
 * Validates and normalizes environment variables.
 */
function validateAndLoadConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  // Port validation
  const rawPort = process.env.PORT || '5000';
  const port = parseInt(rawPort, 10);
  if (isNaN(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid PORT configuration: "${rawPort}". Must be a valid port number (1-65535).`);
  }

  // MongoDB URI validation
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/unipilot_ai';
  if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    throw new Error(`Invalid MONGODB_URI: Must start with "mongodb://" or "mongodb+srv://".`);
  }

  // Frontend URL for CORS
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

  // API Prefix
  const apiPrefix = process.env.API_PREFIX || '/api/v1';

  // JWT Secret validation (strict in production, permissive default with warning in development)
  let jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    if (isProduction) {
      throw new Error('JWT_SECRET is mandatory in production environment.');
    }
    jwtSecret = 'dev_fallback_jwt_secret_must_be_changed_in_production_32chars';
  } else if (jwtSecret.length < 16) {
    if (isProduction) {
      throw new Error('JWT_SECRET must be at least 16 characters long.');
    }
  }

  // BYOK Encryption key validation
  const rawEncryptionKey = process.env.API_KEY_ENCRYPTION_KEY;
  if (isProduction && (!rawEncryptionKey || rawEncryptionKey.length !== 64)) {
    throw new Error('API_KEY_ENCRYPTION_KEY must be a 64-character hex string (32 bytes) in production.');
  }

  return Object.freeze({
    env: nodeEnv,
    isProduction,
    isDevelopment: nodeEnv === 'development',
    isTest: nodeEnv === 'test',
    port,
    appUrl: process.env.APP_URL || `http://localhost:${port}`,
    frontendUrl,
    apiPrefix,
    database: {
      uri: mongoUri,
      name: process.env.DATABASE_NAME || 'unipilot_ai',
      options: {
        dbName: process.env.DATABASE_NAME || 'unipilot_ai',
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      },
    },
    cors: {
      origin: [frontendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-request-id'],
    },
    jwt: {
      secret: jwtSecret,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
    encryption: {
      key: rawEncryptionKey || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      algorithm: process.env.API_KEY_ENCRYPTION_ALGORITHM || 'aes-256-gcm',
    },
    storage: {
      provider: process.env.STORAGE_PROVIDER || 'local',
      localPath: process.env.STORAGE_LOCAL_PATH || './uploads',
      maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10),
    },
    rateLimit: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    },
  });
}

export const config = validateAndLoadConfig();
export default config;

