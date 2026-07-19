import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { allowedOrigins, createRateLimiter, fetchJsonWithRetry, ProviderError, readQuery } from './lib.mjs';
import { createLiveRouter } from './live-router.mjs';
import { createLiveService } from './live-service.mjs';
import { startLiveScheduler } from './scheduler.mjs';

const app = express();
const port = Number(process.env.PORT || 8787);
const origins = allowedOrigins();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const liveService = createLiveService();
const bootLiveStatus = liveService.status();
if (process.env.API_FOOTBALL_KEY && !bootLiveStatus.configuration.valid) {
  console.error(JSON.stringify({
    event:'live_configuration_invalid',
    errors:bootLiveStatus.configuration.errors.map(error => error.code),
  }));
}

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);
app.use((req, res, next) => {
  req.requestId = String(req.headers['x-request-id'] || crypto.randomUUID()).slice(0, 80);
  res.set({
    'X-Request-Id': req.requestId,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  next();
});
app.use(cors({
  origin(origin, callback) {
    if (!origin || origins.includes(origin)) return callback(null, true);
    return callback(new Error('origin_not_allowed'));
  },
  methods: ['GET'],
  allowedHeaders: ['Content-Type', 'X-Request-Id'],
  maxAge: 600,
}));
app.use('/api', createRateLimiter({ windowMs:60_000, max:Number(process.env.RATE_LIMIT_PER_MINUTE || 120) }));
app.use(express.json({ limit: '200kb' }));

const configuredProviders = () => [
  process.env.FOOTBALL_DATA_API_KEY && 'football-data.org',
  process.env.API_FOOTBALL_KEY && 'API-Football',
  process.env.ODDS_API_KEY && 'The Odds API',
].filter(Boolean);

app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, service: 'nexobet-api', timestamp: new Date().toISOString() });
});

app.get('/api/providers', (_req, res) => {
  const configured = configuredProviders();
  const liveStatus = liveService.status();
  res.set('Cache-Control', 'no-store');
  res.json({
    demo: !liveStatus.fixtures,
    liveReady:liveStatus.fixtures,
    oddsReady:Boolean(process.env.ODDS_API_KEY && process.env.ODDS_SPORT_KEYS),
    storageReady:Boolean(process.env.DATABASE_URL),
    liveConfiguration:liveStatus.configuration,
    configured,
  });
});

app.use('/api/live', createLiveRouter(process.env, liveService));

app.get('/api/live/fixtures', async (req, res) => {
  const competition = readQuery(req.query.competition || 'PL', /^[A-Z0-9]{2,10}$/, 10);
  if (!competition) return res.status(400).json({ error:'invalid_competition', message:'La competición no es válida.' });
  if (!process.env.FOOTBALL_DATA_API_KEY) {
    return res.status(424).json({
      error: 'provider_not_configured',
      message: 'Configura FOOTBALL_DATA_API_KEY en .env para consultar partidos reales.',
    });
  }
  try {
    const payload = await fetchJsonWithRetry(`https://api.football-data.org/v4/competitions/${competition}/matches?status=SCHEDULED`, {
      headers: { 'X-Auth-Token': process.env.FOOTBALL_DATA_API_KEY },
    }, { provider:'football-data.org' });
    res.set('Cache-Control', 'private, max-age=120');
    res.json({ provider: 'football-data.org', competition, matches: payload.matches?.slice(0, 30) ?? [] });
  } catch (error) {
    console.error(JSON.stringify({ event:'provider_error', provider:'football-data.org', requestId:req.requestId, status:error instanceof ProviderError ? error.status : 502 }));
    res.status(502).json({ error: 'provider_error', message: 'football-data.org no está disponible temporalmente.', requestId:req.requestId });
  }
});

app.get('/api/live/odds', async (req, res) => {
  const sport = readQuery(req.query.sport || 'soccer_epl', /^[a-z0-9_]{3,40}$/, 40);
  const regions = readQuery(req.query.regions || 'eu', /^(eu|uk|us|au)(,(eu|uk|us|au))*$/, 20);
  const markets = readQuery(req.query.markets || 'h2h', /^(h2h|spreads|totals)(,(h2h|spreads|totals))*$/, 30);
  if (!sport || !regions || !markets) return res.status(400).json({ error:'invalid_odds_query', message:'Los parámetros de cuotas no son válidos.' });
  if (!process.env.ODDS_API_KEY) {
    return res.status(424).json({
      error: 'provider_not_configured',
      message: 'Configura ODDS_API_KEY en .env para consultar cuotas reales.',
    });
  }
  const url = new URL(`https://api.the-odds-api.com/v4/sports/${sport}/odds`);
  url.searchParams.set('apiKey', process.env.ODDS_API_KEY);
  url.searchParams.set('regions', regions);
  url.searchParams.set('markets', markets);
  url.searchParams.set('oddsFormat', 'decimal');
  try {
    const payload = await fetchJsonWithRetry(url, {}, { provider:'The Odds API' });
    res.set('Cache-Control', 'private, max-age=60');
    res.json({ provider: 'the-odds-api.com', events: payload });
  } catch (error) {
    console.error(JSON.stringify({ event:'provider_error', provider:'the-odds-api', requestId:req.requestId, status:error instanceof ProviderError ? error.status : 502 }));
    res.status(502).json({ error: 'provider_error', message: 'The Odds API no está disponible temporalmente.', requestId:req.requestId });
  }
});

