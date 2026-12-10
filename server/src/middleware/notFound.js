import ApiError from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `API route not found: ${req.method} ${req.originalUrl}`));
};

export default notFound;

