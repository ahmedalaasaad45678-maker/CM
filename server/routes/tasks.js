import { Router } from 'express';
import { getRepo } from '../repo.js';

const router = Router();

router.get('/', async (_req, res) => {
  const repo = await getRepo();
  res.json(await repo.getTasksOverview());
});

router.post('/projects', async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: 'اسم المشروع مطلوب' });
  const repo = await getRepo();
  res.status(201).json(await repo.createProject(req.body));
});

router.delete('/projects/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteProject(req.params.id);
  if (!ok) return res.status(404).json({ error: 'المشروع غير موجود' });
  res.json({ ok: true });
});

router.post('/items', async (req, res) => {
  if (!req.body.title) return res.status(400).json({ error: 'عنوان المهمة مطلوب' });
  const repo = await getRepo();
  res.status(201).json(await repo.createTask(req.body));
});

router.patch('/items/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateTask(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'المهمة غير موجودة' });
  res.json(updated);
});

router.delete('/items/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteTask(req.params.id);
  if (!ok) return res.status(404).json({ error: 'المهمة غير موجودة' });
  res.json({ ok: true });
});

export default router;