app.get('/api/live/team-form', async (req, res) => {
  const team = readQuery(req.query.team, /^[0-9]{1,10}$/, 10);
  if (!team) return res.status(400).json({ error: 'invalid_team', message: 'Envía el identificador numérico del equipo.' });
  if (!process.env.API_FOOTBALL_KEY) {
    return res.status(424).json({
      error: 'provider_not_configured',
      message: 'Configura API_FOOTBALL_KEY en .env para obtener los últimos partidos del equipo.',
    });
  }
  try {
    const payload = await fetchJsonWithRetry(`https://v3.football.api-sports.io/fixtures?team=${team}&last=5`, {
      headers: { 'x-apisports-key': process.env.API_FOOTBALL_KEY },
    }, { provider:'API-Football' });
    res.set('Cache-Control', 'private, max-age=300');
    res.json({ provider: 'API-Football', team, fixtures: payload.response ?? [], errors: payload.errors ?? {} });
  } catch (error) {
    console.error(JSON.stringify({ event:'provider_error', provider:'api-football', requestId:req.requestId, status:error instanceof ProviderError ? error.status : 502 }));
    res.status(502).json({ error: 'provider_error', message: 'API-Football no está disponible temporalmente.', requestId:req.requestId });
  }
});

app.get('/api/live/fixture-intelligence', async (req, res) => {
  const fixture = readQuery(req.query.fixture, /^[0-9]{1,12}$/, 12);
  if (!fixture) return res.status(400).json({ error: 'invalid_fixture', message: 'Envía el identificador numérico del partido.' });
  if (!process.env.API_FOOTBALL_KEY) {
    return res.status(424).json({
      error: 'provider_not_configured',
      message: 'Configura API_FOOTBALL_KEY en .env para obtener estadísticas del partido y jugadores.',
    });
  }
  try {
    const headers = { 'x-apisports-key': process.env.API_FOOTBALL_KEY };
    const [statistics, players, lineups] = await Promise.all([
      fetchJsonWithRetry(`https://v3.football.api-sports.io/fixtures/statistics?fixture=${fixture}`, { headers }, { provider:'API-Football' }),
      fetchJsonWithRetry(`https://v3.football.api-sports.io/fixtures/players?fixture=${fixture}`, { headers }, { provider:'API-Football' }),
      fetchJsonWithRetry(`https://v3.football.api-sports.io/fixtures/lineups?fixture=${fixture}`, { headers }, { provider:'API-Football' }),
    ]);
    res.set('Cache-Control', 'private, max-age=300');
    res.json({ provider: 'API-Football', fixture, statistics: statistics.response ?? [], players: players.response ?? [], lineups: lineups.response ?? [] });
  } catch (error) {
    console.error(JSON.stringify({ event:'provider_error', provider:'api-football', requestId:req.requestId, status:error instanceof ProviderError ? error.status : 502 }));
    res.status(502).json({ error: 'provider_error', message: 'API-Football no está disponible temporalmente.', requestId:req.requestId });
  }
});

app.get('/api/methodology', (_req, res) => {
  res.json({
    version: '0.9.0-demo',
    markets: {
      goals: 'Dixon-Coles / Poisson with gradient-boosting adjustment',
      corners: 'Negative binomial count model',
      cards: 'Hierarchical count model with referee effect',
      combined: 'Correlated latent-factor Monte Carlo',
    },
    publicationGuards: ['data_freshness', 'coverage', 'uncertainty', 'lineup_status', 'odds_timestamp'],
    disclaimer: 'Probabilistic estimates are not guarantees of an outcome or profit.',
  });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(root, 'dist'), { immutable:true, maxAge:'1y', index:false }));
  app.use(async (req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    try {
      const template = await fs.readFile(path.join(root, 'dist', 'index.html'), 'utf8');
      const configuredOrigin = String(process.env.PUBLIC_ORIGIN || '').replace(/\/$/, '');
      const requestOrigin = `${req.protocol}://${req.get('host')}`;
      res.type('html').set('Cache-Control', 'no-cache').send(template.replaceAll('__PUBLIC_ORIGIN__', configuredOrigin || requestOrigin));
    } catch (error) {
      next(error);
    }
  });
}

app.use((_req, res) => res.status(404).json({ error: 'not_found' }));

app.listen(port, () => {
  console.log(`NexoBet API escuchando en http://localhost:${port}`);
});

startLiveScheduler(liveService);
