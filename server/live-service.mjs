import { createApiFootballClient } from './providers/api-football.mjs';
import { createOddsApiClient } from './providers/odds-api.mjs';
import {
  attachOdds, filterAllowedFixtures, localDayUtcRange, normalizeFixture, normalizeInjury,
  normalizeLineup, normalizeProviderPrediction, normalizeRecentFixture, resolveCurrentSeason,
} from './live-data.mjs';
import { assertLiveConfiguration, parseLiveConfiguration } from './live-config.mjs';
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
      if (entries.size > 500) for (const [entryKey, entry] of entries) if (entry.expiresAt <= now) entries.delete(entryKey);
      return { value, cache:'miss' };
    },
  };
};

const parseSportKeys = value => String(value || '').split(',').map(key => key.trim()).filter(key => /^[a-z0-9_]{3,80}$/.test(key));
const positiveMs = (value, fallback, minimum) => Math.max(minimum, Number.isFinite(Number(value)) ? Number(value) : fallback);
const dateInTimezone = (timezone, now) => new Intl.DateTimeFormat('en-CA', { timeZone:timezone, year:'numeric', month:'2-digit', day:'2-digit' }).format(now);

const mapLimit = async (items, limit, task) => {
  const results = new Array(items.length);
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await task(items[index], index);
    }
  };
  await Promise.all(Array.from({length:Math.min(limit,items.length)}, worker));
  return results;
};

const mergeFixtures = (scheduled, live) => {
  const byId = new Map(scheduled.map(fixture => [fixture.id,fixture]));
  live.forEach(fixture => byId.set(fixture.id,fixture));
  return [...byId.values()].sort((a,b) => a.timestamp - b.timestamp);
};

