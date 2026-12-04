import { createRoot } from "react-dom/client";
import { basketballCourt } from "../basketball/court";
import { CourtBooking } from "./CourtBooking";

createRoot(document.getElementById("root")!).render(<CourtBooking court={basketballCourt} />);
