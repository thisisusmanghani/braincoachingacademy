const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

// Generate voucher number
async function genVoucherNo() {
  const { rows } = await pool.query('SELECT COUNT(*) as cnt FROM fee_vouchers');
  const count = parseInt(rows[0].cnt) + 1;
  const d = new Date();
  return `VCH-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${String(count).padStart(5, '0')}`;
}

// GET all vouchers
router.get('/vouchers', async (req, res) => {
  try {
    const { student_id, month, year, status, class_name } = req.query;
    const params = [];
    let query = 'SELECT * FROM fee_vouchers WHERE 1=1';
    if (student_id) { params.push(student_id); query += ` AND student_id = $${params.length}`; }
    if (month) { params.push(month); query += ` AND month = $${params.length}`; }
    if (year) { params.push(year); query += ` AND year = $${params.length}`; }
    if (status) { params.push(status); query += ` AND status = $${params.length}`; }
    if (class_name) { params.push(class_name); query += ` AND class_name = $${params.length}`; }
    query += ' ORDER BY issued_date DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single voucher
router.get('/vouchers/:vno', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM fee_vouchers WHERE voucher_no = $1', [req.params.vno]);
    if (!rows[0]) return res.status(404).json({ error: 'Voucher not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST generate single voucher by student_id
router.post('/vouchers/generate', async (req, res) => {
  const { student_id, month, year, amount, due_date } = req.body;
  if (!student_id || !month || !year) return res.status(400).json({ error: 'student_id, month, year are required' });
  try {
    const { rows: studentRows } = await pool.query('SELECT * FROM students WHERE student_id = $1', [student_id]);
    if (!studentRows[0]) return res.status(404).json({ error: 'Student not found' });
    const student = studentRows[0];

    const { rows: existRows } = await pool.query(
      'SELECT * FROM fee_vouchers WHERE student_id=$1 AND month=$2 AND year=$3',
      [student_id, month, year]
    );
    if (existRows[0]) return res.status(409).json({ error: 'Voucher already exists for this month', voucher: existRows[0] });

    const voucher_no = await genVoucherNo();
    const feeAmount = amount || student.monthly_fee;
    const dueDate = due_date || new Date(year, month - 1, 10).toISOString().split('T')[0];

    await pool.query(
      `INSERT INTO fee_vouchers (voucher_no, student_id, student_name, class_name, month, year, amount, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [voucher_no, student_id, student.name, student.class_name, month, year, feeAmount, dueDate]
    );
    res.status(201).json({ voucher_no, message: 'Voucher generated', amount: feeAmount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST generate vouchers for entire class/all students
router.post('/vouchers/generate-bulk', async (req, res) => {
  const { class_name, month, year, due_date } = req.body;
  if (!month || !year) return res.status(400).json({ error: 'month and year are required' });
  try {
    const params = [];
    let queryStr = "SELECT * FROM students WHERE status='active'";
    if (class_name) { params.push(class_name); queryStr += ` AND class_name = $${params.length}`; }

    const { rows: students } = await pool.query(queryStr, params);
    const results = { created: 0, skipped: 0, errors: [] };

    for (const student of students) {
      const { rows: existRows } = await pool.query(
        'SELECT id FROM fee_vouchers WHERE student_id=$1 AND month=$2 AND year=$3',
        [student.student_id, month, year]
      );
      if (existRows[0]) { results.skipped++; continue; }
      try {
        const voucher_no = await genVoucherNo();
        const dueDate = due_date || new Date(year, month - 1, 10).toISOString().split('T')[0];
        await pool.query(
          `INSERT INTO fee_vouchers (voucher_no, student_id, student_name, class_name, month, year, amount, due_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [voucher_no, student.student_id, student.name, student.class_name, month, year, student.monthly_fee, dueDate]
        );
        results.created++;
      } catch (err) {
        results.errors.push({ student_id: student.student_id, error: err.message });
      }
    }
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST collect fee (mark voucher as paid)
router.post('/collect', async (req, res) => {
  const { voucher_no, amount_paid, payment_date, received_by, remarks } = req.body;
  if (!voucher_no || !amount_paid) return res.status(400).json({ error: 'voucher_no and amount_paid are required' });
  try {
    const { rows } = await pool.query('SELECT * FROM fee_vouchers WHERE voucher_no = $1', [voucher_no]);
    if (!rows[0]) return res.status(404).json({ error: 'Voucher not found' });
    const voucher = rows[0];

    await pool.query(
      `INSERT INTO fee_collections (voucher_no, student_id, amount_paid, payment_date, received_by, remarks)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [voucher_no, voucher.student_id, amount_paid,
       payment_date || new Date().toISOString().split('T')[0], received_by, remarks]
    );
    await pool.query("UPDATE fee_vouchers SET status='paid' WHERE voucher_no=$1", [voucher_no]);
    res.json({ message: 'Fee collected successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET fee summary stats
router.get('/summary', async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = parseInt(month || new Date().getMonth() + 1);
    const y = parseInt(year || new Date().getFullYear());

    const [totalRes, collectedRes, pendingRes, countRes] = await Promise.all([
      pool.query('SELECT COALESCE(SUM(amount),0) as total FROM fee_vouchers WHERE month=$1 AND year=$2', [m, y]),
      pool.query("SELECT COALESCE(SUM(amount),0) as total FROM fee_vouchers WHERE month=$1 AND year=$2 AND status='paid'", [m, y]),
      pool.query("SELECT COALESCE(SUM(amount),0) as total FROM fee_vouchers WHERE month=$1 AND year=$2 AND status='unpaid'", [m, y]),
      pool.query('SELECT COUNT(*) as cnt FROM fee_vouchers WHERE month=$1 AND year=$2', [m, y]),
    ]);

    res.json({
      total: parseFloat(totalRes.rows[0].total),
      collected: parseFloat(collectedRes.rows[0].total),
      pending: parseFloat(pendingRes.rows[0].total),
      voucher_count: parseInt(countRes.rows[0].cnt),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET collections list
router.get('/collections', async (req, res) => {
  try {
    const { student_id, from_date, to_date } = req.query;
    const params = [];
    let query = 'SELECT fc.*, fv.student_name, fv.class_name, fv.month, fv.year FROM fee_collections fc JOIN fee_vouchers fv ON fc.voucher_no = fv.voucher_no WHERE 1=1';
    if (student_id) { params.push(student_id); query += ` AND fc.student_id = $${params.length}`; }
    if (from_date) { params.push(from_date); query += ` AND fc.payment_date >= $${params.length}`; }
    if (to_date) { params.push(to_date); query += ` AND fc.payment_date <= $${params.length}`; }
    query += ' ORDER BY fc.payment_date DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
