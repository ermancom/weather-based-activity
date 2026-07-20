import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ApolloProvider } from "@apollo/client/react";
import { apolloClient } from "./api/apolloClient";
import { Dashboard } from "./features/dashboard/Dashboard";
import { ErrorBoundary } from "./components/ErrorBoundary";

import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <ApolloProvider client={apolloClient}>
        <Dashboard />
      </ApolloProvider>
    </ErrorBoundary>
  </StrictMode>
);