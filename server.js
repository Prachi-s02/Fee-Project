// SplitBite - Backend Server (Node.js + Express + SQLite)
// Evaluation-1 Food Expense-Sharing Application
// "Share the food. Split the cost."

const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Database connection to splitbite.db (persisted file)
const dbPath = path.join(__dirname, 'splitbite.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Initialize database tables
db.serialize(() => {
  // 1. Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    )
  `);

  // 2. Groups table
  db.run(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_by INTEGER NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // 3. Group Members table
  db.run(`
    CREATE TABLE IF NOT EXISTS group_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      UNIQUE(group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES groups(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 4. Expenses table
  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      paid_by INTEGER NOT NULL,
      date TEXT NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id),
      FOREIGN KEY (paid_by) REFERENCES users(id)
    )
  `);

  console.log('SQLite tables initialized successfully.');
});

// ==========================================
// API ROUTES
// ==========================================

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'SplitBite', version: '1.0.0' });
});

// 1. SIGNUP: POST /api/signup
app.post('/api/signup', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName || !cleanEmail || !password) {
    return res.status(400).json({ error: 'All fields must be non-empty.' });
  }

  const sql = `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`;
  db.run(sql, [cleanName, cleanEmail, password], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'This email is already registered. Please log in.' });
      }
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }

    res.status(201).json({
      message: 'Signup successful!',
      user: {
        id: this.lastID,
        name: cleanName,
        email: cleanEmail
      }
    });
  });
});

// 2. LOGIN: POST /api/login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const sql = `SELECT id, name, email, password FROM users WHERE email = ?`;

  db.get(sql, [cleanEmail], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    if (!user) {
      return res.status(401).json({ error: 'No account found with this email.' });
    }
    if (user.password !== password) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }

    // Login successful
    res.json({
      message: 'Login successful!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  });
});

// 3. GET ALL GROUPS: GET /api/groups
app.get('/api/groups', (req, res) => {
  const sql = `
    SELECT 
      g.id, 
      g.name, 
      g.description, 
      g.created_by,
      u.name AS creator_name,
      COUNT(DISTINCT gm.user_id) AS member_count
    FROM groups g
    LEFT JOIN users u ON g.created_by = u.id
    LEFT JOIN group_members gm ON g.id = gm.group_id
    GROUP BY g.id
    ORDER BY g.id DESC
  `;

  db.all(sql, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows || []);
  });
});

// 4. CREATE GROUP: POST /api/groups
app.post('/api/groups', (req, res) => {
  const { name, description, created_by } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Group name is required.' });
  }
  if (!created_by) {
    return res.status(400).json({ error: 'Creator user ID is required.' });
  }

  const cleanName = name.trim();
  const cleanDesc = description ? description.trim() : '';

  const insertGroupSql = `INSERT INTO groups (name, description, created_by) VALUES (?, ?, ?)`;
  db.run(insertGroupSql, [cleanName, cleanDesc, created_by], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }

    const groupId = this.lastID;

    // Automatically add creator as the first group member
    const insertMemberSql = `INSERT INTO group_members (group_id, user_id) VALUES (?, ?)`;
    db.run(insertMemberSql, [groupId, created_by], function (memberErr) {
      if (memberErr) {
        return res.status(500).json({ error: 'Failed to enroll creator into group: ' + memberErr.message });
      }

      res.status(201).json({
        message: 'Group created successfully!',
        group: {
          id: groupId,
          name: cleanName,
          description: cleanDesc,
          created_by: created_by
        }
      });
    });
  });
});

// 5. GET USER'S GROUPS: GET /api/users/:id/groups
app.get('/api/users/:id/groups', (req, res) => {
  const userId = req.params.id;

  const sql = `
    SELECT 
      g.id, 
      g.name, 
      g.description, 
      g.created_by,
      u.name AS creator_name,
      (SELECT COUNT(*) FROM group_members gm2 WHERE gm2.group_id = g.id) AS member_count,
      (SELECT COALESCE(SUM(amount), 0) FROM expenses e WHERE e.group_id = g.id) AS total_expenses
    FROM groups g
    JOIN group_members gm ON g.id = gm.group_id
    LEFT JOIN users u ON g.created_by = u.id
    WHERE gm.user_id = ?
    ORDER BY g.id DESC
  `;

  db.all(sql, [userId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows || []);
  });
});

// 6. GET SINGLE GROUP: GET /api/groups/:id
app.get('/api/groups/:id', (req, res) => {
  const groupId = req.params.id;

  const sql = `
    SELECT 
      g.id, 
      g.name, 
      g.description, 
      g.created_by,
      u.name AS creator_name
    FROM groups g
    LEFT JOIN users u ON g.created_by = u.id
    WHERE g.id = ?
  `;

  db.get(sql, [groupId], (err, group) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }
    res.json(group);
  });
});

// 7. JOIN GROUP: POST /api/groups/:id/join
app.post('/api/groups/:id/join', (req, res) => {
  const groupId = req.params.id;
  const { user_id } = req.body;

  if (!user_id) {
    return res.status(400).json({ error: 'User ID is required to join group.' });
  }

  // Check if group exists
  db.get(`SELECT id, name FROM groups WHERE id = ?`, [groupId], (err, group) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    if (!group) {
      return res.status(404).json({ error: 'Group with ID #' + groupId + ' does not exist.' });
    }

    // Check if user is already a member
    db.get(
      `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, user_id],
      (memberCheckErr, existing) => {
        if (memberCheckErr) {
          return res.status(500).json({ error: 'Database error: ' + memberCheckErr.message });
        }
        if (existing) {
          return res.status(400).json({ error: 'You are already a member of this group (' + group.name + ').' });
        }

        // Insert new member
        db.run(
          `INSERT INTO group_members (group_id, user_id) VALUES (?, ?)`,
          [groupId, user_id],
          function (insertErr) {
            if (insertErr) {
              return res.status(500).json({ error: 'Database error: ' + insertErr.message });
            }
            res.json({
              message: `Successfully joined group "${group.name}"!`,
              groupId: Number(groupId)
            });
          }
        );
      }
    );
  });
});

