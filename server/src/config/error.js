// Custom application error with an HTTP status code.

export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.name = 'AppError';
  }
}

export const notFoundError = (message = 'Resource not found') =>
  new AppError(message, 404);

export const badRequestError = (message = 'Invalid request') =>
  new AppError(message, 400);