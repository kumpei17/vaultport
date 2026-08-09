import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkVault, findCaseCollisionFindings } from "../src/scan.js";

const fixture = path.join(process.cwd(), "test/fixtures/broken");

describe("checkVault", () => {
  it("finds broken wiki and Markdown links", async () => {
    const report = await checkVault(fixture);
    expect(report.findings.map((finding) => finding.code)).toContain("VP001");
    expect(report.findings.map((finding) => finding.code)).toContain("VP003");
  });

  it("finds case-insensitive collisions", async () => {
    expect(findCaseCollisionFindings(["Notes/Case.md", "notes/case.md"])).toHaveLength(2);
  });

  it("does not treat external URLs as broken", async () => {
    const report = await checkVault(fixture);
    expect(report.findings.some((finding) => finding.message.includes("https://example.com"))).toBe(false);
  });

  it("returns an error count", async () => {
    const report = await checkVault(fixture);
    expect(report.errors).toBeGreaterThan(0);
    expect(report.scannedFiles).toBeGreaterThanOrEqual(3);
  });
});
