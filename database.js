const mongoose = require('mongoose');
const FashionShop = require('./BackendSchema');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect('mongodb://localhost:27017/fashion_db', {
      // Use the new option format if needed
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`✅ Database Name: ${conn.connection.name}`);
    
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    process.exit(1);
  }
};


module.exports = connectDB;