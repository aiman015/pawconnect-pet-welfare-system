import ApiError from '../utils/ApiError.js';

/**
 * Role-based access control middleware.
 * Supported roles: owner, adopter, rescuer (rescuer / volunteer), vet, shelter, donor, admin
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Allowed roles: ${allowedRoles.join(', ')}.`
        )
      );
    }

    next();
  };
};

// Backwards-compatible alias
export const authorize = authorizeRoles;

export default authorizeRoles;
