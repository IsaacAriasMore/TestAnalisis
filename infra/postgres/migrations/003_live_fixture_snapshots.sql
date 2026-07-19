CREATE TABLE live_fixture_snapshots (
  id bigserial PRIMARY KEY,
  ingestion_id uuid NOT NULL,
  fixture_id bigint NOT NULL,
  snapshot_date date NOT NULL,
  timezone text NOT NULL,
  fetched_at timestamptz NOT NULL,
  league_id integer NOT NULL,
  league_name text NOT NULL,
  season integer NOT NULL,
  status_short text NOT NULL,
  checksum text NOT NULL,
  payload jsonb NOT NULL,
  UNIQUE (ingestion_id, fixture_id)
);

CREATE INDEX live_fixture_dashboard_idx
  ON live_fixture_snapshots (ingestion_id, snapshot_date, timezone, league_id, status_short);

CREATE INDEX live_fixture_audit_idx
  ON live_fixture_snapshots (league_id, fixture_id, fetched_at DESC);

CREATE TRIGGER live_fixture_snapshots_immutable
  BEFORE UPDATE OR DELETE ON live_fixture_snapshots
  FOR EACH ROW EXECUTE FUNCTION prevent_immutable_change();
