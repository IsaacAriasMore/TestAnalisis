import { createHash } from 'node:crypto';

const removeProportionalMargin = decimalOdds => {
  const raw = decimalOdds.map(odds => 1 / odds);
  const total = raw.reduce((sum, probability) => sum + probability, 0);
  return { probabilities:raw.map(probability => probability / total), overround:total - 1 };
};

const ignoredTeamTokens = new Set(['fc','cf','sc','ac','afc','club','deportivo']);

export const canonicalTeamName = (name = '') => {
  const cleaned = String(name)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ')
    .trim().replace(/\b(?:a f c|f c|c f|s c|a c)$/, '').trim();
  return cleaned.split(/\s+/).filter(token => token && !ignoredTeamTokens.has(token)).join(' ');
};

export const localDayUtcRange = (date, timezone) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError('date must use YYYY-MM-DD');
  const [year, month, day] = date.split('-').map(Number);
  const offsetAt = instant => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone:timezone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23',
    }).formatToParts(instant).filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant.getTime();
  };
  const toUtc = (localYear, localMonth, localDay, localHour) => {
    const wallClock = Date.UTC(localYear, localMonth - 1, localDay, localHour);
    let instant = new Date(wallClock);
    for (let index = 0; index < 3; index++) instant = new Date(wallClock - offsetAt(instant));
    return instant;
  };
  const start = toUtc(year, month, day, 0);
  const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
  const end = toUtc(nextDate.getUTCFullYear(), nextDate.getUTCMonth() + 1, nextDate.getUTCDate(), 0);
  return { from:start.toISOString(), to:new Date(end.getTime() - 1).toISOString() };
};

export const normalizeFixture = (item) => ({
  id:String(item.fixture.id),
  provider:'API-Football',
  league_id:Number(item.league.id),
  league_name:item.league.name,
  season:Number(item.league.season),
  status_short:item.fixture.status?.short || 'NS',
  kickoff:item.fixture.date,
  timestamp:Number(item.fixture.timestamp),
  status:{ short:item.fixture.status?.short || 'NS', long:item.fixture.status?.long || 'Programado', elapsed:item.fixture.status?.elapsed ?? null },
  league:{ id:String(item.league.id), name:item.league.name, country:item.league.country, logo:item.league.logo || null, flag:item.league.flag || null, season:item.league.season, round:item.league.round || null },
  home:{ id:String(item.teams.home.id), name:item.teams.home.name, logo:item.teams.home.logo || null, goals:item.goals?.home ?? null, winner:item.teams.home.winner ?? null },
  away:{ id:String(item.teams.away.id), name:item.teams.away.name, logo:item.teams.away.logo || null, goals:item.goals?.away ?? null, winner:item.teams.away.winner ?? null },
  venue:{ name:item.fixture.venue?.name || null, city:item.fixture.venue?.city || null },
  referee:item.fixture.referee || null,
  odds:null,
});

export const resolveCurrentSeason = (payload, targetDate) => {
  const seasons = (payload?.response || []).flatMap(item => item.seasons || []).filter(season => season?.current === true && Number.isInteger(Number(season.year)));
  if (!seasons.length) return null;
  const timestamp = new Date(`${targetDate}T12:00:00Z`).getTime();
  const containing = seasons.filter(season => {
    const start = Date.parse(season.start || '');
    const end = Date.parse(season.end || '');
    return Number.isFinite(start) && Number.isFinite(end) && start <= timestamp && timestamp <= end + 86_399_999;
  });
  return Number((containing.length ? containing : seasons).sort((a,b) => Number(b.year) - Number(a.year))[0].year);
};

export const filterAllowedFixtures = (fixtures, configuration) => fixtures.filter(fixture =>
  configuration.leagueIdSet.has(String(fixture.league_id ?? fixture.league?.id)) &&
  configuration.allowedStatusSet.has(String(fixture.status_short ?? fixture.status?.short)),
);

