require('dotenv').config();
const { Pool } = require('pg');

/**
 * Normalize PostgreSQL credentials before they reach node-postgres.
 * In particular, pg's SCRAM implementation requires password to be a string.
 * Do not pass an undefined password through a connectionString configuration.
 */
function poolConfig() {
  const ssl = process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: false }
    : (process.env.NODE_ENV === 'production' && process.env.DB_SSL !== 'false'
      ? { rejectUnauthorized: false }
      : false);

  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim()) {
    let url;
    try {
      url = new URL(process.env.DATABASE_URL.trim());
    } catch {
      throw new Error('DATABASE_URL tidak valid. Gunakan format postgresql://user:password@host:5432/justfriends');
    }

    if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
      throw new Error('DATABASE_URL harus menggunakan protokol postgres:// atau postgresql://');
    }

    // Decode credentials safely; absent password becomes an explicit empty string.
    let username = '';
    let password = '';
    let database = '';
    try {
      username = decodeURIComponent(url.username || '');
      password = decodeURIComponent(url.password || '');
      database = decodeURIComponent((url.pathname || '').replace(/^\/+/, ''));
    } catch {
      throw new Error('Username, password, atau nama database di DATABASE_URL memiliki URL encoding yang tidak valid');
    }

    return {
      host: url.hostname || 'localhost',
      port: Number(url.port || 5432),
      database: database || 'justfriends',
      user: username || 'postgres',
      password: String(password ?? ''),
      ssl,
    };
  }

  return {
    host: String(process.env.PGHOST || 'localhost'),
    port: Number(process.env.PGPORT || 5432),
    database: String(process.env.PGDATABASE || 'justfriends'),
    user: String(process.env.PGUSER || 'postgres'),
    password: String(process.env.PGPASSWORD ?? ''),
    ssl,
  };
}

const config = poolConfig();
if (typeof config.password !== 'string') {
  throw new TypeError('Password PostgreSQL harus berupa string. Periksa DATABASE_URL/PGPASSWORD pada backend/.env');
}

const pool = new Pool({
  ...config,
  connectionTimeoutMillis: 8000,
  max: 10,
});

pool.on('error', e => console.error('PostgreSQL pool error:', e.message));
module.exports = pool;
