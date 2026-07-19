BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text,
  timezone text NOT NULL DEFAULT 'UTC',
  odds_format text NOT NULL DEFAULT 'decimal' CHECK (odds_format IN ('decimal','american','fractional')),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE TABLE user_roles (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  PRIMARY KEY (user_id, role_id)
);
CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL,
  external_id text NOT NULL UNIQUE,
  status text NOT NULL,
  valid_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE competitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, country_code)
);
CREATE TABLE seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id uuid NOT NULL REFERENCES competitions(id),
  label text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  UNIQUE (competition_id, label),
  CHECK (ends_on >= starts_on)
);
CREATE TABLE venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text,
  country_code text,
  surface text,
  altitude_m integer
);
CREATE TABLE referees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country_code text,
  UNIQUE (name, country_code)
);
CREATE TABLE teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country_code text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, country_code)
);
CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date_of_birth date,
  current_team_id uuid REFERENCES teams(id),
  position text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE team_provider_mappings (
  provider text NOT NULL,
  external_id text NOT NULL,
  team_id uuid NOT NULL REFERENCES teams(id),
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_to timestamptz,
  PRIMARY KEY (provider, external_id, valid_from)
);
CREATE TABLE player_provider_mappings (
  provider text NOT NULL,
  external_id text NOT NULL,
  player_id uuid NOT NULL REFERENCES players(id),
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_to timestamptz,
  PRIMARY KEY (provider, external_id, valid_from)
);

CREATE TABLE fixtures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES seasons(id),
  home_team_id uuid NOT NULL REFERENCES teams(id),
  away_team_id uuid NOT NULL REFERENCES teams(id),
  venue_id uuid REFERENCES venues(id),
  referee_id uuid REFERENCES referees(id),
  kickoff_at timestamptz NOT NULL,
  status text NOT NULL,
  stage text,
  aggregate_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  CHECK (home_team_id <> away_team_id)
);
CREATE INDEX fixtures_kickoff_idx ON fixtures (kickoff_at);
CREATE TABLE lineups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  team_id uuid NOT NULL REFERENCES teams(id),
  status text NOT NULL CHECK (status IN ('projected','confirmed')),
  formation text,
  observed_at timestamptz NOT NULL,
  source_provider text NOT NULL,
  UNIQUE (fixture_id, team_id, status, observed_at)
);
CREATE TABLE lineup_players (
  lineup_id uuid NOT NULL REFERENCES lineups(id),
  player_id uuid NOT NULL REFERENCES players(id),
  role text NOT NULL,
  position text,
  start_probability numeric(6,5),
  expected_minutes numeric(5,2),
  PRIMARY KEY (lineup_id, player_id),
  CHECK (start_probability IS NULL OR start_probability BETWEEN 0 AND 1)
);
CREATE TABLE injuries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id),
  status text NOT NULL,
  detail text,
  known_at timestamptz NOT NULL,
  valid_until timestamptz,
  source_provider text NOT NULL
);
CREATE TABLE suspensions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id),
  competition_id uuid REFERENCES competitions(id),
  reason text,
  known_at timestamptz NOT NULL,
  valid_until timestamptz,
  source_provider text NOT NULL
);
CREATE TABLE match_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  provider text NOT NULL,
  external_id text NOT NULL,
  occurred_at timestamptz NOT NULL,
  minute smallint,
  event_type text NOT NULL,
  team_id uuid REFERENCES teams(id),
  player_id uuid REFERENCES players(id),
  payload jsonb NOT NULL,
  UNIQUE (provider, external_id)
);
CREATE TABLE team_match_statistics (
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  team_id uuid NOT NULL REFERENCES teams(id),
  observed_at timestamptz NOT NULL,
  source_provider text NOT NULL,
  statistics jsonb NOT NULL,
  PRIMARY KEY (fixture_id, team_id, observed_at, source_provider)
);
CREATE TABLE player_match_statistics (
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  player_id uuid NOT NULL REFERENCES players(id),
  observed_at timestamptz NOT NULL,
  source_provider text NOT NULL,
  minutes numeric(5,2),
  statistics jsonb NOT NULL,
  PRIMARY KEY (fixture_id, player_id, observed_at, source_provider)
);
CREATE TABLE weather_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  observed_at timestamptz NOT NULL,
  forecast_for timestamptz NOT NULL,
  source_provider text NOT NULL,
  measurements jsonb NOT NULL,
  UNIQUE (fixture_id, observed_at, source_provider)
);

