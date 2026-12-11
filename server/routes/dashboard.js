import { Router } from 'express';
import { getRepo } from '../repo.js';

const router = Router();

router.get('/', async (_req, res) => {
  const repo = await getRepo();
  res.json(await repo.getDashboard());
});

export default router;
