import pg from 'pg';
import { stableChecksum } from '../live-data.mjs';

const { Pool } = pg;

export const createPostgresStore = (environment = process.env) => {
  const connectionString = environment.DATABASE_URL;
  if (!connectionString) return {
    configured:false,
    savePayload:async () => false,
    saveDashboard:async () => false,
    health:async () => ({configured:false,reachable:false}),
  };

  const local = /(?:localhost|127\.0\.0\.1)/.test(connectionString);
  const pool = new Pool({
    connectionString,
    max:Number(environment.DATABASE_POOL_MAX || 5),
    idleTimeoutMillis:30_000,
    connectionTimeoutMillis:8_000,
    ssl:environment.DATABASE_SSL === 'disable' || local ? false : { rejectUnauthorized:environment.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' },
  });

  return {
    configured:true,
    async savePayload(provider, endpoint, payload, context = {}) {
      const checksum = stableChecksum(payload);
      await pool.query({
        text:`INSERT INTO provider_payload_snapshots (provider, endpoint, fetched_at, checksum, payload, request_context)
              VALUES ($1, $2, now(), $3, $4::jsonb, $5::jsonb)
              ON CONFLICT (provider, checksum) DO NOTHING`,
        values:[provider, endpoint, checksum, JSON.stringify(payload), JSON.stringify(context)],
      });
      return true;
    },
    async saveDashboard(date, timezone, payload) {
      await pool.query({
        text:`INSERT INTO live_dashboard_snapshots (snapshot_date, timezone, fetched_at, payload)
              VALUES ($1::date, $2, now(), $3::jsonb)`,
        values:[date, timezone, JSON.stringify(payload)],
      });
      return true;
    },
    async health() {
      try {
        await pool.query('SELECT 1');
        return {configured:true,reachable:true};
      } catch {
        return {configured:true,reachable:false};
      }
    },
  };
};
