export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found.',
  });
};

export const errorHandler = (err, req, res, next) => {
  const errorType = typeof err.name === 'string' ? err.name : 'Error';
  const databaseCode =
    Number.isInteger(err.code) && err.code >= 0 ? err.code : undefined;
  console.error('Request failed.', {
    errorType,
    ...(databaseCode === undefined ? {} : { databaseCode }),
  });

  const statusCode = Number.isInteger(err.statusCode)
    ? err.statusCode
    : Number.isInteger(err.status)
      ? err.status
      : 500;

  const safeStatusCode = statusCode >= 400 && statusCode <= 599 ? statusCode : 500;
  const message = safeStatusCode < 500
    ? err.message || 'The request could not be completed.'
    : 'An unexpected error occurred.';

  res.status(safeStatusCode).json({
    success: false,
    message,
  });
};
