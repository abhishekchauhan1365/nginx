const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 5003;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/expense_manager';

mongoose.connect(MONGO_URI)
  .then(() => console.log('Notification Service: Connected to MongoDB'))
  .catch(err => console.error('Notification Service: MongoDB connection error:', err));

// Notification Schema
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  date: { type: Date, default: Date.now },
});
const Notification = mongoose.model('Notification', notificationSchema);

// Internal endpoint to receive notifications (e.g., from expense service)
app.post('/api/notifications', async (req, res) => {
  try {
    const { userId, message } = req.body;
    const newNotification = new Notification({ userId, message });
    await newNotification.save();
    
    console.log(`Notification sent to User ${userId}: ${message}`);
    res.json(newNotification);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Endpoint to fetch notifications for a user
app.get('/api/notifications/:userId', async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.params.userId }).sort({ date: -1 });
    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

app.listen(PORT, () => {
  console.log(`Notification Service running on port ${PORT}`);
});
