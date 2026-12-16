// SplitBite - Backend Server (Node.js + Express + SQLite)
//  Food Expense-Sharing Application
// "Share the food. Split the cost."

const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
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
      restaurant_name TEXT DEFAULT '',
      cuisine_type TEXT DEFAULT '',
      restaurant_location TEXT DEFAULT '',
      meetup_date TEXT DEFAULT '',
      meetup_time TEXT DEFAULT '',
      max_members INTEGER DEFAULT 4,
      estimated_cost REAL DEFAULT 0,
      split_method TEXT DEFAULT 'equal',
      custom_splits TEXT DEFAULT '[]',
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
      split_type TEXT DEFAULT 'equal',
      payment_method TEXT DEFAULT 'Cash',
      payment_status TEXT DEFAULT 'Pending',
      FOREIGN KEY (group_id) REFERENCES groups(id),
      FOREIGN KEY (paid_by) REFERENCES users(id)
    )
  `);

  // 4b. Expense Splits table (Equal & Custom split amounts per member)
  db.run(`
    CREATE TABLE IF NOT EXISTS expense_splits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 5. Food Listings table (Evaluation 2 - Food Waste Reduction)
  db.run(`
    CREATE TABLE IF NOT EXISTS food_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      quantity TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      pickup_time TEXT,
      expiry_info TEXT,
      status TEXT DEFAULT 'available',
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // 6. Food Requests table (Evaluation 2 - Food Sharing Coordination)
  db.run(`
    CREATE TABLE IF NOT EXISTS food_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL,
      requester_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (listing_id) REFERENCES food_listings(id),
      FOREIGN KEY (requester_id) REFERENCES users(id)
    )
  `);

  // 7. Food Menu table (Evaluation 2 - Shared Food Ordering mini-project)
  db.run(`
    CREATE TABLE IF NOT EXISTS food_menu (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      category TEXT NOT NULL,
      image TEXT,
      available INTEGER DEFAULT 1
    )
  `);

  // 8. Messages table (Group Real-Time Chat)
  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Add optional profile columns to users safely if missing
  db.run(`ALTER TABLE users ADD COLUMN bio TEXT`, () => {});
  db.run(`ALTER TABLE users ADD COLUMN phone TEXT`, () => {});

  // Add split & payment columns to existing expenses table safely if missing
  db.run(`ALTER TABLE expenses ADD COLUMN split_type TEXT DEFAULT 'equal'`, () => {});
  db.run(`ALTER TABLE expenses ADD COLUMN payment_method TEXT DEFAULT 'Cash'`, () => {});
  db.run(`ALTER TABLE expenses ADD COLUMN payment_status TEXT DEFAULT 'Pending'`, () => {});

  // Add new meetup & split columns to existing groups table safely if missing
  db.run(`ALTER TABLE groups ADD COLUMN restaurant_name TEXT DEFAULT ''`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN cuisine_type TEXT DEFAULT ''`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN restaurant_location TEXT DEFAULT ''`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN meetup_date TEXT DEFAULT ''`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN meetup_time TEXT DEFAULT ''`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN max_members INTEGER DEFAULT 4`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN estimated_cost REAL DEFAULT 0`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN split_method TEXT DEFAULT 'equal'`, () => {});
  db.run(`ALTER TABLE groups ADD COLUMN custom_splits TEXT DEFAULT '[]'`, () => {});

  // Seed food menu items if empty
  db.get(`SELECT count(*) as count FROM food_menu`, (err, row) => {
    if (!err && row && row.count === 0) {
      const seedItems = [
        ['Paneer Tikka Pizza', 'Freshly baked thin crust with marinated paneer, capsicum, and mozzarella', 349, 'Pizza', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&auto=format&fit=crop&q=80'],
        ['Margherita Classic Pizza', 'Classic Italian pizza with rich tomato sauce, basil, and double cheese', 279, 'Pizza', 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=400&auto=format&fit=crop&q=80'],
        ['Hyderabadi Dum Biryani', 'Fragrant basmati rice cooked with spices and saffron, served with raita', 299, 'Biryani', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&auto=format&fit=crop&q=80'],
        ['Crispy Veggie Burger', 'Golden crispy vegetable patty with creamy mayo, lettuce, and cheese', 149, 'Burger', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80'],
        ['Paneer Kathi Roll', 'Flaky paratha rolled with spiced paneer cubes, onions, and mint chutney', 169, 'Rolls', 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=400&auto=format&fit=crop&q=80'],
        ['Hakka Noodles Combo', 'Wok-tossed noodles paired with delicious vegetable gravy', 229, 'Chinese', 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400&auto=format&fit=crop&q=80'],
        ['Choco Lava Cake', 'Decadent chocolate cake with warm, molten liquid chocolate center', 119, 'Desserts', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&auto=format&fit=crop&q=80'],
        ['Mango Lassi (500ml)', 'Creamy sweet yogurt drink blended with ripe Alphonso mangoes', 89, 'Beverages', 'https://images.unsplash.com/photo-1546173159-315724a31696?w=400&auto=format&fit=crop&q=80']
      ];
      const stmt = db.prepare(`INSERT INTO food_menu (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)`);
      seedItems.forEach(item => stmt.run(item));
      stmt.finalize();
      console.log('Seeded food_menu items.');
    }
  });

  // Seed initial food listings if empty
  db.get(`SELECT count(*) as count FROM food_listings`, (err, row) => {
    if (!err && row && row.count === 0) {
      const seedListings = [
        ['Hostel Mess Lunch Extra (Rajma Rice)', 'Unopened stainless container of hot Rajma Chawal prepared today. Good for 2-3 students.', 'Meal', '3 Portions', 'Hostel Block B, Common Room 104', 'Today before 4:00 PM', 'Prepared fresh at 1:00 PM', 1, '2026-10-20T12:00:00Z'],
        ['Bakery Cupcakes & Sandwiches', 'Surplus bakery items from college seminar event. Packaged neatly.', 'Bakery', '6 pieces', 'Seminar Hall 2 Reception Desk', 'Today before 6:30 PM', 'Best before tonight', 2, '2026-10-20T13:30:00Z']
      ];
      const stmt = db.prepare(`INSERT INTO food_listings (title, description, category, quantity, pickup_location, pickup_time, expiry_info, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      seedListings.forEach(l => stmt.run(l));
      stmt.finalize();
      console.log('Seeded initial food_listings.');
    }
  });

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

  // Strong password validation (min 8 chars, upper, lower, digit, special char)
  if (
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/~`]/.test(password)
  ) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters and include uppercase, lowercase, digit, and special character.'
    });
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
      COALESCE(g.restaurant_name, '') AS restaurant_name,
      COALESCE(g.cuisine_type, '') AS cuisine_type,
      COALESCE(g.restaurant_location, '') AS restaurant_location,
      COALESCE(g.meetup_date, '') AS meetup_date,
      COALESCE(g.meetup_time, '') AS meetup_time,
      COALESCE(g.max_members, 4) AS max_members,
      COALESCE(g.estimated_cost, 0) AS estimated_cost,
      COALESCE(g.split_method, 'equal') AS split_method,
      COALESCE(g.custom_splits, '[]') AS custom_splits,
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
  const {
    name,
    description,
    restaurant_name = '',
    cuisine_type = '',
    restaurant_location = '',
    meetup_date = '',
    meetup_time = '',
    max_members = 4,
    estimated_cost = 0,
    split_method = 'equal',
    custom_splits = [],
    total_bill = 0,
    created_by
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Group name is required.' });
  }
  if (!created_by) {
    return res.status(400).json({ error: 'Creator user ID is required.' });
  }

  const cleanName = name.trim();
  const cleanDesc = description ? description.trim() : '';
  const cleanRestaurant = restaurant_name ? restaurant_name.trim() : '';
  const cleanCuisine = cuisine_type ? cuisine_type.trim() : '';
  const cleanLocation = restaurant_location ? restaurant_location.trim() : '';
  const cleanDate = meetup_date ? meetup_date.trim() : '';
  const cleanTime = meetup_time ? meetup_time.trim() : '';
  const parsedMaxMembers = parseInt(max_members, 10) || 4;
  const parsedEstimatedCost = parseFloat(estimated_cost) || 0;
  const cleanSplitMethod = split_method === 'custom' ? 'custom' : 'equal';

  let customSplitsJson = '[]';
  if (cleanSplitMethod === 'custom' && Array.isArray(custom_splits) && custom_splits.length > 0) {
    const sum = custom_splits.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);
    const expectedTotal = parseFloat(total_bill) || (parsedEstimatedCost * parsedMaxMembers);
    if (expectedTotal > 0 && Math.abs(sum - expectedTotal) > 0.01) {
      return res.status(400).json({
        error: `Custom split total (₹${sum.toFixed(2)}) must equal the total bill (₹${expectedTotal.toFixed(2)}).`
      });
    }
    customSplitsJson = JSON.stringify(custom_splits);
  }

  const insertGroupSql = `
    INSERT INTO groups (
      name, description, restaurant_name, cuisine_type, restaurant_location,
      meetup_date, meetup_time, max_members, estimated_cost, split_method, custom_splits, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  db.run(
    insertGroupSql,
    [
      cleanName, cleanDesc, cleanRestaurant, cleanCuisine, cleanLocation,
      cleanDate, cleanTime, parsedMaxMembers, parsedEstimatedCost, cleanSplitMethod, customSplitsJson, created_by
    ],
    function (err) {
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
            restaurant_name: cleanRestaurant,
            cuisine_type: cleanCuisine,
            restaurant_location: cleanLocation,
            meetup_date: cleanDate,
            meetup_time: cleanTime,
            max_members: parsedMaxMembers,
            estimated_cost: parsedEstimatedCost,
            split_method: cleanSplitMethod,
            custom_splits: customSplitsJson,
            created_by: created_by
          }
        });
      });
    }
  );
});

// 5. GET USER'S GROUPS: GET /api/users/:id/groups
app.get('/api/users/:id/groups', (req, res) => {
  const userId = req.params.id;

  const sql = `
    SELECT 
      g.id, 
      g.name, 
      g.description,
      COALESCE(g.restaurant_name, '') AS restaurant_name,
      COALESCE(g.cuisine_type, '') AS cuisine_type,
      COALESCE(g.restaurant_location, '') AS restaurant_location,
      COALESCE(g.meetup_date, '') AS meetup_date,
      COALESCE(g.meetup_time, '') AS meetup_time,
      COALESCE(g.max_members, 4) AS max_members,
      COALESCE(g.estimated_cost, 0) AS estimated_cost,
      COALESCE(g.split_method, 'equal') AS split_method,
      COALESCE(g.custom_splits, '[]') AS custom_splits,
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
      COALESCE(g.restaurant_name, '') AS restaurant_name,
      COALESCE(g.cuisine_type, '') AS cuisine_type,
      COALESCE(g.restaurant_location, '') AS restaurant_location,
      COALESCE(g.meetup_date, '') AS meetup_date,
      COALESCE(g.meetup_time, '') AS meetup_time,
      COALESCE(g.max_members, 4) AS max_members,
      COALESCE(g.estimated_cost, 0) AS estimated_cost,
      COALESCE(g.split_method, 'equal') AS split_method,
      COALESCE(g.custom_splits, '[]') AS custom_splits,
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
  const numericGroupId = Number(req.params.id);
  const numericUserId = Number(req.body.user_id);

  if (!numericGroupId || isNaN(numericGroupId)) {
    return res.status(400).json({ error: 'Valid Group ID is required.' });
  }
  if (!numericUserId || isNaN(numericUserId)) {
    return res.status(400).json({ error: 'User ID is required to join group.' });
  }

  // Verify user exists
  db.get(`SELECT id, name FROM users WHERE id = ?`, [numericUserId], (userErr, joiningUser) => {
    if (userErr) {
      return res.status(500).json({ error: 'Database error: ' + userErr.message });
    }
    if (!joiningUser) {
      return res.status(404).json({ error: 'User account not found. Please log in again.' });
    }

    // Check if group exists
    db.get(`SELECT id, name, max_members FROM groups WHERE id = ?`, [numericGroupId], (err, group) => {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (!group) {
        return res.status(404).json({ error: 'Group with ID #' + numericGroupId + ' does not exist.' });
      }

      // Check if user is already a member
      db.get(
        `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`,
        [numericGroupId, numericUserId],
        (memberCheckErr, existing) => {
          if (memberCheckErr) {
            return res.status(500).json({ error: 'Database error: ' + memberCheckErr.message });
          }
          if (existing) {
            return res.status(400).json({ error: 'You are already a member of this group (' + group.name + ').' });
          }

          db.get(`SELECT COUNT(*) AS count FROM group_members WHERE group_id = ?`, [numericGroupId], (cntErr, cntRow) => {
            const currentCount = cntRow ? cntRow.count : 0;
            if (group.max_members && currentCount >= group.max_members) {
              return res.status(400).json({ error: `This group is full (maximum ${group.max_members} members).` });
            }

            // Insert new member
            db.run(
              `INSERT INTO group_members (group_id, user_id) VALUES (?, ?)`,
              [numericGroupId, numericUserId],
              function (insertErr) {
                if (insertErr) {
                  return res.status(500).json({ error: 'Database error: ' + insertErr.message });
                }

                // Notify group members in real time that someone joined
                io.to(String(numericGroupId)).emit('group_notification', {
                  type: 'info',
                  groupId: numericGroupId,
                  actorId: numericUserId,
                  message: `${joiningUser.name} joined "${group.name}"!`
                });

                res.json({
                  message: `Successfully joined group "${group.name}"!`,
                  groupId: numericGroupId
                });
              }
            );
          });
        }
      );
    });
  });
});

// 8. GET GROUP MEMBERS: GET /api/groups/:id/members
app.get('/api/groups/:id/members', (req, res) => {
  const numericGroupId = Number(req.params.id);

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

  db.all(sql, [numericGroupId], (err, rows) => {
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
      COALESCE(e.split_type, 'equal') AS split_type,
      COALESCE(e.payment_method, 'Cash') AS payment_method,
      COALESCE(e.payment_status, 'Pending') AS payment_status,
      u.name AS payer_name
    FROM expenses e
    LEFT JOIN users u ON e.paid_by = u.id
    WHERE e.group_id = ?
    ORDER BY e.id DESC
  `;

  db.all(sql, [groupId], (err, expenses) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    if (!expenses || expenses.length === 0) {
      return res.json([]);
    }

    const splitsSql = `
      SELECT 
        es.expense_id,
        es.user_id,
        es.amount,
        u.name AS user_name
      FROM expense_splits es
      JOIN expenses e ON es.expense_id = e.id
      LEFT JOIN users u ON es.user_id = u.id
      WHERE e.group_id = ?
    `;

    db.all(splitsSql, [groupId], (splitErr, splitRows) => {
      if (splitErr) {
        return res.json(expenses);
      }

      const splitsByExpense = {};
      (splitRows || []).forEach((row) => {
        if (!splitsByExpense[row.expense_id]) {
          splitsByExpense[row.expense_id] = [];
        }
        splitsByExpense[row.expense_id].push({
          user_id: row.user_id,
          user_name: row.user_name || 'Member',
          amount: row.amount
        });
      });

      const enriched = expenses.map((exp) => ({
        ...exp,
        splits: splitsByExpense[exp.id] || []
      }));

      res.json(enriched);
    });
  });
});

// 10. ADD EXPENSE: POST /api/expenses
app.post('/api/expenses', (req, res) => {
  const {
    group_id,
    description,
    amount,
    paid_by,
    date,
    split_type = 'equal',
    splits = [],
    payment_method = 'Cash',
    payment_status = 'Pending'
  } = req.body;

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

  const cleanSplitType = split_type === 'custom' ? 'custom' : 'equal';
  const allowedMethods = ['UPI', 'Cash', 'Pay Later'];
  const cleanMethod = allowedMethods.includes(payment_method) ? payment_method : 'Cash';
  const allowedStatuses = ['Paid', 'Pending'];
  const cleanStatus = allowedStatuses.includes(payment_status) ? payment_status : 'Pending';

  if (cleanSplitType === 'custom') {
    if (!Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({ error: 'Please provide custom split amounts for group members.' });
    }
    let splitSum = 0;
    for (const s of splits) {
      const val = parseFloat(s.amount);
      if (isNaN(val) || val < 0) {
        return res.status(400).json({ error: 'Each member split amount must be 0 or greater.' });
      }
      splitSum += val;
    }
    if (Math.abs(splitSum - parsedAmount) > 0.01) {
      return res.status(400).json({
        error: `Custom split total (₹${splitSum.toFixed(2)}) must equal the total bill (₹${parsedAmount.toFixed(2)}).`
      });
    }
  }

  const cleanDescription = description.trim();
  const expenseDate = date && date.trim() ? date.trim() : new Date().toISOString().split('T')[0];

  const sql = `
    INSERT INTO expenses (group_id, description, amount, paid_by, date, split_type, payment_method, payment_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  db.run(
    sql,
    [group_id, cleanDescription, parsedAmount, paid_by, expenseDate, cleanSplitType, cleanMethod, cleanStatus],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }

      const expenseId = this.lastID;

      const saveSplitsAndRespond = (memberSplits) => {
        if (memberSplits.length > 0) {
          const stmt = db.prepare(`INSERT INTO expense_splits (expense_id, user_id, amount) VALUES (?, ?, ?)`);
          memberSplits.forEach((s) => stmt.run([expenseId, s.user_id, s.amount]));
          stmt.finalize();
        }

        db.get(`SELECT name FROM users WHERE id = ?`, [paid_by], (userErr, user) => {
          const payerName = user ? user.name : 'Unknown';

          // Notify group members in real time
          io.to(String(group_id)).emit('group_notification', {
            type: 'success',
            groupId: Number(group_id),
            actorId: Number(paid_by),
            message: `${payerName} added "${cleanDescription}" (₹${parsedAmount.toFixed(2)})`
          });

          res.status(201).json({
            message: 'Expense added successfully!',
            expense: {
              id: expenseId,
              group_id,
              description: cleanDescription,
              amount: parsedAmount,
              paid_by,
              payer_name: payerName,
              date: expenseDate,
              split_type: cleanSplitType,
              payment_method: cleanMethod,
              payment_status: cleanStatus,
              splits: memberSplits
            }
          });
        });
      };

      if (cleanSplitType === 'custom') {
        const formattedSplits = splits.map((s) => ({
          user_id: Number(s.user_id),
          amount: Math.round(parseFloat(s.amount) * 100) / 100
        }));
        saveSplitsAndRespond(formattedSplits);
      } else {
        db.all(`SELECT user_id FROM group_members WHERE group_id = ?`, [group_id], (memErr, members) => {
          const list = members || [];
          const count = list.length || 1;
          const each = Math.round((parsedAmount / count) * 100) / 100;
          const equalSplits = list.map((m) => ({ user_id: m.user_id, amount: each }));
          saveSplitsAndRespond(equalSplits);
        });
      }
    }
  );
});

// 10b. UPDATE EXPENSE PAYMENT STATUS: PATCH /api/expenses/:id/payment
app.patch('/api/expenses/:id/payment', (req, res) => {
  const expenseId = req.params.id;
  const { payment_method, payment_status } = req.body;

  const allowedMethods = ['UPI', 'Cash', 'Pay Later'];
  const allowedStatuses = ['Paid', 'Pending'];

  db.get(`SELECT * FROM expenses WHERE id = ?`, [expenseId], (err, exp) => {
    if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
    if (!exp) return res.status(404).json({ error: 'Expense not found.' });

    const newMethod = allowedMethods.includes(payment_method) ? payment_method : (exp.payment_method || 'Cash');
    const newStatus = allowedStatuses.includes(payment_status) ? payment_status : (exp.payment_status || 'Pending');

    db.run(
      `UPDATE expenses SET payment_method = ?, payment_status = ? WHERE id = ?`,
      [newMethod, newStatus, expenseId],
      function (updErr) {
        if (updErr) return res.status(500).json({ error: 'Database error: ' + updErr.message });
        res.json({
          message: `Payment updated to ${newMethod} (${newStatus})!`,
          expense: { ...exp, payment_method: newMethod, payment_status: newStatus }
        });
      }
    );
  });
});

// ==========================================
// EVALUATION 2: FOOD SHARING & MENU APIS
// ==========================================

// 11. GET FOOD LISTINGS: GET /api/food-listings
app.get('/api/food-listings', (req, res) => {
  const { status, category } = req.query;
  let sql = `
    SELECT 
      fl.*, 
      u.name AS creator_name, 
      u.email AS creator_email,
      (SELECT COUNT(*) FROM food_requests fr WHERE fr.listing_id = fl.id AND fr.status != 'cancelled') AS request_count
    FROM food_listings fl
    JOIN users u ON fl.created_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    sql += ` AND fl.status = ?`;
    params.push(status);
  }
  if (category && category !== 'All') {
    sql += ` AND fl.category = ?`;
    params.push(category);
  }

  sql += ` ORDER BY fl.id DESC`;

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
    res.json(rows || []);
  });
});

// 12. CREATE FOOD LISTING: POST /api/food-listings
app.post('/api/food-listings', (req, res) => {
  const { title, description, category, quantity, pickup_location, pickup_time, expiry_info, created_by } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Food title is required.' });
  }
  if (!quantity || !quantity.trim()) {
    return res.status(400).json({ error: 'Quantity is required (e.g. 2 boxes, 3 portions).' });
  }
  if (!pickup_location || !pickup_location.trim()) {
    return res.status(400).json({ error: 'Pickup location is required.' });
  }
  if (!created_by) {
    return res.status(400).json({ error: 'Creator ID is required.' });
  }

  const cleanTitle = title.trim();
  const cleanCategory = category || 'Meal';
  const cleanQuantity = quantity.trim();
  const cleanLocation = pickup_location.trim();
  const cleanDesc = description ? description.trim() : '';
  const cleanTime = pickup_time ? pickup_time.trim() : 'Pickup ASAP';
  const cleanExpiry = expiry_info ? expiry_info.trim() : 'Fresh today';
  const createdAt = new Date().toISOString();

  const sql = `
    INSERT INTO food_listings (title, description, category, quantity, pickup_location, pickup_time, expiry_info, status, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'available', ?, ?)
  `;

  db.run(sql, [cleanTitle, cleanDesc, cleanCategory, cleanQuantity, cleanLocation, cleanTime, cleanExpiry, created_by, createdAt], function(err) {
    if (err) return res.status(500).json({ error: 'Database error: ' + err.message });

    const newId = this.lastID;
    db.get(
      `SELECT fl.*, u.name as creator_name FROM food_listings fl JOIN users u ON fl.created_by = u.id WHERE fl.id = ?`,
      [newId],
      (fetchErr, listing) => {
        res.status(201).json({
          message: 'Food listing published! Thank you for reducing food waste.',
          listing: listing || { id: newId, title: cleanTitle }
        });
      }
    );
  });
});

// 13. CLAIM FOOD LISTING: POST /api/food-listings/:id/claim
app.post('/api/food-listings/:id/claim', (req, res) => {
  const listingId = req.params.id;
  const { requester_id, notes } = req.body;

  if (!requester_id) {
    return res.status(400).json({ error: 'Requester user ID is required.' });
  }

  // Check current status
  db.get(`SELECT * FROM food_listings WHERE id = ?`, [listingId], (err, listing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!listing) return res.status(404).json({ error: 'Food listing not found.' });

    if (listing.created_by === Number(requester_id)) {
      return res.status(400).json({ error: 'You cannot claim your own food listing.' });
    }

    if (listing.status !== 'available') {
      return res.status(400).json({ error: 'This food listing is no longer available (already claimed or completed).' });
    }

    // Atomic update to reserve listing
    db.run(
      `UPDATE food_listings SET status = 'reserved' WHERE id = ? AND status = 'available'`,
      [listingId],
      function(updateErr) {
        if (updateErr) return res.status(500).json({ error: updateErr.message });
        if (this.changes === 0) {
          return res.status(400).json({ error: 'Listing was just claimed by another user.' });
        }

        const createdAt = new Date().toISOString();
        db.run(
          `INSERT INTO food_requests (listing_id, requester_id, status, notes, created_at) VALUES (?, ?, 'pending', ?, ?)`,
          [listingId, requester_id, notes ? notes.trim() : '', createdAt],
          function(insertErr) {
            if (insertErr) return res.status(500).json({ error: insertErr.message });
            res.json({
              message: 'Food listing reserved successfully! Coordinate pickup with the donor.',
              requestId: this.lastID
            });
          }
        );
      }
    );
  });
});

// 14. GET USER'S FOOD REQUESTS: GET /api/food-requests/my/:userId
app.get('/api/food-requests/my/:userId', (req, res) => {
  const userId = req.params.userId;
  const sql = `
    SELECT 
      fr.id AS request_id,
      fr.status AS request_status,
      fr.notes,
      fr.created_at AS requested_at,
      fl.id AS listing_id,
      fl.title,
      fl.quantity,
      fl.pickup_location,
      fl.pickup_time,
      fl.status AS listing_status,
      u.name AS donor_name,
      u.email AS donor_email
    FROM food_requests fr
    JOIN food_listings fl ON fr.listing_id = fl.id
    JOIN users u ON fl.created_by = u.id
    WHERE fr.requester_id = ?
    ORDER BY fr.id DESC
  `;

  db.all(sql, [userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
    res.json(rows || []);
  });
});

// 15. CANCEL FOOD REQUEST: POST /api/food-requests/:id/cancel
app.post('/api/food-requests/:id/cancel', (req, res) => {
  const requestId = req.params.id;
  const { user_id } = req.body;

  db.get(`SELECT * FROM food_requests WHERE id = ?`, [requestId], (err, request) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!request) return res.status(404).json({ error: 'Request not found.' });

    if (user_id && request.requester_id !== Number(user_id)) {
      return res.status(403).json({ error: 'Unauthorized to cancel this request.' });
    }

    if (request.status === 'cancelled') {
      return res.status(400).json({ error: 'Request is already cancelled.' });
    }

    // Mark request as cancelled and release listing back to available
    db.run(`UPDATE food_requests SET status = 'cancelled' WHERE id = ?`, [requestId], (reqErr) => {
      if (reqErr) return res.status(500).json({ error: reqErr.message });

      db.run(`UPDATE food_listings SET status = 'available' WHERE id = ?`, [request.listing_id], (listErr) => {
        if (listErr) return res.status(500).json({ error: listErr.message });
        res.json({ message: 'Request cancelled. The food item has been marked available again.' });
      });
    });
  });
});

// 16. COMPLETE FOOD LISTING: POST /api/food-listings/:id/complete
app.post('/api/food-listings/:id/complete', (req, res) => {
  const listingId = req.params.id;
  const { user_id } = req.body;

  db.get(`SELECT * FROM food_listings WHERE id = ?`, [listingId], (err, listing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });

    if (user_id && listing.created_by !== Number(user_id)) {
      return res.status(403).json({ error: 'Only the donor can mark this listing as completed.' });
    }

    db.run(`UPDATE food_listings SET status = 'completed' WHERE id = ?`, [listingId], (updErr) => {
      if (updErr) return res.status(500).json({ error: updErr.message });
      db.run(`UPDATE food_requests SET status = 'completed' WHERE listing_id = ? AND status != 'cancelled'`, [listingId], () => {
        res.json({ message: 'Food sharing completed! Thank you for helping prevent food waste.' });
      });
    });
  });
});

// 17. GET FOOD MENU: GET /api/food-menu
app.get('/api/food-menu', (req, res) => {
  const { category } = req.query;
  let sql = `SELECT * FROM food_menu WHERE available = 1`;
  const params = [];

  if (category && category !== 'All') {
    sql += ` AND category = ?`;
    params.push(category);
  }
  sql += ` ORDER BY category, name`;

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
    res.json(rows || []);
  });
});

// 18. USER ACTIVITY STATS: GET /api/users/:id/stats
app.get('/api/users/:id/stats', (req, res) => {
  const userId = req.params.id;
  const stats = {
    groupsCount: 0,
    totalExpensesPaid: 0,
    foodListingsCount: 0,
    foodRequestsCount: 0
  };

  db.get(`SELECT COUNT(*) as count FROM group_members WHERE user_id = ?`, [userId], (e1, r1) => {
    stats.groupsCount = r1 ? r1.count : 0;
    db.get(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE paid_by = ?`, [userId], (e2, r2) => {
      stats.totalExpensesPaid = r2 ? r2.total : 0;
      db.get(`SELECT COUNT(*) as count FROM food_listings WHERE created_by = ?`, [userId], (e3, r3) => {
        stats.foodListingsCount = r3 ? r3.count : 0;
        db.get(`SELECT COUNT(*) as count FROM food_requests WHERE requester_id = ?`, [userId], (e4, r4) => {
          stats.foodRequestsCount = r4 ? r4.count : 0;
          res.json(stats);
        });
      });
    });
  });
});

// 19. UPDATE USER PROFILE: PUT /api/users/:id
app.put('/api/users/:id', (req, res) => {
  const userId = req.params.id;
  const { name, bio, phone } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name cannot be empty.' });
  }

  const cleanName = name.trim();
  const cleanBio = bio ? bio.trim() : '';
  const cleanPhone = phone ? phone.trim() : '';

  db.run(
    `UPDATE users SET name = ?, bio = ?, phone = ? WHERE id = ?`,
    [cleanName, cleanBio, cleanPhone, userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Database error: ' + err.message });
      db.get(`SELECT id, name, email, bio, phone FROM users WHERE id = ?`, [userId], (fetchErr, user) => {
        if (fetchErr || !user) return res.status(404).json({ error: 'User not found.' });
        res.json({ message: 'Profile updated successfully!', user });
      });
    }
  );
});

// ==========================================
// GROUP CHAT API & REAL-TIME WEBSOCKETS
// ==========================================

// Helper to verify if user is an active member of group
function verifyGroupMembership(groupId, userId, callback) {
  if (!groupId || !userId) return callback(null, false);
  const sql = `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`;
  db.get(sql, [groupId, userId], (err, row) => {
    if (err) return callback(err, false);
    callback(null, !!row);
  });
}

// Helper to extract authenticated user ID from request
function getAuthenticatedUserId(req) {
  return req.headers['x-user-id'] || req.query.userId || (req.body && req.body.userId) || null;
}

// 20. GET GROUP MESSAGES: GET /api/groups/:id/messages
app.get('/api/groups/:id/messages', (req, res) => {
  const groupId = req.params.id;
  const userId = getAuthenticatedUserId(req);

  if (!userId) {
    return res.status(401).json({ error: 'Authentication required. Please log in to view chat messages.' });
  }

  // Check if group exists
  db.get(`SELECT id, name FROM groups WHERE id = ?`, [groupId], (grpErr, group) => {
    if (grpErr) return res.status(500).json({ error: 'Database error: ' + grpErr.message });
    if (!group) return res.status(404).json({ error: 'Group not found.' });

    // Verify membership
    verifyGroupMembership(groupId, userId, (memErr, isMember) => {
      if (memErr) return res.status(500).json({ error: 'Database error: ' + memErr.message });
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied: You must be a member of this group to view chat messages.' });
      }

      const sql = `
        SELECT 
          m.id,
          m.group_id AS groupId,
          m.sender_id AS senderId,
          m.message,
          m.created_at AS createdAt,
          u.name AS senderName,
          u.email AS senderEmail
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.group_id = ?
        ORDER BY m.id ASC
      `;

      db.all(sql, [groupId], (msgErr, rows) => {
        if (msgErr) return res.status(500).json({ error: 'Database error: ' + msgErr.message });
        res.json(rows || []);
      });
    });
  });
});

