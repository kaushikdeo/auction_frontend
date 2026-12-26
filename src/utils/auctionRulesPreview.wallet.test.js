import {
  isTeamWalletOverrideProvided,
  resolveTeamWalletBalance,
  resolveTeamWalletBalanceAtCreate,
  teamWalletSummary,
} from "./auctionRulesPreview";

describe("per-team initial wallet", () => {
  const auction = { bucketWalletBalance: 1_000_000 };

  test("resolveTeamWalletBalanceAtCreate uses per-team value when set", () => {
    expect(resolveTeamWalletBalanceAtCreate(500_000, 1_000_000)).toBe(500_000);
  });

  test("resolveTeamWalletBalanceAtCreate uses auction initial when team blank", () => {
    expect(resolveTeamWalletBalanceAtCreate("", 1_000_000)).toBe(1_000_000);
    expect(resolveTeamWalletBalanceAtCreate(null, 1_000_000)).toBe(1_000_000);
  });

  test("resolveTeamWalletBalanceAtCreate ignores invalid team override", () => {
    expect(resolveTeamWalletBalanceAtCreate(0, 1_000_000)).toBe(1_000_000);
  });

  test("resolveTeamWalletBalance reads persisted resolved value", () => {
    expect(
      resolveTeamWalletBalance({ initialWalletBalance: 500_000 }, auction)
    ).toBe(500_000);
  });

  test("resolveTeamWalletBalance falls back for legacy teams", () => {
    expect(resolveTeamWalletBalance({}, auction)).toBe(1_000_000);
  });

  test("override provided detection", () => {
    expect(isTeamWalletOverrideProvided("")).toBe(false);
    expect(isTeamWalletOverrideProvided("500")).toBe(true);
  });

  test("teamWalletSummary uses resolved wallet balance", () => {
    const summary = teamWalletSummary({
      resolvedWalletBalance: 300_000,
      teamPlayers: [{ soldFor: 50_000 }, { soldFor: 0, role: ["Captain"] }],
      maxPicksPerTeam: 5,
      minimumBid: 10_000,
    });
    expect(summary.resolvedWalletBalance).toBe(300_000);
    expect(summary.purseLeft).toBe(250_000);
  });
});