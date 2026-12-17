export const sendResponse = (
  res,
  { statusCode = 200, success = true, message = 'Success', data = null, errors = null } = {}
) => {
  return res.status(statusCode).json({
    success,
    message,
    data,
    errors,
  });
};

export const apiSuccess = (res, data = null, message = 'Success', statusCode = 200) => {
  return sendResponse(res, { statusCode, success: true, message, data, errors: null });
};

export default sendResponse;