CREATE TABLE bookmakers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  UNIQUE (name, region)
);
CREATE TABLE markets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  settlement_rules_version text NOT NULL
);
CREATE TABLE market_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id uuid NOT NULL REFERENCES markets(id),
  outcome_key text NOT NULL,
  label text NOT NULL,
  parameters jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (market_id, outcome_key, parameters)
);
CREATE TABLE odds_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  bookmaker_id uuid NOT NULL REFERENCES bookmakers(id),
  outcome_id uuid NOT NULL REFERENCES market_outcomes(id),
  decimal_odds numeric(10,4) NOT NULL CHECK (decimal_odds > 1),
  observed_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  source_provider text NOT NULL,
  raw_payload_id uuid,
  UNIQUE (fixture_id, bookmaker_id, outcome_id, observed_at)
);
CREATE INDEX odds_lookup_idx ON odds_snapshots (fixture_id, outcome_id, observed_at DESC);

CREATE TABLE ingestion_payloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  endpoint text NOT NULL,
  external_request_id text,
  fetched_at timestamptz NOT NULL,
  checksum text NOT NULL,
  storage_uri text NOT NULL,
  processing_status text NOT NULL,
  UNIQUE (provider, checksum)
);
ALTER TABLE odds_snapshots ADD CONSTRAINT odds_raw_payload_fk FOREIGN KEY (raw_payload_id) REFERENCES ingestion_payloads(id);
CREATE TABLE feature_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  as_of timestamptz NOT NULL,
  transform_version text NOT NULL,
  features jsonb NOT NULL,
  data_quality numeric(5,2) NOT NULL CHECK (data_quality BETWEEN 0 AND 100),
  UNIQUE (fixture_id, as_of, transform_version)
);
CREATE TABLE model_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  version text NOT NULL,
  market_id uuid REFERENCES markets(id),
  artifact_uri text NOT NULL,
  training_cutoff timestamptz NOT NULL,
  metrics jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('candidate','approved','retired','rolled_back')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, version)
);
CREATE TABLE model_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id uuid NOT NULL REFERENCES fixtures(id),
  model_version_id uuid NOT NULL REFERENCES model_versions(id),
  feature_snapshot_id uuid NOT NULL REFERENCES feature_snapshots(id),
  generated_at timestamptz NOT NULL,
  published_at timestamptz,
  probability numeric(8,7) NOT NULL CHECK (probability BETWEEN 0 AND 1),
  uncertainty jsonb NOT NULL,
  explanation jsonb NOT NULL,
  correction_of uuid REFERENCES model_predictions(id)
);
CREATE TABLE prediction_legs (
  prediction_id uuid NOT NULL REFERENCES model_predictions(id),
  outcome_id uuid NOT NULL REFERENCES market_outcomes(id),
  marginal_probability numeric(8,7) NOT NULL,
  PRIMARY KEY (prediction_id, outcome_id)
);
CREATE TABLE recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prediction_id uuid NOT NULL REFERENCES model_predictions(id),
  odds_snapshot_id uuid NOT NULL REFERENCES odds_snapshots(id),
  status text NOT NULL,
  decision jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE recommendation_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recommendation_id uuid NOT NULL REFERENCES recommendations(id),
  observed_at timestamptz NOT NULL,
  state jsonb NOT NULL,
  UNIQUE (recommendation_id, observed_at)
);
CREATE TABLE results (
  fixture_id uuid PRIMARY KEY REFERENCES fixtures(id),
  settled_at timestamptz NOT NULL,
  home_score integer,
  away_score integer,
  payload jsonb NOT NULL
);
CREATE TABLE settlement_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recommendation_id uuid NOT NULL REFERENCES recommendations(id),
  result_status text NOT NULL,
  settled_at timestamptz NOT NULL,
  settlement_rules_version text NOT NULL,
  virtual_units numeric(12,4),
  UNIQUE (recommendation_id, settlement_rules_version)
);
CREATE TABLE data_quality_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text,
  severity text NOT NULL,
  status text NOT NULL,
  started_at timestamptz NOT NULL,
  resolved_at timestamptz,
  details jsonb NOT NULL
);
CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  request_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX audit_resource_idx ON audit_events (resource_type, resource_id, occurred_at DESC);

CREATE FUNCTION prevent_immutable_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$;
CREATE TRIGGER odds_snapshots_immutable BEFORE UPDATE OR DELETE ON odds_snapshots FOR EACH ROW EXECUTE FUNCTION prevent_immutable_change();
CREATE TRIGGER audit_events_immutable BEFORE UPDATE OR DELETE ON audit_events FOR EACH ROW EXECUTE FUNCTION prevent_immutable_change();
CREATE FUNCTION protect_published_prediction() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR OLD.published_at IS NOT NULL THEN
    RAISE EXCEPTION 'published model predictions are immutable';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER model_predictions_published_immutable BEFORE UPDATE OR DELETE ON model_predictions FOR EACH ROW EXECUTE FUNCTION protect_published_prediction();

INSERT INTO roles (name) VALUES ('user'), ('admin') ON CONFLICT DO NOTHING;

COMMIT;
