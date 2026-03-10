const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

// GET all staff
router.get('/', async (req, res) => {
  try {
    const { role, status, search } = req.query;
    const params = [];
    let query = 'SELECT * FROM staff WHERE 1=1';
    if (role) { params.push(role); query += ` AND role = $${params.length}`; }
    if (status) { params.push(status); query += ` AND status = $${params.length}`; }
    if (search) {
      params.push(`%${search}%`);
      const n = params.length;
      query += ` AND (name ILIKE $${n} OR staff_id ILIKE $${n})`;
    }
    query += ' ORDER BY name ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single staff
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM staff WHERE staff_id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Staff not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create staff
router.post('/', async (req, res) => {
  const { name, role, subject, phone, email, address, salary, join_date, status } = req.body;
  if (!name || !role) return res.status(400).json({ error: 'Name and role are required' });
  try {
    const year = new Date().getFullYear().toString().slice(-2);
    const { rows: countRows } = await pool.query('SELECT COUNT(*) as cnt FROM staff');
    const count = parseInt(countRows[0].cnt) + 1;
    const staff_id = `STF-${year}-${String(count).padStart(3, '0')}`;

    await pool.query(
      `INSERT INTO staff (staff_id, name, role, subject, phone, email, address, salary, join_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [staff_id, name, role, subject, phone, email, address, salary || 0,
       join_date || new Date().toISOString().split('T')[0], status || 'active']
    );
    res.status(201).json({ staff_id, message: 'Staff added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update staff
router.put('/:id', async (req, res) => {
  const { name, role, subject, phone, email, address, salary, status } = req.body;
  try {
    await pool.query(
      `UPDATE staff SET name=$1, role=$2, subject=$3, phone=$4, email=$5, address=$6, salary=$7, status=$8
       WHERE staff_id=$9`,
      [name, role, subject, phone, email, address, salary, status, req.params.id]
    );
    res.json({ message: 'Staff updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE staff
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM staff WHERE staff_id = $1', [req.params.id]);
    res.json({ message: 'Staff deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
