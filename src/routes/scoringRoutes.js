const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const Offer = require('../models/Offer');
const ScoringResult = require('../models/ScoringResult');
const scoringService = require('../services/scoringService');
const csvService = require('../services/csvService');


router.post('/score', async (req, res, next) => {
  try {
    const { batch_id, offer_id } = req.body;
    
    // Get leads to score
    let leads;
    if (batch_id) {
      leads = await Lead.findByBatchId(batch_id);
      if (leads.length === 0) {
        return res.status(404).json({
          error: 'Batch Not Found',
          message: `No leads found for batch ID: ${batch_id}`
        });
      }
    } else {
      // Use latest batch if no batch_id provided
      const latestBatchId = await Lead.getLatestBatchId();
      if (!latestBatchId) {
        return res.status(404).json({
          error: 'No Leads Found',
          message: 'Please upload leads first'
        });
      }
      leads = await Lead.findByBatchId(latestBatchId);
    }
    
    // Get offer to use for scoring
    let offer;
    if (offer_id) {
      offer = await Offer.findById(offer_id);
      if (!offer) {
        return res.status(404).json({
          error: 'Offer Not Found',
          message: `Offer with ID ${offer_id} does not exist`
        });
      }
    } else {
      // Use latest offer if no offer_id provided
      offer = await Offer.findLatest();
      if (!offer) {
        return res.status(404).json({
          error: 'No Offer Found',
          message: 'Please create an offer first'
        });
      }
    }
    
    // Clear any existing scoring results for these leads
    for (const lead of leads) {
      const existingResult = await ScoringResult.findByLeadId(lead.id);
      if (existingResult) {
        // For simplicity, we'll just overwrite. In production, you might want versioning
      }
    }
    
    // Score all leads
    console.log(`Starting to score ${leads.length} leads against offer: ${offer.name}`);
    const scoringResults = await scoringService.scoreLeads(leads, offer);
    
    // Save results to database
    const savedResults = await ScoringResult.createBatch(scoringResults);
    
    res.json({
      message: 'Scoring completed successfully',
      offer_used: offer.name,
      leads_scored: leads.length,
      results_preview: savedResults.slice(0, 5).map(result => ({
        lead_id: result.lead_id,
        total_score: result.total_score,
        intent_level: result.intent_level,
        reasoning: result.reasoning
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/results
 * Get scoring results as JSON
 */
router.get('/results', async (req, res, next) => {
  try {
    const results = await ScoringResult.findWithLeadDetails();
    
    if (results.length === 0) {
      return res.status(404).json({
        error: 'No Results Found',
        message: 'Please run scoring first by calling POST /api/score'
      });
    }
    
    // Format results for response
    const formattedResults = results.map(result => ({
      name: result.name,
      role: result.role,
      company: result.company,
      industry: result.industry,
      location: result.location,
      intent: result.intent_level,
      score: result.total_score,
      reasoning: result.reasoning,
      rule_score: result.rule_score,
      ai_score: result.ai_score,
      linkedin_bio: result.linkedin_bio
    }));
    
    res.json({
      total_leads: formattedResults.length,
      high_intent: formattedResults.filter(r => r.intent === 'High').length,
      medium_intent: formattedResults.filter(r => r.intent === 'Medium').length,
      low_intent: formattedResults.filter(r => r.intent === 'Low').length,
      average_score: Math.round(formattedResults.reduce((sum, r) => sum + r.score, 0) / formattedResults.length),
      results: formattedResults
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/results/csv
 * Export scoring results as CSV
 */
router.get('/results/csv', async (req, res, next) => {
  try {
    const results = await ScoringResult.findWithLeadDetails();
    
    if (results.length === 0) {
      return res.status(404).json({
        error: 'No Results Found',
        message: 'Please run scoring first by calling POST /api/score'
      });
    }
    
    // Generate CSV file
    const csvFilePath = await csvService.generateResultsCSV(results);
    
    // Set headers for file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="scoring_results.csv"');
    
    // Send file and clean up
    res.download(csvFilePath, 'scoring_results.csv', (error) => {
      if (error) {
        console.error('Download error:', error);
      }
      // Cleanup file after download
      csvService.cleanupFile(csvFilePath);
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/results
 * Clear all scoring results (useful for testing)
 */
router.delete('/results', async (req, res, next) => {
  try {
    await ScoringResult.deleteAll();
    res.json({
      message: 'All scoring results cleared successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;