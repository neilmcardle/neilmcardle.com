import Image from "next/image";
import type { Chapter } from "../Story";
import styles from "../story.module.css";

const shot = (src: string, alt: string) => (
  <Image
    data-zoom=""
    className={styles.film}
    src={`/work/adams-chart/${src}.jpg`}
    alt={alt}
    width={1800}
    height={1125}
    sizes="(max-width: 1120px) 100vw, 1072px"
  />
);

export const ADAMS_CHART: Chapter[] = [
  {
    label: "The problem",
    body: "In 1881 Sebastian Adams printed all of recorded history, from the Creation he dated to 4004 BC up to his own year, as one long fold-out chart. Every nation is a coloured stream, so you see who ruled at the same time as whom. It is a joy to look at and hard to use: you cannot search it, and the small print needs a magnifying glass.",
  },
  {
    label: "Decision 1",
    title: "I kept the scan as the thing you look at",
    body: "The chart is a high-resolution scan you can zoom and drag. Everything read from it stays invisible until you point at something: hover a reign and its reading appears, with Adams' own words beneath. Click and it stays.",
    instead:
      "redrawing it as a modern timeline, which throws away everything Adams drew.",
    visual: shot(
      "hover",
      "The chart zoomed in on England in the 1830s, with Victoria's reign hovered and its reading shown: from AD 1837, England, and Adams' printed words",
    ),
    prompt: {
      text: "Remember we need a way to haver the map with the data showing but no boiunding boxes overlayed, like someone is hovering the map iself, but with our magic behind the scenes.",
    },
  },
  {
    label: "Decision 2",
    title: "I had agents read every century, and keep proof of where",
    body: "Claude Code read the chart in batches of seven parallel readers, one century each, then seven more for the panels past 1881: about 70 in all. Every one of the 5,305 records, across 315 streams, keeps a box marking where on the scan it was read, so any reading can be checked against the paper.",
    instead:
      "asking a model what it remembers about history, which would quietly correct Adams.",
    visual: shot(
      "boxes",
      "The chart around 600 BC with a box drawn round every record read from it: reigns of Egypt, Babylon and Judah, and the captions around them",
    ),
  },
  {
    label: "Decision 3",
    title: "I checked the reading against the scan, not against history",
    body: "A checker compares 3,055 printed dates with where they sit on the scan, and joins reigns read on both sides of a century line. 51 records picked at random and cropped from the scan were all correct. When I noticed Aminadab and Nashon missing, the cause was a box placed in the wrong spot, and a sweep for the same fault found two more. Where Adams himself got a date wrong, it stays as he printed it, with a note.",
    instead:
      "fixing Adams' mistakes, which would turn a historical document into a different one.",
    prompt: { text: "looks like Aminidab and Nashon are missing" },
  },
  {
    label: "Decision 4",
    title: "I made time something you can hold",
    body: "A blue line marks the year at the centre. You can grab it and scrub back and forth, and near either edge the chart keeps scrolling for you. Click the year to type one, like 1066 or 650 BC. From the keyboard the line is a slider.",
    visual: shot(
      "scrub",
      "The blue year line held and dragged to the right of centre over the chart around AD 1175, with the year readout following it",
    ),
    prompt: {
      text: "make sure a user can grad the blue line and scrub through the timeline back and forth",
    },
  },
  {
    label: "Decision 5",
    title: "I kept search on the chart",
    body: "Results open under the search box. Picking one moves the chart so the record sits beside the list, ringed, with its reading pinned until you let it go. Dragging and zooming keep it, so you can look around it.",
    instead:
      "a separate results page, which takes you away from the chart you came to read.",
    visual: shot(
      "search",
      "A search for Napoleon, with six results listed under the search box and Napoleon Bonaparte's reign ringed on the chart beside them",
    ),
    prompt: {
      text: "If I search for say 'Noah' then click Noah in the list, and hover to grab and drag to it on the chart the selection on the chart disappears, how can we solve this?",
    },
  },
  {
    label: "The data, drawn",
    title: "The same chart, from the readings alone",
    body: "The Rebuilt view draws every reign as a bar from its start to its end, in Adams' own layout and in line with the scan. The gaps show what was never printed.",
    visual: shot(
      "rebuilt",
      "The chart from 800 to 400 BC redrawn as coloured bars from the data, one row per stream: Judah, Egypt, Assyria, Babylon, Persia, Lydia and Sparta",
    ),
  },
  {
    label: "What I led",
    body: "I chose the chart, set the rules for reading it, and judged every step: what to keep, what to check by hand, how it should feel. Claude Code did the reading, the checking and the building from my prompts, under the Performance UI and Looks UI rules. The scan is from the David Rumsey Map Collection.",
  },
];
