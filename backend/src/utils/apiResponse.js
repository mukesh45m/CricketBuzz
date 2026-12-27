export function sendResponse(res, { statusCode = 200, message = 'OK', data = null, meta = null }) {
  const payload = {
    success: statusCode < 400,
    message,
    data,
  };

  if (meta !== null) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}
