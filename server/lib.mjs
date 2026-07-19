const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

export class ProviderError extends Error {
  constructor(provider, status = 502, providerCode = null) {
    super(`${provider} no está disponible temporalmente`);
    this.name = 'ProviderError';
    this.provider = provider;
    this.status = status;
    this.providerCode = providerCode;
  }
}

export const readQuery = (value, pattern, maxLength) => {
  const candidate = String(value ?? '').slice(0, maxLength);
  return pattern.test(candidate) ? candidate : null;
};

export const allowedOrigins = (environment = process.env) => {
  const configured = String(environment.APP_ORIGINS || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);
  return configured.length ? configured : ['http://localhost:5173', 'http://127.0.0.1:5173'];
};

export const fetchJsonWithRetry = async (url, init, options = {}) => {
  const {
    provider = 'Proveedor', retries = 2, timeoutMs = 8000,
    fetchImpl = fetch, delay = ms => new Promise(resolve => setTimeout(resolve, ms)),
  } = options;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (response.ok) return response.json();
      if (!RETRYABLE_STATUS.has(response.status) || attempt === retries) {
        throw new ProviderError(provider, response.status);
      }
    } catch (error) {
      if (error instanceof ProviderError || attempt === retries) {
        if (error instanceof ProviderError) throw error;
        throw new ProviderError(provider);
      }
    }
    await delay(150 * (2 ** attempt));
  }
  throw new ProviderError(provider);
};

export const createRateLimiter = ({ windowMs = 60_000, max = 120 } = {}) => {
  const clients = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const current = clients.get(key);
    const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + windowMs } : current;
    bucket.count += 1;
    clients.set(key, bucket);
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
    if (bucket.count > max) return res.status(429).json({ error: 'rate_limit', message: 'Demasiadas solicitudes. Intenta de nuevo en un minuto.' });
    if (clients.size > 10_000) for (const [client, value] of clients) if (value.resetAt <= now) clients.delete(client);
    next();
  };
};
