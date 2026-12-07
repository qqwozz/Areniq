import { createRoot } from "react-dom/client";
import { CourtBooking } from "../court-template/CourtBooking";
import "../court-template/styles.css";
import { hockeyCourt } from "./court";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<CourtBooking court={hockeyCourt} />);
