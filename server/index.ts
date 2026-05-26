import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { ALL_TENANTS, buildDatasetSummary, filterByTenant } from '../src/lib/analytics';
import { answerWithAi } from './ai';
import { getProperties, loadJsonProperties, postgresHealth } from './dataStore';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_request, response) => {
  response.json({
    ok: true,
    database: await postgresHealth()
  });
});

app.get('/api/properties', async (request, response) => {
  const tenant = normalizeTenant(request.query.tenant);
  const result = await getProperties(tenant);

  response.json({
    source: result.source,
    count: result.records.length,
    data: result.records
  });
});

app.get('/api/summary', async (request, response) => {
  const tenant = normalizeTenant(request.query.tenant);
  const result = await getProperties(ALL_TENANTS);
  const filteredRecords = filterByTenant(result.records, tenant);

  response.json({
    source: result.source,
    tenant,
    summary: buildDatasetSummary(filteredRecords)
  });
});

app.post('/api/chat', async (request, response) => {
  const question = typeof request.body?.question === 'string' ? request.body.question.trim() : '';
  if (!question) {
    response.status(400).json({ error: 'question is required' });
    return;
  }

  const result = await getProperties(ALL_TENANTS);
  response.json(await answerWithAi(question, result.records, result.source));
});

app.get('/api/fallback/properties', async (_request, response) => {
  const records = await loadJsonProperties();
  response.json({
    source: 'json fallback',
    count: records.length,
    data: records
  });
});

app.listen(port, () => {
  console.log(`UPYOG API listening on http://localhost:${port}`);
});

function normalizeTenant(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    return ALL_TENANTS;
  }
  return value.trim();
}

