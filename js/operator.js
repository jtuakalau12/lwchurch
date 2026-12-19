import { passageSlides, searchBooks } from "./bible.js";
import {
  loadCustomSongs,
  mergeSongs,
  parseSongBody,
  saveCustomSongs,
  slugify,
  songBodyFromSections,
  songSlides,
} from "./songs.js";
import { createSync, IDLE_STATE } from "./sync.js";

const SERVICE_KEY = "lw-presentation-service";
const sync = createSync("operator");

const els = {
  serviceList: document.querySelector("#service-list"),
  songList: document.querySelector("#song-list"),
  songSearch: document.querySelector("#song-search"),
  bookList: document.querySelector("#book-list"),
  bibleRef: document.querySelector("#bible-ref"),
  bibleStatus: document.querySelector("#bible-status"),
  preview: document.querySelector("#preview"),
  nextPreview: document.querySelector("#next-preview"),
  liveLabel: document.querySelector("#live-label"),
  songTitle: document.querySelector("#song-title"),
  songLanguage: document.querySelector("#song-language"),
  songBody: document.querySelector("#song-body"),
  songStatus: document.querySelector("#song-status"),
};

let bible = null;
let songs = [];
let customSongs = loadCustomSongs();
let service = loadService();
let currentItem = 0;
let currentSlide = 0;
let liveSlides = [];
let mode = "logo";
let editingId = null;

function loadService() {
  try {
    const raw = localStorage.getItem(SERVICE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length) {
      return parsed;
    }
  } catch {
    /* use default */
  }
  return [
    { id: "item-doxology", type: "song", songId: "doxology" },
    { id: "item-grace", type: "song", songId: "amazing-grace" },
    { id: "item-john", type: "bible", ref: "John 3:16" },
  ];
}

function saveService() {
  localStorage.setItem(SERVICE_KEY, JSON.stringify(service));
}

function songById(id) {
  return songs.find((song) => song.id === id) || null;
}

function slidesForItem(item) {
  if (!item) {
    return [];
  }
  if (item.type === "song") {
    const song = songById(item.songId);
    return song ? songSlides(song) : [];
  }
  const passage = bible ? passageSlides(bible, item.ref) : null;
  return passage ? passage.slides : [];
}

function itemLabel(item) {
  if (item.type === "song") {
    return songById(item.songId)?.title || "Missing song";
  }
  const passage = bible ? passageSlides(bible, item.ref) : null;
  return passage ? passage.label.tongan : item.ref;
}

function currentState() {
  if (mode !== "live") {
    return {
      ...IDLE_STATE,
      mode,
      title: mode === "logo" ? "Welcome" : "",
      kicker: mode === "logo" ? "Living Water Church" : "",
    };
  }
  const slide = liveSlides[currentSlide] || IDLE_STATE;
  return {
    mode: "live",
    kind: slide.kind,
    kicker: slide.kicker,
    title: slide.title,
    lines: slide.lines,
    footer: slide.footer,
    slideIndex: currentSlide,
    slideCount: liveSlides.length,
  };
}

function publish() {
  const state = currentState();
  sync.publish(state);
  renderPreview(els.preview, state, true);
  const nextSlide = mode === "live" ? liveSlides[currentSlide + 1] : liveSlides[0];
  if (nextSlide) {
    renderPreview(
      els.nextPreview,
      { mode: "live", ...nextSlide },
      false
    );
  } else {
    els.nextPreview.replaceChildren();
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = service[currentItem + 1]
      ? `Next item: ${itemLabel(service[currentItem + 1])}`
      : "End of service order";
    els.nextPreview.append(p);
  }
  els.liveLabel.textContent =
    mode === "live"
      ? `Live: ${itemLabel(service[currentItem] || {})} · slide ${currentSlide + 1} of ${liveSlides.length}`
      : mode === "logo"
        ? "Projector is showing the logo"
        : mode === "black"
          ? "Projector is black"
          : "Projector is blank";
}

function renderPreview(target, state, large) {
  target.replaceChildren();
  if (state.mode !== "live" && state.mode !== "logo") {
    const p = document.createElement("p");
    p.textContent = state.mode === "black" ? "Black" : "Blank";
    target.append(p);
    return;
  }
  const wrap = document.createElement("div");
  if (state.kicker) {
    const kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = state.kicker;
    wrap.append(kicker);
  }
  if (state.title) {
    const heading = document.createElement("h2");
    heading.textContent = state.title;
    wrap.append(heading);
  }
  for (const line of state.lines || []) {
    const p = document.createElement("p");
    p.textContent = line;
    wrap.append(p);
  }
  target.append(wrap);
}

