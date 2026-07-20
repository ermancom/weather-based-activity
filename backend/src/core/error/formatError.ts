import type { GraphQLFormattedError } from "graphql";
import { AppError } from "./app-errors";
import { config } from "../../config";
import { createLogger } from "../utils/logger";

const logger = createLogger('GraphQL');

export function formatError(formattedError: GraphQLFormattedError, error: unknown): GraphQLFormattedError {
  logger.error('Unhandled GraphQL error', error);

  if (error instanceof Error && "originalError" in error && error.originalError instanceof AppError) {
     if(!config.isDev){
       delete formattedError.extensions?.stacktrace;
     }
    return formattedError;
  }

  return {
    message: "A system error occurred. Please try again later!",
    extensions: {
      code: "INTERNAL_SERVER_ERROR",
      statusCode: 500,
      stacktrace: config.isDev ? formattedError.extensions?.stacktrace : undefined,
    },
  };
}
