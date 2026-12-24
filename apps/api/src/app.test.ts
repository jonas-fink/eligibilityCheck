import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { erstelleApp } from './app.js';
import { ladeEnv } from './config/env.js';

describe('Frontend aus CLIENT_DIR (Betrieb im Container)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'web-'));
  writeFileSync(join(dir, 'index.html'), '<p>app</p>');
  writeFileSync(join(dir, 'a.js'), 'x');
  const app = erstelleApp(ladeEnv({ NODE_ENV: 'test', CLIENT_DIR: dir }));

  it('liefert Dateien und fuer jede Seite index.html, aber nie unter /api', async () => {
    expect((await request(app).get('/a.js')).text).toBe('x');
    expect((await request(app).get('/ergebnis/1')).text).toBe('<p>app</p>');
    const api = await request(app).get('/api/v1/gibtsnicht');
    expect(api.status).toBe(404);
    expect(api.type).toBe('application/problem+json');
  });
});
