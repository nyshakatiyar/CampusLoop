export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found.',
  });
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = Number.isInteger(err.statusCode)
    ? err.statusCode
    : Number.isInteger(err.status)
      ? err.status
      : 500;

  const safeStatusCode = statusCode >= 400 && statusCode <= 599 ? statusCode : 500;
  const message =
    safeStatusCode < 500 && err.message ? err.message : 'An unexpected error occurred.';

  res.status(safeStatusCode).json({
    success: false,
    message,
  });
};
