
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import Login from "./Login.jsx";
import "./App.css";
import { AppProvider } from "./context/AppContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {sessionStorage.getItem("mbw-token") ? (
      <AppProvider>
        <App />
      </AppProvider>
    ) : (
      <Login />
    )}
  </React.StrictMode>
);
