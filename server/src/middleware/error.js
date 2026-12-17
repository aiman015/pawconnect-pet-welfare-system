import multer from 'multer';
import env from '../config/env.js';

const formatDuplicateKeyError = (err) => {
  const fields = Object.keys(err.keyValue || {});
  const fieldList = fields.length > 0 ? fields.join(', ') : 'field';
  return {
    statusCode: 409,
    message: `Duplicate value for ${fieldList}. Please use a different value.`,
    errors: fields.map((field) => ({
      field,
      message: `${field} already exists`,
    })),
  };
};

const formatValidationError = (err) => {
  const errors = Object.values(err.errors || {}).map((item) => ({
    field: item.path || 'field',
    message: item.message,
  }));
  return {
    statusCode: 400,
    message: 'Validation failed. Please check the submitted fields.',
    errors,
  };
};

const formatMulterError = (err) => {
  let message = err.message || 'File upload error.';
  if (err.code === 'LIMIT_FILE_SIZE') {
    message = 'Uploaded image exceeds the maximum allowed file size.';
  } else if (err.code === 'LIMIT_FILE_COUNT') {
    message = 'Too many files uploaded at once (maximum 5).';
  } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    message = `Unexpected upload field: ${err.field || 'file'}.`;
  }

  return {
    statusCode: 400,
    message,
    errors: [{ field: err.field || 'file', message }],
  };
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  if (err.name === 'ValidationError') {
    ({ statusCode, message, errors } = formatValidationError(err));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'}: ${err.value}`;
    errors = [{ field: err.path || 'id', message }];
  } else if (err.code === 11000) {
    ({ statusCode, message, errors } = formatDuplicateKeyError(err));
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token. Please log in again.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
  } else if (err instanceof multer.MulterError || err.name === 'MulterError') {
    ({ statusCode, message, errors } = formatMulterError(err));
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body.';
  }

  if (env.isDev) {
    console.error(`[API Error] ${statusCode} - ${message}`, err);
  } else if (statusCode >= 500) {
    console.error(`[API Error] ${statusCode} - ${message}`);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    errors,
    ...(env.isDev ? { stack: err.stack } : {}),
  });
};

export default errorHandler;

