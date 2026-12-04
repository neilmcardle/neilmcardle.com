export type Item = {
  title: string;
  owner: string | null;
  due: string | null;
  speaker: string;
  timestamp: string | null;
  quote: string;
  kind: "direct" | "implied" | "unsure";
  verified: boolean;
};

export type Result = { title: string; attendees: string[]; items: Item[] };
