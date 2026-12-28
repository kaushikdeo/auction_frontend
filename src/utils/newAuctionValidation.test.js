import {
  parseAuctionDateTime,
  toAuctionDateTimeIso,
  validateNewAuctionCreate,
} from "./newAuctionValidation";

const base = {
  auctionName: "APL",
  venueName: "Ground",
  sportsName: "Cricket",
  bucketWalletBalance: 1000,
  walletBalanceDifference: 100,
  minimumBid: 10,
  stepPrice: 5,
  maxPlayersPerTeam: "",
  teams: [{ teamName: "A" }],
  playerBucket: [{ userId: "p1" }],
};

describe("parseAuctionDateTime", () => {
  test("parses Ant Design YYYY-MM-DD HH:mm:ss strings", () => {
    const parsed = parseAuctionDateTime("2026-12-28 18:30:00");
    expect(parsed).toBeInstanceOf(Date);
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(28);
    expect(parsed.getHours()).toBe(18);
    expect(parsed.getMinutes()).toBe(30);
  });

  test("parses dayjs-like values with toDate", () => {
    const parsed = parseAuctionDateTime({
      toDate: () => new Date("2026-12-28T18:30:00.000Z"),
    });
    expect(parsed.toISOString()).toBe("2026-12-28T18:30:00.000Z");
  });
});

describe("toAuctionDateTimeIso", () => {
  test("converts picker strings to ISO", () => {
    expect(toAuctionDateTimeIso("2026-12-28 18:30:00")).toBe(
      new Date(2026, 11, 28, 18, 30, 0).toISOString()
    );
  });
});

describe("validateNewAuctionCreate dates", () => {
  test("accepts Ant Design date strings when end is after start", () => {
    const errors = validateNewAuctionCreate({
      ...base,
      startDateTime: "2026-12-28 10:00:00",
      endDateTime: "2026-12-28 18:00:00",
    });
    expect(errors).toEqual([]);
  });

  test("requires both dates", () => {
    const errors = validateNewAuctionCreate({
      ...base,
      startDateTime: "2026-12-28 10:00:00",
      endDateTime: null,
    });
    expect(errors).toContain("Start and end date/time are required.");
  });
});
