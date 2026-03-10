require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/students', require('./routes/students'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/fees', require('./routes/fees'));
app.use('/api/results', require('./routes/results'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/classes', require('./routes/classes'));

// Dashboard stats
const { pool } = require('./db/schema');
app.get('/api/dashboard', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const m = String(new Date().getMonth() + 1).padStart(2, '0');
    const y = String(new Date().getFullYear());

    const [studRes, staffRes, feeRes, pendRes, presentRes, absentRes, classRes] = await Promise.all([
      pool.query("SELECT COUNT(*) as cnt FROM students WHERE status='active'"),
      pool.query("SELECT COUNT(*) as cnt FROM staff WHERE status='active'"),
      pool.query("SELECT COALESCE(SUM(amount_paid),0) as total FROM fee_collections WHERE TO_CHAR(payment_date,'MM')=$1 AND TO_CHAR(payment_date,'YYYY')=$2", [m, y]),
      pool.query("SELECT COALESCE(SUM(amount),0) as total FROM fee_vouchers WHERE status='unpaid' AND month=$1 AND year=$2", [parseInt(m), parseInt(y)]),
      pool.query("SELECT COUNT(*) as cnt FROM student_attendance WHERE date=$1 AND status='present'", [todayStr]),
      pool.query("SELECT COUNT(*) as cnt FROM student_attendance WHERE date=$1 AND status='absent'", [todayStr]),
      pool.query("SELECT class_name, COUNT(*) as count FROM students WHERE status='active' GROUP BY class_name"),
    ]);

    res.json({
      total_students: parseInt(studRes.rows[0].cnt),
      total_staff: parseInt(staffRes.rows[0].cnt),
      fee_collected_this_month: parseFloat(feeRes.rows[0].total),
      fee_pending_this_month: parseFloat(pendRes.rows[0].total),
      today_present: parseInt(presentRes.rows[0].cnt),
      today_absent: parseInt(absentRes.rows[0].cnt),
      students_by_class: classRes.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const { initDB } = require('./db/schema');
const PORT = process.env.PORT || 5000;

initDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Brain Coaching Academy Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
