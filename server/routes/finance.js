import { Router } from 'express';
import { getRepo } from '../repo.js';

const router = Router();

router.get('/', async (_req, res) => {
  const repo = await getRepo();
  res.json(await repo.getFinanceOverview());
});

router.post('/transactions', async (req, res) => {
  const { title, type, category, amount, tx_date } = req.body;
  if (!title || !type || !category || !amount || !tx_date) {
    return res.status(400).json({ error: 'جميع الحقول الأساسية للحركة المالية مطلوبة' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createTransaction(req.body));
});

router.delete('/transactions/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteTransaction(req.params.id);
  if (!ok) return res.status(404).json({ error: 'الحركة غير موجودة' });
  res.json({ ok: true });
});

router.post('/invoices', async (req, res) => {
  const { invoice_number, client_or_vendor, direction, amount, due_date } = req.body;
  if (!invoice_number || !client_or_vendor || !direction || !amount || !due_date) {
    return res.status(400).json({ error: 'بيانات الفاتورة غير مكتملة' });
  }
  const repo = await getRepo();
  res.status(201).json(await repo.createInvoice(req.body));
});

router.patch('/invoices/:id', async (req, res) => {
  const repo = await getRepo();
  const updated = await repo.updateInvoiceStatus(req.params.id, req.body.status, Boolean(req.body.recordTransaction));
  if (!updated) return res.status(404).json({ error: 'الفاتورة غير موجودة' });
  res.json(updated);
});

router.delete('/invoices/:id', async (req, res) => {
  const repo = await getRepo();
  const ok = await repo.deleteInvoice(req.params.id);
  if (!ok) return res.status(404).json({ error: 'الفاتورة غير موجودة' });
  res.json({ ok: true });
});

export default router;
