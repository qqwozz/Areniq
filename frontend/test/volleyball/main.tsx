import { createRoot } from "react-dom/client";
import { CourtBooking } from "../court-template/CourtBooking";
import { volleyballCourt } from "./court";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<CourtBooking court={volleyballCourt} />);
