const { getDB } = require('../config/database');

class Offer {
  static async create(offerData) {
    const db = getDB();
    const { name, value_props, ideal_use_cases } = offerData;
    
    const query = `
      INSERT INTO offers (name, value_props, ideal_use_cases)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    
    const result = await db.query(query, [name, value_props, ideal_use_cases]);
    return result.rows[0];
  }

  static async update(id, offerData) {
    const db = getDB();
    const { name, value_props, ideal_use_cases } = offerData;
    
    const query = `
      UPDATE offers 
      SET name = $1, value_props = $2, ideal_use_cases = $3, updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
    `;
    
    const result = await db.query(query, [name, value_props, ideal_use_cases, id]);
    return result.rows[0];
  }

  static async findById(id) {
    const db = getDB();
    const result = await db.query('SELECT * FROM offers WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findLatest() {
    const db = getDB();
    const result = await db.query('SELECT * FROM offers ORDER BY created_at DESC LIMIT 1');
    return result.rows[0];
  }

  static async findAll() {
    const db = getDB();
    const result = await db.query('SELECT * FROM offers ORDER BY created_at DESC');
    return result.rows;
  }
}

module.exports = Offer;