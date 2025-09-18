const Joi = require('joi');

const validateOffer = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().required().min(1).max(255),
    value_props: Joi.array().items(Joi.string()).required(),
    ideal_use_cases: Joi.array().items(Joi.string()).required()
  });

  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation Error',
      message: error.details[0].message
    });
  }
  
  next();
};

const validateCSVFile = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      error: 'File Required',
      message: 'Please upload a CSV file'
    });
  }

  if (req.file.mimetype !== 'text/csv' && !req.file.originalname.endsWith('.csv')) {
    return res.status(400).json({
      error: 'Invalid File Type',
      message: 'Please upload a valid CSV file'
    });
  }

  next();
};

module.exports = {
  validateOffer,
  validateCSVFile
};