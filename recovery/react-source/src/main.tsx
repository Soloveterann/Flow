import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/original.css";
import "./styles/recovered-app.css";

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root was not found.");

createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);