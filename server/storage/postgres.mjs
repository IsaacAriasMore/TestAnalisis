import pg from 'pg';
import crypto from 'node:crypto';
import { stableChecksum } from '../live-data.mjs';

const { Pool } = pg;

export const createPostgresStore = (environment = process.env) => {
  const connectionString = environment.DATABASE_URL;
  if (!connectionString) return {
    configured:false,
    savePayload:async () => false,
    saveFixtures:async () => null,
    readDashboardFixtures:async () => null,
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
    async saveFixtures(date, timezone, fixtures) {
      const ingestionId = crypto.randomUUID();
      if (!fixtures.length) return ingestionId;
      const records = fixtures.map(fixture => ({
        fixture_id:Number(fixture.id),
        league_id:Number(fixture.league_id),
        league_name:fixture.league_name,
        season:Number(fixture.season),
        status_short:fixture.status_short,
        checksum:stableChecksum(fixture),
        payload:fixture,
      }));
      await pool.query({
        text:`INSERT INTO live_fixture_snapshots
              (ingestion_id, fixture_id, snapshot_date, timezone, fetched_at, league_id, league_name, season, status_short, checksum, payload)
              SELECT $1::uuid, row.fixture_id, $2::date, $3, now(), row.league_id, row.league_name,
                     row.season, row.status_short, row.checksum, row.payload
              FROM jsonb_to_recordset($4::jsonb) AS row(
                fixture_id bigint, league_id integer, league_name text, season integer,
                status_short text, checksum text, payload jsonb
              )
              ON CONFLICT (ingestion_id, fixture_id) DO NOTHING`,
        values:[ingestionId,date,timezone,JSON.stringify(records)],
      });
      return ingestionId;
    },
    async readDashboardFixtures(date, timezone, allowedLeagueIds, allowedStatuses, ingestionId) {
      const result = await pool.query({
        text:`SELECT payload
              FROM live_fixture_snapshots
              WHERE ingestion_id = $1::uuid
                AND snapshot_date = $2::date
                AND timezone = $3
                AND league_id = ANY($4::integer[])
                AND status_short = ANY($5::text[])
              ORDER BY (payload->>'timestamp')::bigint, fixture_id`,
        values:[ingestionId,date,timezone,allowedLeagueIds,allowedStatuses],
      });
      return result.rows.map(row => row.payload);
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
