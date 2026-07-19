import { describe, expect, it } from 'vitest';
import {
  americanToDecimal, assessPublication, combinedIssues, decimalToAmerican,
  expectedValue, fairOdds, fractionalToDecimal, pairCorrelation,
  removeProportionalMargin, simulateCombined,
} from './model';
import { allSelections } from '../data/demo';

describe('probability model', () => {
  it('calculates fair odds and EV', () => {
    expect(fairOdds(.5)).toBe(2);
    expect(expectedValue(.62, 1.8)).toBeCloseTo(.116);
  });

  it('rejects invalid probabilities and odds', () => {
    expect(() => fairOdds(0)).toThrow(RangeError);
    expect(() => expectedValue(.5, 1)).toThrow(RangeError);
  });

  it('converts American and fractional odds', () => {
    expect(americanToDecimal(150)).toBe(2.5);
    expect(americanToDecimal(-200)).toBe(1.5);
    expect(decimalToAmerican(2.5)).toBe(150);
    expect(fractionalToDecimal(3, 2)).toBe(2.5);
  });

  it('removes a bookmaker margin proportionally', () => {
    const result = removeProportionalMargin([1.91, 1.91]);
    expect(result.overround).toBeGreaterThan(0);
    expect(result.probabilities[0]).toBeCloseTo(.5);
    expect(result.probabilities.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
  });

  it('detects shared positive match factors', () => {
    const goals = allSelections.find(s => s.id === 'b04-goals')!;
    const btts = allSelections.find(s => s.id === 'b04-btts')!;
    expect(pairCorrelation(goals, btts)).toBeGreaterThan(.3);
  });

  it('simulates a bounded combined probability', () => {
    const picks = ['rm-corners','rm-goals','sev-cards'].map(id => allSelections.find(s => s.id === id)!);
    const result = simulateCombined(picks, 5000);
    expect(result.probability).toBeGreaterThan(0);
    expect(result.probability).toBeLessThan(Math.min(...picks.map(p => p.probability)));
    expect(result.offeredOdds).toBeGreaterThan(1);
  });

  it('is deterministic when the simulation seed is fixed', () => {
    const picks = ['rm-corners','rm-goals'].map(id => allSelections.find(s => s.id === id)!);
    expect(simulateCombined(picks, 5000, 42)).toEqual(simulateCombined(picks, 5000, 42));
  });

  it('blocks contradictory selections', () => {
    const base = allSelections[0];
    const first = { ...base, id:'a', shortLabel:'Local gana', incompatibleWith:['b'] };
    const second = { ...base, id:'b', shortLabel:'Local no gana', incompatibleWith:['a'] };
    expect(combinedIssues([first, second])).toHaveLength(2);
    expect(simulateCombined([first, second], 1000).blocked).toBe(true);
  });

  it('publishes only when edge survives uncertainty and data guards', () => {
    const strong = assessPublication({probability:.62, decimalOdds:1.9, noVigProbability:.53, uncertainty:.03, dataQuality:92, oddsAgeMinutes:3});
    const stale = assessPublication({probability:.62, decimalOdds:1.9, noVigProbability:.53, uncertainty:.03, dataQuality:92, oddsAgeMinutes:40});
    expect(strong.status).toBe('Publicar');
    expect(stale.status).toBe('No publicar');
    expect(stale.reasons).toContain('La cuota está desactualizada.');
  });
});
