const { getDB } = require('../config/database');

class Lead {
  static async createBatch(leadsData, batchId) {
    const db = getDB();
    const client = await db.connect();
    
    try {
      await client.query('BEGIN');
      
      const insertedLeads = [];
      
      for (const lead of leadsData) {
        const query = `
          INSERT INTO leads (name, role, company, industry, location, linkedin_bio, upload_batch_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *
        `;
        
        const result = await client.query(query, [
          lead.name,
          lead.role,
          lead.company, 
          lead.industry,
          lead.location,
          lead.linkedin_bio,
          batchId
        ]);
        
        insertedLeads.push(result.rows[0]);
      }
      
      await client.query('COMMIT');
      return insertedLeads;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findByBatchId(batchId) {
    const db = getDB();
    const result = await db.query('SELECT * FROM leads WHERE upload_batch_id = $1', [batchId]);
    return result.rows;
  }

  static async findAll() {
    const db = getDB();
    const result = await db.query('SELECT * FROM leads ORDER BY created_at DESC');
    return result.rows;
  }

  static async findById(id) {
    const db = getDB();
    const result = await db.query('SELECT * FROM leads WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async getLatestBatchId() {
    const db = getDB();
    const result = await db.query('SELECT upload_batch_id FROM leads ORDER BY created_at DESC LIMIT 1');
    return result.rows[0]?.upload_batch_id;
  }
}

module.exports = Lead;