// 8. GET GROUP MEMBERS: GET /api/groups/:id/members
app.get('/api/groups/:id/members', (req, res) => {
  const groupId = req.params.id;

  const sql = `
    SELECT 
      u.id, 
      u.name, 
      u.email
    FROM users u
    JOIN group_members gm ON u.id = gm.user_id
    WHERE gm.group_id = ?
    ORDER BY u.name ASC
  `;

  db.all(sql, [groupId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows || []);
  });
});

// 9. GET GROUP EXPENSES: GET /api/groups/:id/expenses
app.get('/api/groups/:id/expenses', (req, res) => {
  const groupId = req.params.id;

  const sql = `
    SELECT 
      e.id,
      e.group_id,
      e.description,
      e.amount,
      e.paid_by,
      e.date,
      u.name AS payer_name
    FROM expenses e
    LEFT JOIN users u ON e.paid_by = u.id
    WHERE e.group_id = ?
    ORDER BY e.id DESC
  `;

  db.all(sql, [groupId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows || []);
  });
});

// 10. ADD EXPENSE: POST /api/expenses
app.post('/api/expenses', (req, res) => {
  const { group_id, description, amount, paid_by, date } = req.body;

  if (!group_id) {
    return res.status(400).json({ error: 'Group ID is required.' });
  }
  if (!description || !description.trim()) {
    return res.status(400).json({ error: 'Expense description is required.' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'Please enter a valid amount greater than 0.' });
  }

  if (!paid_by) {
    return res.status(400).json({ error: 'Payer is required.' });
  }

  const cleanDescription = description.trim();
  const expenseDate = date && date.trim() ? date.trim() : new Date().toISOString().split('T')[0];

  const sql = `INSERT INTO expenses (group_id, description, amount, paid_by, date) VALUES (?, ?, ?, ?, ?)`;
  db.run(sql, [group_id, cleanDescription, parsedAmount, paid_by, expenseDate], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }

    const expenseId = this.lastID;

    // Fetch payer name to return complete expense object
    db.get(`SELECT name FROM users WHERE id = ?`, [paid_by], (userErr, user) => {
      res.status(201).json({
        message: 'Expense added successfully!',
        expense: {
          id: expenseId,
          group_id,
          description: cleanDescription,
          amount: parsedAmount,
          paid_by,
          payer_name: user ? user.name : 'Unknown',
          date: expenseDate
        }
      });
    });
  });
});

// Serve static frontend build if dist folder exists
const fs = require('fs');
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  // Catch-all route for single-page application (Express 5 compatible)
  app.use((req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
    } else {
      res.status(404).json({ error: 'Endpoint not found' });
    }
  });
}

// Start Express server
app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`SplitBite Server running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}/api/health`);
  console.log(`Database: ${dbPath}`);
  console.log(`========================================`);
});
