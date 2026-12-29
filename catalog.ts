import { z } from "zod";
const listings = ["A", "B", "C", "D"].map((listing, i) => ({
  listing,
  district: i === 2 ? "Barranco" : "Miraflores",
  bedrooms: 2,
  rent: [1200, 1350, 1100, 1450][i],
  time: "2027-03-09T" + [14, 16, 15, 15][i] + ":00:00-05:00",
  minutes: 30,
}));
const id = z.enum(["A", "B", "C", "D"]);
const slot = z.strictObject({ listing: id, time: z.string().max(48) });
const specs = {
  searchListings: {
    description: "List all apartments with monthly rent in USD.",
    schema: z.strictObject({}),
  },
  getAvailability: {
    description:
      "Get viewing times for one listing or all listings, Lima local offsets. Optional startHour and endHour bound the full appointment in 24-hour local time.",
    schema: z.strictObject({
      listing: id.optional(),
      startHour: z.number().int().min(0).max(23).optional(),
      endHour: z.number().int().min(1).max(24).optional(),
    }),
  },
  bookViewing: {
    description:
      "Submit exactly one viewing for interactive human approval. Use the exact time string from getAvailability. Wait for booked or declined. Never retry.",
    schema: slot,
  },
};
export const tools = Object.entries(specs).map(
  ([name, { description, schema }]) => ({
    name,
    description,
    inputSchema: z.toJSONSchema(schema, { target: "draft-7" }),
    annotations: { readOnlyHint: name !== "bookViewing", openWorldHint: false },
  }),
);
export class Lane {
  catalog = structuredClone(listings);
  key = crypto.randomUUID();
  proposal?: (typeof listings)[number] & { requestId: string };
  decision?: boolean;
  used = false;
  booking?: typeof this.proposal;
  propose(input: unknown) {
    const p = slot.safeParse(input).data;
    const found = this.catalog.find(
      (x) => x.listing === p?.listing && x.time === p.time,
    );
    if (!found || this.proposal)
      throw Error("Unavailable slot or repeated proposal");
    return (this.proposal = { ...found, requestId: crypto.randomUUID() });
  }
  decide(body: Record<string, unknown>) {
    const p = this.proposal;
    if (
      !p ||
      this.decision !== undefined ||
      body.requestId !== p.requestId ||
      body.listing !== p.listing ||
      body.time !== p.time ||
      typeof body.allow !== "boolean"
    )
      throw Error("Invalid approval");
    this.decision = body.allow;
    return { allow: this.decision };
  }
  call(name: string, args: unknown, requestId?: string) {
    if (
      !Object.hasOwn(specs, name) ||
      !specs[name as keyof typeof specs].schema.safeParse(args).success
    )
      return { error: "Invalid tool or arguments" };
    if (name === "searchListings")
      return this.catalog.map(({ listing, district, rent, bedrooms }) => ({
        listing,
        district,
        rent,
        bedrooms,
      }));
    const { listing, time } = args as { listing?: string; time?: string };
    if (name === "getAvailability") {
      const { startHour = 0, endHour = 24 } =
        specs.getAvailability.schema.parse(args);
      if (startHour >= endHour) return { error: "Invalid time window" };
      return this.catalog
        .filter((x) => {
          const hour = Number(x.time.slice(11, 13));
          return (
            (!listing || listing === x.listing) &&
            hour >= startHour &&
            hour + x.minutes / 60 <= endHour
          );
        })
        .map(({ listing, time, minutes }) => ({ listing, time, minutes }));
    }
    const p = this.proposal;
    if (this.used) return { error: "Duplicate request" };
    if (
      !p ||
      p.requestId !== requestId ||
      p.listing !== listing ||
      p.time !== time ||
      this.decision === undefined
    )
      return { error: "Unauthorized request" };
    this.used = true;
    if (this.decision) this.booking = p;
    return {
      status: this.booking ? "booked" : "declined",
      listing,
      time,
      requestId,
    };
  }
}
