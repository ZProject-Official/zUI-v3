import React from "react";
import ReactDOM from "react-dom/client";

import "./reset.css";
import App from "./components/app/app";
import Sounds from "./components/features/sounds";
import ErrorBoundary from "./components/shared/errorBoundary/errorBoundary";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary name="sounds">
      <Sounds />
    </ErrorBoundary>
    <ErrorBoundary name="app">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
