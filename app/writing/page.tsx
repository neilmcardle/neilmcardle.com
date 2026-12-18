import type { Metadata, Viewport } from "next";
import WritingList from "../_dark/WritingList";
import { share } from "../shared-metadata";

const description = "Articles and essays on design, tools and AI.";

export const metadata: Metadata = {
  title: "Writing · Neil McArdle",
  description,
  ...share({ title: "Writing · Neil McArdle", description, path: "/writing" }),
};

export const viewport: Viewport = { themeColor: "#0d0d0c" };

export default function Page() {
  return (
    <>
      <style>{"html,body{background:#0d0d0c}"}</style>
      <WritingList />
    </>
  );
}
