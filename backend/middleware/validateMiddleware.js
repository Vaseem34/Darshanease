const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Collects express-validator errors and forwards a standardized 400 AppError.
 */
const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return next(new AppError(formattedErrors[0].message, 400, formattedErrors));
};

module.exports = validate;
