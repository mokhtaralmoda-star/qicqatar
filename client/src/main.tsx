import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Standalone static QIC frontend: no source Manus backend or legacy services.
createRoot(document.getElementById("root")!).render(<App />);
