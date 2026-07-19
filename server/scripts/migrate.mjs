import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';
import { fileURLToPath } from 'node:url';

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL no está configurada');

const local = /(?:localhost|127\.0\.0\.1)/.test(connectionString);
const client = new Client({
  connectionString,
  ssl:process.env.DATABASE_SSL === 'disable' || local ? false : { rejectUnauthorized:process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' },
});
const migrationsDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../infra/postgres/migrations');

await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY,
    checksum text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const files = (await fs.readdir(migrationsDirectory)).filter(name => name.endsWith('.sql')).sort();
  for (const name of files) {
    const sql = await fs.readFile(path.join(migrationsDirectory,name),'utf8');
    const checksum = crypto.createHash('sha256').update(sql).digest('hex');
    const executableSql = sql
      .replace(/^\s*BEGIN\s*;\s*/i, '')
      .replace(/\s*COMMIT\s*;\s*$/i, '');
    const existing = await client.query('SELECT checksum FROM schema_migrations WHERE name = $1',[name]);
    if (existing.rowCount) {
      if (existing.rows[0].checksum !== checksum) throw new Error(`La migración aplicada ${name} fue modificada`);
      console.log(`omitida ${name}`);
      continue;
    }
    await client.query('BEGIN');
    try {
      await client.query(executableSql);
      await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)',[name,checksum]);
      await client.query('COMMIT');
      console.log(`aplicada ${name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
} finally {
  await client.end();
}
