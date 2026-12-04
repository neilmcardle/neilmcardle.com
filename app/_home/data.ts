export type Piece = {
  id: string;
  title: string;
  line?: string;
  kind: string;
  href: string;
  image?: string;
  film?: string;
  local?: boolean;
  live?: { label: string; href: string };
  kindHref?: string;
  kindWhere?: string;
};

export const WORK: Piece[] = [
  {
    id: "avis",
    title: "Avis checkout",
    line: "Five steps to three, live on avis.com.",
    kind: "Booking flow",
    href: "/work/avis",
    image: "/home/leads/avis-card.jpg",
    film: "/home/avis.mp4",
    local: true,
  },
  {
    id: "makeebook",
    title: "Makeebook",
    line: "A peaceful place for authors to write.",
    kind: "Product",
    href: "/work/makeebook",
    live: { label: "makeebook.ink", href: "https://makeebook.ink" },
    image: "/home/leads/makeebook.jpg",
    film: "/home/makeebook.mp4",
    local: true,
  },
  {
    id: "coverly",
    title: "Coverly",
    line: "Inspiration for your next book cover.",
    kind: "Product",
    href: "/work/coverly",
    live: { label: "Open coverly", href: "/coverly" },
    image: "/home/leads/coverly-books.jpg",
    film: "/home/coverly.mp4",
    local: true,
  },
  {
    id: "performance-ui",
    title: "Performance UI",
    line: "A design system written for agents.",
    kind: "Agent skills",
    href: "/work/performance-ui",
    kindHref: "https://github.com/neilmcardle/skills",
    kindWhere: "GitHub",
    image: "/home/peek/performance-ui.jpg",
    local: true,
  },
  {
    id: "adams-chart-work",
    title: "Adams' Synchronological Chart",
    line: "World history from 1881, read and searchable.",
    kind: "Historactive",
    href: "/work/adams-chart",
    live: { label: "Open Chart", href: "/explorations/adams-chart" },
    image: "/home/peek/adams-chart.jpg",
    local: true,
  },
];

export const APPS: Piece[] = [
  {
    id: "doodlewire",
    title: "DoodleWire",
    line: "Wireframe from your phone.",
    kind: "iOS app",
    href: "/work/doodlewire",
    kindHref: "https://apps.apple.com/us/app/doodlewire/id6771274835",
    image: "/home/leads/doodlewire.jpg",
    local: true,
  },
  {
    id: "tessera",
    title: "Tessera",
    line: "A triangle game for two.",
    kind: "iOS app",
    href: "/tessera",
    kindHref:
      "https://apps.apple.com/us/app/tessera-the-triangle-game/id6774786982",
    image: "/home/peek/tessera.jpg",
  },
];

export const WRITING_PUBLIC = true;

export const WRITING: Piece[] = [
  {
    id: "history-of-design-tools",
    title: "A History of Design Tools",
    line: "Sixty years, from Sketchpad to the prompt.",
    kind: "Article",
    href: "/writing/history-of-design-tools",
    image: "/writing/history-of-design-tools/sketchpad-1963.png",
    local: true,
  },
  {
    id: "what-designers-are-saying",
    title: "What designers are saying",
    line: "A year of design talk, counted and read.",
    kind: "Article",
    href: "/writing/what-designers-are-saying",
    image: "/writing/what-designers-are-saying/chart-term-shifts.svg",
    local: true,
  },
];

export const STORIES: Piece[] = [
  {
    id: "ui",
    title: "A Brief History of UI",
    line: "Sixty years of interfaces.",
    kind: "Historactive",
    href: "/explorations/history-of-ui",
    image: "/home/peek/history-of-ui-rain.jpg",
  },
];

export const STACK = [
  "coverly",
  "doodlewire",
  "avis",
  "makeebook",
  "performance-ui",
]
  .map((id) => [...WORK, ...APPS].find((piece) => piece.id === id))
  .filter((piece): piece is Piece => Boolean(piece));

export const PLAY: Piece[] = [
  {
    id: "self-healing-checkout",
    title: "Self-healing checkout",
    line: "A console that spots a broken checkout and ships the fix.",
    kind: "Concept",
    href: "/explorations/self-healing-checkout",
    image: "/home/peek/self-healing-checkout.jpg",
  },
  {
    id: "adams-chart",
    title: "Adams' Synchronological Chart",
    line: "World history from 1881, read and searchable.",
    kind: "Historactive",
    href: "/work/adams-chart",
    live: { label: "Open Chart", href: "/explorations/adams-chart" },
    image: "/home/peek/adams-chart.jpg",
  },
  {
    id: "world",
    title: "A History of the World",
    line: "300,000 years on a globe.",
    kind: "Historactive",
    href: "/explorations/history-of-the-world",
    image: "/home/peek/history-of-the-world.jpg",
  },
  {
    id: "n-particles",
    title: "N Particles",
    line: "My N, drawn in particles.",
    kind: "Exploration",
    href: "/explorations/n-particles",
    image: "/home/peek/n-particles.jpg",
  },
  {
    id: "puddle-high",
    title: "Puddle High II",
    line: "An old wellie, launched like a sneaker.",
    kind: "Affectionate Parody",
    href: "/explorations/puddle-high",
    image: "/home/peek/puddle-high.jpg",
  },
];

export const TOYS = [
  {
    title: "Bonsai",
    verb: "Shake it",
    embed: "/pixel-bonsai?card=1",
    image: "/home/play/pixel-bonsai.jpg",
  },
];

export const COLLECTION: Piece[] = [
  {
    id: "plink-pond",
    title: "Plink Pond",
    line: "Skim stones across a pixel pond.",
    kind: "Souvenir",
    href: "/explorations/plink-pond",
    image: "/home/peek/plink-pond.jpg",
  },
  {
    id: "record-player",
    title: "Record player",
    line: "A suitcase record player you can open and play.",
    kind: "Souvenir",
    href: "/explorations/record-player",
    image: "/home/peek/record-player.jpg",
  },
  {
    id: "cs6-book",
    title: "Illustrator CS6 book",
    line: "The book I taught myself Illustrator with.",
    kind: "Memory",
    href: "/explorations/cs6-book",
    image: "/home/peek/cs6-book.jpg",
  },
];
