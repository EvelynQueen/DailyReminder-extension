import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import { BreakApp } from "./BreakApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BreakApp />
  </StrictMode>,
);
