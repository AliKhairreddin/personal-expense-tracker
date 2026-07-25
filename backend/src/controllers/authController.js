const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { sendJson } = require('../utils/response');

const register = async (req, res) => {
  const { name, email, password } = req.body;
    
  if (!email || !password) {
    return sendJson(res, 400, { message: 'Missing email or password' });
  }
  try {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);    
      await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', 
      [name || 'User', email, hash]
    );      
    return sendJson(res, 201, { message: 'Registered successfully' });
  } catch (err) {
    console.log(err);
    return sendJson(res, 500, { message: 'Server error' });
  }
};

const login = async (req, res) => {

  const { email, password } = req.body;
  if (!email || !password) {
    return sendJson(res, 400, { message: 'Missing email or password' });
  }
  try {
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = users[0];
    if (!user) {
      return sendJson(res, 401, { message: 'Invalid credentials' });
    }
    
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return sendJson(res, 401, { message: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '24h' });
    return sendJson(res, 200, { data: { token, userId: user.id } });
  } catch (err) {
    console.log(err);
    return sendJson(res, 500, { message: 'Server error' });
  }
};

const logout = (req, res) => {
  return sendJson(res, 200, { message: 'Logged out' });
};

const getCurrentUser = (req, res) => {
  return sendJson(res, 200, { message: 'User profile' });
};

module.exports = { register, login, logout, getCurrentUser };