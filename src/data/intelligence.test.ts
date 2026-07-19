import { describe, expect, it } from 'vitest';
import { matchIntelligence, weightedFormScore } from './intelligence';

describe('recent form intelligence', () => {
  it('uses exactly five previous matches for each side', () => {
    for (const analysis of Object.values(matchIntelligence)) {
      expect(analysis.homeForm).toHaveLength(5);
      expect(analysis.awayForm).toHaveLength(5);
    }
  });

  it('produces a bounded weighted score', () => {
    const analysis = matchIntelligence['rm-sev'];
    expect(weightedFormScore(analysis.homeForm)).toBeGreaterThan(0);
    expect(weightedFormScore(analysis.homeForm)).toBeLessThanOrEqual(100);
    expect(weightedFormScore(analysis.homeForm)).toBeGreaterThan(weightedFormScore(analysis.awayForm));
  });

  it('tracks player availability and expected minutes', () => {
    for (const analysis of Object.values(matchIntelligence)) {
      expect(analysis.players.length).toBeGreaterThan(0);
      for (const player of analysis.players) {
        expect(player.startProbability).toBeGreaterThanOrEqual(0);
        expect(player.startProbability).toBeLessThanOrEqual(1);
        expect(player.expectedMinutes).toBeGreaterThanOrEqual(0);
        expect(player.expectedMinutes).toBeLessThanOrEqual(90);
      }
    }
  });
});
