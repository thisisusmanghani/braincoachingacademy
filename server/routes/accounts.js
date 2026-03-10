const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

// --- INCOME ---

router.get('/income', async (req, res) => {
  try {
    const { from_date, to_date, category } = req.query;
    const params = [];
    let query = 'SELECT * FROM income WHERE 1=1';
    if (from_date) { params.push(from_date); query += ` AND date >= $${params.length}`; }
    if (to_date) { params.push(to_date); query += ` AND date <= $${params.length}`; }
    if (category) { params.push(category); query += ` AND category = $${params.length}`; }
    query += ' ORDER BY date DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/income', async (req, res) => {
  const { title, category, amount, date, description } = req.body;
  if (!title || !amount) return res.status(400).json({ error: 'title and amount required' });
  try {
    await pool.query(
      'INSERT INTO income (title, category, amount, date, description) VALUES ($1, $2, $3, $4, $5)',
      [title, category || 'Other', amount, date || new Date().toISOString().split('T')[0], description]
    );
    res.status(201).json({ message: 'Income recorded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/income/:id', async (req, res) => {
  const { title, category, amount, date, description } = req.body;
  try {
    await pool.query(
      'UPDATE income SET title=$1, category=$2, amount=$3, date=$4, description=$5 WHERE id=$6',
      [title, category, amount, date, description, req.params.id]
    );
    res.json({ message: 'Income updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/income/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM income WHERE id = $1', [req.params.id]);
    res.json({ message: 'Income deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- EXPENSES ---

router.get('/expenses', async (req, res) => {
  try {
    const { from_date, to_date, category } = req.query;
    const params = [];
    let query = 'SELECT * FROM expenses WHERE 1=1';
    if (from_date) { params.push(from_date); query += ` AND date >= $${params.length}`; }
    if (to_date) { params.push(to_date); query += ` AND date <= $${params.length}`; }
    if (category) { params.push(category); query += ` AND category = $${params.length}`; }
    query += ' ORDER BY date DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/expenses', async (req, res) => {
  const { title, category, amount, date, description } = req.body;
  if (!title || !amount) return res.status(400).json({ error: 'title and amount required' });
  try {
    await pool.query(
      'INSERT INTO expenses (title, category, amount, date, description) VALUES ($1, $2, $3, $4, $5)',
      [title, category || 'Other', amount, date || new Date().toISOString().split('T')[0], description]
    );
    res.status(201).json({ message: 'Expense recorded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/expenses/:id', async (req, res) => {
  const { title, category, amount, date, description } = req.body;
  try {
    await pool.query(
      'UPDATE expenses SET title=$1, category=$2, amount=$3, date=$4, description=$5 WHERE id=$6',
      [title, category, amount, date, description, req.params.id]
    );
    res.json({ message: 'Expense updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/expenses/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM expenses WHERE id = $1', [req.params.id]);
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SUMMARY / DASHBOARD ---

router.get('/summary', async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = String(month || new Date().getMonth() + 1).padStart(2, '0');
    const y = String(year || new Date().getFullYear());

    const [incRes, expRes, feeRes, pendRes] = await Promise.all([
      pool.query("SELECT COALESCE(SUM(amount),0) as total FROM income WHERE TO_CHAR(date,'MM')=$1 AND TO_CHAR(date,'YYYY')=$2", [m, y]),
      pool.query("SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE TO_CHAR(date,'MM')=$1 AND TO_CHAR(date,'YYYY')=$2", [m, y]),
      pool.query("SELECT COALESCE(SUM(amount_paid),0) as total FROM fee_collections WHERE TO_CHAR(payment_date,'MM')=$1 AND TO_CHAR(payment_date,'YYYY')=$2", [m, y]),
      pool.query("SELECT COALESCE(SUM(amount),0) as total FROM fee_vouchers WHERE status='unpaid' AND month=$1 AND year=$2", [parseInt(m), parseInt(y)]),
    ]);

    const income = parseFloat(incRes.rows[0].total);
    const expenses = parseFloat(expRes.rows[0].total);
    res.json({
      income,
      expenses,
      fee_collected: parseFloat(feeRes.rows[0].total),
      fee_pending: parseFloat(pendRes.rows[0].total),
      net_balance: income - expenses,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET monthly income vs expense trend (last 6 months)
router.get('/trend', async (req, res) => {
  try {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const y = String(d.getFullYear());

      const [incRes, expRes, feeRes] = await Promise.all([
        pool.query("SELECT COALESCE(SUM(amount),0) as total FROM income WHERE TO_CHAR(date,'MM')=$1 AND TO_CHAR(date,'YYYY')=$2", [m, y]),
        pool.query("SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE TO_CHAR(date,'MM')=$1 AND TO_CHAR(date,'YYYY')=$2", [m, y]),
        pool.query("SELECT COALESCE(SUM(amount_paid),0) as total FROM fee_collections WHERE TO_CHAR(payment_date,'MM')=$1 AND TO_CHAR(payment_date,'YYYY')=$2", [m, y]),
      ]);
      months.push({
        month: `${y}-${m}`,
        income: parseFloat(incRes.rows[0].total),
        expenses: parseFloat(expRes.rows[0].total),
        fee_collected: parseFloat(feeRes.rows[0].total),
      });
    }
    res.json(months);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
