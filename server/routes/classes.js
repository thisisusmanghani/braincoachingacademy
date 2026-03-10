const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM classes ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  const { name, monthly_fee } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  try {
    await pool.query('INSERT INTO classes (name, monthly_fee) VALUES ($1, $2)', [name, monthly_fee || 0]);
    res.status(201).json({ message: 'Class added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  const { name, monthly_fee } = req.body;
  try {
    await pool.query('UPDATE classes SET name=$1, monthly_fee=$2 WHERE id=$3', [name, monthly_fee, req.params.id]);
    res.json({ message: 'Class updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM classes WHERE id = $1', [req.params.id]);
    res.json({ message: 'Class deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
