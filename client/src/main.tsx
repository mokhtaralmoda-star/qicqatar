import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./qic-reference.css";
import { installHotelMapTiles } from "./lib/hotel-map-tiles";

installHotelMapTiles();

createRoot(document.getElementById("root")!).render(<App />);
