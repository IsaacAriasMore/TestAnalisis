import type { Selection, SimulationResult } from '../types';

export type PublicationStatus = 'Publicar' | 'Observar' | 'No publicar';

export interface PublicationInput {
  probability: number;
  decimalOdds: number;
  noVigProbability: number;
  uncertainty: number;
  dataQuality: number;
  oddsAgeMinutes: number;
  maxOddsAgeMinutes?: number;
  oddsActive?: boolean;
}

export interface PublicationAssessment {
  status: PublicationStatus;
  edge: number;
  conservativeEdge: number;
  expectedValue: number;
  conservativeExpectedValue: number;
  reasons: string[];
}

const assertProbability = (probability: number, label = 'probability') => {
  if (!Number.isFinite(probability) || probability <= 0 || probability >= 1) {
    throw new RangeError(`${label} must be greater than 0 and less than 1`);
  }
};

const assertDecimalOdds = (odds: number) => {
  if (!Number.isFinite(odds) || odds <= 1) throw new RangeError('decimal odds must be greater than 1');
};

export const fairOdds = (probability: number) => {
  assertProbability(probability);
  return 1 / probability;
};

export const impliedProbability = (decimalOdds: number) => {
  assertDecimalOdds(decimalOdds);
  return 1 / decimalOdds;
};

export const expectedValue = (probability: number, odds: number) => {
  assertProbability(probability);
  assertDecimalOdds(odds);
  return probability * odds - 1;
};

export const americanToDecimal = (americanOdds: number) => {
  if (!Number.isFinite(americanOdds) || americanOdds === 0) throw new RangeError('american odds cannot be zero');
  return americanOdds > 0 ? 1 + americanOdds / 100 : 1 + 100 / Math.abs(americanOdds);
};

export const decimalToAmerican = (decimalOdds: number) => {
  assertDecimalOdds(decimalOdds);
  return decimalOdds >= 2 ? Math.round((decimalOdds - 1) * 100) : Math.round(-100 / (decimalOdds - 1));
};

export const fractionalToDecimal = (numerator: number, denominator: number) => {
  if (!Number.isFinite(numerator) || numerator < 0 || !Number.isFinite(denominator) || denominator <= 0) {
    throw new RangeError('fractional odds require a non-negative numerator and positive denominator');
  }
  return 1 + numerator / denominator;
};

/** Retira el margen de un mercado completo mediante normalización proporcional. */
export const removeProportionalMargin = (decimalOdds: number[]) => {
  if (decimalOdds.length < 2) throw new RangeError('at least two outcomes are required');
  const raw = decimalOdds.map(impliedProbability);
  const total = raw.reduce((sum, probability) => sum + probability, 0);
  return {
    probabilities: raw.map(probability => probability / total),
    overround: total - 1,
  };
};

export const assessPublication = (input: PublicationInput): PublicationAssessment => {
  assertProbability(input.probability);
  assertProbability(input.noVigProbability, 'no-vig probability');
  assertDecimalOdds(input.decimalOdds);
  if (input.uncertainty < 0 || input.uncertainty >= 1) throw new RangeError('uncertainty must be between 0 and 1');
  if (input.dataQuality < 0 || input.dataQuality > 100) throw new RangeError('data quality must be between 0 and 100');

  const maxAge = input.maxOddsAgeMinutes ?? 10;
  const conservativeProbability = Math.max(Number.EPSILON, input.probability - input.uncertainty);
  const edge = input.probability - input.noVigProbability;
  const conservativeEdge = conservativeProbability - input.noVigProbability;
  const theoreticalEv = expectedValue(input.probability, input.decimalOdds);
  const conservativeEv = conservativeProbability * input.decimalOdds - 1;
  const reasons: string[] = [];
  let blocked = false;

  if (input.oddsActive === false) { reasons.push('La cuota ya no está activa.'); blocked = true; }
  if (input.oddsAgeMinutes > maxAge) { reasons.push('La cuota está desactualizada.'); blocked = true; }
  if (input.dataQuality < 75) { reasons.push('La calidad de datos es insuficiente.'); blocked = true; }
  if (conservativeEdge < .02) reasons.push('La ventaja no supera un colchón conservador del 2%.');
  if (conservativeEv <= 0) reasons.push('El valor esperado deja de ser positivo al incluir incertidumbre.');

  const status: PublicationStatus = blocked
    ? 'No publicar'
    : conservativeEdge >= .02 && conservativeEv > 0 && input.dataQuality >= 85
      ? 'Publicar'
      : 'Observar';

  return { status, edge, conservativeEdge, expectedValue: theoreticalEv, conservativeExpectedValue: conservativeEv, reasons };
};

const normalCdfInverse = (p: number): number => {
  if (p <= 0 || p >= 1) throw new Error('Probability must be between 0 and 1');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  const high = 1 - low;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  }
  if (p > high) {
    const q = Math.sqrt(-2 * Math.log(1-p));
    return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  }
  const q = p - .5;
  const r = q*q;
  return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
};

