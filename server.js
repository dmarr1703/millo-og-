require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../frontend')));

// Database Connection
const DB_PATH = path.join(__dirname, process.env.DATABASE_PATH || '../database/millo.db');
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('✓ Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize Database
function initializeDatabase() {
  const fs = require('fs');
  const schemaPath = path.join(__dirname, '../database/schema.sql');
  
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema, (err) => {
      if (err) {
        console.error('Schema initialization error:', err.message);
      } else {
        console.log('✓ Database schema initialized');
      }
    });
  }
}

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
}

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, fullName, userType, companyName } = req.body;

    // Validation
    if (!email || !password || !fullName || !userType) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user exists
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, existingUser) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Insert user
      db.run(
        'INSERT INTO users (email, password_hash, full_name, user_type, status) VALUES (?, ?, ?, ?, ?)',
        [email, passwordHash, fullName, userType, 'active'],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create user' });
          }

          const userId = this.lastID;

          // If supplier, create supplier record
          if (userType === 'supplier' && companyName) {
            db.run(
              'INSERT INTO suppliers (user_id, company_name, approval_status) VALUES (?, ?, ?)',
              [userId, companyName, 'pending'],
              (err) => {
                if (err) console.error('Supplier creation error:', err);
              }
            );
          }

          // Generate token
          const token = jwt.sign(
            { userId, email, userType },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
          );

          res.status(201).json({
            success: true,
            token,
            user: { userId, email, fullName, userType }
          });
        }
      );
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Verify password
      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Update last login
      db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

      // Generate token
      const token = jwt.sign(
        { userId: user.id, email: user.email, userType: user.user_type },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        token,
        user: {
          userId: user.id,
          email: user.email,
          fullName: user.full_name,
          userType: user.user_type
        }
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== PRODUCT ROUTES ====================

// Get all products
app.get('/api/products', (req, res) => {
  const query = `
    SELECT p.*, s.company_name as supplier_name, u.email as supplier_email
    FROM products p
    JOIN suppliers s ON p.supplier_id = s.id
    JOIN users u ON s.user_id = u.id
    WHERE p.status = 'active'
    ORDER BY p.created_at DESC
  `;

  db.all(query, [], (err, products) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ success: true, products });
  });
});

// Get product by ID
app.get('/api/products/:id', (req, res) => {
  const query = `
    SELECT p.*, s.company_name as supplier_name, u.email as supplier_email
    FROM products p
    JOIN suppliers s ON p.supplier_id = s.id
    JOIN users u ON s.user_id = u.id
    WHERE p.id = ?
  `;

  db.get(query, [req.params.id], (err, product) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Update views
    db.run('UPDATE products SET views = views + 1 WHERE id = ?', [req.params.id]);

    res.json({ success: true, product });
  });
});

