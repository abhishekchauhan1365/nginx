const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken'); // Need to use standard jwt just to verify the id 
const axios = require('axios');

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 5002;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/expense_manager';
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';
const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5003';

mongoose.connect(MONGO_URI)
  .then(() => console.log('Expense Service: Connected to MongoDB'))
  .catch(err => console.error('Expense Service: MongoDB connection error:', err));

// Expense Schema
const expenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, default: 'General' },
  date: { type: Date, default: Date.now },
});
const Expense = mongoose.model('Expense', expenseSchema);

// Auth Middleware
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization');
  if (!token) return res.status(401).json({ msg: 'No token, authorization denied' });
  
  try {
    const bearer = token.split(' ')[1] || token;
    const decoded = jwt.verify(bearer, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};

// Routes
// Get all expenses for user
app.get('/api/expenses', authMiddleware, async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.user.userId }).sort({ date: -1 });
    res.json(expenses);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Add an expense
app.post('/api/expenses', authMiddleware, async (req, res) => {
  try {
    const { title, amount, category } = req.body;
    const newExpense = new Expense({
      userId: req.user.userId,
      title,
      amount,
      category
    });
    
    const expense = await newExpense.save();
    
    // Notify asynchronously
    axios.post(`${NOTIFICATION_SERVICE_URL}/api/notifications`, {
      userId: req.user.userId,
      message: `Added new expense: ${title} of amount ${amount}`
    }).catch(e => console.error('Notification failed to send:', e.message));

    res.json(expense);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Delete an expense
app.delete('/api/expenses/:id', authMiddleware, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ msg: 'Expense not found' });
    
    if (expense.userId.toString() !== req.user.userId) {
      return res.status(401).json({ msg: 'User not authorized' });
    }
    
    await expense.deleteOne();
    
    // Notify asynchronously
    axios.post(`${NOTIFICATION_SERVICE_URL}/api/notifications`, {
      userId: req.user.userId,
      message: `Deleted expense: ${expense.title}`
    }).catch(e => console.error('Notification failed to send:', e.message));

    res.json({ msg: 'Expense removed' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

app.listen(PORT, () => {
  console.log(`Expense Service running on port ${PORT}`);
});
