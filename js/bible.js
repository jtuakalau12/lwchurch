export function fold(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ʻʼ‘’']/g, "")
    .toLowerCase()
    .trim();
}

const EXTRA_ALIASES = {
  jn: "JHN",
  joh: "JHN",
  ioane: "JHN",
  matt: "MAT",
  mt: "MAT",
};

export function findBook(bible, token) {
  const key = fold(token).replace(/\s+/g, "");
  if (!key) {
    return null;
  }
  const extraId = EXTRA_ALIASES[key];
  if (extraId) {
    return bible.books.find((book) => book.id === extraId) || null;
  }
  return (
    bible.books.find((book) =>
      [book.id, book.name, book.short, book.abbrev, book.english, ...(book.aliases || [])].some(
        (alias) => fold(alias).replace(/\s+/g, "") === key
      )
    ) || null
  );
}

export function parseRef(bible, raw) {
  const text = String(raw || "")
    .replace(/^#/, "")
    .trim();
  if (!text) {
    return null;
  }
  const match = text.match(
    /^(.+?)(?:[\.\:\s]+(\d+))?(?:[\.\:](\d+)(?:\s*[\-–—]\s*(\d+))?)?$/
  );
  if (!match) {
    return null;
  }
  const book = findBook(bible, match[1]);
  if (!book) {
    return null;
  }
  const chapter = match[2] ? parseInt(match[2], 10) : 1;
  if (chapter < 1 || chapter > book.chapters.length) {
    return null;
  }
  const verseCount = book.chapters[chapter - 1].length;
  const start = match[3] ? parseInt(match[3], 10) : 1;
  const end = match[4] ? parseInt(match[4], 10) : match[3] ? start : verseCount;
  if (start < 1 || end < start || end > verseCount) {
    return null;
  }
  return { book, chapter, start, end };
}

export function formatRef(book, chapter, start, end) {
  const range = start === end ? `${start}` : `${start}-${end}`;
  return {
    tongan: `${book.name} ${chapter}:${range}`,
    english: `${book.english} ${chapter}:${range}`,
  };
}

export function passageSlides(bible, raw) {
  const parsed = parseRef(bible, raw);
  if (!parsed) {
    return null;
  }
  const { book, chapter, start, end } = parsed;
  const verses = book.chapters[chapter - 1];
  const slides = [];
  for (let verse = start; verse <= end; verse += 1) {
    const labels = formatRef(book, chapter, verse, verse);
    for (const chunk of splitVerse(verses[verse - 1])) {
      slides.push({
        kind: "bible",
        kicker: labels.english,
        title: labels.tongan,
        lines: [chunk],
        footer: "Ko e Tohi Tapu Kātoa · RWV",
      });
    }
  }
  return {
    parsed,
    label: formatRef(book, chapter, start, end),
    slides,
  };
}

export function splitVerse(text, maxLength = 170) {
  const value = String(text || "").trim();
  if (value.length <= maxLength) {
    return [value];
  }
  const words = value.split(/\s+/);
  const chunks = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxLength && current) {
      chunks.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) {
    chunks.push(current);
  }
  return chunks;
}

export function searchBooks(bible, query) {
  const bookQuery = String(query || "").replace(/[\d\:\.\-–—]+/g, " ").trim();
  const needle = fold(bookQuery);
  if (!needle) {
    return bible.books.slice(0, 12);
  }
  return bible.books
    .filter((book) =>
      [book.id, book.name, book.short, book.abbrev, book.english, ...(book.aliases || [])].some(
        (alias) => fold(alias).includes(needle)
      )
    )
    .slice(0, 12);
}