export const createLiveService = (environment = process.env, dependencies = {}) => {
  const configuration = parseLiveConfiguration(environment);
  const apiFootball = dependencies.apiFootball || createApiFootballClient({ apiKey:environment.API_FOOTBALL_KEY });
  const oddsApi = dependencies.oddsApi || createOddsApiClient({
    apiKey:environment.ODDS_API_KEY,
    regions:environment.ODDS_REGIONS || 'eu',
    markets:environment.ODDS_MARKETS || 'h2h,totals',
  });
  const oddsSportKeys = parseSportKeys(environment.ODDS_SPORT_KEYS);
  const cache = dependencies.cache || createTtlCache();
  const store = dependencies.store || createPostgresStore(environment);
  const now = dependencies.now || (() => new Date());
  const persist = promise => promise.catch(() => false);
  const oddsCacheMs = positiveMs(environment.ODDS_CACHE_MS,900_000,60_000);
  const metadataCacheMs = positiveMs(environment.API_FOOTBALL_METADATA_CACHE_MS,86_400_000,3_600_000);
  const fixtureCacheMs = positiveMs(environment.API_FOOTBALL_FIXTURE_CACHE_MS,21_600_000,60_000);
  const liveCacheMs = positiveMs(environment.API_FOOTBALL_LIVE_CACHE_MS,60_000,30_000);

  const status = () => ({
    fixtures:apiFootball.configured && configuration.valid,
    statistics:apiFootball.configured,
    lineups:apiFootball.configured,
    injuries:apiFootball.configured,
    providerPredictions:apiFootball.configured,
    odds:oddsApi.configured && oddsSportKeys.length > 0,
    oddsSports:oddsSportKeys,
    storage:store.configured,
    configuration:{
      valid:configuration.valid,
      errors:configuration.errors,
      leagueIds:configuration.leagueIds,
      allowedStatuses:configuration.allowedStatuses,
    },
  });

  return {
    status,

    async dashboard({ date, timezone }) {
      assertLiveConfiguration(configuration);
      if (!apiFootball.configured) throw new ProviderError('API-Football no configurado', 424);
      const cacheKey = `dashboard:${date}:${timezone}:${configuration.leagueIds.join('-')}:${configuration.allowedStatuses.join('-')}`;
      return cache.get(cacheKey, 30_000, async () => {
        const fetchedAt = now().toISOString();
        const warnings = [];
        const fixtureCacheStates = [];

        const leagueResults = await mapLimit(configuration.leagueIds,4,async leagueId => {
          try {
            const metadataCached = await cache.get(`league-metadata:${leagueId}`,metadataCacheMs,()=>apiFootball.leagueMetadata(leagueId));
            void persist(store.savePayload('API-Football','/leagues',metadataCached.value,{league:leagueId}));
            const season = resolveCurrentSeason(metadataCached.value,date);
            if (!season) return { fixtures:[], warning:`La liga ${leagueId} no tiene una temporada actual en los metadatos.` };
            const fixturesCached = await cache.get(
              `fixtures:${date}:${timezone}:${leagueId}:${season}:${configuration.allowedStatuses.join('-')}`,
              fixtureCacheMs,
              ()=>apiFootball.fixturesForLeague({ date,timezone,league:leagueId,season,statuses:configuration.allowedStatuses }),
            );
            fixtureCacheStates.push(fixturesCached.cache);
            void persist(store.savePayload('API-Football','/fixtures',fixturesCached.value,{
              date,timezone,league:leagueId,season,statuses:configuration.allowedStatuses,
            }));
            const fixtures = filterAllowedFixtures((fixturesCached.value.response || []).map(normalizeFixture),configuration);
            return { fixtures };
          } catch (error) {
            const warning = error instanceof ProviderError && error.providerCode === 'plan'
              ? `La liga ${leagueId} no está disponible con el plan actual de API-Football.`
              : `La liga ${leagueId} no respondió y fue omitida.`;
            return { fixtures:[], warning };
          }
        });

        const scheduledFixtures = leagueResults.flatMap(result => result.fixtures);
        warnings.push(...leagueResults.map(result => result.warning).filter(Boolean));
        let liveFixtures = [];
        if (date === dateInTimezone(timezone,now())) {
          try {
            const liveCached = await cache.get(
              `live:${timezone}:${configuration.leagueIds.join('-')}`,
              liveCacheMs,
              ()=>apiFootball.liveFixtures(configuration.leagueIds,timezone),
            );
            fixtureCacheStates.push(liveCached.cache);
            void persist(store.savePayload('API-Football','/fixtures?live=allowed',liveCached.value,{
              timezone,leagues:configuration.leagueIds,statuses:configuration.allowedStatuses,
            }));
            liveFixtures = filterAllowedFixtures((liveCached.value.response || []).map(normalizeFixture),configuration);
          } catch {
            warnings.push('La actualización de partidos en vivo no respondió; se conserva el calendario filtrado.');
          }
        }

        let fixtures = filterAllowedFixtures(mergeFixtures(scheduledFixtures,liveFixtures),configuration);
        if (store.configured) {
          try {
            const ingestionId = await store.saveFixtures(date,timezone,fixtures);
            const persisted = await store.readDashboardFixtures(
              date,timezone,configuration.leagueIds,configuration.allowedStatuses,ingestionId,
            );
            fixtures = filterAllowedFixtures(persisted || [],configuration);
          } catch {
            warnings.push('PostgreSQL no respondió; el dashboard usa únicamente la ingesta filtrada en memoria.');
          }
        }

        let oddsMeta = { configured:oddsApi.configured, available:false, matched:0, failures:0 };
        if (oddsApi.configured && oddsSportKeys.length) {
          try {
            const range = localDayUtcRange(date,timezone);
            const oddsCached = await cache.get(`odds:${date}:${timezone}:${oddsSportKeys.join(',')}`,oddsCacheMs,()=>oddsApi.oddsForSports(oddsSportKeys,range.from,range.to));
            const oddsPayload = oddsCached.value;
            void persist(store.savePayload('The Odds API','/sports/*/odds',oddsPayload,{date,timezone,sports:oddsSportKeys}));
            fixtures = attachOdds(fixtures,oddsPayload.events);
            oddsMeta = { configured:true,available:true,matched:fixtures.filter(fixture => fixture.odds).length,failures:oddsPayload.failures };
            if (oddsPayload.failures) warnings.push(`${oddsPayload.failures} ligas de cuotas no respondieron.`);
          } catch {
            warnings.push('Las cuotas no están disponibles temporalmente; los partidos siguen siendo datos reales.');
          }
        } else {
          warnings.push(oddsApi.configured ? 'Configura ODDS_SPORT_KEYS para enlazar cuotas.' : 'The Odds API no está configurada; se muestran partidos sin comparación de cuotas.');
        }

        const dashboard = {
          mode:'live',date,timezone,fetchedAt,
          filters:{ leagueIds:configuration.leagueIds,allowedStatuses:configuration.allowedStatuses },
          sources:{
            fixtures:{provider:'API-Football',live:true,count:fixtures.length,cache:fixtureCacheStates.length && fixtureCacheStates.every(value => value === 'hit') ? 'hit' : 'miss'},
            odds:{provider:'The Odds API',...oddsMeta},
          },
          warnings:[...new Set(warnings)],fixtures,
        };
        void persist(store.saveDashboard(date,timezone,dashboard));
        return dashboard;
      });
    },

    async fixtureAnalysis({ fixture, home, away }) {
      assertLiveConfiguration(configuration);
      if (!apiFootball.configured) throw new ProviderError('API-Football no configurado',424);
      const cacheKey = `fixture-analysis:${fixture}:${home}:${away}`;
      return cache.get(cacheKey,180_000,async () => {
        const requests = {
          homeForm:apiFootball.recentFixtures(home,5), awayForm:apiFootball.recentFixtures(away,5),
          lineups:apiFootball.fixtureLineups(fixture), injuries:apiFootball.fixtureInjuries(fixture),
          prediction:apiFootball.fixturePredictions(fixture), odds:apiFootball.fixtureOdds(fixture),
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
        const coverage = Object.fromEntries(keys.map((key,index) => [key,settled[index].status === 'fulfilled']));
        return {
          mode:'live',fixture,fetchedAt:now().toISOString(),coverage,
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
