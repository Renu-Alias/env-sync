import { describe, it, expect } from "vitest";
import { normalizeAnswer } from "../src/prompt.js";

describe("normalizeAnswer", () => {
  it("returns yes for empty input", () => {
    expect(normalizeAnswer("")).toBe("yes");
  });

  it("returns yes for Y", () => {
    expect(normalizeAnswer("Y")).toBe("yes");
  });

  it("returns yes for y", () => {
    expect(normalizeAnswer("y")).toBe("yes");
  });

  it("returns yes for yes", () => {
    expect(normalizeAnswer("yes")).toBe("yes");
  });

  it("returns yes for whitespace-trimmed y", () => {
    expect(normalizeAnswer("  y  ")).toBe("yes");
  });

  it("returns no for n", () => {
    expect(normalizeAnswer("n")).toBe("no");
  });

  it("returns no for N", () => {
    expect(normalizeAnswer("N")).toBe("no");
  });

  it("returns no for no", () => {
    expect(normalizeAnswer("no")).toBe("no");
  });

  it("returns no for whitespace-trimmed n", () => {
    expect(normalizeAnswer("  n  ")).toBe("no");
  });

  it("treats any other input as yes", () => {
    expect(normalizeAnswer("random")).toBe("yes");
  });
});
