import { createRoot } from "react-dom/client";
import { CourtBooking } from "../court-template/CourtBooking";
import { basketballCourt } from "./court";

createRoot(document.getElementById("root")!).render(<CourtBooking court={basketballCourt} />);
