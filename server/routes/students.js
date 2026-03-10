const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

// GET all students
router.get('/', async (req, res) => {
  try {
    const { class_name, status, search } = req.query;
    const params = [];
    let query = 'SELECT * FROM students WHERE 1=1';
    if (class_name) { params.push(class_name); query += ` AND class_name = $${params.length}`; }
    if (status) { params.push(status); query += ` AND status = $${params.length}`; }
    if (search) {
      params.push(`%${search}%`);
      const n = params.length;
      query += ` AND (name ILIKE $${n} OR student_id ILIKE $${n} OR father_name ILIKE $${n})`;
    }
    query += ' ORDER BY name ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET student counts by class (must be before /:id to avoid conflict)
router.get('/stats/by-class', async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT class_name, COUNT(*) as count FROM students WHERE status='active' GROUP BY class_name"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single student
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM students WHERE student_id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Student not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create student
router.post('/', async (req, res) => {
  const { name, father_name, class_name, section, dob, gender, phone, address, admission_date, monthly_fee, status } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  try {
    const year = new Date().getFullYear().toString().slice(-2);
    const { rows: countRows } = await pool.query('SELECT COUNT(*) as cnt FROM students');
    const count = parseInt(countRows[0].cnt) + 1;
    const student_id = `BCA-${year}-${String(count).padStart(4, '0')}`;

    await pool.query(
      `INSERT INTO students (student_id, name, father_name, class_name, section, dob, gender, phone, address, admission_date, monthly_fee, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [student_id, name, father_name, class_name, section || 'A', dob, gender || 'Male', phone, address,
       admission_date || new Date().toISOString().split('T')[0], monthly_fee || 0, status || 'active']
    );
    res.status(201).json({ student_id, message: 'Student added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update student
router.put('/:id', async (req, res) => {
  const { name, father_name, class_name, section, dob, gender, phone, address, monthly_fee, status } = req.body;
  try {
    await pool.query(
      `UPDATE students SET name=$1, father_name=$2, class_name=$3, section=$4, dob=$5,
       gender=$6, phone=$7, address=$8, monthly_fee=$9, status=$10 WHERE student_id=$11`,
      [name, father_name, class_name, section, dob, gender, phone, address, monthly_fee, status, req.params.id]
    );
    res.json({ message: 'Student updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE student
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM students WHERE student_id = $1', [req.params.id]);
    res.json({ message: 'Student deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
