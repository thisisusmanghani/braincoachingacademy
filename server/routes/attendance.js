const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

// --- STUDENT ATTENDANCE ---

// GET student attendance
router.get('/students', async (req, res) => {
  try {
    const { date, class_name, student_id, month, year } = req.query;
    const params = [];
    let query = 'SELECT sa.*, s.name, s.class_name, s.section FROM student_attendance sa JOIN students s ON sa.student_id = s.student_id WHERE 1=1';
    if (date) { params.push(date); query += ` AND sa.date = $${params.length}`; }
    if (class_name) { params.push(class_name); query += ` AND s.class_name = $${params.length}`; }
    if (student_id) { params.push(student_id); query += ` AND sa.student_id = $${params.length}`; }
    if (month) { params.push(String(month).padStart(2, '0')); query += ` AND TO_CHAR(sa.date, 'MM') = $${params.length}`; }
    if (year) { params.push(String(year)); query += ` AND TO_CHAR(sa.date, 'YYYY') = $${params.length}`; }
    query += ' ORDER BY sa.date DESC, s.name ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST mark student attendance (single or bulk)
router.post('/students', async (req, res) => {
  const { records, date } = req.body;
  if (!Array.isArray(records) || !date) return res.status(400).json({ error: 'records[] and date required' });
  try {
    let count = 0;
    for (const rec of records) {
      await pool.query(
        `INSERT INTO student_attendance (student_id, date, status) VALUES ($1, $2, $3)
         ON CONFLICT (student_id, date) DO UPDATE SET status = EXCLUDED.status`,
        [rec.student_id, date, rec.status || 'present']
      );
      count++;
    }
    res.json({ message: `${count} records saved` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET student monthly attendance summary
router.get('/students/summary/:student_id', async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = String(month || new Date().getMonth() + 1).padStart(2, '0');
    const y = String(year || new Date().getFullYear());

    const { rows } = await pool.query(
      `SELECT status, COUNT(*) as count FROM student_attendance
       WHERE student_id=$1 AND TO_CHAR(date, 'MM')=$2 AND TO_CHAR(date, 'YYYY')=$3
       GROUP BY status`,
      [req.params.student_id, m, y]
    );

    const summary = { present: 0, absent: 0, leave: 0 };
    for (const r of rows) summary[r.status] = parseInt(r.count);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- STAFF ATTENDANCE ---

// GET staff attendance
router.get('/staff', async (req, res) => {
  try {
    const { date, staff_id, month, year } = req.query;
    const params = [];
    let query = 'SELECT sa.*, s.name, s.role FROM staff_attendance sa JOIN staff s ON sa.staff_id = s.staff_id WHERE 1=1';
    if (date) { params.push(date); query += ` AND sa.date = $${params.length}`; }
    if (staff_id) { params.push(staff_id); query += ` AND sa.staff_id = $${params.length}`; }
    if (month) { params.push(String(month).padStart(2, '0')); query += ` AND TO_CHAR(sa.date, 'MM') = $${params.length}`; }
    if (year) { params.push(String(year)); query += ` AND TO_CHAR(sa.date, 'YYYY') = $${params.length}`; }
    query += ' ORDER BY sa.date DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST mark staff attendance (bulk)
router.post('/staff', async (req, res) => {
  const { records, date } = req.body;
  if (!Array.isArray(records) || !date) return res.status(400).json({ error: 'records[] and date required' });
  try {
    let count = 0;
    for (const rec of records) {
      await pool.query(
        `INSERT INTO staff_attendance (staff_id, date, status, check_in, check_out) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (staff_id, date) DO UPDATE SET status = EXCLUDED.status, check_in = EXCLUDED.check_in, check_out = EXCLUDED.check_out`,
        [rec.staff_id, date, rec.status || 'present', rec.check_in || null, rec.check_out || null]
      );
      count++;
    }
    res.json({ message: `${count} records saved` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST biometric sync endpoint (accepts device data)
router.post('/biometric', async (req, res) => {
  const { records } = req.body;
  if (!Array.isArray(records)) return res.status(400).json({ error: 'records array required' });
  try {
    let processed = 0;
    for (const rec of records) {
      const date = rec.timestamp ? rec.timestamp.split('T')[0] : new Date().toISOString().split('T')[0];
      const time = rec.timestamp ? rec.timestamp.split('T')[1]?.split('.')[0] : null;

      const { rows } = await pool.query('SELECT * FROM staff_attendance WHERE staff_id=$1 AND date=$2', [rec.staff_id, date]);
      if (!rows[0]) {
        await pool.query(
          'INSERT INTO staff_attendance (staff_id, date, status, check_in) VALUES ($1, $2, $3, $4)',
          [rec.staff_id, date, 'present', time]
        );
      } else if (rec.type === 'out') {
        await pool.query(
          'UPDATE staff_attendance SET check_out=$1 WHERE staff_id=$2 AND date=$3',
          [time, rec.staff_id, date]
        );
      }
      processed++;
    }
    res.json({ message: `${processed} biometric records processed` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
