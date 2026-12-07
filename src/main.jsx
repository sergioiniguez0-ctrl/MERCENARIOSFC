import React from "react";
import ReactDOM from "react-dom/client";
import "./lib/storagePolyfill";
import SeasonApp from "./SeasonPreview.jsx";
const App=SeasonApp;
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
