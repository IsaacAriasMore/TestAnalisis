export const DASHBOARD_STATUSES = Object.freeze(['NS','TBD','1H','HT','2H','ET','BT','P','LIVE']);
export const EXCLUDED_STATUSES = Object.freeze(['FT','AET','PEN','PST','CANC','ABD','AWD','WO']);

const supportedStatus = new Set(DASHBOARD_STATUSES);

const split = value => String(value ?? '').split(',').map(item => item.trim()).filter(Boolean);

export class LiveConfigurationError extends Error {
  constructor(errors) {
    super('La selección de ligas de API-Football no está configurada correctamente.');
    this.name = 'LiveConfigurationError';
    this.status = 424;
    this.code = 'api_football_filters_not_configured';
    this.publicMessage = 'Configura API_FOOTBALL_LEAGUE_IDS y API_FOOTBALL_ALLOWED_STATUSES con valores permitidos.';
    this.errors = errors;
  }
}

export const parseLiveConfiguration = (environment = process.env) => {
  const errors = [];
  const rawLeagueIds = split(environment.API_FOOTBALL_LEAGUE_IDS);
  const invalidLeagueIds = rawLeagueIds.filter(value => !/^\d{1,8}$/.test(value) || Number(value) < 1);
  const leagueIds = [...new Set(rawLeagueIds.filter(value => !invalidLeagueIds.includes(value)).map(Number))];
  if (!rawLeagueIds.length) errors.push({ code:'missing_league_ids', field:'API_FOOTBALL_LEAGUE_IDS' });
  if (invalidLeagueIds.length) errors.push({ code:'invalid_league_ids', field:'API_FOOTBALL_LEAGUE_IDS' });

  const rawStatuses = split(environment.API_FOOTBALL_ALLOWED_STATUSES).map(value => value.toUpperCase());
  const invalidStatuses = rawStatuses.filter(value => !supportedStatus.has(value));
  const allowedStatuses = [...new Set(rawStatuses.filter(value => supportedStatus.has(value)))];
  if (!rawStatuses.length) errors.push({ code:'missing_statuses', field:'API_FOOTBALL_ALLOWED_STATUSES' });
  if (invalidStatuses.length) errors.push({ code:'invalid_statuses', field:'API_FOOTBALL_ALLOWED_STATUSES' });

  return {
    valid:errors.length === 0,
    errors,
    leagueIds,
    leagueIdSet:new Set(leagueIds.map(String)),
    allowedStatuses,
    allowedStatusSet:new Set(allowedStatuses),
  };
};

export const assertLiveConfiguration = configuration => {
  if (!configuration.valid) throw new LiveConfigurationError(configuration.errors);
  return configuration;
};
