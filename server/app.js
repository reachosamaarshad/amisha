const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Database Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/github-integration');
    console.log('Connected to MongoDB');
  } catch (err) {
    console.log('Could not connect to local MongoDB, attempting to start in-memory database...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      console.log('In-memory MongoDB started at', uri);
      await mongoose.connect(uri);
      console.log('Connected to In-memory MongoDB');
    } catch (memErr) {
      console.error('Failed to start in-memory MongoDB', memErr);
      process.exit(1);
    }
  }
};

connectDB();

// Routes
const authRoutes = require('./routes/authRoutes');
const githubRoutes = require('./routes/githubRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/github', githubRoutes);

app.get('/', (req, res) => {
  res.send('GitHub Integration API is running');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
