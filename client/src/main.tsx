import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./qic-reference.css";
import "./lib/hotel-loading.css";
import { installHotelMapTiles } from "./lib/hotel-map-tiles";
import { installLiveHotelDetails } from "./lib/live-hotel-details";
import { installCheckoutFixes } from "./lib/checkout-fixes";
import { installDiscount } from "./lib/discount";

installHotelMapTiles();
installLiveHotelDetails();
installCheckoutFixes();
installDiscount();

createRoot(document.getElementById("root")!).render(<App />);
