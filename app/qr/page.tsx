import type { Metadata, Viewport } from "next";
import { share } from "../shared-metadata";
import QrMaker from "./QrMaker";

const TITLE = "X QR code · Neil McArdle";
const DESCRIPTION =
  "Type your X handle and get a QR code people can scan at events to follow you.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...share({ title: TITLE, description: DESCRIPTION, path: "/qr" }),
};

export const viewport: Viewport = {
  themeColor: "#0d0d0c",
};

export default function QrPage() {
  return (
    <>
      <style>{"html,body{background:#0d0d0c}"}</style>
      <QrMaker />
    </>
  );
}
