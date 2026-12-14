require('dotenv').config(); // Load environment variables from .env file
const express = require('express');
const mongoose = require('mongoose');
const { initScheduledTasks } = require('./utils/scheduledTasks');

const app = express();

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/payroll-system', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('MongoDB connected successfully');
  
  // Initialize scheduled tasks after database connection is established
  initScheduledTasks();
})
.catch(err => {
  console.error('MongoDB connection error:', err);
});

// Middleware
app.use(express.json());

// Routes
const employeeRoutes = require('./routes/employeeRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const payrollRoutes = require('./routes/payrollRoutes');

// Serve static files
app.use(express.static('public'));

// API routes
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/payroll', payrollRoutes);

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});