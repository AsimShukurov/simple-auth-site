require('dotenv').config();

const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// .env yoxlaması
if (!process.env.DB_HOST) {
  throw new Error('DB_HOST tapılmadı. .env faylını yoxla.');
}
if (!process.env.DB_PORT) {
  throw new Error('DB_PORT tapılmadı. .env faylını yoxla.');
}
if (!process.env.DB_USER) {
  throw new Error('DB_USER tapılmadı. .env faylını yoxla.');
}
if (typeof process.env.DB_PASSWORD !== 'string') {
  throw new Error('DB_PASSWORD tapılmadı. .env faylını yoxla.');
}
if (!process.env.DB_NAME) {
  throw new Error('DB_NAME tapılmadı. .env faylını yoxla.');
}

// PostgreSQL bağlantısı
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Ana səhifə
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Register
app.post('/register', async (req, res) => {
  try {
    const { fullname, email, password } = req.body;

    if (!fullname || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Bütün sahələri doldurun.',
      });
    }

    const trimmedFullname = fullname.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedFullname || !trimmedEmail || !trimmedPassword) {
      return res.status(400).json({
        success: false,
        message: 'Bütün sahələri düzgün doldurun.',
      });
    }

    const checkUserQuery = 'SELECT id FROM users WHERE email = $1';
    const existingUser = await pool.query(checkUserQuery, [trimmedEmail]);

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Bu email artıq qeydiyyatdan keçib.',
      });
    }

    const hashedPassword = await bcrypt.hash(trimmedPassword, 10);

    const insertUserQuery = `
      INSERT INTO users (fullname, email, password)
      VALUES ($1, $2, $3)
      RETURNING id, fullname, email
    `;

    const newUser = await pool.query(insertUserQuery, [
      trimmedFullname,
      trimmedEmail,
      hashedPassword,
    ]);

    return res.status(201).json({
      success: true,
      message: 'Qeydiyyat uğurlu',
      user: newUser.rows[0],
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server xətası baş verdi.',
    });
  }
});

// Login
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email və şifrə daxil edin.',
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    const findUserQuery = `
      SELECT id, fullname, email, password
      FROM users
      WHERE email = $1
    `;

    const userResult = await pool.query(findUserQuery, [trimmedEmail]);

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email və ya şifrə yanlışdır.',
      });
    }

    const user = userResult.rows[0];
    const isPasswordCorrect = await bcrypt.compare(
      trimmedPassword,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Email və ya şifrə yanlışdır.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Giriş uğurlu',
      user: {
        id: user.id,
        fullname: user.fullname,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server xətası baş verdi.',
    });
  }
});

// Serverin işlədiyini yoxlamaq üçün
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      success: true,
      message: 'Server və database işləyir.',
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      success: false,
      message: 'Database bağlantısında problem var.',
    });
  }
});

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Səhifə tapılmadı.',
  });
});

// Server start
app.listen(PORT, () => {
  console.log(`Server ${PORT} portunda işləyir`);
  console.log('DB_PASSWORD type:', typeof process.env.DB_PASSWORD);
});