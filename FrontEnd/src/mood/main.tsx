import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import { MoodApp } from "./MoodApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MoodApp />
  </StrictMode>,
);
