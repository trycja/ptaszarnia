(function (root, factory) {
  if (typeof module !== "undefined") module.exports = factory(require("./traits.js"));
  else root.Logic = factory(root.Traits);
})(typeof self !== "undefined" ? self : this, function (T) {
  function seasonsFor(status) {
    const result = new Set();
    if (/lęgow/.test(status)) { result.add("wiosna"); result.add("lato"); }
    if (/przelotn/.test(status)) { result.add("wiosna"); result.add("jesień"); }
    if (/zimując/.test(status)) result.add("zima");
    return [...result];
  }

  function basicName(pl) {
    return pl.split(" ")[0];
  }

  function enrich(birds) {
    return birds.map(bird => {
      const family = T.familyTraits[bird.family] || ["l", ["pola"], 1, "naziemne"];
      let size = family[2];
      for (const [pattern, value] of T.sizeRules) {
        if (pattern.test(bird.pl)) { size = value; break; }
      }
      const look = T.appearance[bird.pl];
      return {
        ...bird,
        basic: basicName(bird.pl),
        env: family[0] === "w" ? "wodne" : "lądowe",
        habitats: family[1],
        size,
        group: family[3],
        seasons: seasonsFor(bird.status),
        colors: look ? look[0] : null,
        eyes: look ? look[1] : null
      };
    });
  }

  const emptyDefinition = () => ({ seasons: [], env: "", habitats: [], sizes: [], groups: [] });

  function matchesDefinition(bird, def) {
    if (def.seasons.length && !def.seasons.some(s => bird.seasons.includes(s))) return false;
    if (def.env && bird.env !== def.env) return false;
    if (def.habitats.length && !def.habitats.some(h => bird.habitats.includes(h))) return false;
    if (def.sizes.length && !def.sizes.includes(bird.size)) return false;
    if (def.groups.length && !def.groups.includes(bird.group)) return false;
    return true;
  }

  // Kroki drzewa decyzyjnego: po definicji pytamy o wygląd, każda odpowiedź zawęża kandydatów.
  const treeSteps = [
    { id: "env", label: "Środowisko", options: () => ["wodne", "lądowe"], test: (b, v) => b.env === v },
    { id: "habitat", label: "Siedlisko", options: a => T.HABITATS[a.env] || [...T.HABITATS.wodne, ...T.HABITATS.lądowe], test: (b, v) => b.habitats.includes(v) },
    { id: "size", label: "Wielkość", options: () => T.SIZES.map((_, i) => i), name: i => `${T.SIZES[i]} (${T.SIZE_HINTS[i]})`, test: (b, v) => b.size === Number(v) },
    { id: "group", label: "Charakterystyka", options: () => T.GROUPS, test: (b, v) => b.group === v },
    { id: "color", label: "Dominujący kolor", options: () => T.COLORS, test: (b, v) => !!b.colors && b.colors.includes(v) },
    { id: "eyes", label: "Oczy", options: () => T.EYES, test: (b, v) => !!b.eyes && b.eyes.includes(v) }
  ];

  function narrow(candidates, answers) {
    return treeSteps.reduce((list, step) => {
      const value = answers[step.id];
      return value === undefined || value === "" ? list : list.filter(b => step.test(b, value));
    }, candidates);
  }

  function stepValueFor(bird, step) {
    if (step.id === "env") return bird.env;
    if (step.id === "size") return bird.size;
    if (step.id === "group") return bird.group;
    if (step.id === "habitat") return bird.habitats[0];
    return null;
  }

  function filterByTypes(birds, types) {
    return types.length ? birds.filter(b => b.categories.some(c => types.includes(c))) : birds;
  }

  function filterByList(birds, listId, ebirdNames) {
    if (listId === "all") return birds;
    if (ebirdNames) return birds.filter(b => ebirdNames.has(b.scientificName) || ebirdNames.has(b.id));
    return birds.filter(b => b.categories.includes("breeding") || b.categories.includes("migrating"));
  }

  // Jednostka quizu: w trybie podstawowym cały rodzaj nazwy (np. „Świergotek”), w rozszerzonym pojedynczy gatunek.
  function toUnits(birds, basic) {
    if (!basic) return birds.map(b => ({ label: b.pl, family: b.family, birds: [b] }));
    const map = new Map();
    for (const b of birds) {
      if (!map.has(b.basic)) map.set(b.basic, { label: b.basic, family: b.family, birds: [] });
      map.get(b.basic).birds.push(b);
    }
    return [...map.values()];
  }

  function shuffle(items, rand = Math.random) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function makeOptions(unit, units, allUnits, rand = Math.random, count = 4) {
    const seen = new Set([unit.label]);
    const options = [unit];
    for (const source of [units.filter(u => u.family === unit.family), allUnits.filter(u => u.family === unit.family), units, allUnits]) {
      for (const candidate of shuffle(source, rand)) {
        if (options.length >= count) break;
        if (!seen.has(candidate.label)) { seen.add(candidate.label); options.push(candidate); }
      }
    }
    return shuffle(options, rand);
  }

  function normalize(text) {
    return text.trim().toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  }

  function withinOneEdit(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
      if (a.slice(i + 1) === b.slice(i + 1)) return true;
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
    }
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  }

  function checkTyped(input, answer) {
    const a = normalize(input);
    const b = normalize(answer);
    if (!a) return "wrong";
    if (a === b) return "correct";
    return withinOneEdit(a, b) ? "almost" : "wrong";
  }

  return { seasonsFor, basicName, enrich, emptyDefinition, matchesDefinition, treeSteps, narrow, stepValueFor, filterByTypes, filterByList, toUnits, shuffle, makeOptions, normalize, checkTyped };
});
