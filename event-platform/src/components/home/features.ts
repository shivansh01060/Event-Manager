import { BarChart3, ClipboardList, Download, LayoutTemplate, QrCode, Ticket } from "lucide-react";

export const features = [
  {
    id: "page-builder", icon: LayoutTemplate, title: "Landing page builder",
    text: "Give each event its own public page.",
    points: ["Add and edit page sections", "Choose colors, fonts and images", "Preview, then publish a shareable link"],
  },
  {
    id: "forms", icon: ClipboardList, title: "Custom registration forms",
    text: "Ask for exactly the details you need.",
    points: ["Text, dropdown, checkbox, date and more", "Mark fields as required", "Name and email are always collected"],
  },
  {
    id: "tickets", icon: Ticket, title: "Ticket categories",
    text: "Organize who is coming and how many.",
    points: ["Set a quantity for each category", "Choose when registration opens and closes", "Cap the total number of registrations"],
  },
  {
    id: "check-in", icon: QrCode, title: "QR check-in",
    text: "Welcome guests quickly at the door.",
    points: ["Each registration gets its own code", "Records when a guest arrived", "Undo a check-in made by mistake"],
  },
  {
    id: "analytics", icon: BarChart3, title: "Dashboard and analytics",
    text: "See how your events are doing.",
    points: ["Registrations over time", "Ticket category breakdown", "Check-in progress"],
  },
  {
    id: "export", icon: Download, title: "Participant export",
    text: "Keep your attendee list where you need it.",
    points: ["View each participant's answers", "Remove a registration", "Download the list as a CSV file"],
  },
];
