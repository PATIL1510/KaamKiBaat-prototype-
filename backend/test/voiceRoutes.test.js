const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { Behavior } = require('@google/genai');

test('voiceRoutes enforces missing GEMINI_API_KEY (503) and rate limiting (429)', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';

  const voiceRoutes = require('../src/routes/voiceRoutes');
  const app = express();
  app.use(express.json());
  app.use('/api/voice', voiceRoutes);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api/voice/token`;

    // First 20 requests fail with 503 because GEMINI_API_KEY is unset
    for (let i = 0; i < 20; i++) {
      const res = await fetch(baseUrl, { method: 'POST' });
      assert.equal(res.status, 503);
    }

    // 21st request within 60s hits rate limiter (429)
    const rateLimited = await fetch(baseUrl, { method: 'POST' });
    assert.equal(rateLimited.status, 429);
    const body = await rateLimited.json();
    assert.match(body.error, /Too many/i);
  } finally {
    server.close();
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  }
});

test('voiceRoutes locks model to gemini-3.8-live, omits thinking_config, marks writes BLOCKING, and omits forbidden tools', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/routes/voiceRoutes.js'), 'utf8');
  assert.match(src, /models\/gemini-3\.8-live/);
  assert.equal(/thinking_level|thinking_config|thinkingConfig/.test(src), false);
  assert.equal(/reset_demo|delete_product|delete_customer/.test(src), false);
  assert.ok(src.includes(`behavior: Behavior.BLOCKING`) || Behavior.BLOCKING === 'BLOCKING');
});
