import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

/**
 * Runs after express-validator checks and throws a formatted 422 ApiError on failure.
 */
export const validate = (req, _res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({
    field: err.path || err.param || 'field',
    message: err.msg,
  }));

  return next(new ApiError(422, 'Validation failed. Please check your input.', errors));
};

export default validate;

