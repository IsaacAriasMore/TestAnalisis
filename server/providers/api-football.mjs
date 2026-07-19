import { fetchJsonWithRetry, ProviderError } from '../lib.mjs';

const API_BASE = 'https://v3.football.api-sports.io';

const assertPayload = (payload) => {
  const errors = payload?.errors;
  if (errors && (Array.isArray(errors) ? errors.length : Object.keys(errors).length)) {
    const providerCode = Array.isArray(errors) ? 'provider' : Object.keys(errors)[0] || 'provider';
    throw new ProviderError('API-Football', providerCode === 'plan' ? 403 : 502, providerCode);
  }
  return payload;
};

export const createApiFootballClient = ({ apiKey, fetcher = fetchJsonWithRetry } = {}) => {
  const request = async (endpoint, params = {}) => {
    if (!apiKey) throw new ProviderError('API-Football no configurado', 424);
    const url = new URL(`${API_BASE}${endpoint}`);
    for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    const payload = await fetcher(url, { headers:{ 'x-apisports-key':apiKey } }, { provider:'API-Football' });
    return assertPayload(payload);
  };

  return {
    configured: Boolean(apiKey),
    leagueMetadata: (league) => request('/leagues', { id:league }),
    fixturesForLeague: ({ date, timezone, league, season, statuses }) => request('/fixtures', {
      date, timezone, league, season, status:statuses.join('-'),
    }),
    liveFixtures: (leagueIds, timezone) => request('/fixtures', { live:leagueIds.join('-'), timezone }),
    fixtureDetails: (fixture) => request('/fixtures', { id:fixture }),
    fixtureLineups: (fixture) => request('/fixtures/lineups', { fixture }),
    fixtureInjuries: (fixture) => request('/injuries', { fixture }),
    fixturePredictions: (fixture) => request('/predictions', { fixture }),
    fixtureOdds: (fixture) => request('/odds', { fixture }),
    recentFixtures: (team, count = 5) => request('/fixtures', { team, last:count }),
  };
};
