import { Router } from 'express';
import { createLiveService } from './live-service.mjs';
import { LiveConfigurationError } from './live-config.mjs';
import { ProviderError, readQuery } from './lib.mjs';

export const createLiveRouter = (environment = process.env, suppliedService = null) => {
  const router = Router();
  const service = suppliedService || createLiveService(environment);

  router.get('/status', (_req, res) => res.json(service.status()));

  router.get('/dashboard', async (req, res) => {
    const date = readQuery(req.query.date, /^\d{4}-\d{2}-\d{2}$/, 10);
    const timezone = readQuery(req.query.timezone || 'America/Costa_Rica', /^[A-Za-z_]+\/[A-Za-z_+-]+$/, 64);
    if (!date || !timezone) return res.status(400).json({ error:'invalid_live_query', message:'Fecha o zona horaria no válidas.' });
    try {
      const result = await service.dashboard({ date, timezone });
      res.set('Cache-Control', 'private, max-age=30');
      res.json({ ...result.value, cache:result.cache });
    } catch (error) {
      if (error instanceof LiveConfigurationError) return res.status(error.status).json({
        error:error.code,message:error.publicMessage,configurationErrors:error.errors,requestId:req.requestId,
      });
      const status = error instanceof ProviderError ? error.status : 502;
      res.status(status === 424 ? 424 : 502).json({
        error:status === 424 ? 'provider_not_configured' : 'provider_error',
        message:status === 424 ? 'Configura API_FOOTBALL_KEY para cargar partidos reales.' : 'No fue posible actualizar los partidos en este momento.',
        requestId:req.requestId,
      });
    }
  });

  router.get('/fixture-analysis', async (req, res) => {
    const fixture = readQuery(req.query.fixture, /^\d{1,12}$/, 12);
    const home = readQuery(req.query.home, /^\d{1,12}$/, 12);
    const away = readQuery(req.query.away, /^\d{1,12}$/, 12);
    if (!fixture || !home || !away) return res.status(400).json({ error:'invalid_fixture_query', message:'Fixture y equipos deben ser identificadores numéricos.' });
    try {
      const result = await service.fixtureAnalysis({ fixture, home, away });
      res.set('Cache-Control', 'private, max-age=120');
      res.json({ ...result.value, cache:result.cache });
    } catch (error) {
      if (error instanceof LiveConfigurationError) return res.status(error.status).json({
        error:error.code,message:error.publicMessage,configurationErrors:error.errors,requestId:req.requestId,
      });
      const status = error instanceof ProviderError ? error.status : 502;
      res.status(status === 424 ? 424 : 502).json({ error:status === 424 ? 'provider_not_configured' : 'provider_error', message:'No fue posible cargar la inteligencia del partido.', requestId:req.requestId });
    }
  });

  return router;
};
