import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { ApolloProvider } from "@apollo/client/react";
import { apolloClient } from "./lib/apolloClient";
import { syncApolloAuth } from "./lib/syncApolloAuth";

import "./index.css";
import App from "./App.tsx";

syncApolloAuth();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ApolloProvider client={apolloClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <App />
      </BrowserRouter>
    </ApolloProvider>
  </StrictMode>,
);