function setMode(nextMode) {
  mode = nextMode;
  publish();
}

function loadItem(index, slideIndex = 0) {
  if (!service.length) {
    liveSlides = [];
    currentItem = 0;
    currentSlide = 0;
    setMode("logo");
    renderService();
    return;
  }
  currentItem = Math.min(Math.max(index, 0), service.length - 1);
  liveSlides = slidesForItem(service[currentItem]);
  currentSlide = Math.min(Math.max(slideIndex, 0), Math.max(liveSlides.length - 1, 0));
  mode = liveSlides.length ? "live" : "logo";
  renderService();
  publish();
}

function step(direction) {
  if (mode !== "live") {
    setMode("live");
    if (!liveSlides.length) {
      loadItem(currentItem, 0);
    }
    return;
  }
  const next = currentSlide + direction;
  if (next >= 0 && next < liveSlides.length) {
    currentSlide = next;
    publish();
    return;
  }
  const nextItem = currentItem + direction;
  if (nextItem >= 0 && nextItem < service.length) {
    const slides = slidesForItem(service[nextItem]);
    loadItem(nextItem, direction > 0 ? 0 : Math.max(slides.length - 1, 0));
  }
}

function renderService() {
  els.serviceList.replaceChildren();
  service.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = `service-item${index === currentItem ? " is-active" : ""}`;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = itemLabel(item);
    const small = document.createElement("small");
    small.textContent =
      item.type === "song"
        ? "Song"
        : bible && passageSlides(bible, item.ref)
          ? passageSlides(bible, item.ref).label.english
          : item.ref;
    button.append(small);
    button.addEventListener("click", () => loadItem(index, 0));
    const actions = document.createElement("div");
    actions.className = "row-actions";
    actions.append(
      iconButton("↑", () => moveItem(index, -1)),
      iconButton("↓", () => moveItem(index, 1)),
      iconButton("✕", () => removeItem(index))
    );
    li.append(button, actions);
    els.serviceList.append(li);
  });
}

function iconButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-btn";
  button.textContent = label;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function moveItem(index, direction) {
  const next = index + direction;
  if (next < 0 || next >= service.length) {
    return;
  }
  const copy = [...service];
  [copy[index], copy[next]] = [copy[next], copy[index]];
  service = copy;
  if (currentItem === index) {
    currentItem = next;
  } else if (currentItem === next) {
    currentItem = index;
  }
  saveService();
  renderService();
  publish();
}

function removeItem(index) {
  service = service.filter((_, itemIndex) => itemIndex !== index);
  saveService();
  loadItem(Math.min(currentItem, Math.max(service.length - 1, 0)), 0);
}

function addSong(songId) {
  service.push({ id: `item-${Date.now()}`, type: "song", songId });
  saveService();
  renderService();
}

function addPassage(ref) {
  const passage = passageSlides(bible, ref);
  if (!passage) {
    els.bibleStatus.textContent = "That reference was not found.";
    return;
  }
  els.bibleStatus.textContent = `${passage.label.tongan} · ${passage.slides.length} slides`;
  service.push({ id: `item-${Date.now()}`, type: "bible", ref: passage.label.english });
  saveService();
  renderService();
}

function renderSongs() {
  const needle = els.songSearch.value.trim().toLowerCase();
  els.songList.replaceChildren();
  songs
    .filter((song) => song.title.toLowerCase().includes(needle))
    .forEach((song) => {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "song-item";
      button.textContent = song.title;
      const small = document.createElement("small");
      small.textContent = `${song.language === "to" ? "Tongan" : "English"} · ${
        song.builtin ? "Built-in" : "Custom"
      }`;
      button.append(small);
      button.addEventListener("click", () => addSong(song.id));
      button.addEventListener("dblclick", () => fillEditor(song));
      li.append(button);
      els.songList.append(li);
    });
}

