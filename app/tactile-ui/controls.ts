import { media } from "@/lib/media";

export type Control = {
  slug: string;
  title: string;
  line: string;
  lab: string;
  film: string;
  poster: string;
  shape: "wide" | "square";
  breakdown?: { film: string; poster: string };
};

export const CONTROLS: Control[] = [
  {
    slug: "mercury-tilt",
    title: "Mercury Tilt",
    line: "A spirit level filled with liquid mercury",
    lab: "mercury-tilt-level",
    film: media("/tools/mercury-still.mp4"),
    poster: media("/tools/mercury-still.webp"),
    shape: "wide",
    breakdown: {
      film: media("/tools/mercury-breakdown.mp4"),
      poster: media("/tools/mercury-breakdown.webp"),
    },
  },
  {
    slug: "thermal-pod",
    title: "Thermal Pod",
    line: "Climate buttons that freeze and thaw",
    lab: "tactile-thermal-pod",
    film: media("/tools/thermal.mp4"),
    poster: media("/tools/thermal.webp"),
    shape: "square",
  },
  {
    slug: "coil-slider",
    title: "Coil Slider",
    line: "A slider that heats a row of coils",
    lab: "incandescent-coil-slider",
    film: media("/tools/coil.mp4"),
    poster: media("/tools/coil.webp"),
    shape: "square",
  },
  {
    slug: "magnetic-filings",
    title: "Magnetic Filings",
    line: "Iron filings that follow a magnet",
    lab: "magnetic-filings-pad",
    film: media("/tools/filings.mp4"),
    poster: media("/tools/filings.webp"),
    shape: "square",
  },
  {
    slug: "van-de-graaff",
    title: "Van de Graaff",
    line: "A charged dome that makes hair stand up",
    lab: "van-de-graaff-dome",
    film: media("/tools/van-de-graaff.mp4"),
    poster: media("/tools/van-de-graaff.webp"),
    shape: "square",
  },
];
