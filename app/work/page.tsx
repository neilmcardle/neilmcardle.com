import type { Metadata, Viewport } from "next";
import WorkList from "../_dark/WorkList";
import { share } from "../shared-metadata";

const description =
  "Selected work: tools for designers, and the products around them.";

export const metadata: Metadata = {
  title: "Work · Neil McArdle",
  description,
  ...share({ title: "Work · Neil McArdle", description, path: "/work" }),
};

export const viewport: Viewport = { themeColor: "#0d0d0c" };

export default function Page() {
  return (
    <>
      <style>{"html,body{background:#0d0d0c}"}</style>
      <WorkList />
    </>
  );
}