// 21. POST GROUP MESSAGE: POST /api/groups/:id/messages
app.post('/api/groups/:id/messages', (req, res) => {
  const groupId = req.params.id;
  const userId = getAuthenticatedUserId(req);
  const { message } = req.body;

  if (!userId) {
    return res.status(401).json({ error: 'Authentication required. Please log in to send chat messages.' });
  }

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const cleanMessage = message.trim();
  if (cleanMessage.length > 1000) {
    return res.status(400).json({ error: 'Message cannot exceed 1000 characters.' });
  }

  // Check if group exists
  db.get(`SELECT id, name FROM groups WHERE id = ?`, [groupId], (grpErr, group) => {
    if (grpErr) return res.status(500).json({ error: 'Database error: ' + grpErr.message });
    if (!group) return res.status(404).json({ error: 'Group not found.' });

    // Verify membership
    verifyGroupMembership(groupId, userId, (memErr, isMember) => {
      if (memErr) return res.status(500).json({ error: 'Database error: ' + memErr.message });
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied: You must be a member of this group to send chat messages.' });
      }

      // Fetch sender details
      db.get(`SELECT id, name, email FROM users WHERE id = ?`, [userId], (userErr, sender) => {
        if (userErr || !sender) {
          return res.status(401).json({ error: 'Sender account not found.' });
        }

        const createdAt = new Date().toISOString();
        const sql = `INSERT INTO messages (group_id, sender_id, message, created_at) VALUES (?, ?, ?, ?)`;

        db.run(sql, [groupId, sender.id, cleanMessage, createdAt], function (insertErr) {
          if (insertErr) {
            return res.status(500).json({ error: 'Database error: ' + insertErr.message });
          }

          const savedMessage = {
            id: this.lastID,
            groupId: Number(groupId),
            senderId: sender.id,
            senderName: sender.name,
            senderEmail: sender.email,
            message: cleanMessage,
            createdAt: createdAt
          };

          // Broadcast to connected room members in real time
          io.to(String(groupId)).emit('new_message', savedMessage);

          res.status(201).json({
            message: 'Message sent successfully!',
            chatMessage: savedMessage
          });
        });
      });
    });
  });
});

