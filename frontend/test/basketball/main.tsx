import { createRoot } from "react-dom/client";
import { CourtBooking } from "../court-template/CourtBooking";
import "../court-template/styles.css";
import { basketballCourt } from "./court";

createRoot(document.getElementById("root")!).render(<CourtBooking court={basketballCourt} />);
