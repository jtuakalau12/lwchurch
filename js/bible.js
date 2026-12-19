export function fold(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ʻʼ‘’']/g, "")
    .toLowerCase()
    .trim();
}

export function findBook(bible, token) {
  const key = fold(token).replace(/\s+/g, "");
  if (!key) {
    return null;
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
  const chapter = Math.min(Math.max(parseInt(match[2] || "1", 10), 1), book.chapters.length);
  const verseCount = book.chapters[chapter - 1].length;
  const start = match[3] ? Math.min(Math.max(parseInt(match[3], 10), 1), verseCount) : 1;
  const end = match[4]
    ? Math.min(Math.max(parseInt(match[4], 10), start), verseCount)
    : match[3]
      ? start
      : verseCount;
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
    slides.push({
      kind: "bible",
      kicker: labels.english,
      title: labels.tongan,
      lines: [verses[verse - 1]],
      footer: "Ko e Tohi Tapu Kātoa · RWV",
    });
  }
  return {
    parsed,
    label: formatRef(book, chapter, start, end),
    slides,
  };
}

export function searchBooks(bible, query) {
  const needle = fold(query);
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
