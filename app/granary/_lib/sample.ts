export const SAMPLE_TRANSCRIPT = `[00:12] Priya: Okay, let's start. Pricing page. We said we'd decide the annual discount today and we still haven't.
[00:31] Tom: I thought we parked that until after the plan picker tests?
[00:38] Priya: We did, but it's blocking the launch copy now.
[01:05] Dana: Can I go first on the picker? Last round, two of three people picked Pro without reading what was in it.
[01:19] Me: Which is sort of what we want, but not because they gave up.
[01:27] Dana: Right. They gave up. The comparison table is too long.
[02:44] Tom: The deck still has the old numbers in it, by the way. I'll get the updated deck over to Dana by Friday.
[02:58] Dana: Thanks. I need it for the picker copy.
[03:40] Me: I can book five sessions for next week, same recruiter as last time.
[03:48] Priya: Great. Can you test the shorter table?
[03:52] Me: Yes, both versions.
[05:10] Priya: On the discount. We need to land the annual discount before launch, it's blocking everything.
[05:22] Tom: Twenty percent is what everyone does.
[05:30] Dana: Everyone does it because everyone does it.
[05:41] Priya: Fair. Let's not decide in this room.
[07:02] Priya: Let me pull churn by plan, I think I have it somewhere.
[07:15] Tom: That'd help with the discount question too.
[09:20] Dana: Maybe one day we look at a free tier. Not now though.
[11:48] Tom: The FAQ is a mess, someone should look at it at some point.
[12:30] Priya: I wonder if legal needs to see the refund line.
[13:05] Tom: Stripe might handle tax for us, not sure.
[14:10] Dana: Pro is a weird name, but whatever.
[15:33] Tom: I'll write up the tax options for everyone.
[15:50] Priya: Actually, scratch that, finance already has it. Don't spend time on it.
[16:02] Tom: Fine by me.
[17:40] Priya: One more. Someone has to tell support the prices are changing before launch.
[17:52] Me: I'll do it. Actually, Dana, can you take that? You're in their standup.
[18:01] Dana: Sure, I'll tell them Thursday.
[18:20] Priya: Good. That's it. Thanks all.`;

export type NoteSection = {
  heading: string;
  points: { text: string; sub?: string[] }[];
};

export const SAMPLE_NOTES: NoteSection[] = [
  {
    heading: "Plan picker test",
    points: [
      {
        text: "Last round, two of three people picked Pro without reading what was in it",
        sub: ["Dana: they gave up, because the comparison table is too long"],
      },
      {
        text: "The deck still has the old numbers; Dana needs the new ones for the picker copy",
      },
    ],
  },
  {
    heading: "Annual discount",
    points: [
      { text: "Still undecided, and now blocking the launch copy" },
      {
        text: "Tom suggested 20%, the usual; Dana pushed back on copying everyone else",
      },
      {
        text: "Not decided in the room; churn by plan would help",
      },
    ],
  },
  {
    heading: "Launch",
    points: [
      { text: "Support need to hear about the new prices before launch" },
      { text: "Tax options: finance already has them, so no write-up" },
      {
        text: "Raised in passing: the FAQ, whether legal sees the refund line, whether Stripe handles tax",
      },
    ],
  },
  {
    heading: "Parked",
    points: [{ text: "A free tier, not now" }, { text: "Pro as a plan name" }],
  },
];
