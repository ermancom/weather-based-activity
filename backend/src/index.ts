import { config } from "./config";
import express from "express";
import cors from "cors";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { typeDefs } from "./modules/activity/schema";
import { buildResolvers } from "./modules/activity/resolvers";
import { loggingPlugin } from "./core/plugins/logging";
import { formatError } from "./core/error/formatError";
import { WeatherService } from "./modules/activity/services/weather/weatherService";
import { CachedWeatherProvider } from "./modules/activity/services/weather/cachedWeatherProvider";
import { OpenMeteoProvider } from "./modules/activity/services/weather/openMeteoWeatherProvider";

async function bootstrap() {
  const app = express();

  app.use(express.json());
  app.use(cors({ origin: config.allowedOrigin, credentials: true }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", env: config.nodeEnv });
  });



  const weatherService = new WeatherService(new CachedWeatherProvider(new OpenMeteoProvider()));

  const server = new ApolloServer({
    typeDefs,
    resolvers: buildResolvers(weatherService),
    plugins: [loggingPlugin],
    introspection: config.isDev,
    formatError,
  });

  await server.start();

  app.use("/graphql", expressMiddleware(server));
   
  // Not found
  app.use((_req, res, _next) => {
    return res.status(404).send("Path was not found");
  });

  app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
    console.log(`GraphQL endpoint: http://localhost:${config.port}/graphql`);
    console.log(`CORS allowed origin: ${config.allowedOrigin}`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  console.error("[uncaughtException] Unhandled exception, shutting down:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection] Unhandled promise rejection, shutting down:", reason);
  process.exit(1);
});
