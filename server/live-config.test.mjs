import { describe, expect, it, vi } from 'vitest';
import { LiveConfigurationError, parseLiveConfiguration } from './live-config.mjs';
import { createLiveService } from './live-service.mjs';

describe('API-Football live configuration', () => {
  it('parses a strict allowlist without adding fallback leagues', () => {
    const configuration = parseLiveConfiguration({
      API_FOOTBALL_LEAGUE_IDS:'1,71,1',
      API_FOOTBALL_ALLOWED_STATUSES:'NS,LIVE',
    });
    expect(configuration.valid).toBe(true);
    expect(configuration.leagueIds).toEqual([1,71]);
    expect(configuration.allowedStatuses).toEqual(['NS','LIVE']);
  });

  it('keeps an empty league configuration empty and invalid', () => {
    const configuration = parseLiveConfiguration({
      API_FOOTBALL_LEAGUE_IDS:'  ',
      API_FOOTBALL_ALLOWED_STATUSES:'NS',
    });
    expect(configuration.valid).toBe(false);
    expect(configuration.leagueIds).toEqual([]);
    expect(configuration.errors).toContainEqual({code:'missing_league_ids',field:'API_FOOTBALL_LEAGUE_IDS'});
  });

  it('does not call API-Football when the league allowlist is empty', async () => {
    const leagueMetadata = vi.fn();
    const service = createLiveService({
      API_FOOTBALL_KEY:'local-test-key',
      API_FOOTBALL_LEAGUE_IDS:'',
      API_FOOTBALL_ALLOWED_STATUSES:'NS',
    },{
      apiFootball:{configured:true,leagueMetadata},
      oddsApi:{configured:false},
      store:{configured:false},
    });
    await expect(service.dashboard({date:'2026-07-18',timezone:'America/Costa_Rica'})).rejects.toBeInstanceOf(LiveConfigurationError);
    expect(leagueMetadata).not.toHaveBeenCalled();
  });

  it('rejects excluded statuses in configuration', () => {
    const configuration = parseLiveConfiguration({
      API_FOOTBALL_LEAGUE_IDS:'1',
      API_FOOTBALL_ALLOWED_STATUSES:'NS,FT',
    });
    expect(configuration.valid).toBe(false);
    expect(configuration.allowedStatuses).toEqual(['NS']);
  });
});
