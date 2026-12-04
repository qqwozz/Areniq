import { createRoot } from "react-dom/client";
import { CourtBooking } from "../court-template/CourtBooking";
import { tennisCourt } from "./court";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<CourtBooking court={tennisCourt} />);
