import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const L = require("../logic.js");
const birds = new Function(`${fs.readFileSync(new URL("../birds.js", import.meta.url), "utf8")}; return birds;`)();
const all = L.enrich(birds);

test("every family has traits", () => {
  const T = require("../traits.js");
  for (const family of new Set(birds.map(b => b.family))) assert.ok(T.familyTraits[family], family);
});

test("basic units group species by first word", () => {
  const units = L.toUnits(all, true);
  const pipit = units.find(u => u.label === "Świergotek");
  assert.ok(pipit.birds.length >= 5);
  assert.equal(L.toUnits(all, false).length, all.length);
});

test("definition filters combine across axes", () => {
  const def = { ...L.emptyDefinition(), env: "wodne", groups: ["brzegowe"], seasons: ["wiosna"] };
  const result = all.filter(b => L.matchesDefinition(b, def));
  assert.ok(result.length > 0);
  assert.ok(result.every(b => b.env === "wodne" && b.group === "brzegowe" && b.seasons.includes("wiosna")));
});

test("easy options are four distinct labels from the same family first", () => {
  const units = L.toUnits(all, false);
  const unit = units.find(u => u.label === "Świergotek łąkowy");
  const options = L.makeOptions(unit, units, units);
  assert.equal(options.length, 4);
  assert.equal(new Set(options.map(o => o.label)).size, 4);
  assert.ok(options.every(o => o.family === "Motacillidae"));
  assert.ok(options.includes(unit));
});

test("typed answers ignore case and diacritics and allow one typo", () => {
  assert.equal(L.checkTyped("swiergotek lakowy", "Świergotek łąkowy"), "correct");
  assert.equal(L.checkTyped("Swiergotek lakoy", "Świergotek łąkowy"), "almost");
  assert.equal(L.checkTyped("kos", "Kwiczoł"), "wrong");
  assert.equal(L.checkTyped("", "Kos"), "wrong");
});

test("decision tree narrows candidates", () => {
  const all5 = L.narrow(all, { env: "wodne", size: "0" });
  assert.ok(all5.length < all.length && all5.every(b => b.env === "wodne" && b.size === 0));
  assert.ok(L.narrow(all, { color: "czerwony" }).every(b => b.colors));
});

