import { Router } from 'express';
import { getRepo } from '../repo.js';

const router = Router();

router.get('/', async (_req, res) => {
  const repo = await getRepo();
  res.json(await repo.listEmployees());
});

router.post('/', async (req, res) => {
  const { name, role, department } = req.body;
  if (!name || !role || !department) {
    return res.status(400).json({ error: 'الاسم والوظيفة والقسم مطلوبة' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createEmployee(req.body));
});

router.patch('/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateEmployee(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'الموظف غير موجود' });
  res.json(updated);
});

router.delete('/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteEmployee(req.params.id);
  if (!ok) return res.status(404).json({ error: 'الموظف غير موجود' });
  res.json({ ok: true });
});

router.get('/schedules', async (req, res) => {
  const repo = await getRepo();
  res.json(await repo.listSchedules(req.query.date));
});

router.post('/schedules', async (req, res) => {
  const { employee_id, title, schedule_date, start_time, end_time } = req.body;
  if (!employee_id || !title || !schedule_date || !start_time || !end_time) {
    return res.status(400).json({ error: 'بيانات الموعد غير مكتملة' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createSchedule(req.body));
});

router.patch('/schedules/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateSchedule(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'الموعد غير موجود' });
  res.json(updated);
});

router.delete('/schedules/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteSchedule(req.params.id);
  if (!ok) return res.status(404).json({ error: 'الموعد غير موجود' });
  res.json({ ok: true });
});

export default router;
