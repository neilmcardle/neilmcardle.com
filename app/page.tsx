import type { Metadata, Viewport } from "next";
import Line from "./_dark/Line";
import { SITE_TITLE, share } from "./shared-metadata";

export const metadata: Metadata = share({
  title: SITE_TITLE,
  description: "I design the tools designers use.",
  path: "/",
});

export const viewport: Viewport = {
  themeColor: "#0d0d0c",
};

export default function Homepage() {
  return (
    <>
      <style>{"html,body{background:#0d0d0c}"}</style>
      <Line />
    </>
  );
}
