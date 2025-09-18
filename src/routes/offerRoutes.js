const express = require('express');
const router = express.Router();
const Offer = require('../models/Offer');
const { validateOffer } = require('../middleware/validation');


router.post('/', validateOffer, async (req, res, next) => {
  try {
    const { name, value_props, ideal_use_cases } = req.body;
    
    // Check if offer with same name exists
    const existingOffer = await Offer.findAll();
    const nameExists = existingOffer.find(offer => 
      offer.name.toLowerCase() === name.toLowerCase()
    );
    
    let offer;
    if (nameExists) {
      // Update existing offer
      offer = await Offer.update(nameExists.id, { name, value_props, ideal_use_cases });
    } else {
      // Create new offer
      offer = await Offer.create({ name, value_props, ideal_use_cases });
    }
    
    res.status(201).json({
      message: nameExists ? 'Offer updated successfully' : 'Offer created successfully',
      offer
    });
  } catch (error) {
    next(error);
  }
});


router.get('/', async (req, res, next) => {
  try {
    const offers = await Offer.findAll();
    res.json({ offers });
  } catch (error) {
    next(error);
  }
});


router.get('/latest', async (req, res, next) => {
  try {
    const offer = await Offer.findLatest();
    
    if (!offer) {
      return res.status(404).json({
        error: 'No Offer Found',
        message: 'Please create an offer first before uploading leads'
      });
    }
    
    res.json({ offer });
  } catch (error) {
    next(error);
  }
});


router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const offer = await Offer.findById(id);
    
    if (!offer) {
      return res.status(404).json({
        error: 'Offer Not Found',
        message: `Offer with ID ${id} does not exist`
      });
    }
    
    res.json({ offer });
  } catch (error) {
    next(error);
  }
});

module.exports = router;