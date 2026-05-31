import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { App } from "./pages/App";
import "./styles.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Unable to mount renderer: #root not found.");
}

createRoot(root).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
);
