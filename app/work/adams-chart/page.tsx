import type { Metadata } from "next";
import AdamsChartCase from "./Case";
import { share } from "../../shared-metadata";

const description =
  "An 1881 chart of all recorded history, read into searchable data you can scrub through.";

export const metadata: Metadata = {
  title: "Adams' Synchronological Chart · Neil McArdle",
  description,
  ...share({
    title: "Adams' Synchronological Chart · Neil McArdle",
    description,
    path: "/work/adams-chart",
  }),
};

export default function Page() {
  return <AdamsChartCase />;
}
