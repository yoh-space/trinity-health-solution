import { Fraunces, Noto_Serif_Ethiopic } from "next/font/google";
export const display = Fraunces({
  variable: "--landing-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});
export const ethiopic = Noto_Serif_Ethiopic({
  variable: "--landing-ethiopic",
  subsets: ["ethiopic"],
  preload: false,
});
