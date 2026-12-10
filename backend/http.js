import jwt from 'jsonwebtoken';
import getPool from './db.js';

// Shared by server.js and the route modules in routes/: the database helper and the auth middleware.

export const JWT_SECRET = process.env.JWT_SECRET;

// Waits (up to 5s) for db.js to finish connecting, then runs the query
export const queryDB = async (sql, params = []) => {
  let attempts = 0;
  while (!getPool() && attempts < 10) {
    await new Promise((r) => setTimeout(r, 500));
    attempts++;
  }
  const pool = getPool();
  if (!pool) throw new Error('Database not initialized');
  return pool.query(sql, params);
};

// Runs fn(connection) in a transaction; the connection's query() has the same shape as queryDB
export const withTransaction = async (fn) => {
  await queryDB('SELECT 1');
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

const readToken = (req) => {
  const authHeader = req.headers.authorization;
  return authHeader && authHeader.split(' ')[1];
};

export const authenticateToken = (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: 'Access denied' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Sets req.user when a valid token is sent; guests carry on without one
export const optionalAuth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next();
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (!err) req.user = user;
    next();
  });
};

// Must run after authenticateToken
export const requireAdmin = (req, res, next) => {
  if (!req.user?.is_admin) return res.status(403).json({ error: 'Admin access required' });
  next();
};

// Wraps an async route so a thrown error becomes a 500 with its message
export const route = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (err) {
    console.error(`${req.method} ${req.path}:`, err.message);
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
};

export const cleanText = (value, max) => String(value ?? '').trim().slice(0, max);

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value));
