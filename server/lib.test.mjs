import { describe, expect, it, vi } from 'vitest';
import { allowedOrigins, fetchJsonWithRetry, ProviderError, readQuery } from './lib.mjs';

describe('server provider utilities', () => {
  it('validates query values instead of silently changing identifiers', () => {
    expect(readQuery('PL', /^[A-Z0-9]{2,10}$/, 10)).toBe('PL');
    expect(readQuery('../PL', /^[A-Z0-9]{2,10}$/, 10)).toBeNull();
  });

  it('uses an explicit origin allowlist when configured', () => {
    expect(allowedOrigins({ APP_ORIGINS:'https://app.example, https://admin.example' })).toEqual([
      'https://app.example', 'https://admin.example',
    ]);
  });

  it('retries a transient provider response and returns JSON', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce({ ok:false, status:503 })
      .mockResolvedValueOnce({ ok:true, status:200, json:async () => ({ ok:true }) });
    await expect(fetchJsonWithRetry('https://provider.test', {}, { fetchImpl, delay:async () => undefined })).resolves.toEqual({ ok:true });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('does not expose an upstream response body on provider failure', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok:false, status:401, json:async () => ({ secret:'leak' }) });
    await expect(fetchJsonWithRetry('https://provider.test', {}, { provider:'Test', fetchImpl })).rejects.toEqual(expect.any(ProviderError));
  });
});
