// Jednorazowy skrypt: pobiera dane gatunków i zapisuje je do descriptions.js.
// Użycie: EBIRD_API_KEY=... node scripts/fetch-data.mjs   (PowerShell: $env:EBIRD_API_KEY="..."; node scripts/fetch-data.mjs)
// - eBird: kody gatunków z listy Polski (/product/spplist/PL) i taksonomia (kod, rodzina) – opcjonalne, wymaga klucza.
// - Wikipedia (pl, potem en): wstęp artykułu jako opis (CC BY-SA 4.0).
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const birds = new Function(`${fs.readFileSync(new URL("birds.js", root), "utf8")}; return birds;`)();
const UA = { "User-Agent": "Ptaszarnia/1.0 (https://github.com/trycja/ptaszarnia)" };
const key = process.env.EBIRD_API_KEY;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getJson(url, headers = UA) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(url, { headers });
    if (response.ok) return response.json();
    if (response.status !== 429 && response.status < 500) throw new Error(`HTTP ${response.status} ${url}`);
    await sleep(1000 * (attempt + 1));
  }
  throw new Error(`Zbyt wiele błędów: ${url}`);
}

async function loadEbird() {
  if (!key) { console.warn("Brak EBIRD_API_KEY – pomijam eBird."); return null; }
  const headers = { ...UA, "X-eBirdApiToken": key };
  const codes = await getJson("https://api.ebird.org/v2/product/spplist/PL", headers);
  const taxonomy = await getJson(`https://api.ebird.org/v2/ref/taxonomy/ebird?fmt=json&locale=pl&cat=species&species=${codes.join(",")}`, headers);
  const bySci = new Map(taxonomy.map(t => [t.sciName, t]));
  const missing = birds.filter(b => !bySci.has(b.scientificName)).map(b => b.scientificName);
  const extra = taxonomy.filter(t => !birds.some(b => b.scientificName === t.sciName)).map(t => `${t.sciName} (${t.comName})`);
  console.log(`eBird: ${codes.length} gatunków w Polsce; w birds.js bez dopasowania: ${missing.length}; w eBird poza birds.js: ${extra.length}`);
  if (missing.length) console.log("  Bez dopasowania w eBird (inna nazwa naukowa?):", missing.join(", "));
  if (extra.length) console.log("  Poza birds.js:", extra.join(", "));
  return bySci;
}

async function wikipedia(lang, sci) {
  const url = new URL(`https://${lang}.wikipedia.org/w/api.php`);
  url.search = new URLSearchParams({
    action: "query", generator: "search", gsrsearch: `"${sci}"`, gsrlimit: "1", gsrnamespace: "0",
    prop: "extracts|info", exintro: "1", explaintext: "1", exsentences: "4", inprop: "url", redirects: "1", format: "json"
  });
  const data = await getJson(url);
  const page = Object.values((data.query && data.query.pages) || {})[0];
  const text = page && page.extract && page.extract.replace(/\s+/g, " ").trim();
  if (!text || !text.toLowerCase().includes(sci.toLowerCase().split(" ")[0])) return null;
  return { description: text, source: `Wikipedia (${lang})`, url: page.fullurl };
}

const ebird = await loadEbird();
const info = {};
let done = 0;
for (const bird of birds) {
  const sci = bird.scientificName;
  let entry = null;
  try { entry = (await wikipedia("pl", sci)) || (await wikipedia("en", sci)); } catch (error) { console.warn(`${sci}: ${error.message}`); }
  const taxon = ebird && ebird.get(sci);
  info[sci] = { ...(entry || {}), ...(taxon ? { ebirdCode: taxon.speciesCode } : {}) };
  if (++done % 25 === 0) console.log(`${done}/${birds.length}`);
  await sleep(200);
}

const withText = Object.values(info).filter(i => i.description).length;
console.log(`Opisy: ${withText}/${birds.length}`);
const header = "// Wygenerowane przez scripts/fetch-data.mjs. Opisy: Wikipedia, CC BY-SA 4.0; kody gatunków: eBird.\n";
fs.writeFileSync(new URL("descriptions.js", root), `${header}const birdInfo = ${JSON.stringify(info, null, 1)};\n`);
