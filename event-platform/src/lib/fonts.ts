import { Inter, Playfair_Display, Poppins, Space_Grotesk } from "next/font/google";

// next/font downloads these at build time and serves them from our own domain (no Google request
// for visitors). preload is off because only the font an organizer picks is actually used.
const inter = Inter({ subsets: ["latin"], variable: "--font-ev-inter", display: "swap", preload: false });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ev-poppins",
  display: "swap",
  preload: false,
});
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-ev-playfair", display: "swap", preload: false });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-ev-space", display: "swap", preload: false });

// Put this string in a wrapper's className to make all four font variables available
export const FONT_CLASSNAMES = [inter, poppins, playfair, space].map((f) => f.variable).join(" ");
