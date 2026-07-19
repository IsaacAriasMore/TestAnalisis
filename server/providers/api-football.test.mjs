import { describe, expect, it } from 'vitest';
import { createApiFootballClient } from './api-football.mjs';

describe('API-Football request scoping', () => {
  it('requests fixtures with a league-specific season and status filter', async () => {
    const urls = [];
    const client = createApiFootballClient({
      apiKey:'local-test-key',
      fetcher:async url => { urls.push(new URL(url)); return {errors:[],response:[]}; },
    });
    await client.fixturesForLeague({
      date:'2026-07-18',timezone:'America/Costa_Rica',league:1,season:2026,statuses:['NS','LIVE'],
    });
    expect(urls).toHaveLength(1);
    expect(urls[0].pathname).toBe('/fixtures');
    expect(Object.fromEntries(urls[0].searchParams)).toEqual({
      date:'2026-07-18',timezone:'America/Costa_Rica',league:'1',season:'2026',status:'NS-LIVE',
    });
  });

  it('resolves metadata for one league at a time', async () => {
    const urls = [];
    const client = createApiFootballClient({
      apiKey:'local-test-key',
      fetcher:async url => { urls.push(new URL(url)); return {errors:[],response:[]}; },
    });
    await client.leagueMetadata(39);
    expect(Object.fromEntries(urls[0].searchParams)).toEqual({id:'39'});
  });

  it('exposes a safe provider code when the plan blocks a season', async () => {
    const client = createApiFootballClient({
      apiKey:'local-test-key',
      fetcher:async () => ({errors:{plan:'provider detail'},response:[]}),
    });
    await expect(client.leagueMetadata(1)).rejects.toMatchObject({status:403,providerCode:'plan'});
  });
});