function renderBooks() {
  els.bookList.replaceChildren();
  searchBooks(bible, els.bibleRef.value).forEach((book) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${book.name} · ${book.english}`;
    button.addEventListener("click", () => {
      els.bibleRef.value = `${book.english} 1:1`;
      els.bibleStatus.textContent = `${book.name} has ${book.chapters.length} chapters.`;
    });
    li.append(button);
    els.bookList.append(li);
  });
}

function fillEditor(song) {
  editingId = song.builtin ? null : song.id;
  els.songTitle.value = song.title;
  els.songLanguage.value = song.language || "en";
  els.songBody.value = songBodyFromSections(song.sections);
  els.songStatus.textContent = song.builtin
    ? "Built-in songs can be copied into a new custom song."
    : "Editing a custom song.";
  showTab("edit");
}

function saveSong() {
  const title = els.songTitle.value.trim();
  const sections = parseSongBody(els.songBody.value);
  if (!title || !sections.length) {
    els.songStatus.textContent = "Add a title and at least one lyric line.";
    return;
  }
  const id = editingId || slugify(title);
  const song = {
    id,
    title,
    language: els.songLanguage.value,
    copyright: "Church song",
    sections,
  };
  customSongs = [...customSongs.filter((item) => item.id !== id), song];
  saveCustomSongs(customSongs);
  songs = mergeSongs(songs.filter((item) => item.builtin), customSongs);
  editingId = id;
  els.songStatus.textContent = `Saved ${title}.`;
  renderSongs();
  renderService();
}

function deleteSong() {
  if (!editingId) {
    els.songStatus.textContent = "Only custom songs can be deleted.";
    return;
  }
  customSongs = customSongs.filter((song) => song.id !== editingId);
  saveCustomSongs(customSongs);
  songs = mergeSongs(songs.filter((item) => item.builtin), customSongs);
  service = service.filter((item) => item.songId !== editingId);
  saveService();
  editingId = null;
  els.songTitle.value = "";
  els.songBody.value = "";
  els.songStatus.textContent = "Custom song deleted.";
  renderSongs();
  loadItem(0, 0);
}

function showTab(name) {
  document.querySelectorAll(".tabs button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tab === name);
  });
  document.querySelector("#tab-songs").hidden = name !== "songs";
  document.querySelector("#tab-bible").hidden = name !== "bible";
  document.querySelector("#tab-edit").hidden = name !== "edit";
}

async function start() {
  const [bibleResponse, songResponse] = await Promise.all([
    fetch("data/bible.json"),
    fetch("data/songs.json"),
  ]);
  bible = await bibleResponse.json();
  const songData = await songResponse.json();
  songs = mergeSongs(songData.songs || [], customSongs);
  renderSongs();
  renderBooks();
  renderService();
  loadItem(0, 0);
  setMode("logo");
}

document.querySelector("#open-projector").addEventListener("click", () => {
  window.open("present.html", "lw-projector", "popup=yes,width=1280,height=720");
});
document.querySelector("#show-logo").addEventListener("click", () => setMode("logo"));
document.querySelector("#show-blank").addEventListener("click", () => setMode("blank"));
document.querySelector("#show-black").addEventListener("click", () => setMode("black"));
document.querySelector("#show-live").addEventListener("click", () => {
  if (!liveSlides.length) {
    loadItem(currentItem, currentSlide);
  } else {
    setMode("live");
  }
});
document.querySelector("#prev-slide").addEventListener("click", () => step(-1));
document.querySelector("#next-slide").addEventListener("click", () => step(1));
document.querySelector("#clear-service").addEventListener("click", () => {
  service = [];
  saveService();
  loadItem(0, 0);
});
document.querySelector("#add-passage").addEventListener("click", () => addPassage(els.bibleRef.value));
document.querySelector("#preview-passage").addEventListener("click", () => {
  const passage = passageSlides(bible, els.bibleRef.value);
  els.bibleStatus.textContent = passage
    ? `${passage.label.tongan} · ${passage.slides.length} slides`
    : "That reference was not found.";
});
document.querySelector("#save-song").addEventListener("click", saveSong);
document.querySelector("#delete-song").addEventListener("click", deleteSong);
els.songSearch.addEventListener("input", renderSongs);
els.bibleRef.addEventListener("input", renderBooks);
els.bibleRef.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addPassage(els.bibleRef.value);
  }
});

document.querySelectorAll(".tabs button").forEach((button) => {
  button.addEventListener("click", () => showTab(button.dataset.tab));
});

sync.onMessage((message) => {
  if (message?.type === "hello") {
    sync.publish(currentState());
  }
});

document.addEventListener("keydown", (event) => {
  if (event.target.matches("input, select, textarea")) {
    return;
  }
  if (event.key === "ArrowRight" || event.key === " ") {
    event.preventDefault();
    step(1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    step(-1);
  } else if (event.key === "b" || event.key === "B") {
    setMode("blank");
  } else if (event.key === "l" || event.key === "L") {
    setMode("logo");
  } else if (event.key === "k" || event.key === "K") {
    setMode("black");
  }
});

start().catch((error) => {
  els.liveLabel.textContent = "Could not load the Bible or song library.";
  console.error(error);
});
