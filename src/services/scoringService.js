const { GoogleGenerativeAI } = require('@google/generative-ai');

class ScoringService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  /**
   * Calculate rule-based score (max 50 points)
   * @param {Object} lead - Lead data
   * @param {Object} offer - Offer data
   * @returns {number} Rule score (0-50)
   */
  calculateRuleScore(lead, offer) {
    let score = 0;
    
    // Role relevance scoring (max 20 points)
    const decisionMakerRoles = [
      'ceo', 'cto', 'cfo', 'founder', 'president', 'director', 'vp', 'vice president',
      'head of', 'chief', 'owner', 'partner', 'managing director'
    ];
    
    const influencerRoles = [
      'manager', 'lead', 'senior', 'principal', 'architect', 'specialist',
      'consultant', 'coordinator', 'supervisor'
    ];
    
    const roleText = (lead.role || '').toLowerCase();
    
    if (decisionMakerRoles.some(role => roleText.includes(role))) {
      score += 20; // Decision maker
    } else if (influencerRoles.some(role => roleText.includes(role))) {
      score += 10; // Influencer
    }
    
    // Industry match scoring (max 20 points)
    if (offer.ideal_use_cases && lead.industry) {
      const leadIndustry = lead.industry.toLowerCase();
      const idealCases = offer.ideal_use_cases.map(uc => uc.toLowerCase());
      
      // Exact match
      if (idealCases.some(useCase => leadIndustry.includes(useCase) || useCase.includes(leadIndustry))) {
        score += 20;
      } 
      // Adjacent industries (partial match)
      else if (this.isAdjacentIndustry(leadIndustry, idealCases)) {
        score += 10;
      }
    }
    
    // Data completeness scoring (max 10 points)
    const requiredFields = ['name', 'role', 'company', 'industry', 'location', 'linkedin_bio'];
    const completedFields = requiredFields.filter(field => 
      lead[field] && lead[field].toString().trim().length > 0
    );
    
    if (completedFields.length === requiredFields.length) {
      score += 10;
    }
    
    return Math.min(score, 50); // Cap at 50 points
  }

  /**
   * Check if industry is adjacent to ideal use cases
   * @param {string} leadIndustry 
   * @param {string[]} idealCases 
   * @returns {boolean}
   */
  isAdjacentIndustry(leadIndustry, idealCases) {
    const adjacentMappings = {
      'saas': ['software', 'tech', 'technology', 'b2b', 'startup'],
      'software': ['saas', 'tech', 'technology', 'it'],
      'technology': ['saas', 'software', 'tech', 'it', 'startup'],
      'b2b': ['saas', 'software', 'business', 'enterprise'],
      'fintech': ['finance', 'banking', 'financial'],
      'healthcare': ['health', 'medical', 'pharma'],
      'ecommerce': ['retail', 'commerce', 'shopping']
    };
    
    for (const [key, adjacents] of Object.entries(adjacentMappings)) {
      if (leadIndustry.includes(key)) {
        return idealCases.some(useCase => 
          adjacents.some(adj => useCase.includes(adj))
        );
      }
    }
    
    return false;
  }

  /**
   * Get AI-based score using Gemini (max 50 points)
   * @param {Object} lead - Lead data
   * @param {Object} offer - Offer data
   * @returns {Promise<{score: number, intent: string, reasoning: string}>}
   */
  async getAIScore(lead, offer) {
    try {
      const prompt = `
        You are a B2B sales expert analyzing lead buying intent for a product offering.
        
        PRODUCT/OFFER DETAILS:
        - Name: ${offer.name}
        - Value Propositions: ${offer.value_props?.join(', ') || 'Not specified'}
        - Ideal Use Cases: ${offer.ideal_use_cases?.join(', ') || 'Not specified'}
        
        LEAD PROFILE:
        - Name: ${lead.name}
        - Role: ${lead.role || 'Not specified'}
        - Company: ${lead.company || 'Not specified'}
        - Industry: ${lead.industry || 'Not specified'}
        - Location: ${lead.location || 'Not specified'}
        - LinkedIn Bio: ${lead.linkedin_bio || 'Not specified'}
        
        TASK:
        Analyze this lead's buying intent for the product and respond with EXACTLY this format:
        
        INTENT: [High/Medium/Low]
        REASONING: [1-2 sentences explaining your assessment]
        
        SCORING CRITERIA:
        - High: Strong role-product fit, clear need indicators, decision-making authority
        - Medium: Some relevance but missing key indicators or authority unclear  
        - Low: Poor fit, no clear need, or junior role with no buying influence
        
        Focus on role relevance, industry fit, company size/stage indicators, and any need signals from the bio.
      `;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      // Parse the response
      const intentMatch = response.match(/INTENT:\s*(High|Medium|Low)/i);
      const reasoningMatch = response.match(/REASONING:\s*(.+)/i);
      
      const intent = intentMatch ? intentMatch[1] : 'Low';
      const reasoning = reasoningMatch ? reasoningMatch[1].trim() : 'AI analysis failed';
      
      // Map intent to score
      const scoreMap = {
        'High': 50,
        'Medium': 30,
        'Low': 10
      };
      
      return {
        score: scoreMap[intent] || 10,
        intent,
        reasoning
      };
    } catch (error) {
      console.error('AI scoring failed:', error.message);
      
      // Fallback scoring
      return {
        score: 20, // Medium fallback
        intent: 'Medium',
        reasoning: 'AI analysis unavailable - using fallback scoring'
      };
    }
  }

  /**
   * Score a single lead
   * @param {Object} lead - Lead data
   * @param {Object} offer - Offer data
   * @returns {Promise<Object>} Scoring result
   */
  async scoreLead(lead, offer) {
    // Calculate rule-based score
    const ruleScore = this.calculateRuleScore(lead, offer);
    
    // Get AI score
    const aiResult = await this.getAIScore(lead, offer);
    
    // Calculate total score
    const totalScore = ruleScore + aiResult.score;
    
    return {
      lead_id: lead.id,
      offer_id: offer.id,
      rule_score: ruleScore,
      ai_score: aiResult.score,
      total_score: totalScore,
      intent_level: aiResult.intent,
      reasoning: `Rule-based: ${ruleScore}/50, AI: ${aiResult.score}/50. ${aiResult.reasoning}`
    };
  }

  /**
   * Score multiple leads
   * @param {Array} leads - Array of leads
   * @param {Object} offer - Offer data
   * @returns {Promise<Array>} Array of scoring results
   */
  async scoreLeads(leads, offer) {
    const results = [];
    
    for (const lead of leads) {
      try {
        const result = await this.scoreLead(lead, offer);
        results.push(result);
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Failed to score lead ${lead.id}:`, error.message);
        
        // Add fallback result
        results.push({
          lead_id: lead.id,
          offer_id: offer.id,
          rule_score: this.calculateRuleScore(lead, offer),
          ai_score: 20,
          total_score: this.calculateRuleScore(lead, offer) + 20,
          intent_level: 'Medium',
          reasoning: 'Scoring failed - using rule-based score only'
        });
      }
    }
    
    return results;
  }
}

module.exports = new ScoringService();