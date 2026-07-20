import type {
  ApolloServerPlugin,
  GraphQLRequestContext,
  GraphQLRequestListener,
  BaseContext,
} from '@apollo/server';
import { createLogger } from '../utils/logger';

const logger = createLogger('Apollo');

export const loggingPlugin: ApolloServerPlugin<BaseContext> = {
  async requestDidStart(
    ctx: GraphQLRequestContext<BaseContext>,
  ): Promise<GraphQLRequestListener<BaseContext>> {
    const operation = ctx.request.operationName ?? 'anonymous';
    const start = Date.now();

    logger.info(`→ ${operation}`);

    return {
      async willSendResponse() {
        logger.info(`← ${operation}`, { durationMs: Date.now() - start });
      },

      async didEncounterErrors({ errors }) {
        for (const err of errors) {
          logger.error(`✕ ${operation}`, err);
        }
      },
    };
  },
};
