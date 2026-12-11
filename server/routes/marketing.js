import { Router } from 'express';
import { getRepo } from '../repo.js';

const router = Router();

router.get('/', async (_req, res) => {
  const repo = await getRepo();
  res.json(await repo.getMarketingOverview());
});

router.post('/campaigns', async (req, res) => {
  const { name, channel, start_date } = req.body;
  if (!name || !channel || !start_date) {
    return res.status(400).json({ error: 'اسم الحملة والقناة وتاريخ البداية مطلوبة' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createCampaign(req.body));
});

router.patch('/campaigns/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateCampaign(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'الحملة غير موجودة' });
  res.json(updated);
});

router.delete('/campaigns/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteCampaign(req.params.id);
  if (!ok) return res.status(404).json({ error: 'الحملة غير موجودة' });
  res.json({ ok: true });
});

router.post('/leads', async (req, res) => {
  const { name, source } = req.body;
  if (!name || !source) {
    return res.status(400).json({ error: 'اسم العميل ومصدره مطلوبان' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createLead(req.body));
});

router.patch('/leads/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateLead(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'العميل غير موجود' });
  res.json(updated);
});

router.delete('/leads/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteLead(req.params.id);
  if (!ok) return res.status(404).json({ error: 'العميل غير موجود' });
  res.json({ ok: true });
});

router.post('/content', async (req, res) => {
  const { title, platform, publish_date } = req.body;
  if (!title || !platform || !publish_date) {
    return res.status(400).json({ error: 'عنوان المحتوى والمنصة والتاريخ مطلوبة' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createContentPost(req.body));
});

router.patch('/content/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateContentPost(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'المحتوى غير موجود' });
  res.json(updated);
});

router.delete('/content/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteContentPost(req.params.id);
  if (!ok) return res.status(404).json({ error: 'المحتوى غير موجود' });
  res.json({ ok: true });
});

export default router;
