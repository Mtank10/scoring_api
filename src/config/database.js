const { Pool } = require('pg');

let pool;

const connectDB = async () => {
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is required');
    }

    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    // Test the connection
    const client = await pool.connect();
    console.log('PostgreSQL connected successfully');
    client.release();
    
    return pool;
  } catch (error) {
    console.error(' Database connection failed:', error.message);
    throw error;
  }
};

const getDB = () => {
  if (!pool) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return pool;
};

module.exports = {
  connectDB,
  getDB
};