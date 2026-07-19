export type Market = 'Goles' | 'Córners' | 'Tarjetas' | 'Remates' | 'Resultado';
export type Confidence = 'Alta' | 'Media' | 'Exploratoria';

export interface FactorLoadings {
  [factor: string]: number;
}

export interface Selection {
  id: string;
  matchId: string;
  market: Market;
  label: string;
  shortLabel: string;
  probability: number;
  odds: number;
  bookmaker: string;
  confidence: Confidence;
  modelScore: number;
  volatility: number;
  sampleSize: number;
  trend: number[];
  factors: FactorLoadings;
  rationale: string[];
  cautions: string[];
  /** Identificadores de selecciones que no pueden cumplirse simultáneamente. */
  incompatibleWith?: string[];
}

export interface Match {
  id: string;
  league: string;
  country: string;
  flag: string;
  kickoff: string;
  minuteLabel: string;
  home: string;
  away: string;
  homeCode: string;
  awayCode: string;
  homeColor: string;
  awayColor: string;
  modelHome: number;
  modelDraw: number;
  modelAway: number;
  expectedGoals: [number, number];
  expectedCorners: [number, number];
  expectedCards: [number, number];
  dataQuality: number;
  lineupStatus: 'Confirmada' | 'Proyectada' | 'Pendiente';
  weather: string;
  modelVersion: string;
  dataUpdatedAt: string;
  selections: Selection[];
}

export interface SimulationResult {
  probability: number;
  independentProbability: number;
  fairOdds: number;
  offeredOdds: number;
  expectedValue: number;
  simulations: number;
  risk: 'Bajo' | 'Moderado' | 'Alto';
  strongestCorrelation: number;
  blocked: boolean;
  warnings: string[];
}
