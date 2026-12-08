const L = window.Logic;
const T = window.Traits;
const allBirds = L.enrich(birds);
const $ = id => document.getElementById(id);

const typeLabels = {
  breeding: "lęgowe", migrating: "przelotne i zimujące", rare: "rzadkie",
  exceptional: "wyjątkowe", historical: "historyczne", captive: "z hodowli"
};
const defaultTypes = ["breeding", "migrating"];
const ebirdCache = new Map();
const state = { units: [], allUnits: [], pool: [], score: 0, total: 0, current: null, answered: false, answers: {} };

function checkbox(container, name, value, text, checked = false) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = name;
  input.value = String(value);
  input.checked = checked;
  label.append(input, ` ${text}`);
  container.append(label);
  return input;
}

function checked(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);
}

function buildSetup() {
  for (const type of Object.keys(typeLabels)) checkbox($("types"), "type", type, typeLabels[type], defaultTypes.includes(type));
  T.SEASONS.forEach(s => checkbox($("def-seasons"), "season", s, s));
  ["wodne", "lądowe"].forEach(env => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio"; input.name = "env"; input.value = env;
    label.append(input, ` ${env}`);
    $("def-env").append(label);
  });
  const none = document.createElement("label");
  const noneInput = document.createElement("input");
  noneInput.type = "radio"; noneInput.name = "env"; noneInput.value = ""; noneInput.checked = true;
  none.append(noneInput, " dowolne");
  $("def-env").prepend(none);
  T.SIZES.forEach((s, i) => checkbox($("def-sizes"), "size", i, `${s} (${T.SIZE_HINTS[i]})`));
  T.GROUPS.forEach(g => checkbox($("def-groups"), "group", g, g));
  renderHabitats();
  document.querySelectorAll('input[name="env"]').forEach(i => i.addEventListener("change", renderHabitats));
  document.querySelector("#setup").addEventListener("change", updateCount);
}

function renderHabitats() {
  const env = (document.querySelector('input[name="env"]:checked') || {}).value;
  const keep = new Set(checked("habitat"));
  $("def-habitats").replaceChildren();
  const list = env ? T.HABITATS[env] : [...T.HABITATS.wodne, ...T.HABITATS.lądowe];
  list.forEach(h => checkbox($("def-habitats"), "habitat", h, h, keep.has(h)));
}

function readDefinition() {
  return {
    seasons: checked("season"),
    env: (document.querySelector('input[name="env"]:checked') || {}).value || "",
    habitats: checked("habitat"),
    sizes: checked("size").map(Number),
    groups: checked("group")
  };
}

async function loadEbird(listId) {
  const api = document.querySelector('meta[name="ebird-api"]').content.replace(/\/$/, "");
  if (!api) return null;
  if (!ebirdCache.has(listId)) {
    ebirdCache.set(listId, fetch(`${api}/observations?location=${encodeURIComponent(listId)}`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(rows => new Set(rows.map(r => r.sciName)))
      .catch(error => { ebirdCache.delete(listId); throw error; }));
  }
  return ebirdCache.get(listId);
}

async function computeSelection() {
  const listId = document.querySelector('input[name="list"]:checked').value;
  const basic = document.querySelector('input[name="level"]:checked').value === "basic";
  let ebird = null;
  let note = "";
  if (listId !== "all") {
    try {
      ebird = await loadEbird(listId);
      if (!ebird) note = "Brak adresu usługi eBird – używam ptaków lęgowych i przelotnych.";
    } catch {
      note = "Nie udało się pobrać danych z eBird – używam ptaków lęgowych i przelotnych.";
    }
  }
  $("list-note").textContent = note;
  const base = L.filterByList(L.filterByTypes(allBirds, checked("type")), listId, ebird);
  const def = readDefinition();
  const birdsInPool = base.filter(b => L.matchesDefinition(b, def));
  return { basic, pool: birdsInPool, units: L.toUnits(birdsInPool, basic), allUnits: L.toUnits(allBirds, basic) };
}

let countToken = 0;
async function updateCount() {
  const token = ++countToken;
  const selection = await computeSelection();
  if (token !== countToken) return;
  $("count").textContent = `Pasujące: ${selection.units.length}`;
  $("start").disabled = selection.units.length < 2;
}

async function start() {
  const selection = await computeSelection();
  if (selection.units.length < 2) return;
  Object.assign(state, selection, { score: 0, total: 0, current: null });
  state.hard = $("hard").checked;
  state.useTree = $("tree").checked;
  $("setup").hidden = true;
  $("game").hidden = false;
  $("back").hidden = false;
  $("score").hidden = false;
  if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {});
  updateScore();
  nextQuestion();
}