const mulberry32 = (seed: number) => () => {
  let t = seed += 0x6D2B79F5;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const gaussian = (random: () => number): number => {
  const u = Math.max(random(), Number.EPSILON);
  const v = Math.max(random(), Number.EPSILON);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

export const pairCorrelation = (a: Selection, b: Selection): number => {
  const keys = new Set([...Object.keys(a.factors), ...Object.keys(b.factors)]);
  const raw = [...keys].reduce((sum, key) => sum + (a.factors[key] || 0) * (b.factors[key] || 0), 0);
  return Math.max(-.95, Math.min(.95, raw));
};

export const combinedIssues = (selections: Selection[]): string[] => {
  const ids = new Set(selections.map(selection => selection.id));
  const issues = new Set<string>();
  if (selections.length > 5) issues.add('La combinada admite como máximo cinco selecciones.');
  if (ids.size !== selections.length) issues.add('La combinada contiene selecciones duplicadas.');
  for (const selection of selections) {
    if (selection.incompatibleWith?.some(id => ids.has(id))) {
      issues.add(`“${selection.shortLabel}” contradice otra selección de la combinada.`);
    }
  }
  return [...issues];
};

export const simulateCombined = (selections: Selection[], simulations = 30000, seed = 20260718): SimulationResult => {
  if (!selections.length) return { probability:0, independentProbability:0, fairOdds:0, offeredOdds:0, expectedValue:0, simulations:0, risk:'Bajo', strongestCorrelation:0, blocked:false, warnings:[] };
  if (!Number.isInteger(simulations) || simulations < 100) throw new RangeError('simulations must be an integer of at least 100');
  const issues = combinedIssues(selections);
  if (issues.length) return { probability:0, independentProbability:0, fairOdds:0, offeredOdds:0, expectedValue:0, simulations:0, risk:'Alto', strongestCorrelation:0, blocked:true, warnings:issues };
  if (selections.length === 1) {
    const s = selections[0];
    return { probability:s.probability, independentProbability:s.probability, fairOdds:fairOdds(s.probability), offeredOdds:s.odds, expectedValue:expectedValue(s.probability,s.odds), simulations, risk:s.volatility > 28 ? 'Alto' : s.volatility > 20 ? 'Moderado' : 'Bajo', strongestCorrelation:0, blocked:false, warnings:[] };
  }
  for (const selection of selections) assertProbability(selection.probability, `${selection.id} probability`);
  const random = mulberry32(seed + selections.reduce((n, s) => n + s.id.length * 31, 0));
  const factorKeys = [...new Set(selections.flatMap(s => Object.keys(s.factors)))];
  const thresholds = selections.map(s => normalCdfInverse(s.probability));
  let hits = 0;
  for (let i = 0; i < simulations; i++) {
    const shared = Object.fromEntries(factorKeys.map(key => [key, gaussian(random)]));
    let allHit = true;
    for (let j = 0; j < selections.length; j++) {
      const selection = selections[j];
      const loadingSquare = Object.values(selection.factors).reduce((sum, loading) => sum + loading * loading, 0);
      const sharedZ = Object.entries(selection.factors).reduce((sum, [key, loading]) => sum + shared[key] * loading, 0);
      const z = sharedZ + Math.sqrt(Math.max(.05, 1 - Math.min(.95, loadingSquare))) * gaussian(random);
      if (z > thresholds[j]) { allHit = false; break; }
    }
    if (allHit) hits++;
  }
  const probability = Math.max(.0001, hits / simulations);
  const independentProbability = selections.reduce((p, s) => p * s.probability, 1);
  const offeredOdds = selections.reduce((odds, s) => odds * s.odds, 1);
  let strongestCorrelation = 0;
  for (let i = 0; i < selections.length; i++) for (let j = i + 1; j < selections.length; j++) {
    const correlation = pairCorrelation(selections[i], selections[j]);
    if (Math.abs(correlation) > Math.abs(strongestCorrelation)) strongestCorrelation = correlation;
  }
  const averageVolatility = selections.reduce((sum,s) => sum+s.volatility,0) / selections.length;
  const risk = selections.length >= 4 || averageVolatility > 29 ? 'Alto' : selections.length >= 3 || averageVolatility > 21 ? 'Moderado' : 'Bajo';
  const warnings = Math.abs(strongestCorrelation) >= .25
    ? [`Existe correlación ${strongestCorrelation > 0 ? 'positiva' : 'negativa'} material (${strongestCorrelation.toFixed(2)}).`]
    : [];
  return { probability, independentProbability, fairOdds:fairOdds(probability), offeredOdds, expectedValue:expectedValue(probability,offeredOdds), simulations, risk, strongestCorrelation, blocked:false, warnings };
};

export const formatPct = (value: number, digits = 0) => `${(value * 100).toFixed(digits)}%`;
