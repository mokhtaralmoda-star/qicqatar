import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./qic-reference.css";
import "./lib/hotel-loading.css";
import { installHotelMapTiles } from "./lib/hotel-map-tiles";
import { installLiveHotelDetails } from "./lib/live-hotel-details";
import { installCheckoutPhoneCodes } from "./lib/checkout-phone-codes";

installHotelMapTiles();
installLiveHotelDetails();
installCheckoutPhoneCodes();

createRoot(document.getElementById("root")!).render(<App />);
