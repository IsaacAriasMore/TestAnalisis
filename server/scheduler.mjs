export const localDate = (timezone, now = new Date()) => new Intl.DateTimeFormat('en-CA', {
  timeZone:timezone, year:'numeric', month:'2-digit', day:'2-digit',
}).format(now);

export const startLiveScheduler = (service, environment = process.env) => {
  if (environment.ENABLE_LIVE_SCHEDULER !== 'true' || !environment.API_FOOTBALL_KEY) return null;
  const timezone = environment.LIVE_TIMEZONE || 'America/Costa_Rica';
  const intervalMs = Math.max(60_000, Number(environment.LIVE_INGEST_INTERVAL_MS || 60_000));
  const run = async () => {
    try {
      await service.dashboard({ date:localDate(timezone), timezone });
    } catch (error) {
      console.error(JSON.stringify({event:'live_ingest_failed',message:error instanceof Error ? error.name : 'unknown'}));
    }
  };
  const initial = setTimeout(run,2_000);
  const interval = setInterval(run,intervalMs);
  return () => { clearTimeout(initial); clearInterval(interval); };
};
