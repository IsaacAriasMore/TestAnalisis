import { fetchJsonWithRetry, ProviderError } from '../lib.mjs';

const API_BASE = 'https://api.the-odds-api.com/v4';

export const createOddsApiClient = ({ apiKey, regions = 'eu', markets = 'h2h,totals', fetcher = fetchJsonWithRetry } = {}) => {
  const oddsForSport = async (sport, from, to) => {
    if (!apiKey) throw new ProviderError('The Odds API no configurado', 424);
    const url = new URL(`${API_BASE}/sports/${sport}/odds`);
    url.searchParams.set('apiKey', apiKey);
    url.searchParams.set('regions', regions);
    url.searchParams.set('markets', markets);
    url.searchParams.set('oddsFormat', 'decimal');
    url.searchParams.set('dateFormat', 'iso');
    url.searchParams.set('commenceTimeFrom', from);
    url.searchParams.set('commenceTimeTo', to);
    return fetcher(url, {}, { provider:'The Odds API' });
  };

  return {
    configured: Boolean(apiKey),
    oddsForSports: async (sports, from, to) => {
      const settled = await Promise.allSettled(sports.map(sport => oddsForSport(sport, from, to)));
      const events = settled.flatMap(result => result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : []);
      const failures = settled.filter(result => result.status === 'rejected').length;
      if (sports.length && failures === sports.length) throw new ProviderError('The Odds API', 502);
      return { events, requestedSports:sports, failures };
    },
  };
};