function updateScore() {
  $("score-value").textContent = `${state.score} / ${state.total}`;
}

function nextQuestion() {
  const previous = state.current && state.current.unit;
  let unit;
  do { unit = state.units[Math.floor(Math.random() * state.units.length)]; }
  while (unit === previous && state.units.length > 1);
  const bird = unit.birds[Math.floor(Math.random() * unit.birds.length)];
  state.current = { unit, bird };
  state.answered = false;
  state.answers = {};
  $("feedback").textContent = "";
  $("feedback").className = "";
  $("next").hidden = true;
  $("info").hidden = true;
  showPhotos(bird);
  renderTree();
  renderAnswer();
}

function renderAnswer() {
  const { unit } = state.current;
  const answer = $("answer");
  answer.replaceChildren();
  if (state.hard) {
    const form = document.createElement("form");
    const input = document.createElement("input");
    input.type = "text"; input.autocomplete = "off"; input.setAttribute("aria-label", "Nazwa ptaka");
    const submit = document.createElement("button");
    submit.type = "submit"; submit.textContent = "Sprawdź"; submit.className = "primary";
    form.append(input, submit);
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (state.answered) return;
      const result = L.checkTyped(input.value, unit.label);
      finish(result === "correct", result === "almost" ? `Prawie! Poprawnie: ${unit.label}` : null);
      input.disabled = submit.disabled = true;
    });
    answer.append(form);
    input.focus();
    return;
  }
  const options = L.makeOptions(unit, state.units, state.allUnits);
  for (const option of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option.label;
    button.addEventListener("click", () => {
      if (state.answered) return;
      finish(option === unit || option.label === unit.label);
      [...answer.children].forEach(b => {
        b.disabled = true;
        if (b.textContent === unit.label) b.classList.add("correct");
      });
      if (option.label !== unit.label) button.classList.add("wrong");
    });
    answer.append(button);
  }
}

function finish(correct, message) {
  state.answered = true;
  state.total++;
  if (correct) state.score++;
  const { unit, bird } = state.current;
  const feedback = $("feedback");
  feedback.className = correct ? "ok" : "bad";
  const detail = unit.birds.length === 1 || bird.pl === unit.label ? "" : ` (na zdjęciu: ${bird.pl})`;
  feedback.textContent = message || (correct ? `Dobrze! ${bird.pl}` : `To: ${unit.label}${detail}`);
  if (correct && detail) feedback.textContent = `Dobrze! ${unit.label}${detail}`;
  $("next").hidden = false;
  showInfo(bird);
  $("next").focus();
  updateScore();
}

function showInfo(bird) {
  const panel = $("info");
  const info = (typeof birdInfo !== "undefined" && birdInfo[bird.scientificName]) || {};
  panel.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = `${bird.pl} (${bird.scientificName})`;
  panel.append(title);
  if (info.description) {
    const text = document.createElement("p");
    text.textContent = info.description;
    panel.append(text);
  }
  const links = document.createElement("p");
  links.className = "note";
  const add = (href, label) => {
    if (!href) return;
    const a = document.createElement("a");
    a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = label;
    if (links.childNodes.length) links.append(" · ");
    links.append(a);
  };
  add(info.url, info.source || "Wikipedia");
  add(info.ebirdCode && `https://ebird.org/species/${encodeURIComponent(info.ebirdCode)}`, "eBird");
  panel.append(links);
  panel.hidden = !info.description && !links.childNodes.length ? true : false;
}

