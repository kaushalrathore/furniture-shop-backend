import '@/tests/setup/env';

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '@/app/app';

describe('Health endpoint', () => {
  const app = createApp();

  it('returns a healthy response', async () => {
    const response = await request(app).get('/healthz');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
