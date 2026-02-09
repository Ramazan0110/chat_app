import bcrypt from 'bcryptjs';
import { dbRun, dbGet } from '../config/db.js';
import { generateToken } from '../utils/jwt.js';

export const registerUser = async (email, password) => {
  const existing = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
  if (existing) throw new Error('User already exists');

  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await dbRun(
    'INSERT INTO users (email, password) VALUES (?, ?)',
    [email, hashedPassword]
  );

  const token = generateToken(result.lastID);
  return { userId: result.lastID, email, token };
};

export const loginUser = async (email, password) => {
  const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) throw new Error('Invalid credentials');

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw new Error('Invalid credentials');

  const token = generateToken(user.id);
  return { userId: user.id, email: user.email, token };
};