function renderTree() {
  const panel = $("tree-panel");
  panel.hidden = !state.useTree;
  if (!state.useTree) return;
  const { bird } = state.current;
  panel.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = "Drzewo decyzyjne – opisz ptaka ze zdjęcia";
  panel.append(title);
  const summary = document.createElement("div");
  summary.className = "candidates";

  const refresh = () => {
    const candidates = L.narrow(state.pool, state.answers);
    const labels = [...new Set(candidates.map(b => (state.basic ? b.basic : b.pl)))];
    summary.textContent = labels.length <= 12 ? `Pasuje (${labels.length}): ${labels.join(", ")}` : `Pasuje: ${labels.length} nazw`;
  };
  for (const step of L.treeSteps) {
    const row = document.createElement("div");
    row.className = "step";
    const label = document.createElement("label");
    label.textContent = step.label;
    const select = document.createElement("select");
    select.append(new Option("—", ""));
    const buildOptions = () => {
      select.replaceChildren(new Option("—", ""));
      for (const value of step.options(state.answers)) select.append(new Option(step.name ? step.name(value) : value, String(value)));
    };
    buildOptions();
    if (step.id === "habitat") select.dataset.dependsOnEnv = "1";
    const mark = document.createElement("span");
    select.addEventListener("change", () => {
      if (!select.value) { delete state.answers[step.id]; row.className = "step"; mark.textContent = ""; refresh(); return; }
      const ok = step.test(bird, select.value);
      row.className = `step ${ok ? "ok" : "bad"}`;
      mark.textContent = ok ? "✓" : (step.id === "color" || step.id === "eyes" ? "✗ brak / inne" : "✗");
      if (ok) state.answers[step.id] = select.value; else delete state.answers[step.id];
      if (step.id === "env") {
        const habitatSelect = panel.querySelector("select[data-depends-on-env]");
        habitatSelect.replaceChildren(new Option("—", ""));
        const habitats = ok ? T.HABITATS[select.value] : [...T.HABITATS.wodne, ...T.HABITATS.lądowe];
        for (const h of habitats) habitatSelect.append(new Option(h, h));
        delete state.answers.habitat;
        habitatSelect.closest(".step").className = "step";
        habitatSelect.closest(".step").lastChild.textContent = "";
      }
      refresh();
    });
    label.htmlFor = select.id = `tree-${step.id}`;
    row.append(label, select, mark);
    panel.append(row);
  }
  panel.append(summary);
  refresh();
}

let photoState = { token: 0, count: 0 };
async function showPhotos(bird) {
  const token = ++photoState.token;
  const track = $("photo-track");
  track.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "placeholder";
  loading.textContent = "Ładowanie zdjęć…";
  track.append(loading);
  $("photo-info").textContent = "";
  $("photo-credit").textContent = "";
  try {
    const photos = await fetchPhotos(bird.scientificName);
    if (token !== photoState.token) return;
    track.replaceChildren();
    photos.forEach((photo, index) => {
      const figure = document.createElement("figure");
      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = `Zdjęcie ptaka ${index + 1} z ${photos.length}`;
      img.loading = index ? "lazy" : "eager";
      img.dataset.credit = `${photo.artist} · ${photo.license}`;
      img.dataset.source = photo.source;
      figure.append(img);
      track.append(figure);
    });
    photoState.count = photos.length;
    track.scrollLeft = 0;
    updatePhotoInfo();
  } catch (error) {
    if (token !== photoState.token) return;
    loading.textContent = `Brak zdjęć: ${error.message}`;
  }
}

function currentPhotoIndex() {
  const track = $("photo-track");
  return Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
}

function updatePhotoInfo() {
  const index = currentPhotoIndex();
  const figure = $("photo-track").children[index];
  $("photo-info").textContent = photoState.count ? `${index + 1} / ${photoState.count}` : "";
  const credit = $("photo-credit");
  credit.replaceChildren();
  const img = figure && figure.querySelector("img");
  if (!img) return;
  const link = document.createElement("a");
  link.href = img.dataset.source; link.target = "_blank"; link.rel = "noopener noreferrer";
  link.textContent = "Wikimedia Commons";
  credit.append(link, ` – ${img.dataset.credit}`);
}

function scrollPhotos(direction) {
  const track = $("photo-track");
  track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
}

function backToSetup() {
  $("setup").hidden = false;
  $("game").hidden = true;
  $("back").hidden = true;
  $("score").hidden = true;
  if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
  updateCount();
}

buildSetup();
$("start").addEventListener("click", start);
$("next").addEventListener("click", nextQuestion);
$("back").addEventListener("click", backToSetup);
$("photo-prev").addEventListener("click", () => scrollPhotos(-1));
$("photo-next").addEventListener("click", () => scrollPhotos(1));
$("photo-track").addEventListener("scroll", () => { clearTimeout(updatePhotoInfo.t); updatePhotoInfo.t = setTimeout(updatePhotoInfo, 80); });
$("photo-track").addEventListener("keydown", event => {
  if (event.key === "ArrowRight") scrollPhotos(1);
  if (event.key === "ArrowLeft") scrollPhotos(-1);
});
updateCount();
