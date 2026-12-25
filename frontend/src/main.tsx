import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { App } from "./App";
import { captureBootOpacity } from "./components/brand/splash-sync";
import "./index.css";

// Recover once automatically if a new deployment replaced hashed JS chunks mid-session
window.addEventListener("vite:preloadError", () => {
  const key = "mfinance_chunk_reload_at";
  const last = Number(window.sessionStorage.getItem(key) || "0");
  if (Date.now() - last > 10_000) {
    window.sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
  }
});

captureBootOpacity();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