// Socket.IO Real-Time Messaging Handlers
io.on('connection', (socket) => {
  const handshakeUserId = socket.handshake.auth?.userId || socket.handshake.query?.userId;

  // Join group chat room
  socket.on('join_group', ({ groupId, userId }) => {
    const effectiveUserId = handshakeUserId || userId;

    if (!effectiveUserId || !groupId) {
      return socket.emit('chat_error', { error: 'Authentication and group ID required to join chat.' });
    }

    verifyGroupMembership(groupId, effectiveUserId, (err, isMember) => {
      if (err || !isMember) {
        return socket.emit('chat_error', { error: 'Access denied: You are not a member of this group.' });
      }

      const room = String(groupId);
      socket.join(room);
      socket.emit('joined_group', { groupId: Number(groupId) });
    });
  });

  // Leave group chat room
  socket.on('leave_group', ({ groupId }) => {
    if (groupId) {
      socket.leave(String(groupId));
    }
  });

  // Send message in group chat
  socket.on('send_message', ({ groupId, message, userId }, ackCallback) => {
    const effectiveUserId = handshakeUserId || userId;

    if (!effectiveUserId) {
      const err = { error: 'Authentication required to send messages.' };
      if (typeof ackCallback === 'function') ackCallback(err);
      return socket.emit('chat_error', err);
    }

    if (!groupId) {
      const err = { error: 'Group ID is required.' };
      if (typeof ackCallback === 'function') ackCallback(err);
      return socket.emit('chat_error', err);
    }

    const cleanMessage = (message || '').trim();
    if (!cleanMessage) {
      const err = { error: 'Message cannot be empty.' };
      if (typeof ackCallback === 'function') ackCallback(err);
      return socket.emit('chat_error', err);
    }

    if (cleanMessage.length > 1000) {
      const err = { error: 'Message cannot exceed 1000 characters.' };
      if (typeof ackCallback === 'function') ackCallback(err);
      return socket.emit('chat_error', err);
    }

    verifyGroupMembership(groupId, effectiveUserId, (memErr, isMember) => {
      if (memErr || !isMember) {
        const deniedErr = { error: 'Access denied: You must be a member of this group to send messages.' };
        if (typeof ackCallback === 'function') ackCallback(deniedErr);
        return socket.emit('chat_error', deniedErr);
      }

      db.get(`SELECT id, name, email FROM users WHERE id = ?`, [effectiveUserId], (userErr, sender) => {
        if (userErr || !sender) {
          const notFoundErr = { error: 'Sender user not found.' };
          if (typeof ackCallback === 'function') ackCallback(notFoundErr);
          return socket.emit('chat_error', notFoundErr);
        }

        const createdAt = new Date().toISOString();
        const insertSql = `INSERT INTO messages (group_id, sender_id, message, created_at) VALUES (?, ?, ?, ?)`;

        db.run(insertSql, [groupId, sender.id, cleanMessage, createdAt], function (insertErr) {
          if (insertErr) {
            const dbErr = { error: 'Failed to save message: ' + insertErr.message };
            if (typeof ackCallback === 'function') ackCallback(dbErr);
            return socket.emit('chat_error', dbErr);
          }

          const savedMessage = {
            id: this.lastID,
            groupId: Number(groupId),
            senderId: sender.id,
            senderName: sender.name,
            senderEmail: sender.email,
            message: cleanMessage,
            createdAt: createdAt
          };

          // Broadcast to everyone in group room
          io.to(String(groupId)).emit('new_message', savedMessage);

          if (typeof ackCallback === 'function') {
            ackCallback({ success: true, message: savedMessage });
          }
        });
      });
    });
  });

  socket.on('disconnect', () => {
    // Socket disconnected cleanly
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

// Start HTTP & Socket.IO server
server.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`SplitBite Server (HTTP + Socket.IO) running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}/api/health`);
  console.log(`Database: ${dbPath}`);
  console.log(`========================================`);
});
