const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS classes (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      monthly_fee REAL DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      student_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      father_name TEXT,
      class_name TEXT,
      section TEXT DEFAULT 'A',
      dob TEXT,
      gender TEXT DEFAULT 'Male',
      phone TEXT,
      address TEXT,
      admission_date DATE DEFAULT CURRENT_DATE,
      monthly_fee REAL DEFAULT 0,
      status TEXT DEFAULT 'active',
      photo TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS staff (
      id SERIAL PRIMARY KEY,
      staff_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      subject TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      salary REAL DEFAULT 0,
      join_date DATE DEFAULT CURRENT_DATE,
      status TEXT DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      class_name TEXT,
      total_marks INTEGER DEFAULT 100,
      passing_marks INTEGER DEFAULT 40
    );

    CREATE TABLE IF NOT EXISTS fee_vouchers (
      id SERIAL PRIMARY KEY,
      voucher_no TEXT UNIQUE NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT,
      class_name TEXT,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      amount REAL NOT NULL,
      due_date DATE,
      issued_date DATE DEFAULT CURRENT_DATE,
      status TEXT DEFAULT 'unpaid',
      FOREIGN KEY (student_id) REFERENCES students(student_id)
    );

    CREATE TABLE IF NOT EXISTS fee_collections (
      id SERIAL PRIMARY KEY,
      voucher_no TEXT NOT NULL,
      student_id TEXT NOT NULL,
      amount_paid REAL NOT NULL,
      payment_date DATE DEFAULT CURRENT_DATE,
      received_by TEXT,
      remarks TEXT,
      FOREIGN KEY (voucher_no) REFERENCES fee_vouchers(voucher_no)
    );

    CREATE TABLE IF NOT EXISTS income (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'Other',
      amount REAL NOT NULL,
      date DATE DEFAULT CURRENT_DATE,
      description TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'Other',
      amount REAL NOT NULL,
      date DATE DEFAULT CURRENT_DATE,
      description TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS results (
      id SERIAL PRIMARY KEY,
      student_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      class_name TEXT,
      exam_type TEXT NOT NULL,
      term TEXT DEFAULT 'Annual',
      year INTEGER DEFAULT EXTRACT(YEAR FROM NOW()),
      marks_obtained REAL NOT NULL,
      total_marks REAL DEFAULT 100,
      passing_marks REAL DEFAULT 40,
      grade TEXT,
      remarks TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      FOREIGN KEY (student_id) REFERENCES students(student_id)
    );

    CREATE TABLE IF NOT EXISTS student_attendance (
      id SERIAL PRIMARY KEY,
      student_id TEXT NOT NULL,
      date DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'present',
      UNIQUE(student_id, date),
      FOREIGN KEY (student_id) REFERENCES students(student_id)
    );

    CREATE TABLE IF NOT EXISTS staff_attendance (
      id SERIAL PRIMARY KEY,
      staff_id TEXT NOT NULL,
      date DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'present',
      check_in TEXT,
      check_out TEXT,
      UNIQUE(staff_id, date),
      FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
    );
  `);

  // Seed default classes if empty
  const { rows } = await pool.query('SELECT COUNT(*) as cnt FROM classes');
  if (parseInt(rows[0].cnt) === 0) {
    const classes = [
      ['Nursery', 800], ['KG', 900], ['Class 1', 1000], ['Class 2', 1100],
      ['Class 3', 1200], ['Class 4', 1300], ['Class 5', 1400],
      ['Class 6', 1500], ['Class 7', 1600], ['Class 8', 1700],
      ['Class 9', 1800], ['Class 10', 1900],
    ];
    for (const [name, fee] of classes) {
      await pool.query(
        'INSERT INTO classes (name, monthly_fee) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
        [name, fee]
      );
    }
  }
}

module.exports = { pool, initDB };
