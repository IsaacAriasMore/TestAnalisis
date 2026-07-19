import { createApiFootballClient } from './providers/api-football.mjs';
import { createOddsApiClient } from './providers/odds-api.mjs';
import {
  attachOdds, localDayUtcRange, normalizeFixture, normalizeInjury, normalizeLineup,
  normalizeProviderPrediction, normalizeRecentFixture,
} from './live-data.mjs';
import { ProviderError } from './lib.mjs';
import { createPostgresStore } from './storage/postgres.mjs';

const createTtlCache = () => {
  const entries = new Map();
  return {
    async get(key, ttlMs, load) {
      const now = Date.now();
      const cached = entries.get(key);
      if (cached && cached.expiresAt > now) return { value:cached.value, cache:'hit' };
      const value = await load();
      entries.set(key, { value, expiresAt:now + ttlMs });
      if (entries.size > 250) for (const [entryKey, entry] of entries) if (entry.expiresAt <= now) entries.delete(entryKey);
      return { value, cache:'miss' };
    },
  };
};

const parseSportKeys = value => String(value || '').split(',').map(key => key.trim()).filter(key => /^[a-z0-9_]{3,80}$/.test(key));

export const createLiveService = (environment = process.env) => {
  const apiFootball = createApiFootballClient({ apiKey:environment.API_FOOTBALL_KEY });
  const oddsApi = createOddsApiClient({
    apiKey:environment.ODDS_API_KEY,
    regions:environment.ODDS_REGIONS || 'eu',
    markets:environment.ODDS_MARKETS || 'h2h,totals',
  });
  const oddsSportKeys = parseSportKeys(environment.ODDS_SPORT_KEYS);
  const cache = createTtlCache();
  const store = createPostgresStore(environment);
  const persist = promise => promise.catch(() => false);
  const oddsCacheMs = Math.max(60_000, Number(environment.ODDS_CACHE_MS || 900_000));

  return {
    status() {
      return {
        fixtures:apiFootball.configured,
        statistics:apiFootball.configured,
        lineups:apiFootball.configured,
        injuries:apiFootball.configured,
        providerPredictions:apiFootball.configured,
        odds:oddsApi.configured && oddsSportKeys.length > 0,
        oddsSports:oddsSportKeys,
        storage:store.configured,
      };
    },

    async dashboard({ date, timezone }) {
      if (!apiFootball.configured) throw new ProviderError('API-Football no configurado', 424);
      const cacheKey = `dashboard:${date}:${timezone}`;
      return cache.get(cacheKey, 30_000, async () => {
        const fetchedAt = new Date().toISOString();
        const fixturesCached = await cache.get(`fixtures:${date}:${timezone}`,45_000,()=>apiFootball.fixturesByDate(date, timezone));
        const fixturesPayload = fixturesCached.value;
        void persist(store.savePayload('API-Football','/fixtures',fixturesPayload,{date,timezone}));
        let fixtures = (fixturesPayload.response || []).map(normalizeFixture).sort((a,b) => a.timestamp - b.timestamp);
        const warnings = [];
        let oddsMeta = { configured:oddsApi.configured, available:false, matched:0, failures:0 };

        if (oddsApi.configured && oddsSportKeys.length) {
          try {
            const range = localDayUtcRange(date, timezone);
            const oddsCached = await cache.get(`odds:${date}:${timezone}:${oddsSportKeys.join(',')}`,oddsCacheMs,()=>oddsApi.oddsForSports(oddsSportKeys, range.from, range.to));
            const oddsPayload = oddsCached.value;
            void persist(store.savePayload('The Odds API','/sports/*/odds',oddsPayload,{date,timezone,sports:oddsSportKeys}));
            fixtures = attachOdds(fixtures, oddsPayload.events);
            oddsMeta = { configured:true, available:true, matched:fixtures.filter(fixture => fixture.odds).length, failures:oddsPayload.failures };
            if (oddsPayload.failures) warnings.push(`${oddsPayload.failures} ligas de cuotas no respondieron.`);
          } catch {
            warnings.push('Las cuotas no están disponibles temporalmente; los partidos siguen siendo datos reales.');
          }
        } else {
          warnings.push(oddsApi.configured ? 'Configura ODDS_SPORT_KEYS para enlazar cuotas.' : 'The Odds API no está configurada; se muestran partidos sin comparación de cuotas.');
        }

        const dashboard = {
          mode:'live', date, timezone, fetchedAt,
          sources:{ fixtures:{provider:'API-Football', live:true, count:fixtures.length, cache:fixturesCached.cache}, odds:{provider:'The Odds API', ...oddsMeta} },
          warnings, fixtures,
        };
        void persist(store.saveDashboard(date,timezone,dashboard));
        return dashboard;
      });
    },

    async fixtureAnalysis({ fixture, home, away }) {
      if (!apiFootball.configured) throw new ProviderError('API-Football no configurado', 424);
      const cacheKey = `fixture-analysis:${fixture}:${home}:${away}`;
      return cache.get(cacheKey, 180_000, async () => {
        const requests = {
          homeForm:apiFootball.recentFixtures(home, 5),
          awayForm:apiFootball.recentFixtures(away, 5),
          lineups:apiFootball.fixtureLineups(fixture),
          injuries:apiFootball.fixtureInjuries(fixture),
          prediction:apiFootball.fixturePredictions(fixture),
          odds:apiFootball.fixtureOdds(fixture),
        };
        const keys = Object.keys(requests);
        const settled = await Promise.allSettled(Object.values(requests));
        settled.forEach((result,index) => {
          if (result.status === 'fulfilled') void persist(store.savePayload('API-Football',`/fixture-analysis/${keys[index]}`,result.value,{fixture,home,away}));
        });
        const value = key => {
          const index = keys.indexOf(key);
          return settled[index]?.status === 'fulfilled' ? settled[index].value : null;
        };
        const coverage = Object.fromEntries(keys.map((key,index) => [key, settled[index].status === 'fulfilled']));
        return {
          mode:'live', fixture, fetchedAt:new Date().toISOString(), coverage,
          homeForm:(value('homeForm')?.response || []).map(normalizeRecentFixture),
          awayForm:(value('awayForm')?.response || []).map(normalizeRecentFixture),
          lineups:(value('lineups')?.response || []).map(normalizeLineup),
          injuries:(value('injuries')?.response || []).map(normalizeInjury),
          providerPrediction:normalizeProviderPrediction(value('prediction')?.response?.[0]),
          providerOddsAvailable:Boolean(value('odds')?.response?.length),
        };
      });
    },
  };
};