const marketSummary = (event, marketKey) => {
  const books = (event.bookmakers || []).flatMap(bookmaker => (bookmaker.markets || [])
    .filter(market => market.key === marketKey)
    .map(market => ({ bookmaker, market })));
  if (!books.length) return null;
  const completeBooks = books.filter(({ market }) => market.outcomes?.length >= (marketKey === 'h2h' ? 2 : 2));
  const consensus = new Map();
  const best = new Map();
  for (const { bookmaker, market } of completeBooks) {
    const prices = market.outcomes.map(outcome => Number(outcome.price));
    if (prices.some(price => !Number.isFinite(price) || price <= 1)) continue;
    const normalized = removeProportionalMargin(prices).probabilities;
    market.outcomes.forEach((outcome, index) => {
      const key = `${outcome.name}|${outcome.point ?? ''}`;
      const values = consensus.get(key) || [];
      values.push(normalized[index]);
      consensus.set(key, values);
      const current = best.get(key);
      if (!current || Number(outcome.price) > current.odds) best.set(key, { odds:Number(outcome.price), bookmaker:bookmaker.title, lastUpdate:bookmaker.last_update, point:outcome.point ?? null, label:outcome.name });
    });
  }
  const outcomes = [...best.entries()].map(([key, value]) => {
    const probabilities = consensus.get(key) || [];
    return { ...value, consensusProbability:probabilities.length ? probabilities.reduce((sum, probability) => sum + probability, 0) / probabilities.length : null };
  });
  return outcomes.length ? { key:marketKey, bookmakerCount:new Set(completeBooks.map(item => item.bookmaker.key)).size, outcomes } : null;
};

export const summarizeOdds = (event) => {
  if (!event) return null;
  const markets = [marketSummary(event, 'h2h'), marketSummary(event, 'totals')].filter(Boolean);
  const updates = (event.bookmakers || []).map(bookmaker => bookmaker.last_update).filter(Boolean).sort();
  return markets.length ? { source:'The Odds API', sportKey:event.sport_key, lastUpdate:updates.at(-1) || null, markets } : null;
};

export const attachOdds = (fixtures, oddsEvents) => fixtures.map(fixture => {
  const home = canonicalTeamName(fixture.home.name);
  const away = canonicalTeamName(fixture.away.name);
  const candidates = oddsEvents.filter(event => canonicalTeamName(event.home_team) === home && canonicalTeamName(event.away_team) === away && Math.abs(new Date(event.commence_time).getTime() - new Date(fixture.kickoff).getTime()) <= 6 * 60 * 60 * 1000);
  return candidates.length === 1 ? { ...fixture, odds:summarizeOdds(candidates[0]) } : fixture;
});

export const normalizeRecentFixture = item => ({
  id:String(item.fixture.id), date:item.fixture.date, league:item.league.name,
  home:item.teams.home.name, away:item.teams.away.name,
  homeGoals:item.goals.home, awayGoals:item.goals.away,
  status:item.fixture.status.short,
});

export const normalizeLineup = item => ({
  team:{ id:String(item.team?.id ?? ''), name:item.team?.name || 'Equipo', logo:item.team?.logo || null },
  formation:item.formation || null,
  coach:item.coach ? { id:String(item.coach.id ?? ''), name:item.coach.name, photo:item.coach.photo || null } : null,
  starters:(item.startXI || []).map(entry => ({
    id:String(entry.player?.id ?? ''), name:entry.player?.name || 'Jugador', number:entry.player?.number ?? null,
    position:entry.player?.pos || null, grid:entry.player?.grid || null,
  })),
  substitutes:(item.substitutes || []).map(entry => ({
    id:String(entry.player?.id ?? ''), name:entry.player?.name || 'Jugador', number:entry.player?.number ?? null,
    position:entry.player?.pos || null,
  })),
});

export const normalizeInjury = item => ({
  player:{ id:String(item.player?.id ?? ''), name:item.player?.name || 'Jugador', photo:item.player?.photo || null },
  team:{ id:String(item.team?.id ?? ''), name:item.team?.name || 'Equipo', logo:item.team?.logo || null },
  reason:item.player?.reason || item.reason || 'No especificado',
  type:item.player?.type || item.type || null,
});

export const normalizeProviderPrediction = item => item ? ({
  source:'API-Football Predictions',
  advice:item.predictions?.advice || null,
  winner:item.predictions?.winner ? { id:String(item.predictions.winner.id ?? ''), name:item.predictions.winner.name, comment:item.predictions.winner.comment || null } : null,
  winOrDraw:item.predictions?.win_or_draw ?? null,
  underOver:item.predictions?.under_over || null,
  goals:item.predictions?.goals || null,
  percentages:item.predictions?.percent || null,
  comparison:item.comparison || null,
  notice:'Estimación del proveedor; no es una predicción calibrada por NexoBet ni una garantía.',
}) : null;

export const stableChecksum = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
