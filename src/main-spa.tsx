// SPA entry point for Capacitor builds (no SSR)
// This replaces TanStack Start's SSR hydration with a pure client-side render.
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getRouter } from "./router";
import { initAdMob } from "./lib/admob-helper";
import { initBackHandler } from "./lib/back-handler";
import "./styles.css";

// Initialize native plugins after DOM is ready
initAdMob();
initBackHandler();

const queryClient = new QueryClient();
const router = getRouter();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
);
