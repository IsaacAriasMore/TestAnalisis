CREATE TABLE provider_payload_snapshots (
  id bigserial PRIMARY KEY,
  provider text NOT NULL,
  endpoint text NOT NULL,
  fetched_at timestamptz NOT NULL,
  checksum text NOT NULL,
  payload jsonb NOT NULL,
  request_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (provider, checksum)
);
CREATE INDEX provider_payload_time_idx ON provider_payload_snapshots (provider, fetched_at DESC);

CREATE TABLE live_dashboard_snapshots (
  id bigserial PRIMARY KEY,
  snapshot_date date NOT NULL,
  timezone text NOT NULL,
  fetched_at timestamptz NOT NULL,
  payload jsonb NOT NULL
);
CREATE INDEX live_dashboard_lookup_idx ON live_dashboard_snapshots (snapshot_date, timezone, fetched_at DESC);

CREATE TRIGGER provider_payload_snapshots_immutable
  BEFORE UPDATE OR DELETE ON provider_payload_snapshots
  FOR EACH ROW EXECUTE FUNCTION prevent_immutable_change();
CREATE TRIGGER live_dashboard_snapshots_immutable
  BEFORE UPDATE OR DELETE ON live_dashboard_snapshots
  FOR EACH ROW EXECUTE FUNCTION prevent_immutable_change();
