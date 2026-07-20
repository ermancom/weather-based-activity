import { GraphQLError } from 'graphql';

export type APP_ERROR_CODES = "NOT_FOUND" | "UNAUTHORIZED" | "VALIDATION_ERROR" | "UPSTREAM_ERROR";

export class AppError extends GraphQLError {
  constructor(message: string, code: APP_ERROR_CODES, statusCode: number = 400) {
    super(message, {
      extensions: {
        code,
        statusCode,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

// example errors
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found!') {
    super(message, 'NOT_FOUND', 404);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized access!') {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'Validation failed!') {
    super(message, 'VALIDATION_ERROR', 400);
  }
}

export class ExternalServiceError extends AppError {
  constructor(message: string = 'External service unavailable.') {
    super(message, 'NOT_FOUND', 502);
  }
}