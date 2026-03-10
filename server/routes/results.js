const express = require('express');
const router = express.Router();
const { pool } = require('../db/schema');

function calcGrade(obtained, total) {
  const pct = (obtained / total) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

// GET results (with filters)
router.get('/', async (req, res) => {
  try {
    const { student_id, class_name, exam_type, year } = req.query;
    const params = [];
    let query = 'SELECT r.*, s.name as student_name, s.father_name FROM results r JOIN students s ON r.student_id = s.student_id WHERE 1=1';
    if (student_id) { params.push(student_id); query += ` AND r.student_id = $${params.length}`; }
    if (class_name) { params.push(class_name); query += ` AND r.class_name = $${params.length}`; }
    if (exam_type) { params.push(exam_type); query += ` AND r.exam_type = $${params.length}`; }
    if (year) { params.push(year); query += ` AND r.year = $${params.length}`; }
    query += ' ORDER BY s.name ASC, r.subject ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET result card for a student
router.get('/card/:student_id', async (req, res) => {
  const { exam_type, year } = req.query;
  if (!exam_type || !year) return res.status(400).json({ error: 'exam_type and year required' });
  try {
    const { rows: studentRows } = await pool.query('SELECT * FROM students WHERE student_id = $1', [req.params.student_id]);
    if (!studentRows[0]) return res.status(404).json({ error: 'Student not found' });

    const { rows: results } = await pool.query(
      'SELECT * FROM results WHERE student_id=$1 AND exam_type=$2 AND year=$3',
      [req.params.student_id, exam_type, year]
    );

    const totalObtained = results.reduce((sum, r) => sum + parseFloat(r.marks_obtained), 0);
    const totalMarks = results.reduce((sum, r) => sum + parseFloat(r.total_marks), 0);
    const percentage = totalMarks > 0 ? ((totalObtained / totalMarks) * 100).toFixed(1) : 0;
    const overallGrade = calcGrade(totalObtained, totalMarks);

    res.json({ student: studentRows[0], results, totalObtained, totalMarks, percentage, overallGrade });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add result
router.post('/', async (req, res) => {
  const { student_id, subject, class_name, exam_type, term, year, marks_obtained, total_marks, passing_marks, remarks } = req.body;
  if (!student_id || !subject || !exam_type || marks_obtained === undefined) {
    return res.status(400).json({ error: 'student_id, subject, exam_type, marks_obtained required' });
  }
  const grade = calcGrade(marks_obtained, total_marks || 100);
  try {
    await pool.query(
      `INSERT INTO results (student_id, subject, class_name, exam_type, term, year, marks_obtained, total_marks, passing_marks, grade, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [student_id, subject, class_name, exam_type, term || 'Annual',
       year || new Date().getFullYear(), marks_obtained, total_marks || 100, passing_marks || 40, grade, remarks]
    );
    res.status(201).json({ message: 'Result added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update result
router.put('/:id', async (req, res) => {
  const { marks_obtained, total_marks, passing_marks, remarks } = req.body;
  const grade = calcGrade(marks_obtained, total_marks || 100);
  try {
    await pool.query(
      'UPDATE results SET marks_obtained=$1, total_marks=$2, passing_marks=$3, grade=$4, remarks=$5 WHERE id=$6',
      [marks_obtained, total_marks || 100, passing_marks || 40, grade, remarks, req.params.id]
    );
    res.json({ message: 'Result updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE result
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM results WHERE id = $1', [req.params.id]);
    res.json({ message: 'Result deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST bulk insert results for a class
router.post('/bulk', async (req, res) => {
  const { results } = req.body;
  if (!Array.isArray(results)) return res.status(400).json({ error: 'results array required' });
  try {
    let inserted = 0;
    for (const r of results) {
      const grade = calcGrade(r.marks_obtained, r.total_marks || 100);
      await pool.query(
        `INSERT INTO results (student_id, subject, class_name, exam_type, term, year, marks_obtained, total_marks, passing_marks, grade, remarks)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [r.student_id, r.subject, r.class_name, r.exam_type, r.term || 'Annual',
         r.year || new Date().getFullYear(), r.marks_obtained, r.total_marks || 100, r.passing_marks || 40, grade, r.remarks]
      );
      inserted++;
    }
    res.json({ message: `${inserted} results inserted` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
