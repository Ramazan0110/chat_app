import { registerUser, loginUser } from '../services/authService.js';

export const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await registerUser(email, password);
    res.status(201).json({ message: 'User registered', user });
  } catch (error) {
    res.status(error.message === 'User already exists' ? 400 : 500);
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await loginUser(email, password);
    res.status(200).json({ message: 'Login successful', user });
  } catch (error) {
    res.status(error.message === 'Invalid credentials' ? 401 : 500);
    next(error);
  }
};

export const logout = async (req, res) => {
  res.status(200).json({ message: 'Logout successful' });
};