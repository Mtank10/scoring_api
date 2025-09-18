const { getDB } = require('./database');

const initializeDatabase = async () => {
  const db = getDB();
  
  try {
    // Create offers table
    await db.query(`
      CREATE TABLE IF NOT EXISTS offers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        value_props TEXT[],
        ideal_use_cases TEXT[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create leads table
    await db.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(255),
        company VARCHAR(255),
        industry VARCHAR(255),
        location VARCHAR(255),
        linkedin_bio TEXT,
        upload_batch_id UUID DEFAULT gen_random_uuid(),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create scoring_results table
    await db.query(`
      CREATE TABLE IF NOT EXISTS scoring_results (
        id SERIAL PRIMARY KEY,
        lead_id INTEGER REFERENCES leads(id) ON DELETE CASCADE,
        offer_id INTEGER REFERENCES offers(id) ON DELETE CASCADE,
        rule_score INTEGER DEFAULT 0,
        ai_score INTEGER DEFAULT 0,
        total_score INTEGER DEFAULT 0,
        intent_level VARCHAR(10) CHECK (intent_level IN ('High', 'Medium', 'Low')),
        reasoning TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for better performance
    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_leads_upload_batch ON leads(upload_batch_id);
      CREATE INDEX IF NOT EXISTS idx_scoring_results_lead_id ON scoring_results(lead_id);
      CREATE INDEX IF NOT EXISTS idx_scoring_results_intent ON scoring_results(intent_level);
    `);

    console.log(' Database tables initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    throw error;
  }
};

module.exports = {
  initializeDatabase
};