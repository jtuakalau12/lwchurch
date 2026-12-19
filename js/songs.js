const STORAGE_KEY = "lw-presentation-songs";

export function songSlides(song) {
  const slides = [
    {
      kind: "song",
      kicker: song.language === "to" ? "Hiva" : "Song",
      title: song.title,
      lines: [],
      footer: song.copyright || "",
    },
  ];
  for (const section of song.sections || []) {
    const lines = (section.lines || []).map((line) => line.trim()).filter(Boolean);
    const sectionTitle =
      section.label && section.label.toLowerCase() !== song.title.toLowerCase()
        ? section.label
        : "";
    for (let i = 0; i < lines.length; i += 2) {
      slides.push({
        kind: "song",
        kicker: song.title,
        title: sectionTitle,
        lines: lines.slice(i, i + 2),
        footer: "",
      });
    }
  }
  return slides;
}

export function parseSongBody(text) {
  const blocks = String(text || "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks.map((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const first = lines[0] || "";
    const looksLikeLabel =
      lines.length > 1 &&
      /^(verse|chorus|bridge|tag|intro|ending|v|c)\b/i.test(first);
    if (looksLikeLabel) {
      return { label: first, lines: lines.slice(1) };
    }
    return { label: `Verse ${index + 1}`, lines };
  });
}

export function songBodyFromSections(sections) {
  return (sections || [])
    .map((section) => [section.label, ...(section.lines || [])].filter(Boolean).join("\n"))
    .join("\n\n");
}

export function loadCustomSongs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomSongs(songs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
}

export function mergeSongs(builtin, custom) {
  const byId = new Map();
  for (const song of builtin) {
    byId.set(song.id, { ...song, builtin: true });
  }
  for (const song of custom) {
    byId.set(song.id, { ...song, builtin: false });
  }
  return [...byId.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export function slugify(title) {
  const slug = foldTitle(title);
  return slug || `song-${Date.now()}`;
}

function foldTitle(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}
