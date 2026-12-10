import { filterXSS } from 'xss';

const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    return filterXSS(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(value)) {
      cleaned[k] = sanitizeValue(v);
    }
    return cleaned;
  }
  return value;
};

/**
 * Sanitizes incoming req.body, req.query, and req.params against XSS payloads.
 */
export const xssSanitizer = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      req.query[k] = sanitizeValue(v);
    }
  }
  if (req.params && typeof req.params === 'object') {
    for (const [k, v] of Object.entries(req.params)) {
      req.params[k] = sanitizeValue(v);
    }
  }
  next();
};

export default xssSanitizer;

