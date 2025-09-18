const express = require('express');
const multer = require('multer');
const router = express.Router();
const Lead = require('../models/Lead');
const csvService = require('../services/csvService');
const { validateCSVFile } = require('../middleware/validation');
const { v4: uuidv4 } = require('crypto').randomUUID || require('uuid').v4;


const upload = multer({
  dest: 'temp/',
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});


router.post('/upload', upload.single('leads'), validateCSVFile, async (req, res, next) => {
  try {
    const csvFilePath = req.file.path;
    
    // Parse CSV file
    const leadsData = await csvService.parseLeadsCSV(csvFilePath);
    
    // Generate batch ID for this upload
    const batchId = uuidv4();
    
    // Save leads to database
    const savedLeads = await Lead.createBatch(leadsData, batchId);
    
    // Cleanup uploaded file
    csvService.cleanupFile(csvFilePath);
    
    res.status(201).json({
      message: 'Leads uploaded successfully',
      batch_id: batchId,
      count: savedLeads.length,
      leads: savedLeads.slice(0, 5) // Return first 5 for preview
    });
  } catch (error) {
    // Cleanup file on error
    if (req.file?.path) {
      csvService.cleanupFile(req.file.path);
    }
    next(error);
  }
});


router.get('/', async (req, res, next) => {
  try {
    const { batch_id } = req.query;
    
    let leads;
    if (batch_id) {
      leads = await Lead.findByBatchId(batch_id);
    } else {
      leads = await Lead.findAll();
    }
    
    res.json({
      count: leads.length,
      leads
    });
  } catch (error) {
    next(error);
  }
});


router.get('/latest-batch', async (req, res, next) => {
  try {
    const batchId = await Lead.getLatestBatchId();
    
    if (!batchId) {
      return res.status(404).json({
        error: 'No Leads Found',
        message: 'Please upload leads first'
      });
    }
    
    const leads = await Lead.findByBatchId(batchId);
    
    res.json({
      batch_id: batchId,
      count: leads.length,
      leads: leads.slice(0, 5) // Return first 5 for preview
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;