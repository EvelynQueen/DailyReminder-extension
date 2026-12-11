import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import { PopupWindowApp } from "./PopupWindowApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PopupWindowApp />
  </StrictMode>,
);