// Create product (requires supplier auth)
app.post('/api/products', authenticateToken, (req, res) => {
  if (req.user.userType !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can create products' });
  }

  const { name, description, price, costPrice, stockQuantity, category, imageUrl } = req.body;

  // Get supplier ID
  db.get('SELECT id FROM suppliers WHERE user_id = ?', [req.user.userId], (err, supplier) => {
    if (err || !supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }

    db.run(
      `INSERT INTO products (supplier_id, name, description, price, cost_price, stock_quantity, category, image_url, listing_fee_paid)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [supplier.id, name, description, price, costPrice, stockQuantity, category, imageUrl, 0],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to create product' });
        }
        res.status(201).json({
          success: true,
          productId: this.lastID,
          message: 'Product created. Listing fee payment required.'
        });
      }
    );
  });
});

// ==================== CART ROUTES ====================

// Get cart
app.get('/api/cart', authenticateToken, (req, res) => {
  const query = `
    SELECT c.*, p.name, p.description, p.price, p.image_url, p.stock_quantity
    FROM cart c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ? AND p.status = 'active'
  `;

  db.all(query, [req.user.userId], (err, cartItems) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ success: true, cartItems });
  });
});

// Add to cart
app.post('/api/cart', authenticateToken, (req, res) => {
  const { productId, quantity } = req.body;

  db.run(
    `INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = quantity + ?`,
    [req.user.userId, productId, quantity, quantity],
    (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to add to cart' });
      }
      res.json({ success: true, message: 'Added to cart' });
    }
  );
});

// Remove from cart
app.delete('/api/cart/:productId', authenticateToken, (req, res) => {
  db.run(
    'DELETE FROM cart WHERE user_id = ? AND product_id = ?',
    [req.user.userId, req.params.productId],
    (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to remove from cart' });
      }
      res.json({ success: true, message: 'Removed from cart' });
    }
  );
});

// ==================== STRIPE PAYMENT ROUTES ====================

// Create Checkout Session for Order
app.post('/api/checkout/create-session', authenticateToken, async (req, res) => {
  try {
    const { cartItems } = req.body;

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Create line items for Stripe
    const lineItems = cartItems.map(item => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name,
          description: item.description,
          images: [item.image_url]
        },
        unit_amount: Math.round(item.price * 100) // Convert to cents
      },
      quantity: item.quantity
    }));

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/cancel.html`,
      customer_email: req.user.email,
      metadata: {
        userId: req.user.userId.toString(),
        cartItems: JSON.stringify(cartItems.map(i => ({ productId: i.product_id, quantity: i.quantity })))
      }
    });

    res.json({ success: true, sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Create Payment Intent for Listing Fee
app.post('/api/payments/listing-fee', authenticateToken, async (req, res) => {
  try {
    const { productId } = req.body;

    // Get listing fee amount
    db.get('SELECT setting_value FROM platform_settings WHERE setting_key = ?', ['listing_fee'], async (err, setting) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      const listingFee = parseFloat(setting?.setting_value || '25.00');

      // Create payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(listingFee * 100), // Convert to cents
        currency: 'usd',
        metadata: {
          userId: req.user.userId.toString(),
          productId: productId.toString(),
          type: 'listing_fee'
        },
        description: `Listing fee for product ID ${productId}`
      });

      res.json({
        success: true,
        clientSecret: paymentIntent.client_secret,
        amount: listingFee
      });
    });
  } catch (error) {
    console.error('Payment intent error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// Webhook for Stripe events
app.post('/api/webhooks/stripe', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object;
      await handleCheckoutSessionCompleted(session);
      break;
    
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      await handlePaymentIntentSucceeded(paymentIntent);
      break;
    
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
});

// Handle successful checkout session
async function handleCheckoutSessionCompleted(session) {
  try {
    const userId = parseInt(session.metadata.userId);
    const cartItems = JSON.parse(session.metadata.cartItems);

    // Create order
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const totalAmount = session.amount_total / 100;

    db.run(
      `INSERT INTO orders (order_number, customer_id, total_amount, subtotal, tax, shipping, status, payment_status, payment_method, stripe_session_id, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [orderNumber, userId, totalAmount, totalAmount - 9.99, 0, 9.99, 'processing', 'paid', 'stripe', session.id],
      function(err) {
        if (err) {
          console.error('Order creation error:', err);
          return;
        }

        const orderId = this.lastID;

        // Create order items
        cartItems.forEach(item => {
          db.run(
            `INSERT INTO order_items (order_id, product_id, supplier_id, quantity, unit_price, subtotal)
             SELECT ?, ?, p.supplier_id, ?, p.price, p.price * ?
             FROM products p WHERE p.id = ?`,
            [orderId, item.productId, item.quantity, item.quantity, item.productId]
          );

          // Update product stock
          db.run('UPDATE products SET stock_quantity = stock_quantity - ?, sales_count = sales_count + 1 WHERE id = ?', 
            [item.quantity, item.productId]);
        });

        // Clear cart
        db.run('DELETE FROM cart WHERE user_id = ?', [userId]);

        // Record payment
        db.run(
          `INSERT INTO payments (payment_type, user_id, order_id, amount, stripe_session_id, status, description, completed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          ['order', userId, orderId, totalAmount, session.id, 'succeeded', `Order ${orderNumber}`]
        );

        console.log(`✓ Order ${orderNumber} created successfully`);
      }
    );
  } catch (error) {
    console.error('Checkout completion error:', error);
  }
}

// Handle successful payment intent (listing fees)
async function handlePaymentIntentSucceeded(paymentIntent) {
  try {
    const { userId, productId, type } = paymentIntent.metadata;

    if (type === 'listing_fee') {
      // Update product listing fee status
      db.run(
        'UPDATE products SET listing_fee_paid = 1, listing_fee_paid_at = CURRENT_TIMESTAMP, status = ? WHERE id = ?',
        ['active', productId],
        (err) => {
          if (err) {
            console.error('Product update error:', err);
            return;
          }

          // Record payment
          db.run(
            `INSERT INTO payments (payment_type, user_id, product_id, amount, stripe_payment_intent_id, status, description, completed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            ['listing_fee', userId, productId, paymentIntent.amount / 100, paymentIntent.id, 'succeeded', 'Product listing fee']
          );

          console.log(`✓ Listing fee paid for product ${productId}`);
        }
      );
    }
  } catch (error) {
    console.error('Payment intent processing error:', error);
  }
}

// ==================== ORDER ROUTES ====================

// Get user orders
app.get('/api/orders', authenticateToken, (req, res) => {
  db.all(
    `SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC`,
    [req.user.userId],
    (err, orders) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ success: true, orders });
    }
  );
});

// ==================== SUPPLIER ROUTES ====================

// Submit supplier application
app.post('/api/supplier/apply', async (req, res) => {
  try {
    const { fullName, email, companyName, businessType, phone, productCategory, businessDescription } = req.body;

    db.run(
      `INSERT INTO supplier_applications (full_name, email, company_name, business_type, phone, product_category, business_description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [fullName, email, companyName, businessType, phone, productCategory, businessDescription, 'pending'],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to submit application' });
        }
        res.status(201).json({
          success: true,
          applicationId: this.lastID,
          message: 'Application submitted successfully'
        });
      }
    );
  } catch (error) {
    console.error('Application error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get supplier applications (owner only)
app.get('/api/owner/applications', authenticateToken, (req, res) => {
  if (req.user.userType !== 'owner') {
    return res.status(403).json({ error: 'Access denied' });
  }

  db.all(
    'SELECT * FROM supplier_applications ORDER BY created_at DESC',
    [],
    (err, applications) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ success: true, applications });
    }
  );
});

// ==================== HEALTH CHECK ====================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    stripe: process.env.STRIPE_SECRET_KEY ? 'configured' : 'not configured'
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`\n🚀 Millo E-commerce Server Running`);
  console.log(`   URL: http://localhost:${PORT}`);
  console.log(`   Database: ${DB_PATH}`);
  console.log(`   Stripe: ${process.env.STRIPE_SECRET_KEY ? '✓ Configured' : '✗ Not configured'}`);
  console.log(`\n📚 API Endpoints:`);
  console.log(`   POST   /api/auth/register`);
  console.log(`   POST   /api/auth/login`);
  console.log(`   GET    /api/products`);
  console.log(`   POST   /api/products`);
  console.log(`   GET    /api/cart`);
  console.log(`   POST   /api/cart`);
  console.log(`   POST   /api/checkout/create-session`);
  console.log(`   POST   /api/payments/listing-fee`);
  console.log(`   POST   /api/supplier/apply`);
  console.log(`   GET    /api/orders`);
  console.log(`\n✨ Ready to accept requests!\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n⏹ Shutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('✓ Database connection closed');
    }
    process.exit(0);
  });
});
