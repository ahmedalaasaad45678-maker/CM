import express from 'express';
import { getRepo } from './repo.js';
import dashboardRouter from './routes/dashboard.js';
import employeesRouter from './routes/employees.js';
import financeRouter from './routes/finance.js';
import marketingRouter from './routes/marketing.js';
import tasksRouter from './routes/tasks.js';

export function createApiApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    const repo = await getRepo();
    res.json({ ok: true, service: 'company-ops-hub', database: repo.provider });
  });

  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/employees', employeesRouter);
  app.use('/api/finance', financeRouter);
  app.use('/api/marketing', marketingRouter);
  app.use('/api/tasks', tasksRouter);

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: err?.message || 'حدث خطأ داخلي في الخادم' });
  });

  return app;
}
