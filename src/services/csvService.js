const csv = require('csv-parse');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs');
const path = require('path');

class CSVService {
  /**
   * Parse CSV file and return lead data
   * @param {string} filePath - Path to CSV file
   * @returns {Promise<Array>} Array of lead objects
   */
  async parseLeadsCSV(filePath) {
    return new Promise((resolve, reject) => {
      const leads = [];
      const requiredColumns = ['name', 'role', 'company', 'industry', 'location', 'linkedin_bio'];
      
      fs.createReadStream(filePath)
        .pipe(csv.parse({ 
          columns: true, 
          skip_empty_lines: true,
          trim: true 
        }))
        .on('data', (row) => {
          // Validate required columns exist
          const hasRequiredColumns = requiredColumns.every(col => 
            col in row || col.toLowerCase() in row || col.replace('_', ' ') in row
          );
          
          if (!hasRequiredColumns) {
            reject(new Error(`CSV must contain columns: ${requiredColumns.join(', ')}`));
            return;
          }
          
          // Normalize column names (handle case variations)
          const normalizedLead = {
            name: row.name || row.Name || '',
            role: row.role || row.Role || row.title || row.Title || '',
            company: row.company || row.Company || '',
            industry: row.industry || row.Industry || '',
            location: row.location || row.Location || '',
            linkedin_bio: row.linkedin_bio || row['linkedin bio'] || row.bio || row.Bio || ''
          };
          
          leads.push(normalizedLead);
        })
        .on('end', () => {
          if (leads.length === 0) {
            reject(new Error('CSV file is empty or contains no valid data'));
            return;
          }
          resolve(leads);
        })
        .on('error', (error) => {
          reject(new Error(`Failed to parse CSV: ${error.message}`));
        });
    });
  }

  /**
   * Generate CSV file from scoring results
   * @param {Array} results - Array of scoring results with lead details
   * @returns {Promise<string>} Path to generated CSV file
   */
  async generateResultsCSV(results) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `scoring_results_${timestamp}.csv`;
    const filePath = path.join(__dirname, '../../temp', fileName);
    
    // Ensure temp directory exists
    const tempDir = path.dirname(filePath);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'name', title: 'Name' },
        { id: 'role', title: 'Role' },
        { id: 'company', title: 'Company' },
        { id: 'industry', title: 'Industry' },
        { id: 'location', title: 'Location' },
        { id: 'intent_level', title: 'Intent Level' },
        { id: 'total_score', title: 'Total Score' },
        { id: 'rule_score', title: 'Rule Score' },
        { id: 'ai_score', title: 'AI Score' },
        { id: 'reasoning', title: 'Reasoning' },
        { id: 'linkedin_bio', title: 'LinkedIn Bio' }
      ]
    });

    await csvWriter.writeRecords(results);
    return filePath;
  }

  /**
   * Clean up temporary files
   * @param {string} filePath - Path to file to clean up
   */
  cleanupFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error('Failed to cleanup file:', error.message);
    }
  }
}

module.exports = new CSVService();