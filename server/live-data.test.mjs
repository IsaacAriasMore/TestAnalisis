import { describe, expect, it } from 'vitest';
import { attachOdds, canonicalTeamName, filterAllowedFixtures, localDayUtcRange, normalizeFixture, resolveCurrentSeason, summarizeOdds } from './live-data.mjs';
import { parseLiveConfiguration } from './live-config.mjs';
import { createPostgresStore } from './storage/postgres.mjs';
import { localDate } from './scheduler.mjs';

const rawFixture = {
  fixture:{id:10,date:'2026-07-19T01:00:00+00:00',timestamp:1784422800,status:{short:'NS',long:'Not Started',elapsed:null},venue:{name:'Estadio',city:'San José'}},
  league:{id:71,name:'Serie A',country:'Brazil',season:2026,round:'Round 15'},
  teams:{home:{id:1,name:'Flamengo',logo:'home.png'},away:{id:2,name:'Palmeiras FC',logo:'away.png'}}, goals:{home:null,away:null},
};
const rawOdds = {id:'event',sport_key:'soccer_brazil_campeonato',commence_time:'2026-07-19T01:00:00Z',home_team:'Flamengo',away_team:'Palmeiras',bookmakers:[
  {key:'a',title:'Casa A',last_update:'2026-07-18T18:00:00Z',markets:[{key:'h2h',outcomes:[{name:'Flamengo',price:2.1},{name:'Draw',price:3.2},{name:'Palmeiras',price:3.6}]}]},
  {key:'b',title:'Casa B',last_update:'2026-07-18T18:02:00Z',markets:[{key:'h2h',outcomes:[{name:'Flamengo',price:2.2},{name:'Draw',price:3.1},{name:'Palmeiras',price:3.5}]}]},
]};
const configuration = parseLiveConfiguration({
  API_FOOTBALL_LEAGUE_IDS:'1,71',
  API_FOOTBALL_ALLOWED_STATUSES:'NS,TBD,1H,HT,2H,ET,BT,P,LIVE',
});
const fixtureWith = ({league = 1,status = 'NS'} = {}) => normalizeFixture({
  ...rawFixture,
  fixture:{...rawFixture.fixture,status:{...rawFixture.fixture.status,short:status}},
  league:{...rawFixture.league,id:league,name:league === 1 ? 'World Cup' : 'Other League'},
});

describe('live football normalization', () => {
  it('canonicalizes provider-specific team suffixes', () => {
    expect(canonicalTeamName('  Palmeiras F.C. ')).toBe('palmeiras');
  });

  it('converts a Costa Rica local day to the correct UTC range', () => {
    const range = localDayUtcRange('2026-07-18','America/Costa_Rica');
    expect(range.from).toBe('2026-07-18T06:00:00.000Z');
    expect(range.to).toBe('2026-07-19T05:59:59.999Z');
  });

  it('normalizes fixture provenance and teams', () => {
    const fixture = normalizeFixture(rawFixture);
    expect(fixture.provider).toBe('API-Football');
    expect(fixture.home.name).toBe('Flamengo');
    expect(fixture).toMatchObject({league_id:71,league_name:'Serie A',season:2026,status_short:'NS'});
  });

  it('rejects an Australian league outside the allowlist', () => {
    expect(filterAllowedFixtures([fixtureWith({league:188})],configuration)).toEqual([]);
  });

  it('accepts the World Cup with league_id 1', () => {
    expect(filterAllowedFixtures([fixtureWith({league:1})],configuration)).toHaveLength(1);
  });

  it('does not show a finished fixture', () => {
    expect(filterAllowedFixtures([fixtureWith({league:1,status:'FT'})],configuration)).toEqual([]);
  });

  it('shows a not-started fixture', () => {
    expect(filterAllowedFixtures([fixtureWith({league:1,status:'NS'})],configuration)).toHaveLength(1);
  });

  it('selects the current season that contains the requested date', () => {
    const payload = {response:[{seasons:[
      {year:2025,start:'2025-08-01',end:'2026-05-31',current:true},
      {year:2026,start:'2026-06-01',end:'2026-12-31',current:true},
    ]}]};
    expect(resolveCurrentSeason(payload,'2026-07-18')).toBe(2026);
  });

  it('computes best prices and consensus no-vig probabilities', () => {
    const summary = summarizeOdds(rawOdds);
    const home = summary.markets[0].outcomes.find(outcome => outcome.label === 'Flamengo');
    expect(home.odds).toBe(2.2);
    expect(home.consensusProbability).toBeGreaterThan(.4);
    expect(home.consensusProbability).toBeLessThan(.5);
  });

  it('attaches odds only to an unambiguous fixture match', () => {
    const [fixture] = attachOdds([normalizeFixture(rawFixture)],[rawOdds]);
    expect(fixture.odds.sportKey).toBe('soccer_brazil_campeonato');
  });

  it('keeps persistence disabled when no database URL exists', async () => {
    const store = createPostgresStore({});
    expect(store.configured).toBe(false);
    await expect(store.savePayload('test','/test',{})).resolves.toBe(false);
  });

  it('uses the configured timezone for scheduled ingestion dates', () => {
    expect(localDate('America/Costa_Rica',new Date('2026-07-19T02:00:00Z'))).toBe('2026-07-18');
  });
});
