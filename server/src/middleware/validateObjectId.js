import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

/**
 * Validates specified route parameters are valid MongoDB ObjectIds.
 */
export const validateObjectId = (...paramNames) => {
  const names = paramNames.length > 0 ? paramNames : ['id'];
  return (req, _res, next) => {
    for (const name of names) {
      const value = req.params?.[name];
      if (value !== undefined && !mongoose.Types.ObjectId.isValid(value)) {
        return next(new ApiError(400, `Invalid ${name} identifier.`));
      }
    }
    return next();
  };
};

export default validateObjectId;

