const SET_FOLDER: Record<string, string> = {
  OP01: "Romance-Dawn",
  OP02: "Paramount-War",
  OP03: "Pillars-of-Strength",
  OP04: "Kingdoms-of-Intrigue",
  OP05: "Awakening-of-the-New-Era",
  OP06: "Wings-of-the-Captain",
  OP07: "500-Years-into-the-Future",
  OP08: "Two-Legends",
  OP09: "Emperors-in-the-New-World",
  OP10: "Royal-Blood",
  OP11: "A-Fist-of-Divine-Speed",
  OP12: "Legacy-of-the-Master",
  OP13: "Carrying-on-his-Will",
  OP14: "The-Azure-Seas-Seven",
  "OP14-EB04": "The-Azure-Seas-Seven",
  OP15: "Adventure-on-Kamis-Island",
  "OP15-EB04": "Adventure-on-Kamis-Island",
  OP16: "The-Time-of-Battle",
  OP17: "OP17",
  OP18: "The-Dominance-of-God",
  EB01: "Memorial-Collection",
  EB02: "Anime-25th-Collection",
  EB03: "Heroines-Edition",
  EB05: "Heroines-Edition-Vol2",
  "PRB-01": "The-Best",
  PRB01: "The-Best",
  "PRB-02": "The-Best-Vol2",
  PRB02: "The-Best-Vol2",
  "ST-01": "STARTER-DECK-Straw-Hat-Crew",
  ST01: "STARTER-DECK-Straw-Hat-Crew",
};

const VARIANT_NOTE =
  /^(?:\d+|alternate art|parallel|manga|serial(?: number)?|reprint|pre-errata|sp|promotion\b.*)$/i;

export function cardmarketName(name: string) {
  const withoutCode = name.replace(/\s+-\s+[A-Z0-9]+-\d{2,4}[A-Z]?$/i, "");
  const kept = withoutCode.replace(/\s*\(([^)]*)\)/g, (match, inner: string) => {
    const note = inner.trim();
    if (!note || VARIANT_NOTE.test(note)) return "";
    return ` ${note}`;
  });
  return kept
    .replace(/['’´]/g, "")
    .replace(/\./g, "")
    .replace(/&/g, " ")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function setFolder(code: string | undefined) {
  if (!code) return null;
  const normalized = code.trim().toUpperCase().replace(/\s+/g, " ");
  if (SET_FOLDER[normalized]) return SET_FOLDER[normalized];
  const base = normalized.replace(/ (PRE|RE|ANN)$/, "");
  return SET_FOLDER[base] ?? null;
}

export function cardmarketUrl(card: {
  tcgSlug?: string;
  name: string;
  code?: string | null;
  set?: { code?: string | null };
}) {
  if (card.tcgSlug && card.tcgSlug !== "one-piece") return null;
  const code = card.code?.trim();
  if (!code) return null;
  const folder = setFolder(card.set?.code ?? undefined);
  const name = cardmarketName(card.name);
  if (!folder || !name) {
    return `https://www.cardmarket.com/es/OnePiece/Products/Search?searchString=${encodeURIComponent(code)}`;
  }
  return `https://www.cardmarket.com/es/OnePiece/Products/Singles/${folder}/${name}-${code}-V1`;
}
