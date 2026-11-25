import { describe, expect, it } from "vitest";
import {
  normalizeOrigin,
  originsOf,
} from "../src/features/artworks/origins.js";

describe("artwork origins", () => {
  it.each([
    ["American", ["United States"]],
    ["United States", ["United States"]],
    ["England", ["United Kingdom"]],
    ["British", ["United Kingdom"]],
    ["China (?)", ["China"]],
    ["Chinese, for American market", ["China"]],
    ["China (Xinjiang Uyghur Autonomous Region)", ["China"]],
    ["India (Rajasthan, Mewar)", ["India"]],
    ["Western India, Rajasthan, Udaipur or Devgarh", ["India"]],
    ["West Bengal, Kolkata, Kalighat district", ["India"]],
    ["India, Rajastan or Gujarat", ["India"]],
    ["Eastern Tibet, Kham, Riwoche monastery", ["Tibet"]],
    ["Nepal (Kathmandu Valley)", ["Nepal"]],
    ["probably Peruvian, Cuzco", ["Peru"]],
    ["Peru (Cuzco)", ["Peru"]],
    ["New Spain (present-day Mexico)", ["Mexico"]],
    ["present-day Uzbekistan", ["Uzbekistan"]],
    ["Spanish, Seville", ["Spain"]],
    ["Italian, Venice", ["Italy"]],
    ["Southern Netherlands", ["Netherlands"]],
    ["Netherlandish and French", ["Netherlands", "France"]],
    ["Roman, Pompeian", ["Roman"]],
    ["Byzantine (Egypt)", ["Byzantine"]],
    ["India (Rajasthan, Bundi, or Kota [?])", ["India"]],
  ])("groups %s", (value, expected) => {
    expect(normalizeOrigin(value)).toEqual(expected);
  });

  it.each([
    ["Norwegian", ["Other"]],
    ["Bengal", ["Other"]],
    ["Atlantis (?)", ["Other"]],
    ["Other", ["Other"]],
  ])("groups the unknown origin %s under Other", (value, expected) => {
    expect(normalizeOrigin(value)).toEqual(expected);
  });

  it.each(["Roman", "Byzantine", "Sasanian", "Greek", "Korea", "Tibet"])(
    "keeps the known region %s as its own origin",
    (value) => {
      expect(normalizeOrigin(value)).toEqual([value]);
    },
  );

  it("counts an artwork once when its country and culture agree", () => {
    expect(originsOf("United States", "American")).toEqual(["United States"]);
    expect(originsOf("France", "Italian")).toEqual(["France", "Italy"]);
    expect(originsOf(null, " Japan ")).toEqual(["Japan"]);
    expect(originsOf(undefined, "")).toEqual([]);
  });

  it("also lists an artwork under Other when one of its values is unknown", () => {
    expect(originsOf("Norway", "Norwegian")).toEqual(["Norway", "Other"]);
  });
});
