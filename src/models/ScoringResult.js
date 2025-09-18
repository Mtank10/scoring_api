const { getDB } = require('../config/database');

class ScoringResult {
  static async create(resultData) {
    const db = getDB();
    const { lead_id, offer_id, rule_score, ai_score, total_score, intent_level, reasoning } = resultData;
    
    const query = `
      INSERT INTO scoring_results (lead_id, offer_id, rule_score, ai_score, total_score, intent_level, reasoning)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const result = await db.query(query, [
      lead_id, offer_id, rule_score, ai_score, total_score, intent_level, reasoning
    ]);
    return result.rows[0];
  }

  static async createBatch(results) {
    const db = getDB();
    const client = await db.connect();
    
    try {
      await client.query('BEGIN');
      
      const insertedResults = [];
      
      for (const result of results) {
        const query = `
          INSERT INTO scoring_results (lead_id, offer_id, rule_score, ai_score, total_score, intent_level, reasoning)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *
        `;
        
        const dbResult = await client.query(query, [
          result.lead_id,
          result.offer_id, 
          result.rule_score,
          result.ai_score,
          result.total_score,
          result.intent_level,
          result.reasoning
        ]);
        
        insertedResults.push(dbResult.rows[0]);
      }
      
      await client.query('COMMIT');
      return insertedResults;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findWithLeadDetails() {
    const db = getDB();
    const query = `
      SELECT 
        sr.*,
        l.name,
        l.role,
        l.company,
        l.industry,
        l.location,
        l.linkedin_bio,
        o.name as offer_name
      FROM scoring_results sr
      JOIN leads l ON sr.lead_id = l.id
      JOIN offers o ON sr.offer_id = o.id
      ORDER BY sr.total_score DESC, sr.created_at DESC
    `;
    
    const result = await db.query(query);
    return result.rows;
  }

  static async findByLeadId(leadId) {
    const db = getDB();
    const result = await db.query('SELECT * FROM scoring_results WHERE lead_id = $1', [leadId]);
    return result.rows[0];
  }

  static async deleteAll() {
    const db = getDB();
    await db.query('DELETE FROM scoring_results');
  }
}

module.exports = ScoringResult;