import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { RestauranteProvider } from "./context/RestauranteContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RestauranteProvider>
      <App />
    </RestauranteProvider>
  </StrictMode>
);
