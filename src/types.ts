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

export interface LiveOddsOutcome {
  label: string;
  point: number | null;
  odds: number;
  bookmaker: string;
  lastUpdate: string | null;
  consensusProbability: number | null;
}

export interface LiveOddsMarket {
  key: 'h2h' | 'totals';
  bookmakerCount: number;
  outcomes: LiveOddsOutcome[];
}

export interface LiveFixture {
  id: string;
  provider: string;
  league_id: number;
  league_name: string;
  season: number;
  status_short: string;
  kickoff: string;
  timestamp: number;
  status: { short:string; long:string; elapsed:number | null };
  league: { id:string; name:string; country:string; logo:string | null; flag:string | null; season:number; round:string | null };
  home: { id:string; name:string; logo:string | null; goals:number | null; winner:boolean | null };
  away: { id:string; name:string; logo:string | null; goals:number | null; winner:boolean | null };
  venue: { name:string | null; city:string | null };
  referee: string | null;
  odds: { source:string; sportKey:string; lastUpdate:string | null; markets:LiveOddsMarket[] } | null;
}

export interface LiveDashboardData {
  mode: 'live';
  date: string;
  timezone: string;
  fetchedAt: string;
  cache: 'hit' | 'miss';
  filters: { leagueIds:number[]; allowedStatuses:string[] };
  sources: {
    fixtures: { provider:string; live:boolean; count:number; cache:'hit'|'miss' };
    odds: { provider:string; configured:boolean; available:boolean; matched:number; failures:number };
  };
  warnings: string[];
  fixtures: LiveFixture[];
}

export interface LiveFixtureAnalysis {
  mode: 'live';
  fixture: string;
  fetchedAt: string;
  coverage: Record<string, boolean>;
  homeForm: Array<{id:string;date:string;league:string;home:string;away:string;homeGoals:number|null;awayGoals:number|null;status:string}>;
  awayForm: Array<{id:string;date:string;league:string;home:string;away:string;homeGoals:number|null;awayGoals:number|null;status:string}>;
  lineups: Array<{
    team:{id:string;name:string;logo:string|null}; formation:string|null; coach:{id:string;name:string;photo:string|null}|null;
    starters:Array<{id:string;name:string;number:number|null;position:string|null;grid:string|null}>;
    substitutes:Array<{id:string;name:string;number:number|null;position:string|null}>;
  }>;
  injuries: Array<{player:{id:string;name:string;photo:string|null};team:{id:string;name:string;logo:string|null};reason:string;type:string|null}>;
  providerPrediction: {
    source:string; advice:string|null; winner:{id:string;name:string;comment:string|null}|null; winOrDraw:boolean|null;
    underOver:string|null; goals:Record<string,string>|null; percentages:Record<string,string>|null;
    comparison:Record<string,unknown>|null; notice:string;
  } | null;
  providerOddsAvailable: boolean;
}
