export const FIRESTORE_PROJECT_ID = "gen-lang-client-0966719090";
export const FIRESTORE_DATABASE_ID = "ai-studio-android-feedmill-ebaf442b-0447-4046-8dd2-306eb64b2b23";
export const HOSTED_WEB_URL = "https://gen-lang-client-0966719090.web.app";

export const FIREBASE_CONFIG = {
  apiKey: ["AIzaSyBHyFBGghZ", "vRWlBByf1tLVxty7-SPYnO8c"].join(""),
  authDomain: `${FIRESTORE_PROJECT_ID}.firebaseapp.com`,
  projectId: FIRESTORE_PROJECT_ID,
  storageBucket: `${FIRESTORE_PROJECT_ID}.firebasestorage.app`,
  messagingSenderId: "730709933770",
  appId: "1:730709933770:android:6ce8d66bb44c43f5413e33"
};

export const PLANT_SECTIONS = [
  "SAN ROQUE",
  "PANDACAQUI",
  "LA UNION QUAIL FEEDS",
  "SELECTA"
];

export function sanitizePlantName(raw = "") {
  return String(raw || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function sanitizePlantSectionsList(list, { fallbackToDefaults = true } = {}) {
  const source = Array.isArray(list) ? list : [];
  const seen = new Set();
  const result = [];
  for (const item of source) {
    const clean = sanitizePlantName(item);
    if (!clean || clean.toUpperCase() === "ALL") continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= 40) break;
  }
  if (!result.length && fallbackToDefaults) {
    return [...PLANT_SECTIONS];
  }
  return result;
}

export function getConfiguredWorkspacePlants(plantSettings = null) {
  if (Array.isArray(plantSettings?.plantSections) && plantSettings.plantSections.length > 0) {
    return sanitizePlantSectionsList(plantSettings.plantSections, { fallbackToDefaults: true });
  }
  return [...PLANT_SECTIONS];
}

export function resolveWorkspacePlants({
  plantSettings = null,
  skus = [],
  batches = [],
  schedules = [],
  boms = [],
  dispatches = [],
  reprocessItems = [],
  includeRecordSections = true
} = {}) {
  const configured = getConfiguredWorkspacePlants(plantSettings);
  if (!includeRecordSections) return configured;

  const seen = new Set(configured.map((p) => p.toLowerCase()));
  const extras = [];
  const collect = (raw) => {
    const clean = sanitizePlantName(raw);
    if (!clean || clean.toUpperCase() === "ALL") return;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) return;
    seen.add(lower);
    extras.push(clean);
  };
  for (const s of Array.isArray(skus) ? skus : []) collect(s?.section);
  for (const b of Array.isArray(batches) ? batches : []) collect(b?.section);
  for (const sc of Array.isArray(schedules) ? schedules : []) collect(sc?.section);
  for (const bm of Array.isArray(boms) ? boms : []) collect(bm?.section);
  for (const rp of Array.isArray(reprocessItems) ? reprocessItems : []) collect(rp?.section);
  for (const d of Array.isArray(dispatches) ? dispatches : []) collect(d?.sourcePlant);
  return [...configured, ...extras].slice(0, 60);
}

export function countRecordsUsingPlant(
  plantName,
  {
    skus = [],
    batches = [],
    schedules = [],
    boms = [],
    dispatches = [],
    reprocessItems = []
  } = {}
) {
  const target = sanitizePlantName(plantName).toLowerCase();
  if (!target) {
    return { skus: 0, batches: 0, schedules: 0, boms: 0, reprocessItems: 0, dispatches: 0, total: 0 };
  }
  const eq = (val) => sanitizePlantName(val).toLowerCase() === target;
  const counts = {
    skus: (Array.isArray(skus) ? skus : []).filter((x) => eq(x?.section)).length,
    batches: (Array.isArray(batches) ? batches : []).filter((x) => eq(x?.section)).length,
    schedules: (Array.isArray(schedules) ? schedules : []).filter((x) => eq(x?.section)).length,
    boms: (Array.isArray(boms) ? boms : []).filter((x) => eq(x?.section)).length,
    reprocessItems: (Array.isArray(reprocessItems) ? reprocessItems : []).filter((x) => eq(x?.section)).length,
    dispatches: (Array.isArray(dispatches) ? dispatches : []).filter((x) => eq(x?.sourcePlant)).length
  };
  counts.total =
    counts.skus +
    counts.batches +
    counts.schedules +
    counts.boms +
    counts.reprocessItems +
    counts.dispatches;
  return counts;
}

export const RAW_CATEGORIES = [
  "Grains & Energy",
  "Protein Meals",
  "Minerals & Salt",
  "Premix & Additives",
  "Liquids & Oils"
];

export const LINE_REMARKS_OPTIONS = [
  "MIXING/CONVEYOR",
  "GRINDING /MIXING",
  "GRINDING/BLOWER FAN",
  "GRINDING/BLOWER FAN/HAMMERMILL"
];

export const RETURN_REASONS = [
  "Wrong Item",
  "Item with Bad Order",
  "Old Products",
  "Quantity Variance",
  "Other"
];

export const SCHEDULE_PRIORITIES = ["Urgent", "Order-Driven", "Buffer Top-Up"];
export const SCHEDULE_STATUSES = ["Scheduled", "In Progress", "Completed", "Cancelled"];
export const REPROCESS_STATUSES = [
  "Pending Reprocess",
  "Reprocessing",
  "Flagged to Inventory",
  "Damaged"
];
export const REPORT_SECTION_OPTIONS = [
  "Inventory",
  "Orders",
  "Schedule",
  "Dispatches",
  "Recovery"
];

export const MATERIAL_SECTORS = {
  MACRO: { id: "MACRO", label: "Macro Materials", shortLabel: "Macro", isMicro: false, isPremix: false, isBasemix: false },
  MICRO_FAST: { id: "MICRO_FAST", label: "Micro • Fast Moving", shortLabel: "Micro: Fast", isMicro: true, isPremix: false, isBasemix: false },
  MICRO_SLOW: { id: "MICRO_SLOW", label: "Micro • Slow Moving", shortLabel: "Micro: Slow", isMicro: true, isPremix: false, isBasemix: false },
  MICRO_NON_MOVING: { id: "MICRO_NON_MOVING", label: "Micro • Non-Moving / Trial", shortLabel: "Micro: Non-Mov", isMicro: true, isPremix: false, isBasemix: false },
  PREMIX: { id: "PREMIX", label: "Premix Materials", shortLabel: "Premix", isMicro: false, isPremix: true, isBasemix: false },
  BASEMIX: { id: "BASEMIX", label: "Basemix Materials", shortLabel: "Basemix", isMicro: false, isPremix: false, isBasemix: true }
};

export const MATERIAL_SECTOR_OPTIONS = [
  { id: "MACRO", label: "Macro Materials" },
  { id: "MICRO_FAST", label: "Micro • Fast Moving" },
  { id: "MICRO_SLOW", label: "Micro • Slow Moving" },
  { id: "MICRO_NON_MOVING", label: "Micro • Non-Moving / Trial" },
  { id: "PREMIX", label: "Premix Materials" },
  { id: "BASEMIX", label: "Basemix Materials" }
];

export const BOM_TYPES = {
  PREMIX: {
    id: "PREMIX",
    label: "Premix BOM",
    shortLabel: "Premix",
    stageNumber: 1,
    tagPrefix: "[Premix BOM]",
    pillClass: "pill-premix",
    cardClass: "bom-card-premix",
    supplierDefault: "Premix Materials",
    description: "Mix raw materials & micro additives into Premix stock"
  },
  BASEMIX: {
    id: "BASEMIX",
    label: "Basemix BOM",
    shortLabel: "Basemix",
    stageNumber: 2,
    tagPrefix: "[Basemix BOM]",
    pillClass: "pill-basemix",
    cardClass: "bom-card-basemix",
    supplierDefault: "Basemix Materials",
    description: "Mix raw materials, liquids & premixes into Basemix stock"
  },
  FINISHED_GOODS: {
    id: "FINISHED_GOODS",
    label: "Finished Goods BOM",
    shortLabel: "Finished Goods",
    stageNumber: 3,
    tagPrefix: "",
    pillClass: "pill-fg",
    cardClass: "bom-card-fg",
    supplierDefault: "",
    description: "Formulate finished feed using raw materials, liquids & basemixes"
  }
};

export const BOM_TYPE_OPTIONS = [
  BOM_TYPES.FINISHED_GOODS,
  BOM_TYPES.BASEMIX,
  BOM_TYPES.PREMIX
];

const BOM_PROD_META_RE = /\s*\[Prod:\s*(\d+)\s*\|\s*Total:\s*([\d.]+)\s*kg\s*\|\s*Last:\s*([\d.]+)\s*kg\s*@\s*([^\]]+)\]\s*/i;

export function isMaterialFromProduction(materialOrSupplier) {
  const sup =
    typeof materialOrSupplier === "string"
      ? materialOrSupplier
      : String(materialOrSupplier?.supplierName || materialOrSupplier?.notes || "");
  return /from\s+production/i.test(sup);
}

export function markSupplierAsFromProduction(supplierName = "", bomType = "PREMIX") {
  const meta = getBomTypeMeta(bomType);
  const base = String(supplierName || meta.supplierDefault || "Premix Materials")
    .replace(/\s*•\s*from\s+production/ig, "")
    .trim();
  const safeBase = base || meta.supplierDefault || "Premix Materials";
  return `${safeBase} • From Production`.slice(0, 120);
}

export function isMaterialFlaggedForRestock(materialOrSupplier) {
  const sup =
    typeof materialOrSupplier === "string"
      ? materialOrSupplier
      : String(materialOrSupplier?.supplierName || materialOrSupplier?.notes || "");
  return /restock\s+needed/i.test(sup);
}

export function markSupplierNeedsRestock(supplierName = "", clear = false) {
  const cleaned = String(supplierName || "")
    .replace(/\s*•\s*restock\s+needed/ig, "")
    .replace(/\bRESTOCK NEEDED\b/ig, "")
    .trim();
  if (clear) {
    return (cleaned || "Raw Materials").slice(0, 120);
  }
  const base = cleaned || "Raw Materials";
  const maxBase = Math.max(0, 120 - " • RESTOCK NEEDED".length);
  return `${base.slice(0, maxBase).trim()} • RESTOCK NEEDED`;
}

export function extractBomProductionMeta(bomOrNotes) {
  const rawNotes = typeof bomOrNotes === "string" ? bomOrNotes : String(bomOrNotes?.notes || "");
  const m = rawNotes.match(BOM_PROD_META_RE);
  if (!m) {
    return { runs: 0, totalKg: 0, lastKg: 0, lastDate: "" };
  }
  const runs = Math.max(0, Math.round(Number(m[1] || 0)));
  const totalKg = Math.max(0, Number(m[2] || 0));
  const lastKg = Math.max(0, Number(m[3] || 0));
  const lastDate = String(m[4] || "").trim();
  return { runs, totalKg, lastKg, lastDate: lastDate === "—" ? "" : lastDate };
}

export function stripBomTypeTag(notes = "") {
  return String(notes || "")
    .replace(/^\s*\[(?:premix|basemix|base\s*mix|finished\s*goods?)\s*bom\]\s*/i, "")
    .replace(BOM_PROD_META_RE, " ")
    .trim();
}

export function inferBomType(bom) {
  const explicit = String(bom?.bomType || "").trim().toUpperCase();
  if (explicit && BOM_TYPES[explicit]) return explicit;
  const rawNotes = String(bom?.notes || "").trim();
  if (/^\[basemix\s*bom\]/i.test(rawNotes) || /^\[base\s*mix\s*bom\]/i.test(rawNotes)) {
    return "BASEMIX";
  }
  if (/^\[premix\s*bom\]/i.test(rawNotes)) {
    return "PREMIX";
  }
  return "FINISHED_GOODS";
}

export function getBomTypeMeta(bomOrType) {
  const typeId = typeof bomOrType === "string" ? bomOrType.toUpperCase() : inferBomType(bomOrType);
  return BOM_TYPES[typeId] || BOM_TYPES.FINISHED_GOODS;
}

export function formatBomNotesWithType(bomType, notes = "", prodMeta = null) {
  const metaToKeep = prodMeta !== null ? prodMeta : extractBomProductionMeta(notes);
  const cleanNotes = stripBomTypeTag(notes);
  const meta = getBomTypeMeta(bomType);
  const prefix = meta.tagPrefix ? `${meta.tagPrefix} ` : "";
  const prodTag =
    metaToKeep && Number(metaToKeep.runs || 0) > 0
      ? `[Prod: ${Math.max(1, Math.round(Number(metaToKeep.runs)))} | Total: ${Number(metaToKeep.totalKg || 0).toFixed(2)} kg | Last: ${Number(metaToKeep.lastKg || 0).toFixed(2)} kg @ ${metaToKeep.lastDate || "—"}]`
      : "";
  if (!prodTag) {
    return `${prefix}${cleanNotes}`.trim().slice(0, 300);
  }
  const reserve = prefix.length + prodTag.length + (cleanNotes ? 1 : 0);
  const maxUserLen = Math.max(0, 300 - reserve);
  const trimmedUser = cleanNotes.slice(0, maxUserLen).trim();
  return `${prefix}${trimmedUser}${trimmedUser ? " " : ""}${prodTag}`.trim().slice(0, 300);
}

export function formatBomNotesWithProduction(bomType, notes = "", prodMeta = null) {
  return formatBomNotesWithType(bomType, notes, prodMeta);
}

export function formatSupplierTagForSector(sectorId, rawSupplier = "") {
  const clean = String(rawSupplier || "").trim();
  const lower = clean.toLowerCase();
  const isGenericDefault =
    !clean ||
    lower === "macro grain supply" ||
    lower === "premix materials" ||
    lower === "basemix materials" ||
    lower === "added via bom" ||
    lower === "micro • fast moving" ||
    lower === "micro • slow moving" ||
    lower === "micro • non-moving" ||
    lower === "micro • trial" ||
    lower === "micro • new micromix";
  const stripSectorPrefix = (val) =>
    String(val || "")
      .replace(/^(?:basemix|base\s*mix)(?:\s+materials)?\s*(?:•|-|:)?\s*/i, "")
      .replace(/^premix(?:\s+materials)?\s*(?:•|-|:)?\s*/i, "")
      .replace(/^micro\s*(?:•|-|:)?\s*(?:fast moving|slow moving|non-?moving(?:\s*\/\s*trial)?|trial|new micromix)?\s*(?:•|-|:)?\s*/i, "")
      .replace(/^macro\s*(?:grain supply)?\s*(?:•|-|:)?\s*/i, "")
      .replace(/^(?:[•\-:]\s*)+/, "")
      .trim();

  if (sectorId === "BASEMIX") {
    if (isGenericDefault) return "Basemix Materials";
    if (/\bbase\s*mix\b/i.test(clean) && !/\bpremix\b|\bmicro\b|\bmacro\b/i.test(clean)) return clean.slice(0, 120);
    const base = stripSectorPrefix(clean);
    return (base ? `Basemix • ${base}` : "Basemix Materials").slice(0, 120);
  }
  if (sectorId === "PREMIX") {
    if (isGenericDefault) return "Premix Materials";
    if (/\bpremix\b/i.test(clean) && !/\bbase\s*mix\b|\bmicro\b|\bmacro\b/i.test(clean)) return clean.slice(0, 120);
    const base = stripSectorPrefix(clean);
    return (base ? `Premix • ${base}` : "Premix Materials").slice(0, 120);
  }
  if (sectorId === "MICRO_FAST") {
    if (isGenericDefault) return "Micro • Fast Moving";
    if (lower.includes("fast moving") && !/\bpremix\b|\bbase\s*mix\b/i.test(clean)) return clean.slice(0, 120);
    const base = stripSectorPrefix(clean);
    return (base ? `Micro • Fast Moving • ${base}` : "Micro • Fast Moving").slice(0, 120);
  }
  if (sectorId === "MICRO_SLOW") {
    if (isGenericDefault) return "Micro • Slow Moving";
    if (lower.includes("slow moving") && !/\bpremix\b|\bbase\s*mix\b/i.test(clean)) return clean.slice(0, 120);
    const base = stripSectorPrefix(clean);
    return (base ? `Micro • Slow Moving • ${base}` : "Micro • Slow Moving").slice(0, 120);
  }
  if (sectorId === "MICRO_NON_MOVING") {
    if (isGenericDefault) return "Micro • Non-Moving";
    if ((lower.includes("non-moving") || lower.includes("non moving") || lower.includes("trial") || lower.includes("new micromix")) && !/\bpremix\b|\bbase\s*mix\b/i.test(clean)) {
      return clean.slice(0, 120);
    }
    const base = stripSectorPrefix(clean);
    return (base ? `Micro • Non-Moving • ${base}` : "Micro • Non-Moving").slice(0, 120);
  }
  // MACRO
  if (isGenericDefault) return "Macro Grain Supply";
  const base = stripSectorPrefix(clean);
  if (!base) return "Macro Grain Supply";
  return (lower.includes("macro") && !/\bpremix\b|\bbase\s*mix\b|\bmicro\b/i.test(clean) ? clean : `Macro • ${base}`).slice(0, 120);
}

export const FEED_MATERIAL_CATALOG = [
  // Macro (9)
  { idHint: "raw_whole_yellow_corn", name: "Whole Yellow Corn/Balanok Corn", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 48.0, defaultStockKg: 5000.0, defaultReorderKg: 2500.0, defaultLeadDays: 4, defaultSupplier: "Macro Grain Supply" },
  { idHint: "raw_us_soya", name: "US Soya (Soy Bean Meal)", sector: "MACRO", movementTag: "MACRO", category: "Protein Meals", defaultInclusionPct: 24.0, defaultStockKg: 3200.0, defaultReorderKg: 1500.0, defaultLeadDays: 5, defaultSupplier: "US Soya Import" },
  { idHint: "raw_hard_pollard", name: "Hard Pollard", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 10.0, defaultStockKg: 2200.0, defaultReorderKg: 800.0, defaultLeadDays: 3, defaultSupplier: "Flour Mill Supply" },
  { idHint: "raw_soft_pollard", name: "Soft Pollard", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 8.0, defaultStockKg: 1800.0, defaultReorderKg: 700.0, defaultLeadDays: 3, defaultSupplier: "Flour Mill Supply" },
  { idHint: "raw_rice_bran_d1", name: "Rice Bran D1", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 12.0, defaultStockKg: 3500.0, defaultReorderKg: 1200.0, defaultLeadDays: 3, defaultSupplier: "Nueva Ecija Ricemill" },
  { idHint: "raw_rice_bran_d3", name: "Rice Bran D3", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 6.0, defaultStockKg: 1600.0, defaultReorderKg: 600.0, defaultLeadDays: 3, defaultSupplier: "Nueva Ecija Ricemill" },
  { idHint: "raw_corn_bran", name: "Corn Bran", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 5.0, defaultStockKg: 1400.0, defaultReorderKg: 500.0, defaultLeadDays: 4, defaultSupplier: "Corn Mill Supply" },
  { idHint: "raw_cookie_meal", name: "Cookie Meal", sector: "MACRO", movementTag: "MACRO", category: "Grains & Energy", defaultInclusionPct: 5.0, defaultStockKg: 1200.0, defaultReorderKg: 400.0, defaultLeadDays: 4, defaultSupplier: "Bakery By-Product" },
  { idHint: "raw_mollases", name: "Mollases", sector: "MACRO", movementTag: "MACRO", category: "Liquids & Oils", defaultInclusionPct: 2.5, defaultStockKg: 1100.0, defaultReorderKg: 450.0, defaultLeadDays: 4, defaultSupplier: "Sugar Central" },

  // Micro Fast Moving (11)
  { idHint: "raw_mesh_100", name: "Mesh 100 (Powder Limestone)", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Minerals & Salt", defaultInclusionPct: 1.5, defaultStockKg: 850.0, defaultReorderKg: 300.0, defaultLeadDays: 3, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_mesh_45", name: "Mesh 45 (Fine Limestone - PCDLY)", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Minerals & Salt", defaultInclusionPct: 1.5, defaultStockKg: 800.0, defaultReorderKg: 300.0, defaultLeadDays: 3, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_yellow_dye", name: "Yellow Dye / Ferna Egg Yellow", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 75.0, defaultReorderKg: 25.0, defaultLeadDays: 4, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_luctarom_pure", name: "Luctarom Pure", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 60.0, defaultReorderKg: 20.0, defaultLeadDays: 5, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_luctarom_premix", name: "Luctarom (PREMIX)", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 120.0, defaultReorderKg: 40.0, defaultLeadDays: 4, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_pantutti_premix", name: "PanTutti Fruitti (PREMIX)", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 110.0, defaultReorderKg: 40.0, defaultLeadDays: 4, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_aspartame", name: "Aspartame", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 50.0, defaultReorderKg: 20.0, defaultLeadDays: 5, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_edul_codex_premix", name: "Edul Codex (PREMIX)", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 100.0, defaultReorderKg: 35.0, defaultLeadDays: 4, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_luprosil_salt", name: "Luprosil Salt", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 150.0, defaultReorderKg: 50.0, defaultLeadDays: 4, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_fixar_s", name: "Fixar S", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 160.0, defaultReorderKg: 50.0, defaultLeadDays: 4, defaultSupplier: "Micro • Fast Moving" },
  { idHint: "raw_choline_chloride", name: "Choline Chloride", sector: "MICRO_FAST", movementTag: "FAST MOVING", category: "Premix & Additives", defaultInclusionPct: 0.3, defaultStockKg: 220.0, defaultReorderKg: 75.0, defaultLeadDays: 5, defaultSupplier: "Micro • Fast Moving" },

  // Micro Slow Moving (17)
  { idHint: "raw_iodized_salt", name: "Iodized Salt", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Minerals & Salt", defaultInclusionPct: 0.4, defaultStockKg: 350.0, defaultReorderKg: 100.0, defaultLeadDays: 3, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_ctc_15", name: "CTC 15% (Chlortetracycline Hydrochloride)", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 100.0, defaultReorderKg: 35.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_phytase", name: "Phytase", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 75.0, defaultReorderKg: 25.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_swine_vitamin_1", name: "Swine Vitamin 1", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.3, defaultStockKg: 180.0, defaultReorderKg: 60.0, defaultLeadDays: 5, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_ronozyme_gt", name: "Ronozyme Multigrain GT", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 60.0, defaultReorderKg: 20.0, defaultLeadDays: 7, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_prymox", name: "Prymox", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 60.0, defaultReorderKg: 20.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_primeat_max", name: "Primeat Max", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 90.0, defaultReorderKg: 30.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_swine_mineral_1", name: "Swine Mineral 1 (Premix)", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Minerals & Salt", defaultInclusionPct: 0.3, defaultStockKg: 200.0, defaultReorderKg: 60.0, defaultLeadDays: 5, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_mdcp", name: "MDCP/MonodiCalcium Phosphate", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Minerals & Salt", defaultInclusionPct: 1.2, defaultStockKg: 550.0, defaultReorderKg: 200.0, defaultLeadDays: 5, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_dl_methionine", name: "DL-Methionine", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 140.0, defaultReorderKg: 50.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_l_threonine", name: "L-Threonine", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 120.0, defaultReorderKg: 40.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_copper_sulphate", name: "Copper Sulphate Pentahydrate", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Minerals & Salt", defaultInclusionPct: 0.1, defaultStockKg: 80.0, defaultReorderKg: 25.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_l_lysine_hci", name: "L-Lysine HCI", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.3, defaultStockKg: 180.0, defaultReorderKg: 60.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_tiamulin", name: "Tiamulin", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 45.0, defaultReorderKg: 15.0, defaultLeadDays: 7, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_strepsol_pure", name: "Strepsol / Meat Enhancer (Pure)", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 50.0, defaultReorderKg: 15.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_strepsol_premixed", name: "Strepsol / Meat Enhancer (Premixed)", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 95.0, defaultReorderKg: 30.0, defaultLeadDays: 5, defaultSupplier: "Micro • Slow Moving" },
  { idHint: "raw_bel_feed", name: "Bel Feed", sector: "MICRO_SLOW", movementTag: "SLOW MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 100.0, defaultReorderKg: 30.0, defaultLeadDays: 6, defaultSupplier: "Micro • Slow Moving" },

  // Micro Non-Moving / Trial (15)
  { idHint: "raw_pantutti_pure", name: "PanTutti Fruitti Pure", sector: "MICRO_NON_MOVING", movementTag: "TRIAL", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 25.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Trial" },
  { idHint: "raw_aspartame_premix", name: "Aspartame (PREMIX)", sector: "MICRO_NON_MOVING", movementTag: "NEW MICROMIX", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 40.0, defaultReorderKg: 15.0, defaultLeadDays: 5, defaultSupplier: "Micro • New Micromix" },
  { idHint: "raw_edul_codex_pure", name: "Edul Codex (PURE)", sector: "MICRO_NON_MOVING", movementTag: "NEW MICROMIX", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 25.0, defaultReorderKg: 10.0, defaultLeadDays: 6, defaultSupplier: "Micro • New Micromix" },
  { idHint: "raw_ferna_strawberry_red", name: "Ferna Strawberry Red", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 30.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_l_thryptophan", name: "L-Thryptophan", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 35.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_sodium_bicarbonate", name: "Sodium Bicarbonate", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Minerals & Salt", defaultInclusionPct: 0.2, defaultStockKg: 100.0, defaultReorderKg: 30.0, defaultLeadDays: 5, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_turbo_grow", name: "Turbo Grow", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 40.0, defaultReorderKg: 15.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_nutrigano", name: "Nutrigano", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 35.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_klinofeed", name: "Klinofeed", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 80.0, defaultReorderKg: 25.0, defaultLeadDays: 6, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_pellex", name: "Pellex", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.2, defaultStockKg: 75.0, defaultReorderKg: 25.0, defaultLeadDays: 6, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_ng_fruit", name: "NG Fruit", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 30.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_quantum_blue", name: "Quantum Blue", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 30.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_swine_phytase", name: "Swine Phytase", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 40.0, defaultReorderKg: 15.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_aqua_lyso", name: "Aqua Lyso", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 25.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" },
  { idHint: "raw_carophyl_yellow", name: "Carophyl Yellow", sector: "MICRO_NON_MOVING", movementTag: "NON MOVING", category: "Premix & Additives", defaultInclusionPct: 0.1, defaultStockKg: 25.0, defaultReorderKg: 10.0, defaultLeadDays: 7, defaultSupplier: "Micro • Non-Moving" }
];

const CATALOG_BY_LOWER = new Map();
for (const spec of FEED_MATERIAL_CATALOG) {
  CATALOG_BY_LOWER.set(spec.name.trim().toLowerCase(), spec);
  if (spec.idHint === "raw_l_lysine_hci") CATALOG_BY_LOWER.set("l-lysine hcl", spec);
  if (spec.idHint === "raw_l_thryptophan") CATALOG_BY_LOWER.set("l-tryptophan", spec);
  if (spec.idHint === "raw_mollases") {
    CATALOG_BY_LOWER.set("molasses", spec);
    CATALOG_BY_LOWER.set("cane molasses", spec);
  }
}

export function inferMaterialSector(material) {
  const explicitSector = typeof material?.sector === "string" ? material.sector : material?.sector?.id;
  if (explicitSector && MATERIAL_SECTORS[explicitSector]) {
    return MATERIAL_SECTORS[explicitSector];
  }
  const sup = String(material?.supplierName || "").toLowerCase();
  if (sup.includes("basemix") || sup.includes("base mix")) {
    return MATERIAL_SECTORS.BASEMIX;
  }
  if (sup.includes("premix material") || /\bpremix\b/.test(sup)) {
    return MATERIAL_SECTORS.PREMIX;
  }
  if (sup.includes("fast moving")) return MATERIAL_SECTORS.MICRO_FAST;
  if (sup.includes("slow moving")) return MATERIAL_SECTORS.MICRO_SLOW;
  if (sup.includes("non-moving") || sup.includes("non moving") || sup.includes("trial") || sup.includes("new micromix")) {
    return MATERIAL_SECTORS.MICRO_NON_MOVING;
  }
  const nameKey = String(material?.name || "").trim().toLowerCase();
  const matched = CATALOG_BY_LOWER.get(nameKey);
  if (matched) return MATERIAL_SECTORS[matched.sector];
  if (sup.includes("macro")) return MATERIAL_SECTORS.MACRO;
  if (/\bbase\s*mix\b/i.test(nameKey)) return MATERIAL_SECTORS.BASEMIX;
  if (/\bpremix(ed)?\b/i.test(nameKey)) return MATERIAL_SECTORS.PREMIX;
  const cat = String(material?.category || "");
  if (cat === "Minerals & Salt" || cat === "Premix & Additives") return MATERIAL_SECTORS.MICRO_SLOW;
  return MATERIAL_SECTORS.MACRO;
}

export function inferMovementTag(material) {
  const sec = inferMaterialSector(material);
  if (sec.id === "BASEMIX") return "BASEMIX";
  if (sec.id === "PREMIX") return "PREMIX";
  const sup = String(material?.supplierName || "").toLowerCase();
  if (sup.includes("fast moving")) return "FAST MOVING";
  if (sup.includes("slow moving")) return "SLOW MOVING";
  if (sup.includes("trial")) return "TRIAL";
  if (sup.includes("new micromix")) return "NEW MICROMIX";
  if (sup.includes("non-moving") || sup.includes("non moving")) return "NON MOVING";
  const nameKey = String(material?.name || "").trim().toLowerCase();
  const matched = CATALOG_BY_LOWER.get(nameKey);
  if (matched) return matched.movementTag;
  if (sec.id === "MACRO") return "MACRO";
  if (sec.id === "MICRO_FAST") return "FAST MOVING";
  if (sec.id === "MICRO_NON_MOVING") return "NON MOVING";
  return "SLOW MOVING";
}

export function classifyIngredientKind(materialOrLine) {
  const sec = inferMaterialSector(materialOrLine || {});
  if (sec.isBasemix) return "BASEMIX";
  if (sec.isPremix) return "PREMIX";
  const cat = String(materialOrLine?.category || "").trim();
  if (cat === "Liquids & Oils") return "LIQUID";
  return "RAW";
}

export function getIngredientKindMeta(kindOrItem) {
  const kind =
    typeof kindOrItem === "string" && ["RAW", "LIQUID", "PREMIX", "BASEMIX", "FINISHED_GOODS"].includes(kindOrItem.toUpperCase())
      ? kindOrItem.toUpperCase()
      : classifyIngredientKind(kindOrItem);
  if (kind === "BASEMIX") {
    return { id: "BASEMIX", label: "Basemix", shortLabel: "BASEMIX", pillClass: "pill-basemix", rowClass: "bom-line-basemix" };
  }
  if (kind === "PREMIX") {
    return { id: "PREMIX", label: "Premix", shortLabel: "PREMIX", pillClass: "pill-premix", rowClass: "bom-line-premix" };
  }
  if (kind === "LIQUID") {
    return { id: "LIQUID", label: "Liquid / Oil", shortLabel: "LIQUID", pillClass: "pill-liquid", rowClass: "bom-line-liquid" };
  }
  if (kind === "FINISHED_GOODS") {
    return { id: "FINISHED_GOODS", label: "Finished Goods", shortLabel: "FG", pillClass: "pill-fg", rowClass: "bom-line-fg" };
  }
  return { id: "RAW", label: "Raw Material", shortLabel: "RAW", pillClass: "pill-raw", rowClass: "bom-line-raw" };
}

export function getMaterialSectorBadgeMeta(materialOrLine) {
  const sec = inferMaterialSector(materialOrLine || {});
  if (sec.id === "BASEMIX") {
    return { id: "BASEMIX", label: "Basemix Materials", shortLabel: "BASEMIX", pillClass: "pill-basemix" };
  }
  if (sec.id === "PREMIX") {
    return { id: "PREMIX", label: "Premix Materials", shortLabel: "PREMIX", pillClass: "pill-premix" };
  }
  const cat = String(materialOrLine?.category || "").trim();
  if (cat === "Liquids & Oils") {
    return { id: "LIQUID", label: "Liquid / Oil", shortLabel: "LIQUID", pillClass: "pill-liquid" };
  }
  if (sec.id === "MICRO_FAST") {
    return { id: "MICRO_FAST", label: "Micro • Fast Moving", shortLabel: "MICRO FAST", pillClass: "pill-micro-fast" };
  }
  if (sec.id === "MICRO_SLOW") {
    return { id: "MICRO_SLOW", label: "Micro • Slow Moving", shortLabel: "MICRO SLOW", pillClass: "pill-micro-slow" };
  }
  if (sec.id === "MICRO_NON_MOVING") {
    return { id: "MICRO_NON_MOVING", label: "Micro • Non-Moving / Trial", shortLabel: "NON-MOVING", pillClass: "pill-micro-nonmoving" };
  }
  return { id: "MACRO", label: "Macro Materials", shortLabel: "MACRO", pillClass: "pill-macro" };
}

export function missingCatalogEntities(existingMaterials = [], isMicroFilter = null) {
  const existingSet = new Set(
    existingMaterials.map((m) => String(m.name || "").trim().toLowerCase()).filter(Boolean)
  );
  return FEED_MATERIAL_CATALOG.filter((spec) => {
    const isMicro = spec.sector !== "MACRO";
    if (isMicroFilter !== null && isMicro !== isMicroFilter) return false;
    return !existingSet.has(spec.name.trim().toLowerCase());
  });
}

export function buildUnifiedBomMaterialList({
  rawMaterials = [],
  boms = [],
  existingBom = null,
  draftLines = [],
  extraMaterials = []
} = {}) {
  const byLower = new Map();

  // 1. Live inventory materials + newly created inline materials
  const liveAndExtra = [...(rawMaterials || []), ...(extraMaterials || [])];
  for (const m of liveAndExtra) {
    const cleanName = String(m?.name || "").trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    const prev = byLower.get(key);
    const sector = inferMaterialSector(m);
    const cat = RAW_CATEGORIES.includes(m.category) ? m.category : RAW_CATEGORIES[0];
    const stockKg = Math.max(0, Number(m.currentStockKg ?? prev?.currentStockKg ?? 0));
    const ingredientKind = classifyIngredientKind({ ...m, category: cat, sector });
    byLower.set(key, {
      id: m.id || prev?.id || "",
      name: cleanName,
      category: cat,
      sector,
      ingredientKind,
      movementTag: inferMovementTag(m),
      defaultInclusionPct: Math.max(0.1, Number(m.usageSharePct || prev?.defaultInclusionPct || 5)),
      currentStockKg: stockKg,
      inInventory: Boolean(m.id || m.inInventory !== false),
      fromProduction: isMaterialFromProduction(m),
      sourceLabel: `In Stock: ${formatKg(stockKg)} kg${isMaterialFromProduction(m) ? " • From Production" : ""}`,
      supplierName: String(m.supplierName || prev?.supplierName || "").trim(),
      reorderThresholdKg: Math.max(0, Number(m.reorderThresholdKg ?? prev?.reorderThresholdKg ?? 200)),
      leadTimeDays: Math.max(1, Number(m.leadTimeDays ?? prev?.leadTimeDays ?? 4)),
      safetyDays: Math.max(0, Number(m.safetyDays ?? prev?.safetyDays ?? 2)),
      alertsEnabled: m.alertsEnabled !== false
    });
  }

  // 2. Saved Premix & Basemix BOM outputs not yet in inventory (so they're immediately selectable)
  for (const bom of boms || []) {
    const bType = inferBomType(bom);
    if (bType !== "PREMIX" && bType !== "BASEMIX") continue;
    const cleanName = String(bom?.productName || "").trim();
    const key = cleanName.toLowerCase();
    if (!cleanName || byLower.has(key)) continue;
    const sector = bType === "BASEMIX" ? MATERIAL_SECTORS.BASEMIX : MATERIAL_SECTORS.PREMIX;
    const defaultSupplier = bType === "BASEMIX" ? "Basemix Materials" : "Premix Materials";
    byLower.set(key, {
      id: "",
      name: cleanName,
      category: "Premix & Additives",
      sector,
      ingredientKind: bType,
      movementTag: bType,
      defaultInclusionPct: bType === "BASEMIX" ? 10 : 1,
      currentStockKg: 0,
      inInventory: false,
      fromBomOutput: true,
      sourceLabel: `Saved ${bType === "BASEMIX" ? "Basemix" : "Premix"} BOM (0 kg in stock)`,
      supplierName: defaultSupplier,
      reorderThresholdKg: bType === "BASEMIX" ? 200 : 50,
      leadTimeDays: 2,
      safetyDays: 1,
      alertsEnabled: true
    });
  }

  // 3. Remaining standard catalog items not yet in inventory
  for (const spec of FEED_MATERIAL_CATALOG) {
    const cleanName = String(spec.name || "").trim();
    const key = cleanName.toLowerCase();
    if (!cleanName || byLower.has(key)) continue;
    const cat = RAW_CATEGORIES.includes(spec.category) ? spec.category : RAW_CATEGORIES[0];
    const sector = inferMaterialSector({
      name: cleanName,
      category: cat,
      supplierName: spec.defaultSupplier
    });
    byLower.set(key, {
      id: "",
      name: cleanName,
      category: cat,
      sector,
      ingredientKind: classifyIngredientKind({ name: cleanName, category: cat, sector }),
      movementTag: spec.movementTag || inferMovementTag({ name: cleanName, category: cat }),
      defaultInclusionPct: Math.max(0.1, Number(spec.defaultInclusionPct || 1)),
      currentStockKg: Math.max(0, Number(spec.defaultStockKg || 0)),
      inInventory: false,
      sourceLabel: `Catalog Default: ${formatKg(Number(spec.defaultStockKg || 0))} kg`,
      supplierName: spec.defaultSupplier || "",
      reorderThresholdKg: Number(spec.defaultReorderKg || 100),
      leadTimeDays: Number(spec.defaultLeadDays || 4),
      safetyDays: 2,
      alertsEnabled: spec.sector !== "MICRO_NON_MOVING"
    });
  }

  // 4. Previously added/edited custom materials referenced across all saved BOMs or active draft lines
  const historicalLines = [
    ...((boms || []).flatMap((bom) => bom?.lines || [])),
    ...((existingBom?.lines || [])),
    ...(draftLines || [])
  ];
  for (const line of historicalLines) {
    const cleanName = String(line?.materialName || "").trim();
    const key = cleanName.toLowerCase();
    if (!cleanName || byLower.has(key)) continue;
    const cat = RAW_CATEGORIES.includes(line?.category) ? line.category : RAW_CATEGORIES[0];
    const matProxy = {
      name: cleanName,
      category: cat,
      supplierName: line.notes || ""
    };
    const sector = inferMaterialSector(matProxy);
    byLower.set(key, {
      id: String(line?.materialId || ""),
      name: cleanName,
      category: cat,
      sector,
      ingredientKind: classifyIngredientKind({ ...matProxy, sector }),
      movementTag: inferMovementTag(matProxy),
      defaultInclusionPct: Math.max(0.1, Number(line?.inclusionPct || 1)),
      currentStockKg: 0,
      inInventory: false,
      sourceLabel: "Previous BOM Material",
      supplierName: String(line?.notes || "").trim(),
      reorderThresholdKg: 100,
      leadTimeDays: 4,
      safetyDays: 2,
      alertsEnabled: true
    });
  }

  const sectorOrder = (sec) => (sec?.isBasemix ? 3 : sec?.isPremix ? 2 : sec?.isMicro ? 1 : 0);
  return Array.from(byLower.values()).sort((a, b) => {
    if (a.inInventory !== b.inInventory) return a.inInventory ? -1 : 1;
    const rankDiff = sectorOrder(a.sector) - sectorOrder(b.sector);
    if (rankDiff !== 0) return rankDiff;
    return a.name.localeCompare(b.name);
  });
}

export function findMatchingBomForProduct(
  boms = [],
  productName = "",
  section = "",
  preferredType = "FINISHED_GOODS",
  allowTypeFallback = false
) {
  const target = String(productName || "").trim().toLowerCase();
  if (!target) return null;
  const secTarget = String(section || "").trim().toLowerCase();
  const byName = (boms || []).filter(
    (bom) => String(bom?.productName || "").trim().toLowerCase() === target
  );
  if (!byName.length) return null;
  const exactType = preferredType
    ? byName.filter((bom) => inferBomType(bom) === preferredType)
    : byName;
  const candidates = exactType.length
    ? exactType
    : allowTypeFallback
      ? byName
      : [];
  if (!candidates.length) return null;
  if (secTarget) {
    const exactSec = candidates.find(
      (bom) => String(bom?.section || "").trim().toLowerCase() === secTarget
    );
    if (exactSec) return exactSec;
  }
  return candidates[0];
}

export function computeBomStockPlan({
  bom,
  batchWeightKg,
  rawMaterials = [],
  addOutputToStock = undefined,
  yieldLossPctOverride = undefined
} = {}) {
  const bomType = inferBomType(bom);
  const bomMeta = getBomTypeMeta(bomType);
  const safeBatchKg = Math.max(0.1, Number(batchWeightKg || bom?.batchBaseKg || 1000));
  const safeYieldLoss = Math.min(
    50,
    Math.max(0, Number(yieldLossPctOverride !== undefined ? yieldLossPctOverride : bom?.yieldLossPct ?? 1.5))
  );
  const matById = new Map((rawMaterials || []).filter((m) => m?.id).map((m) => [m.id, m]));
  const matByName = new Map(
    (rawMaterials || []).map((m) => [String(m?.name || "").trim().toLowerCase(), m])
  );

  const deductions = (bom?.lines || []).map((line) => {
    const name = String(line?.materialName || "").trim();
    const key = name.toLowerCase();
    const mat = (line?.materialId && matById.get(line.materialId)) || matByName.get(key) || null;
    const pct = Math.max(0, Number(line?.inclusionPct || 0));
    const requiredKg = Number(((safeBatchKg * pct) / 100).toFixed(2));
    const beforeKg = mat ? Number(mat.currentStockKg || 0) : 0;
    const afterKg = mat ? Number(Math.max(0, beforeKg - requiredKg).toFixed(2)) : 0;
    const shortageKg = Number(Math.max(0, requiredKg - beforeKg).toFixed(2));
    const kind = classifyIngredientKind(
      mat || { name, category: line?.category, supplierName: line?.notes }
    );
    return {
      material: mat,
      materialId: mat?.id || line?.materialId || "",
      materialName: mat?.name || name,
      category: mat?.category || line?.category || RAW_CATEGORIES[0],
      kind,
      inclusionPct: pct,
      requiredKg,
      beforeKg,
      afterKg,
      shortageKg,
      missingInInventory: !mat
    };
  });

  const shortages = deductions.filter((d) => d.missingInInventory || d.shortageKg > 0.005);
  const totalRequiredKg = Number(deductions.reduce((s, d) => s + d.requiredKg, 0).toFixed(2));

  const isIntermediate = bomType === "PREMIX" || bomType === "BASEMIX";
  const shouldAddOutput = addOutputToStock !== undefined ? Boolean(addOutputToStock) : isIntermediate;
  const outputName = String(bom?.productName || "").trim();
  const outputMat = isIntermediate ? matByName.get(outputName.toLowerCase()) || null : null;
  const netOutputKg = Number(Math.max(0, safeBatchKg * (1 - safeYieldLoss / 100)).toFixed(2));
  const outBeforeKg = outputMat ? Number(outputMat.currentStockKg || 0) : 0;
  const outAfterKg = shouldAddOutput && isIntermediate
    ? Number((outBeforeKg + netOutputKg).toFixed(2))
    : outBeforeKg;

  return {
    bomType,
    bomMeta,
    batchWeightKg: safeBatchKg,
    yieldLossPct: safeYieldLoss,
    deductions,
    shortages,
    totalRequiredKg,
    hasMissingOrShort: shortages.length > 0,
    canProduce: shortages.length === 0,
    outOfStockStatus: shortages.length > 0 ? "No stocks available" : "Ready",
    matchedCount: deductions.filter((d) => Boolean(d.material?.id)).length,
    output: isIntermediate
      ? {
          material: outputMat,
          materialId: outputMat?.id || "",
          materialName: outputMat?.name || outputName,
          sector: bomType === "BASEMIX" ? MATERIAL_SECTORS.BASEMIX : MATERIAL_SECTORS.PREMIX,
          supplierName: markSupplierAsFromProduction(outputMat?.supplierName || bomMeta.supplierDefault, bomType),
          category: "Premix & Additives",
          grossKg: safeBatchKg,
          yieldLossPct: safeYieldLoss,
          netOutputKg,
          beforeKg: outBeforeKg,
          afterKg: outAfterKg,
          shouldAdd: shouldAddOutput,
          shouldCreate: shouldAddOutput && !outputMat
        }
      : null
  };
}

export function computeBomDeltaPlan({
  bom,
  oldWeightKg = 0,
  newWeightKg = 0,
  rawMaterials = []
} = {}) {
  const safeOldKg = Math.max(0, Number(oldWeightKg || 0));
  const safeNewKg = Math.max(0, Number(newWeightKg || 0));
  const deltaKg = Number((safeNewKg - safeOldKg).toFixed(2));
  const hasChange = Math.abs(deltaKg) > 0.005;

  const matById = new Map((rawMaterials || []).filter((m) => m?.id).map((m) => [m.id, m]));
  const matByName = new Map(
    (rawMaterials || []).map((m) => [String(m?.name || "").trim().toLowerCase(), m])
  );

  const adjustments = !hasChange
    ? []
    : (bom?.lines || []).map((line) => {
        const name = String(line?.materialName || "").trim();
        const key = name.toLowerCase();
        const mat = (line?.materialId && matById.get(line.materialId)) || matByName.get(key) || null;
        const pct = Math.max(0, Number(line?.inclusionPct || 0));
        // Positive deltaChangeKg means DEDUCT more from raw stock; negative means ADD BACK to raw stock
        const deductDeltaKg = Number(((deltaKg * pct) / 100).toFixed(2));
        const beforeKg = mat ? Number(mat.currentStockKg || 0) : 0;
        const afterKg = mat ? Number(Math.max(0, beforeKg - deductDeltaKg).toFixed(2)) : 0;
        const shortageKg = deductDeltaKg > 0 ? Number(Math.max(0, deductDeltaKg - beforeKg).toFixed(2)) : 0;
        const kind = classifyIngredientKind(
          mat || { name, category: line?.category, supplierName: line?.notes }
        );
        return {
          material: mat,
          materialId: mat?.id || line?.materialId || "",
          materialName: mat?.name || name,
          category: mat?.category || line?.category || RAW_CATEGORIES[0],
          kind,
          inclusionPct: pct,
          deductDeltaKg,
          beforeKg,
          afterKg,
          shortageKg,
          missingInInventory: !mat && deductDeltaKg > 0
        };
      });

  const shortages = adjustments.filter((a) => a.missingInInventory || a.shortageKg > 0.005);
  return {
    bomType: inferBomType(bom),
    oldWeightKg: safeOldKg,
    newWeightKg: safeNewKg,
    deltaKg,
    hasChange,
    direction: !hasChange ? "none" : deltaKg > 0 ? "deduct" : "return",
    adjustments,
    shortages,
    hasMissingOrShort: shortages.length > 0,
    canApply: shortages.length === 0,
    outOfStockStatus: shortages.length > 0 ? "No stocks available" : "Ready",
    matchedCount: adjustments.filter((a) => Boolean(a.material?.id)).length,
    totalDeltaRequiredKg: Number(adjustments.reduce((s, a) => s + a.deductDeltaKg, 0).toFixed(2))
  };
}

export function buildBatchDeleteMaterialPlan({
  bom,
  batchWeightKg = 0,
  rawMaterials = []
} = {}) {
  const plan = computeBomDeltaPlan({
    bom,
    oldWeightKg: Math.max(0, Number(batchWeightKg || 0)),
    newWeightKg: 0,
    rawMaterials
  });
  return {
    ...plan,
    direction: plan.hasChange ? "return" : "none",
    items: plan.adjustments.map((a) => ({
      material: a.material,
      materialId: a.materialId,
      materialName: a.materialName,
      category: a.category,
      kind: a.kind,
      inclusionPct: a.inclusionPct,
      direction: "return",
      qtyKg: Number(Math.abs(a.deductDeltaKg).toFixed(2)),
      deductDeltaKg: a.deductDeltaKg,
      beforeKg: a.beforeKg,
      afterKg: a.afterKg
    }))
  };
}

export function normalizeCustomMaterialAdjustments(items = [], rawMaterials = []) {
  const matById = new Map((rawMaterials || []).filter((m) => m?.id).map((m) => [m.id, m]));
  const matByName = new Map(
    (rawMaterials || []).map((m) => [String(m?.name || "").trim().toLowerCase(), m])
  );

  const aggregated = new Map();
  for (const rawItem of Array.isArray(items) ? items : []) {
    const itemId = String(rawItem?.materialId || "").trim();
    const itemName = String(rawItem?.materialName || "").trim();
    const mat = (itemId && matById.get(itemId)) || (itemName && matByName.get(itemName.toLowerCase())) || null;

    let deductDeltaKg = 0;
    if (rawItem?.direction === "deduct" || rawItem?.direction === "return") {
      const qty = Math.max(0, Number(rawItem?.qtyKg || 0));
      deductDeltaKg = rawItem.direction === "return" ? -qty : qty;
    } else {
      deductDeltaKg = Number(rawItem?.deductDeltaKg || 0);
    }
    deductDeltaKg = Number(deductDeltaKg.toFixed(2));
    if (Math.abs(deductDeltaKg) <= 0.005) continue;

    const resolvedName = String(mat?.name || itemName || "Unknown material").trim();
    const aggKey = mat?.id ? `id:${mat.id}` : `name:${resolvedName.toLowerCase()}`;
    const prev = aggregated.get(aggKey);
    if (prev) {
      prev.deductDeltaKg = Number((prev.deductDeltaKg + deductDeltaKg).toFixed(2));
    } else {
      aggregated.set(aggKey, {
        material: mat,
        materialId: mat?.id || itemId || "",
        materialName: resolvedName,
        category: mat?.category || rawItem?.category || RAW_CATEGORIES[0],
        kind: classifyIngredientKind(mat || { name: resolvedName, category: rawItem?.category }),
        deductDeltaKg
      });
    }
  }

  const adjustments = [];
  let deductedCount = 0;
  let returnedCount = 0;
  let totalDeltaDeductedKg = 0;
  let totalDeltaReturnedKg = 0;

  for (const entry of aggregated.values()) {
    if (Math.abs(entry.deductDeltaKg) <= 0.005) continue;
    const beforeKg = entry.material ? Number(entry.material.currentStockKg || 0) : 0;
    const missingInInventory = !entry.material && entry.deductDeltaKg > 0;
    const shortageKg =
      entry.deductDeltaKg > 0 && entry.material
        ? Number(Math.max(0, entry.deductDeltaKg - beforeKg).toFixed(2))
        : 0;
    const afterKg = entry.material
      ? Number(Math.max(0, beforeKg - entry.deductDeltaKg).toFixed(2))
      : 0;

    if (entry.deductDeltaKg > 0) {
      deductedCount += 1;
      totalDeltaDeductedKg += entry.deductDeltaKg;
    } else {
      returnedCount += 1;
      totalDeltaReturnedKg += Math.abs(entry.deductDeltaKg);
    }

    adjustments.push({
      ...entry,
      direction: entry.deductDeltaKg > 0 ? "deduct" : "return",
      qtyKg: Number(Math.abs(entry.deductDeltaKg).toFixed(2)),
      beforeKg,
      afterKg,
      shortageKg,
      missingInInventory,
      requiredKg: entry.deductDeltaKg > 0 ? entry.deductDeltaKg : 0
    });
  }

  const shortages = adjustments.filter((a) => a.missingInInventory || a.shortageKg > 0.005);
  return {
    adjustments,
    shortages,
    hasChange: adjustments.length > 0,
    hasMissingOrShort: shortages.length > 0,
    canApply: shortages.length === 0,
    outOfStockStatus: shortages.length > 0 ? "No stocks available" : "Ready",
    matchedCount: adjustments.filter((a) => Boolean(a.material?.id)).length,
    deductedCount,
    returnedCount,
    totalDeltaDeductedKg: Number(totalDeltaDeductedKg.toFixed(2)),
    totalDeltaReturnedKg: Number(totalDeltaReturnedKg.toFixed(2))
  };
}

export function filterUnifiedBomMaterials(unifiedMaterials = [], query = "") {
  const list = Array.isArray(unifiedMaterials) ? unifiedMaterials : [];
  const q = String(query || "").trim().toLowerCase();
  if (!q) return list;
  const terms = q.split(/\s+/).filter(Boolean);
  return list.filter((m) => {
    const haystack = [
      m?.name,
      m?.category,
      m?.movementTag,
      m?.sourceLabel,
      m?.supplierName
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export const WORKSPACE_ROLES = {
  Admin: {
    label: "Admin",
    canWriteOperations: true,
    canManageTeam: true,
    canResetWorkspace: true,
    canDeleteSkus: true,
    canEditSettings: true,
    summary: "Full operational control, SKU management, resets, backups, and team role management."
  },
  Operator: {
    label: "Operator",
    canWriteOperations: true,
    canManageTeam: false,
    canResetWorkspace: false,
    canDeleteSkus: false,
    canEditSettings: false,
    summary: "Create and update orders, dispatches, schedules, batches, reprocess items, and stock."
  },
  Viewer: {
    label: "Viewer",
    canWriteOperations: false,
    canManageTeam: false,
    canResetWorkspace: false,
    canDeleteSkus: false,
    canEditSettings: false,
    summary: "Read-only access to dashboards, inventory levels, reports, and activity history."
  }
};

export const WORKSPACE_ROLE_OPTIONS = ["Viewer", "Operator", "Admin"];

export function resolveRole(raw) {
  const clean = String(raw || "").trim().toLowerCase();
  if (clean === "admin") return WORKSPACE_ROLES.Admin;
  if (clean === "operator") return WORKSPACE_ROLES.Operator;
  return WORKSPACE_ROLES.Viewer;
}

export function todayIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidIsoDateStr(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || "").trim());
}

export function addDaysIsoDate(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return todayIsoDate();
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function makeDocId(prefix) {
  const cleanPrefix = String(prefix || "doc").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 12) || "doc";
  const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
    : Math.random().toString(36).slice(2, 14).padEnd(12, "0");
  return `${cleanPrefix}_${rand}`;
}

export async function buildInviteDocId(workspaceOwnerId, memberEmail) {
  const normalizedEmail = String(memberEmail || "").trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalizedEmail);
  const hashBuffer = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const digest = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
  const cleanOwner = String(workspaceOwnerId || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 48);
  return `inv_${cleanOwner}_${digest}`;
}

export const PLANT_CODE_TAGS = {
  ALL: "ALL",
  "SAN ROQUE": "SRQ",
  PANDACAQUI: "PDQ",
  "LA UNION QUAIL FEEDS": "LUQ",
  SELECTA: "SEL"
};

export function buildPlantCodeTag(plantSection = "ALL") {
  const raw = sanitizePlantName(plantSection).toUpperCase();
  if (!raw || raw === "ALL") return "ALL";
  if (PLANT_CODE_TAGS[raw]) return PLANT_CODE_TAGS[raw];
  const words = raw.split(/[^A-Z0-9]+/).filter(Boolean);
  if (words.length >= 2) {
    return words.map((w) => w[0]).join("").slice(0, 4).padEnd(3, words[0][1] || "X");
  }
  return raw.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "PLT";
}

export function normalizePlantSectionTarget(plantSection = "ALL", plantSections = PLANT_SECTIONS) {
  const list = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const raw = sanitizePlantName(plantSection).toUpperCase();
  if (!raw || raw === "ALL") return "ALL";
  const matched = list.find((sec) => sec.toUpperCase() === raw);
  return matched || "ALL";
}

export function formatPlantWorkspaceName(plantSection = "ALL", plantSections = PLANT_SECTIONS) {
  const normalized = normalizePlantSectionTarget(plantSection, plantSections);
  return normalized === "ALL" ? "Bulacan Plant" : `Bulacan Plant • ${normalized}`;
}

export function extractPlantFromWorkspaceName(workspaceName = "", plantSections = PLANT_SECTIONS) {
  const list = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const upper = String(workspaceName || "").toUpperCase();
  const matched = list.find((sec) => upper.includes(sec.toUpperCase()));
  if (matched) return matched;
  const bulletIdx = String(workspaceName || "").indexOf("•");
  if (bulletIdx >= 0) {
    const afterBullet = sanitizePlantName(String(workspaceName || "").slice(bulletIdx + 1));
    if (afterBullet && afterBullet.toUpperCase() !== "ALL") return afterBullet;
  }
  return "ALL";
}

export function buildWorkspaceInviteCode({
  inviteId = "",
  workspaceOwnerId = "",
  plantSection = "ALL",
  plantSections = PLANT_SECTIONS
} = {}) {
  const list = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const normalizedPlant = normalizePlantSectionTarget(plantSection, list);
  const tag = PLANT_CODE_TAGS[normalizedPlant] || buildPlantCodeTag(normalizedPlant);
  const cleanInvite = String(inviteId || "").trim();
  const lastSegment = cleanInvite.includes("_")
    ? cleanInvite.slice(cleanInvite.lastIndexOf("_") + 1)
    : cleanInvite;
  let token = lastSegment.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
  if (token.length < 6) {
    const ownerFallback = String(workspaceOwnerId || "10K")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase();
    token = (token + ownerFallback + "000000").slice(0, 6);
  }
  return `10K-${tag}-${token}`;
}

export function parseInviteQueryParams(searchStr = "", plantSections = null) {
  const params = new URLSearchParams(searchStr || "");
  const rawPlant = sanitizePlantName(params.get("plant") || "");
  const resolvedPlant = plantSections
    ? normalizePlantSectionTarget(rawPlant, plantSections)
    : rawPlant && rawPlant.toUpperCase() !== "ALL"
      ? PLANT_SECTIONS.find((sec) => sec.toUpperCase() === rawPlant.toUpperCase()) || rawPlant
      : "ALL";
  return {
    action: params.get("action") || "",
    inviteId: (params.get("invite") || "").trim(),
    workspaceOwnerId: (params.get("workspace") || "").trim(),
    email: (params.get("email") || "").trim().toLowerCase(),
    role: (params.get("role") || "").trim(),
    plant: resolvedPlant,
    inviteCode: (params.get("code") || "").trim().toUpperCase()
  };
}

export function buildWebInviteLink({
  baseUrl = HOSTED_WEB_URL,
  workspaceOwnerId = "",
  recipientEmail = "",
  role = "Operator",
  inviteId = "",
  plantSection = "ALL",
  inviteCode = "",
  plantSections = PLANT_SECTIONS
}) {
  const cleanBase = String(baseUrl || HOSTED_WEB_URL).replace(/\/+$/, "");
  const params = new URLSearchParams();
  params.set("action", "team_invite");
  if (inviteId) params.set("invite", String(inviteId).trim());
  if (workspaceOwnerId) params.set("workspace", String(workspaceOwnerId).trim());
  if (recipientEmail) params.set("email", String(recipientEmail).trim().toLowerCase());
  params.set("role", resolveRole(role).label);
  const normalizedPlant = normalizePlantSectionTarget(plantSection, plantSections);
  if (normalizedPlant !== "ALL") params.set("plant", normalizedPlant);
  if (String(inviteCode || "").trim()) params.set("code", String(inviteCode).trim().toUpperCase());
  return `${cleanBase}/?${params.toString()}`;
}

export function buildInviteEmailPayload({
  recipientEmail,
  recipientName = "",
  role = "Operator",
  inviterEmail = "",
  workspaceName = "Bulacan Plant",
  workspaceOwnerId = "",
  inviteId = "",
  plantSection = "",
  inviteCode = "",
  customNote = "",
  baseUrl = HOSTED_WEB_URL,
  plantSections = PLANT_SECTIONS
}) {
  const cleanRecipient = String(recipientEmail || "").trim().toLowerCase();
  const greetingName = String(recipientName || "").trim() || cleanRecipient.split("@")[0] || "Team Member";
  const inviter = String(inviterEmail || "").trim() || "a workspace administrator";
  const resolvedRole = resolveRole(role);
  const resolvedPlant = plantSection
    ? normalizePlantSectionTarget(plantSection, plantSections)
    : extractPlantFromWorkspaceName(workspaceName, plantSections);
  const resolvedCode =
    String(inviteCode || "").trim().toUpperCase() ||
    (inviteId ? buildWorkspaceInviteCode({ inviteId, workspaceOwnerId, plantSection: resolvedPlant, plantSections }) : "");
  const inviteLink = buildWebInviteLink({
    baseUrl,
    workspaceOwnerId,
    recipientEmail: cleanRecipient,
    role: resolvedRole.label,
    inviteId,
    plantSection: resolvedPlant,
    inviteCode: resolvedCode,
    plantSections
  });
  const subject = `Invitation to join ${workspaceName} (10K Agri Ops) as ${resolvedRole.label}`;
  const lines = [
    `Hi ${greetingName},`,
    "",
    `${inviter} invited you to collaborate on the ${workspaceName} workspace in 10K Agri Ops.`
  ];
  if (String(customNote || "").trim()) {
    lines.push("", `Note: ${String(customNote).trim()}`);
  }
  lines.push(
    "",
    `Plant Scope: ${resolvedPlant === "ALL" ? "All Plants (Bulacan Plant)" : resolvedPlant}`,
    `Assigned Role: ${resolvedRole.label}`,
    `Permissions: ${resolvedRole.summary}`
  );
  if (resolvedCode) {
    lines.push(`Invitation Code: ${resolvedCode}`);
  }
  lines.push(
    "",
    "Open your invitation link (computer or Android):",
    inviteLink,
    "",
    "How to accept your invite:",
    "1. Open the link above in your browser or 10K Agri Ops app (or paste the Invite Code in Team & Access).",
    `2. Sign in with Google using this exact email: ${cleanRecipient}`,
    '3. Click "Accept & Switch" on the pending invitation banner.'
  );
  return { subject, body: lines.join("\n"), inviteLink, inviteCode: resolvedCode };
}

export async function generatePendingInvitePass({
  ownerId,
  ownerEmail = "",
  inviterEmail = "",
  memberEmail,
  memberDisplayName = "",
  plantSection = "ALL",
  role = "Operator",
  baseUrl = HOSTED_WEB_URL,
  timestampValue = null,
  plantSections = PLANT_SECTIONS
} = {}) {
  const cleanOwnerId = String(ownerId || "").trim();
  const cleanEmail = String(memberEmail || "").trim().toLowerCase();
  if (!cleanOwnerId) throw new Error("Workspace owner ID is required.");
  if (!cleanEmail || cleanEmail.length < 3 || !cleanEmail.includes("@") || !cleanEmail.includes(".")) {
    throw new Error("Enter a valid Google email address.");
  }
  const resolvedPlant = normalizePlantSectionTarget(plantSection, plantSections);
  const workspaceName = formatPlantWorkspaceName(resolvedPlant, plantSections);
  const resolvedRole = resolveRole(role).label;
  const inviteId = await buildInviteDocId(cleanOwnerId, cleanEmail);
  const inviteCode = buildWorkspaceInviteCode({
    inviteId,
    workspaceOwnerId: cleanOwnerId,
    plantSection: resolvedPlant,
    plantSections
  });
  const inviteLink = buildWebInviteLink({
    baseUrl,
    workspaceOwnerId: cleanOwnerId,
    recipientEmail: cleanEmail,
    role: resolvedRole,
    inviteId,
    plantSection: resolvedPlant,
    inviteCode,
    plantSections
  });
  const firestorePayload = buildWorkspaceInvitePayload(
    {
      workspaceOwnerId: cleanOwnerId,
      workspaceName,
      ownerEmail,
      memberEmail: cleanEmail,
      memberDisplayName,
      role: resolvedRole,
      invitedByEmail: inviterEmail || ownerEmail || cleanOwnerId
    },
    timestampValue
  );
  const shareText = [
    `10K Agri Ops • Plant Workspace Invite`,
    `Workspace: ${workspaceName}`,
    `Role: ${resolvedRole}`,
    `Google Email: ${cleanEmail}`,
    `Invite Code: ${inviteCode}`,
    `Invite Link: ${inviteLink}`
  ].join("\n");

  return {
    inviteId,
    workspaceOwnerId: cleanOwnerId,
    workspaceName,
    plantSection: resolvedPlant,
    memberEmail: cleanEmail,
    memberDisplayName: firestorePayload.memberDisplayName,
    role: resolvedRole,
    inviteCode,
    inviteLink,
    shareText,
    firestorePayload
  };
}

export function findMatchingInviteByCodeOrLink(invites = [], rawInput = "", plantSections = PLANT_SECTIONS) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) return null;

  let queryInviteId = "";
  let queryCode = "";
  let queryPlant = "";
  if (trimmed.includes("://") || trimmed.includes("?") || trimmed.includes("invite=") || trimmed.includes("code=")) {
    const searchPart = trimmed.includes("?") ? trimmed.slice(trimmed.indexOf("?")) : `?${trimmed}`;
    const parsed = parseInviteQueryParams(searchPart, null);
    queryInviteId = parsed.inviteId;
    queryCode = parsed.inviteCode;
    queryPlant = parsed.plant;
  } else if (trimmed.startsWith("inv_")) {
    queryInviteId = trimmed;
  } else {
    queryCode = trimmed.toUpperCase().replace(/\s+/g, "");
  }

  for (const inv of invites) {
    if (!inv || !inv.id) continue;
    const invPlant = extractPlantFromWorkspaceName(inv.workspaceName, plantSections);
    const effectiveSections = sanitizePlantSectionsList(
      [...PLANT_SECTIONS, ...(Array.isArray(plantSections) ? plantSections : []), ...(invPlant && invPlant !== "ALL" ? [invPlant] : [])],
      { fallbackToDefaults: true }
    );
    const invCode = buildWorkspaceInviteCode({
      inviteId: inv.id,
      workspaceOwnerId: inv.workspaceOwnerId,
      plantSection: invPlant,
      plantSections: effectiveSections
    });
    const genericCode = buildWorkspaceInviteCode({
      inviteId: inv.id,
      workspaceOwnerId: inv.workspaceOwnerId,
      plantSection: "ALL",
      plantSections: effectiveSections
    });
    const matchesId = Boolean(queryInviteId && inv.id === queryInviteId);
    const matchesCode = Boolean(
      queryCode &&
        (invCode === queryCode ||
          genericCode === queryCode ||
          invCode.endsWith(`-${queryCode}`))
    );
    if (matchesId || matchesCode) {
      return {
        invite: inv,
        plantSection: normalizePlantSectionTarget(queryPlant || invPlant, effectiveSections)
      };
    }
  }
  return null;
}

export function buildGmailWebComposeUrl({ to, subject, body }) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: String(to || "").trim().toLowerCase(),
    su: String(subject || ""),
    body: String(body || "")
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function effectiveDispatchWeightKg(dispatch) {
  if (!dispatch) return 0;
  const total = Number(dispatch.totalWeightKg || 0);
  if (dispatch.returnConfirmed && Number(dispatch.returnedWeightKg || 0) > 0) {
    return Math.max(0, total - Number(dispatch.returnedWeightKg || 0));
  }
  return total;
}

export function resolvedDispatchStatus(dispatch) {
  if (!dispatch) return "Delivered";
  if (dispatch.isHeld || String(dispatch.dispatchStatus || "").toLowerCase() === "held") return "Held";
  if ((dispatch.hasReturn && dispatch.returnConfirmed) || String(dispatch.dispatchStatus || "").toLowerCase() === "returned") {
    return "Returned";
  }
  return "Delivered";
}

export function computeSkuSummaries({
  skus = [],
  batches = [],
  dispatches = [],
  orders = [],
  reprocessItems = [],
  lookbackDays = 14,
  globalSafetyBufferPct = null
}) {
  const safeLookback = Math.max(1, Number(lookbackDays || 14));
  const allDates = [
    ...dispatches.map((d) => d.date).filter(isValidIsoDateStr),
    ...batches.map((b) => b.date).filter(isValidIsoDateStr)
  ].sort();
  const refDateStr = allDates.length ? allDates[allDates.length - 1] : todayIsoDate();
  const lookbackStartStr = addDaysIsoDate(refDateStr, -(safeLookback - 1));

  const skuGroupsByName = new Map();
  for (const sku of skus) {
    const key = String(sku.productName || "").trim().toLowerCase();
    if (!key) continue;
    if (!skuGroupsByName.has(key)) skuGroupsByName.set(key, []);
    skuGroupsByName.get(key).push(sku);
  }

  return skus.map((sku) => {
    const skuKey = String(sku.productName || "").trim().toLowerCase();
    const skuSecLower = String(sku.section || "").trim().toLowerCase();
    const sameNameSkus = skuGroupsByName.get(skuKey) || [sku];
    const isSharedAcrossPlants = sameNameSkus.length > 1;
    const isFirstForProduct = sameNameSkus[0]?.id
      ? sameNameSkus[0].id === sku.id
      : sameNameSkus[0] === sku;
    const matchesSkuPlant = (recordPlant) => {
      if (!isSharedAcrossPlants) return true;
      const recLower = String(recordPlant || "").trim().toLowerCase();
      if (!recLower) return isFirstForProduct;
      if (recLower === skuSecLower) return true;
      const hasExactOwner = sameNameSkus.some(
        (x) => String(x.section || "").trim().toLowerCase() === recLower
      );
      return !hasExactOwner && isFirstForProduct;
    };

    const skuBatches = batches.filter(
      (b) => String(b.productName || "").trim().toLowerCase() === skuKey && matchesSkuPlant(b.section)
    );
    const skuDispatches = dispatches.filter(
      (d) =>
        String(d.productName || "").trim().toLowerCase() === skuKey &&
        matchesSkuPlant(d.sourcePlant || d.section)
    );
    const skuReprocess = reprocessItems.filter(
      (r) => String(r.productName || "").trim().toLowerCase() === skuKey && matchesSkuPlant(r.section)
    );
    const skuOpenOrders = orders.filter(
      (o) =>
        String(o.productName || "").trim().toLowerCase() === skuKey &&
        (o.status === "Open" || o.status === "Partially Dispatched") &&
        matchesSkuPlant(o.section)
    );

    const openingStockKg = Number(sku.openingStockKg || 0);
    const recoveredKg = skuBatches.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0);
    const dispatchedKg = skuDispatches.reduce((sum, d) => sum + effectiveDispatchWeightKg(d), 0);

    const isDamaged = (r) => !r.flaggedToInventory && String(r.status || "").toLowerCase() === "damaged";
    const isPending = (r) => !r.flaggedToInventory && !isDamaged(r);
    const effReprocessedKg = (r) =>
      !r.flaggedToInventory ? 0 : Number(r.reprocessedWeightKg || 0) > 0 ? Number(r.reprocessedWeightKg) : Number(r.returnedWeightKg || 0);
    const effReprocessedBags = (r) =>
      !r.flaggedToInventory ? 0 : Number(r.reprocessedBags || 0) > 0 ? Number(r.reprocessedBags) : Number(r.returnedBags || 0);

    const pendingReprocessKg = skuReprocess.filter(isPending).reduce((s, r) => s + Number(r.returnedWeightKg || 0), 0);
    const pendingReprocessBags = skuReprocess.filter(isPending).reduce((s, r) => s + Number(r.returnedBags || 0), 0);
    const pendingFastActionCount = skuReprocess.filter((r) => isPending(r) && r.fastActionNeeded).length;
    const damagedReprocessKg = skuReprocess.filter(isDamaged).reduce((s, r) => s + Number(r.returnedWeightKg || 0), 0);
    const reprocessedKg = skuReprocess.filter((r) => r.flaggedToInventory).reduce((s, r) => s + effReprocessedKg(r), 0);
    const reprocessedBags = skuReprocess.filter((r) => r.flaggedToInventory).reduce((s, r) => s + effReprocessedBags(r), 0);

    const nonRestoredLinkedQuarantineKg = skuReprocess
      .filter((r) => !r.flaggedToInventory && String(r.sourceDispatchId || "").trim() !== "")
      .reduce((sum, r) => sum + Number(r.returnedWeightKg || 0), 0);
    const flaggedLinkedDeltaKg = skuReprocess
      .filter((r) => r.flaggedToInventory && String(r.sourceDispatchId || "").trim() !== "")
      .reduce((sum, r) => sum + (effReprocessedKg(r) - Number(r.returnedWeightKg || 0)), 0);
    const flaggedManualAddKg = skuReprocess
      .filter((r) => r.flaggedToInventory && String(r.sourceDispatchId || "").trim() === "")
      .reduce((sum, r) => sum + effReprocessedKg(r), 0);

    const availableStockKg =
      openingStockKg +
      recoveredKg -
      dispatchedKg -
      nonRestoredLinkedQuarantineKg +
      flaggedLinkedDeltaKg +
      flaggedManualAddKg;

    const bagWeightKg = Math.max(0.1, Number(sku.standardBagWeightKg || 25));
    const availableBags = availableStockKg / bagWeightKg;
    const recentDispatchedKg = skuDispatches
      .filter((d) => d.date && d.date >= lookbackStartStr && d.date <= refDateStr)
      .reduce((sum, d) => sum + effectiveDispatchWeightKg(d), 0);
    const avgDailyDispatchKg = recentDispatchedKg / safeLookback;
    const daysOfCover = avgDailyDispatchKg > 0 ? Math.max(0, availableStockKg) / avgDailyDispatchKg : Infinity;

    const openOrdersKg = skuOpenOrders.reduce(
      (sum, o) => sum + Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0)),
      0
    );
    const bufferPct = globalSafetyBufferPct !== null && globalSafetyBufferPct !== undefined
      ? Number(globalSafetyBufferPct)
      : Number(sku.safetyBufferPct || 0);
    const demandBasis = Math.max(openOrdersKg, avgDailyDispatchKg * 3);
    const safetyBufferKg = demandBasis * (bufferPct / 100);
    const netProductionNeededKg = Math.max(0, openOrdersKg + safetyBufferKg - availableStockKg);
    const suggestedBags = netProductionNeededKg > 0 ? Math.ceil(netProductionNeededKg / bagWeightKg) : 0;

    const totalExpected = skuBatches.reduce((sum, b) => sum + Number(b.expectedWeightKg || 0), 0);
    const avgRecoveryPct = totalExpected > 0 ? (recoveredKg / totalExpected) * 100 : 100;

    let status = "Healthy";
    if (availableStockKg <= 0 || availableStockKg < openOrdersKg || (avgDailyDispatchKg > 0 && daysOfCover < 3)) {
      status = "Critical";
    } else if (netProductionNeededKg > 0 || (avgDailyDispatchKg > 0 && daysOfCover < 7)) {
      status = "Low Watch";
    }

    let recommendedPriority = null;
    if (status === "Critical") recommendedPriority = "Urgent";
    else if (openOrdersKg > availableStockKg) recommendedPriority = "Order-Driven";
    else if (netProductionNeededKg > 0) recommendedPriority = "Buffer Top-Up";

    return {
      sku,
      openingStockKg,
      recoveredKg,
      dispatchedKg,
      availableStockKg,
      availableBags,
      avgDailyDispatchKg,
      daysOfCover,
      openOrdersKg,
      safetyBufferKg,
      netProductionNeededKg,
      suggestedBags,
      avgRecoveryPct,
      recommendedPriority,
      status,
      pendingReprocessKg,
      pendingReprocessBags,
      pendingFastActionCount,
      reprocessedKg,
      reprocessedBags,
      damagedReprocessKg
    };
  }).sort((a, b) => {
    const rank = (p) => (p === "Urgent" ? 0 : p === "Order-Driven" ? 1 : p === "Buffer Top-Up" ? 2 : 99);
    const rDiff = rank(a.recommendedPriority) - rank(b.recommendedPriority);
    if (rDiff !== 0) return rDiff;
    if (b.netProductionNeededKg !== a.netProductionNeededKg) return b.netProductionNeededKg - a.netProductionNeededKg;
    return String(a.sku.productName || "").localeCompare(String(b.sku.productName || ""));
  });
}

export function groupSkuSummariesByProduct(summaries = []) {
  const byName = new Map();
  for (const s of summaries || []) {
    const name = String(s?.sku?.productName || "").trim();
    const key = name.toLowerCase();
    if (!key) continue;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(s);
  }

  const grouped = [];
  for (const entries of byName.values()) {
    if (entries.length === 1) {
      const single = entries[0];
      grouped.push({
        ...single,
        isAggregated: false,
        plantCount: 1,
        plantNames: [single.sku?.section || ""],
        plantBreakdown: [single],
        skuIds: [single.sku?.id || ""]
      });
      continue;
    }

    const sortedEntries = [...entries].sort((a, b) =>
      String(a.sku?.section || "").localeCompare(String(b.sku?.section || ""))
    );
    const first = sortedEntries[0];
    const sumNum = (getter) => sortedEntries.reduce((sum, item) => sum + Number(getter(item) || 0), 0);

    const openingStockKg = sumNum((x) => x.openingStockKg);
    const recoveredKg = sumNum((x) => x.recoveredKg);
    const dispatchedKg = sumNum((x) => x.dispatchedKg);
    const availableStockKg = sumNum((x) => x.availableStockKg);
    const availableBags = sumNum((x) => x.availableBags);
    const avgDailyDispatchKg = sumNum((x) => x.avgDailyDispatchKg);
    const openOrdersKg = sumNum((x) => x.openOrdersKg);
    const safetyBufferKg = sumNum((x) => x.safetyBufferKg);
    const netProductionNeededKg = sumNum((x) => x.netProductionNeededKg);
    const suggestedBags = Math.round(sumNum((x) => x.suggestedBags));
    const pendingReprocessKg = sumNum((x) => x.pendingReprocessKg);
    const pendingReprocessBags = sumNum((x) => x.pendingReprocessBags);
    const pendingFastActionCount = sumNum((x) => x.pendingFastActionCount);
    const reprocessedKg = sumNum((x) => x.reprocessedKg);
    const reprocessedBags = sumNum((x) => x.reprocessedBags);
    const damagedReprocessKg = sumNum((x) => x.damagedReprocessKg);

    const daysOfCover = avgDailyDispatchKg > 0 ? Math.max(0, availableStockKg) / avgDailyDispatchKg : Infinity;

    const recoveredEntries = sortedEntries.filter((x) => Number(x.recoveredKg || 0) > 0);
    const totalRecWt = recoveredEntries.reduce((sum, x) => sum + Number(x.recoveredKg || 0), 0);
    const avgRecoveryPct =
      totalRecWt > 0
        ? recoveredEntries.reduce((sum, x) => sum + Number(x.avgRecoveryPct || 100) * Number(x.recoveredKg || 0), 0) /
          totalRecWt
        : sortedEntries.reduce((sum, x) => sum + Number(x.avgRecoveryPct || 100), 0) / sortedEntries.length;

    let status = "Healthy";
    if (
      availableStockKg <= 0 ||
      availableStockKg < openOrdersKg ||
      (avgDailyDispatchKg > 0 && daysOfCover < 3) ||
      sortedEntries.some((x) => x.status === "Critical")
    ) {
      status = "Critical";
    } else if (
      netProductionNeededKg > 0 ||
      (avgDailyDispatchKg > 0 && daysOfCover < 7) ||
      sortedEntries.some((x) => x.status === "Low Watch")
    ) {
      status = "Low Watch";
    }

    let recommendedPriority = null;
    if (status === "Critical") recommendedPriority = "Urgent";
    else if (openOrdersKg > availableStockKg) recommendedPriority = "Order-Driven";
    else if (netProductionNeededKg > 0) recommendedPriority = "Buffer Top-Up";

    const uniqueBagWeights = [
      ...new Set(sortedEntries.map((x) => Number(x.sku?.standardBagWeightKg || 25)))
    ];

    grouped.push({
      sku: {
        ...first.sku,
        id: first.sku?.id || "",
        productName: first.sku?.productName || "",
        section: `${sortedEntries.length} Plants`,
        standardBagWeightKg: uniqueBagWeights.length === 1 ? uniqueBagWeights[0] : first.sku?.standardBagWeightKg || 25
      },
      openingStockKg,
      recoveredKg,
      dispatchedKg,
      availableStockKg,
      availableBags,
      avgDailyDispatchKg,
      daysOfCover,
      openOrdersKg,
      safetyBufferKg,
      netProductionNeededKg,
      suggestedBags,
      avgRecoveryPct,
      recommendedPriority,
      status,
      pendingReprocessKg,
      pendingReprocessBags,
      pendingFastActionCount,
      reprocessedKg,
      reprocessedBags,
      damagedReprocessKg,
      isAggregated: true,
      hasMixedBagWeights: uniqueBagWeights.length > 1,
      plantCount: sortedEntries.length,
      plantNames: sortedEntries.map((x) => x.sku?.section || ""),
      plantBreakdown: sortedEntries,
      skuIds: sortedEntries.map((x) => x.sku?.id || "").filter(Boolean)
    });
  }

  return grouped.sort((a, b) => {
    const rank = (p) => (p === "Urgent" ? 0 : p === "Order-Driven" ? 1 : p === "Buffer Top-Up" ? 2 : 99);
    const rDiff = rank(a.recommendedPriority) - rank(b.recommendedPriority);
    if (rDiff !== 0) return rDiff;
    if (b.netProductionNeededKg !== a.netProductionNeededKg) return b.netProductionNeededKg - a.netProductionNeededKg;
    return String(a.sku?.productName || "").localeCompare(String(b.sku?.productName || ""));
  });
}

export function computeKpis({ summaries = [], orders = [], dispatches = [], batches = [], rawMaterials = [], schedules = [] }) {
  const totalStockKg = summaries.reduce((sum, s) => sum + Math.max(0, s.availableStockKg), 0);
  const totalBags = summaries.reduce((sum, s) => sum + Math.max(0, s.availableBags), 0);
  const criticalSkus = summaries.filter((s) => s.status === "Critical").length;
  const openOrders = orders.filter((o) => o.status === "Open" || o.status === "Partially Dispatched");
  const openOrderKg = openOrders.reduce(
    (sum, o) => sum + Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0)),
    0
  );
  const totalDispatchedKg = dispatches.reduce((sum, d) => sum + effectiveDispatchWeightKg(d), 0);
  const totalProducedKg = batches.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0);
  const totalExpectedKg = batches.reduce((sum, b) => sum + Number(b.expectedWeightKg || 0), 0);
  const avgRecoveryPct = totalExpectedKg > 0 ? (totalProducedKg / totalExpectedKg) * 100 : 100;
  const lowRawMaterials = rawMaterials.filter(
    (m) => Number(m.currentStockKg || 0) <= Number(m.reorderThresholdKg || 0)
  ).length;
  const activeSchedules = schedules.filter(
    (s) => s.status === "Scheduled" || s.status === "In Progress"
  ).length;

  return {
    totalStockKg,
    totalBags,
    criticalSkus,
    openOrdersCount: openOrders.length,
    openOrderKg,
    totalDispatchedKg,
    totalProducedKg,
    avgRecoveryPct,
    lowRawMaterials,
    activeSchedules
  };
}

export function computeRawMaterialForecasts({
  materials = [],
  batches = [],
  schedules = [],
  boms = [],
  lookbackDays = 14,
  demandMultiplier = 1.0,
  includeScheduledDemand = false,
  leadTimeOverrideDays = null
}) {
  if (!materials.length) return [];
  const safeLookback = Math.min(90, Math.max(1, Number(lookbackDays || 14)));
  const safeMultiplier = Math.min(3.0, Math.max(0.25, Number(demandMultiplier || 1.0)));
  const todayStr = todayIsoDate();
  const batchDates = batches.map((b) => b.date).filter(isValidIsoDateStr).sort();
  const refEndStr = batchDates.length ? batchDates[batchDates.length - 1] : todayStr;
  const lookbackStartStr = addDaysIsoDate(refEndStr, -(safeLookback - 1));

  const recentBatches = batches.filter((b) => isValidIsoDateStr(b.date) && b.date >= lookbackStartStr && b.date <= refEndStr);
  const effectiveBatches = recentBatches.length ? recentBatches : batches;
  let effectiveSpanDays = safeLookback;
  if (!recentBatches.length && batchDates.length) {
    const startMs = new Date(`${batchDates[0]}T00:00:00Z`).getTime();
    const endMs = new Date(`${batchDates[batchDates.length - 1]}T00:00:00Z`).getTime();
    effectiveSpanDays = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
  }

  const bomByProdLower = new Map();
  for (const bom of boms) {
    const key = String(bom.productName || "").trim().toLowerCase();
    if (!bomByProdLower.has(key) || inferBomType(bom) === "FINISHED_GOODS") {
      bomByProdLower.set(key, bom);
    }
  }
  const activeSchedules = includeScheduledDemand
    ? schedules.filter((s) => s.status === "Scheduled" || s.status === "In Progress")
    : [];

  return materials
    .map((mat) => {
      const fallbackShare = Math.min(1, Math.max(0.0001, Number(mat.usageSharePct || 10) / 100));
      const shareForProduct = (productName) => {
        const bom = bomByProdLower.get(String(productName || "").trim().toLowerCase());
        if (!bom || !Array.isArray(bom.lines) || !bom.lines.length) return fallbackShare;
        const matchedLine = bom.lines.find(
          (line) =>
            (mat.id && line.materialId === mat.id) ||
            String(line.materialName || "").trim().toLowerCase() === String(mat.name || "").trim().toLowerCase()
        );
        return matchedLine ? Math.min(1, Math.max(0, Number(matchedLine.inclusionPct || 0) / 100)) : 0;
      };

      const recentConsumedKg = effectiveBatches.reduce((sum, b) => {
        const feedKg = Math.max(0, Math.max(Number(b.expectedWeightKg || 0), Number(b.actualRecoveredKg || 0)));
        return sum + feedKg * shareForProduct(b.productName);
      }, 0);

      const historicalAvgDailyKg = effectiveSpanDays > 0 ? recentConsumedKg / effectiveSpanDays : 0;
      const scheduledDemandKg = activeSchedules.reduce(
        (sum, s) => sum + Math.max(0, Number(s.expectedWeightKg || 0)) * shareForProduct(s.productName),
        0
      );
      const scheduledDailyAddKg = includeScheduledDemand && scheduledDemandKg > 0 ? scheduledDemandKg / 7 : 0;
      const simulatedAvgDailyKg = historicalAvgDailyKg * safeMultiplier + scheduledDailyAddKg;

      const effectiveLead = Math.min(60, Math.max(1, Number(leadTimeOverrideDays || mat.leadTimeDays || 3)));
      const totalWatchDays = effectiveLead + Math.max(0, Number(mat.safetyDays || 0));
      const currentStock = Number(mat.currentStockKg || 0);
      const reorderThreshold = Number(mat.reorderThresholdKg || 0);
      const netAfterSched = includeScheduledDemand ? Math.max(0, currentStock - scheduledDemandKg) : Math.max(0, currentStock);

      const daysUntilRunOut = simulatedAvgDailyKg > 0.01 ? Math.max(0, currentStock) / simulatedAvgDailyKg : Infinity;
      const reorderTriggerKg = Math.max(reorderThreshold, simulatedAvgDailyKg * totalWatchDays);
      const targetRestockKg = Math.max(reorderThreshold * 2, simulatedAvgDailyKg * (14 + effectiveLead));
      const recommendedRestockKg = Math.max(0, targetRestockKg - currentStock);

      const isOutOrMin = currentStock <= 0 || currentStock <= reorderThreshold;
      const isCritRunway = Number.isFinite(daysUntilRunOut) && daysUntilRunOut <= effectiveLead;
      const isCritSched = includeScheduledDemand && scheduledDemandKg > currentStock;
      const isWatchRunway = Number.isFinite(daysUntilRunOut) && daysUntilRunOut <= totalWatchDays;
      const isWatchBuffer = currentStock <= reorderTriggerKg * 1.15 && simulatedAvgDailyKg > 0.01;

      let status = "Healthy";
      if (isOutOrMin || isCritRunway || isCritSched) status = "Order Now";
      else if (isWatchRunway || isWatchBuffer || netAfterSched <= reorderThreshold) status = "Running Low";

      let projectedRunOutLabel = "No recent usage";
      if (currentStock <= 0) projectedRunOutLabel = "Out of stock";
      else if (Number.isFinite(daysUntilRunOut)) {
        projectedRunOutLabel = daysUntilRunOut > 180 ? "> 180 days" : `${daysUntilRunOut.toFixed(1)}d left`;
      }

      return {
        material: mat,
        sector: inferMaterialSector(mat),
        movementTag: inferMovementTag(mat),
        historicalAvgDailyKg,
        simulatedAvgDailyKg,
        recentConsumedKg,
        scheduledDemandKg,
        daysUntilRunOut,
        projectedRunOutLabel,
        reorderTriggerKg,
        recommendedRestockKg,
        status
      };
    })
    .sort((a, b) => {
      const rank = (s) => (s === "Order Now" ? 0 : s === "Running Low" ? 1 : 2);
      const r = rank(a.status) - rank(b.status);
      if (r !== 0) return r;
      const da = Number.isFinite(a.daysUntilRunOut) ? a.daysUntilRunOut : Number.MAX_VALUE;
      const db = Number.isFinite(b.daysUntilRunOut) ? b.daysUntilRunOut : Number.MAX_VALUE;
      if (da !== db) return da - db;
      return String(a.material.name || "").localeCompare(String(b.material.name || ""));
    });
}

function firestoreTsToDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  if (ts instanceof Date) return Number.isNaN(ts.getTime()) ? null : ts;
  if (typeof ts.seconds === "number") return new Date(ts.seconds * 1000);
  if (typeof ts === "string" || typeof ts === "number") {
    const parsed = new Date(ts);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function timestampToIsoDate(ts, fallbackDate = "") {
  const d = firestoreTsToDate(ts);
  if (!d) return fallbackDate;
  return todayIsoDate(d);
}

function timestampToTimeLabel(ts) {
  const d = firestoreTsToDate(ts);
  if (!d) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function computeDailyLogs({
  skus = [],
  batches = [],
  dispatches = [],
  orders = [],
  savedDailyLogs = [],
  todayIso = todayIsoDate()
}) {
  const dateSet = new Set();
  if (isValidIsoDateStr(todayIso)) dateSet.add(todayIso);
  for (const b of batches) {
    if (isValidIsoDateStr(b.date)) dateSet.add(b.date);
    const c = timestampToIsoDate(b.createdAt);
    const u = timestampToIsoDate(b.updatedAt);
    if (isValidIsoDateStr(c)) dateSet.add(c);
    if (isValidIsoDateStr(u)) dateSet.add(u);
  }
  for (const d of dispatches) {
    if (isValidIsoDateStr(d.date)) dateSet.add(d.date);
    const c = timestampToIsoDate(d.createdAt);
    const u = timestampToIsoDate(d.updatedAt);
    if (isValidIsoDateStr(c)) dateSet.add(c);
    if (isValidIsoDateStr(u)) dateSet.add(u);
  }
  for (const o of orders) {
    if (isValidIsoDateStr(o.orderDate)) dateSet.add(o.orderDate);
    if (isValidIsoDateStr(o.dueDate)) dateSet.add(o.dueDate);
    const c = timestampToIsoDate(o.createdAt);
    const u = timestampToIsoDate(o.updatedAt);
    if (isValidIsoDateStr(c)) dateSet.add(c);
    if (isValidIsoDateStr(u)) dateSet.add(u);
  }
  for (const s of skus) {
    const c = timestampToIsoDate(s.createdAt);
    const u = timestampToIsoDate(s.updatedAt);
    if (isValidIsoDateStr(c)) dateSet.add(c);
    if (isValidIsoDateStr(u)) dateSet.add(u);
  }
  for (const sl of savedDailyLogs) {
    if (isValidIsoDateStr(sl?.date)) dateSet.add(sl.date);
  }

  const sortedDates = Array.from(dateSet).sort().reverse();
  const activeOrders = orders.filter((o) => o.status === "Open" || o.status === "Partially Dispatched");

  return sortedDates.map((day) => {
    const isToday = day === todayIso;
    const dayDispatches = dispatches.filter((d) => d.date === day);
    const dispByOrderOnDay = new Map();
    for (const d of dayDispatches) {
      if (!d.linkedOrderId) continue;
      if (!dispByOrderOnDay.has(d.linkedOrderId)) dispByOrderOnDay.set(d.linkedOrderId, []);
      dispByOrderOnDay.get(d.linkedOrderId).push(d);
    }

    const skuRows = skus
      .map((sku) => {
        const key = String(sku.productName || "").trim().toLowerCase();
        const pBatches = batches.filter((b) => String(b.productName || "").trim().toLowerCase() === key);
        const pDisp = dispatches.filter((d) => String(d.productName || "").trim().toLowerCase() === key);
        const cumRec = pBatches
          .filter((b) => isValidIsoDateStr(b.date) && b.date <= day)
          .reduce((s, b) => s + Number(b.actualRecoveredKg || 0), 0);
        const cumDisp = pDisp
          .filter((d) => isValidIsoDateStr(d.date) && d.date <= day)
          .reduce((s, d) => s + effectiveDispatchWeightKg(d), 0);
        const closingStockKg = Number(sku.openingStockKg || 0) + cumRec - cumDisp;
        const bagWt = Math.max(0.1, Number(sku.standardBagWeightKg || 25));
        const dayBatches = pBatches.filter((b) => b.date === day);
        const dayDisp = pDisp.filter((d) => d.date === day);
        const returnedDayKg = dayDisp
          .filter((d) => d.returnConfirmed && Number(d.returnedWeightKg || 0) > 0)
          .reduce((s, d) => s + Number(d.returnedWeightKg || 0), 0);

        const skuUpd = timestampToIsoDate(sku.updatedAt);
        const batchTouched = pBatches.some(
          (b) => timestampToIsoDate(b.updatedAt) === day || timestampToIsoDate(b.createdAt) === day
        );
        const dispTouched = pDisp.some(
          (d) => timestampToIsoDate(d.updatedAt) === day || timestampToIsoDate(d.createdAt) === day
        );
        const editedOnDay = skuUpd === day || batchTouched || dispTouched;
        const touchDates = [
          skuUpd === day ? firestoreTsToDate(sku.updatedAt) : null,
          ...pBatches.map((b) => (timestampToIsoDate(b.updatedAt) === day ? firestoreTsToDate(b.updatedAt) : null)),
          ...pDisp.map((d) => (timestampToIsoDate(d.updatedAt) === day ? firestoreTsToDate(d.updatedAt) : null))
        ].filter(Boolean);
        touchDates.sort((a, b) => b.getTime() - a.getTime());
        const editedTimeLabel = editedOnDay && touchDates[0] ? timestampToTimeLabel(touchDates[0]) : "";

        return {
          sku,
          closingStockKg,
          closingBags: closingStockKg / bagWt,
          producedDayKg: dayBatches.reduce((s, b) => s + Number(b.actualRecoveredKg || 0), 0),
          producedDayBags: dayBatches.reduce((s, b) => s + Number(b.bagsProduced || 0), 0),
          dispatchedDayKg: dayDisp.reduce((s, d) => s + effectiveDispatchWeightKg(d), 0),
          dispatchedDayBags: dayDisp.reduce((s, d) => s + Number(d.bagsDispatched || 0), 0),
          returnedDayKg,
          openOrdersSnapshotKg: activeOrders
            .filter((o) => String(o.productName || "").trim().toLowerCase() === key && (isToday || o.orderDate <= day))
            .reduce((s, o) => s + Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0)), 0),
          editedOnDay,
          editedTimeLabel
        };
      })
      .sort((a, b) => {
        if (Boolean(b.editedOnDay) !== Boolean(a.editedOnDay)) return b.editedOnDay ? 1 : -1;
        const actB = b.dispatchedDayKg + b.producedDayKg;
        const actA = a.dispatchedDayKg + a.producedDayKg;
        if (actB !== actA) return actB - actA;
        const secCmp = String(a.sku.section || "").localeCompare(String(b.sku.section || ""));
        if (secCmp !== 0) return secCmp;
        return String(a.sku.productName || "").localeCompare(String(b.sku.productName || ""));
      });

    const orderRows = orders
      .map((order) => {
        const placedOnDay = order.orderDate === day;
        const dueOnDay = order.dueDate === day;
        const ordUpd = timestampToIsoDate(order.updatedAt);
        const editedOnDay = ordUpd === day;
        const dayOrdDisps = order.id ? dispByOrderOnDay.get(order.id) || [] : [];
        const dispatchedOnDayKg = dayOrdDisps.reduce((s, d) => s + effectiveDispatchWeightKg(d), 0);
        const dispatchedOnDayBags = dayOrdDisps.reduce((s, d) => s + Number(d.bagsDispatched || 0), 0);
        if (!(placedOnDay || dueOnDay || editedOnDay || dayOrdDisps.length > 0)) return null;
        return {
          order,
          placedOnDay,
          dueOnDay,
          editedOnDay,
          editedTimeLabel: editedOnDay ? timestampToTimeLabel(order.updatedAt) : "",
          dispatchedOnDayKg,
          dispatchedOnDayBags
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        if (Boolean(b.order.priority) !== Boolean(a.order.priority)) return b.order.priority ? 1 : -1;
        if (Boolean(b.editedOnDay) !== Boolean(a.editedOnDay)) return b.editedOnDay ? 1 : -1;
        if (Boolean(b.placedOnDay) !== Boolean(a.placedOnDay)) return b.placedOnDay ? 1 : -1;
        return String(a.order.orderCode || "").localeCompare(String(b.order.orderCode || ""));
      });

    const dayOrders = orderRows.map((r) => r.order);
    return {
      date: day,
      isToday,
      skuRows,
      orderRows,
      dayOrders,
      totalClosingStockKg: skuRows.reduce((s, r) => s + Math.max(0, r.closingStockKg), 0),
      totalClosingBags: skuRows.reduce((s, r) => s + Math.max(0, r.closingBags), 0),
      totalProducedDayKg: skuRows.reduce((s, r) => s + r.producedDayKg, 0),
      totalProducedDayBags: Math.round(skuRows.reduce((s, r) => s + Number(r.producedDayBags || 0), 0)),
      totalDispatchedDayKg: skuRows.reduce((s, r) => s + r.dispatchedDayKg, 0),
      totalDispatchedDayBags: Math.round(skuRows.reduce((s, r) => s + Number(r.dispatchedDayBags || 0), 0)),
      totalReturnedDayKg: skuRows.reduce((s, r) => s + Number(r.returnedDayKg || 0), 0),
      totalOpenOrdersSnapshotKg: skuRows.reduce((s, r) => s + Math.max(0, r.openOrdersSnapshotKg), 0),
      skusEditedCount: skuRows.filter((r) => r.editedOnDay).length,
      ordersEditedCount: orderRows.filter((r) => r.editedOnDay).length,
      ordersPlacedCount: orderRows.filter((r) => r.placedOnDay).length,
      ordersDueCount: orderRows.filter((r) => r.dueOnDay).length,
      linkedDispatchOrdersCount: orderRows.filter((r) => r.dispatchedOnDayKg > 0 || r.dispatchedOnDayBags > 0).length
    };
  });
}

export function computeDailyLogFingerprint(dayLog) {
  if (!dayLog || !dayLog.date) return "";
  const skuSig = (dayLog.skuRows || [])
    .map(
      (r) =>
        `${String(r.sku?.productName || "").slice(0, 18)}:${Math.round(Number(r.closingStockKg || 0))}:${Math.round(Number(r.producedDayKg || 0))}:${Math.round(Number(r.dispatchedDayKg || 0))}`
    )
    .sort()
    .join(",");
  let hash = 2166136261;
  const raw = `${dayLog.date}|${Math.round(Number(dayLog.totalClosingStockKg || 0))}|${Math.round(Number(dayLog.totalProducedDayKg || 0))}|${Math.round(Number(dayLog.totalDispatchedDayKg || 0))}|${Math.round(Number(dayLog.totalOpenOrdersSnapshotKg || 0))}|${(dayLog.orderRows || []).length}|${skuSig}`;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0");
  return `${dayLog.date}_${Math.round(Number(dayLog.totalClosingStockKg || 0))}_${(dayLog.orderRows || []).length}_${hex}`.slice(0, 120);
}

export function buildDailyLogCreatePayload(uid, dayLog, meta = {}, serverTimestampValue) {
  const now = new Date();
  const timeLabel =
    String(meta.savedTimeLabel || "").trim().slice(0, 32) ||
    `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
  const skuRows = (dayLog.skuRows || []).slice(0, 200).map((r) => ({
    productName: String(r.sku?.productName || "").trim().slice(0, 120),
    section: String(r.sku?.section || "").trim().slice(0, 40),
    closingStockKg: Number(Math.max(0, Number(r.closingStockKg || 0)).toFixed(2)),
    closingBags: Number(Math.max(0, Number(r.closingBags || 0)).toFixed(2)),
    producedDayKg: Number(Math.max(0, Number(r.producedDayKg || 0)).toFixed(2)),
    producedDayBags: Math.max(0, Math.round(Number(r.producedDayBags || 0))),
    dispatchedDayKg: Number(Math.max(0, Number(r.dispatchedDayKg || 0)).toFixed(2)),
    dispatchedDayBags: Math.max(0, Math.round(Number(r.dispatchedDayBags || 0))),
    openOrdersSnapshotKg: Number(Math.max(0, Number(r.openOrdersSnapshotKg || 0)).toFixed(2)),
    editedOnDay: Boolean(r.editedOnDay)
  }));
  const orderRows = (dayLog.orderRows || []).slice(0, 200).map((r) => ({
    orderCode: String(r.order?.orderCode || "").trim().slice(0, 40),
    customer: String(r.order?.customer || "").trim().slice(0, 120),
    productName: String(r.order?.productName || "").trim().slice(0, 120),
    totalWeightKg: Number(Math.max(0, Number(r.order?.totalWeightKg || 0)).toFixed(2)),
    dispatchedWeightKg: Number(Math.max(0, Number(r.order?.dispatchedWeightKg || 0)).toFixed(2)),
    dispatchedOnDayKg: Number(Math.max(0, Number(r.dispatchedOnDayKg || 0)).toFixed(2)),
    status: String(r.order?.status || "Open").trim().slice(0, 32)
  }));

  return {
    userId: String(uid || "").trim(),
    date: isValidIsoDateStr(dayLog?.date) ? dayLog.date : todayIsoDate(now),
    totalClosingStockKg: Number(Math.max(0, Number(dayLog?.totalClosingStockKg || 0)).toFixed(2)),
    totalClosingBags: Number(Math.max(0, Number(dayLog?.totalClosingBags || 0)).toFixed(2)),
    totalProducedDayKg: Number(Math.max(0, Number(dayLog?.totalProducedDayKg || 0)).toFixed(2)),
    totalProducedDayBags: Math.max(0, Math.round(Number(dayLog?.totalProducedDayBags || 0))),
    totalDispatchedDayKg: Number(Math.max(0, Number(dayLog?.totalDispatchedDayKg || 0)).toFixed(2)),
    totalDispatchedDayBags: Math.max(0, Math.round(Number(dayLog?.totalDispatchedDayBags || 0))),
    totalOpenOrdersSnapshotKg: Number(Math.max(0, Number(dayLog?.totalOpenOrdersSnapshotKg || 0)).toFixed(2)),
    ordersCount: Math.max(0, Math.round((dayLog?.orderRows || []).length)),
    ordersPlacedCount: Math.max(0, Math.round(Number(dayLog?.ordersPlacedCount || 0))),
    ordersDueCount: Math.max(0, Math.round(Number(dayLog?.ordersDueCount || 0))),
    skusCount: Math.max(0, Math.round((dayLog?.skuRows || []).length)),
    skusEditedCount: Math.max(0, Math.round(Number(dayLog?.skusEditedCount || 0))),
    snapshotHash: String(meta.snapshotHash || computeDailyLogFingerprint(dayLog) || "empty").slice(0, 128),
    saveMode: meta.saveMode === "Manual" ? "Manual" : "Auto",
    savedByEmail: String(meta.savedByEmail || "").trim().toLowerCase().slice(0, 160),
    savedTimeLabel: timeLabel,
    skuRows,
    orderRows,
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildDailyLogUpdatePayload(dayLog, meta = {}, serverTimestampValue) {
  const base = buildDailyLogCreatePayload("unused", dayLog, meta, serverTimestampValue);
  delete base.userId;
  delete base.date;
  delete base.createdAt;
  return base;
}

export function buildPlantReport({
  startDate,
  endDate,
  sectionFilter = "ALL",
  includedSections = REPORT_SECTION_OPTIONS,
  plantSections = PLANT_SECTIONS,
  skus = [],
  batches = [],
  dispatches = [],
  orders = [],
  schedules = [],
  summaries = []
}) {
  const sDate = startDate <= endDate ? startDate : endDate;
  const eDate = startDate <= endDate ? endDate : startDate;
  const inRange = (d) => isValidIsoDateStr(d) && d >= sDate && d <= eDate;
  const secByProd = new Map(skus.map((s) => [String(s.productName || "").trim().toLowerCase(), s.section]));

  const filteredBatches = batches.filter((b) => inRange(b.date) && (sectionFilter === "ALL" || b.section === sectionFilter));
  const filteredDispatches = dispatches.filter((d) => {
    const sec = d.sourcePlant || secByProd.get(String(d.productName || "").trim().toLowerCase());
    return inRange(d.date) && (sectionFilter === "ALL" || sec === sectionFilter);
  });
  const filteredSchedules = schedules.filter((s) => inRange(s.scheduledDate) && (sectionFilter === "ALL" || s.section === sectionFilter));
  const filteredOrders = orders.filter((o) => {
    const sec = secByProd.get(String(o.productName || "").trim().toLowerCase());
    return (inRange(o.orderDate) || inRange(o.dueDate)) && (sectionFilter === "ALL" || sec === sectionFilter);
  });
  const filteredSummaries = summaries.filter((s) => sectionFilter === "ALL" || s.sku.section === sectionFilter);

  const reportSections = orderedSectionsForNames(
    [
      ...sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true }),
      ...skus.map((s) => s?.section),
      ...filteredBatches.map((b) => b?.section),
      ...summaries.map((s) => s?.sku?.section)
    ],
    plantSections
  );
  const sectionSummaries = reportSections.filter((sec) => sectionFilter === "ALL" || sec === sectionFilter).map((sec) => {
    const secLower = sec.toLowerCase();
    const sb = filteredBatches.filter((b) => String(b.section || "").toLowerCase() === secLower);
    const ss = summaries.filter((s) => String(s.sku?.section || "").toLowerCase() === secLower);
    const exp = sb.reduce((sum, b) => sum + Number(b.expectedWeightKg || 0), 0);
    const rec = sb.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0);
    return {
      section: sec,
      batches: sb,
      totalBags: sb.reduce((sum, b) => sum + Number(b.bagsProduced || 0), 0),
      totalExpectedKg: exp,
      totalRecoveredKg: rec,
      recoveryPct: exp > 0 ? (rec / exp) * 100 : 100,
      skuCount: ss.length,
      totalAvailableStockKg: ss.reduce((sum, s) => sum + Math.max(0, s.availableStockKg), 0),
      totalAvailableBags: ss.reduce((sum, s) => sum + Math.max(0, s.availableBags), 0)
    };
  });

  const activeOpenOrders = orders.filter((o) => {
    const sec = secByProd.get(String(o.productName || "").trim().toLowerCase());
    return (o.status === "Open" || o.status === "Partially Dispatched") && (sectionFilter === "ALL" || sec === sectionFilter);
  });

  const totalExpectedKg = filteredBatches.reduce((sum, b) => sum + Number(b.expectedWeightKg || 0), 0);
  const totalRecoveredKg = filteredBatches.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0);
  const activeSchedules = filteredSchedules.filter((s) => s.status === "Scheduled" || s.status === "In Progress");
  const scheduledQueueBags = activeSchedules.reduce((sum, s) => sum + Number(s.targetBags || 0), 0);
  const scheduledCompletedCount = filteredSchedules.filter((s) => s.status === "Completed").length;

  const summaryByProd = new Map(summaries.map((s) => [String(s.sku?.productName || "").trim().toLowerCase(), s]));
  const productRows = skus
    .filter((sku) => sectionFilter === "ALL" || sku.section === sectionFilter)
    .map((sku) => {
      const prodKey = String(sku.productName || "").trim().toLowerCase();
      const pBatches = filteredBatches.filter((b) => String(b.productName || "").trim().toLowerCase() === prodKey);
      const pDispatches = filteredDispatches.filter((d) => String(d.productName || "").trim().toLowerCase() === prodKey);
      const pOrders = orders.filter(
        (o) =>
          String(o.productName || "").trim().toLowerCase() === prodKey &&
          (o.status === "Open" || o.status === "Partially Dispatched")
      );
      const matchedSum = summaryByProd.get(prodKey);
      const bagWt = Math.max(1, Number(sku.standardBagWeightKg || 25));
      return {
        productName: sku.productName,
        section: sku.section,
        producedBags: pBatches.reduce((sum, b) => sum + Number(b.bagsProduced || 0), 0),
        recoveredKg: pBatches.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0),
        varianceKg: pBatches.reduce((sum, b) => sum + Number(b.varianceKg || 0), 0),
        dispatchedKg: pDispatches.reduce((sum, d) => sum + effectiveDispatchWeightKg(d), 0),
        openOrdersKg: pOrders.reduce((sum, o) => sum + Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0)), 0),
        availableStockKg: matchedSum ? matchedSum.availableStockKg : Number(sku.openingStockKg || 0),
        availableBags: matchedSum ? matchedSum.availableBags : Number(sku.openingStockKg || 0) / bagWt
      };
    });

  return {
    startDate: sDate,
    endDate: eDate,
    isDailyReport: sDate === eDate,
    sectionFilter,
    includedSections: includedSections.length ? includedSections : REPORT_SECTION_OPTIONS,
    sectionSummaries,
    productRows,
    filteredBatches,
    filteredDispatches,
    filteredSchedules,
    filteredOrders,
    filteredSummaries,
    activeOpenOrders,
    totalProducedBags: filteredBatches.reduce((sum, b) => sum + Number(b.bagsProduced || 0), 0),
    totalRecoveredKg,
    avgRecoveryPct: totalExpectedKg > 0 ? (totalRecoveredKg / totalExpectedKg) * 100 : 100,
    totalDispatchedKg: filteredDispatches.reduce((sum, d) => sum + effectiveDispatchWeightKg(d), 0),
    totalOpenOrdersKg: activeOpenOrders.reduce((sum, o) => sum + Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0)), 0),
    totalAvailableStockKg: sectionSummaries.reduce((sum, s) => sum + s.totalAvailableStockKg, 0),
    totalAvailableBags: sectionSummaries.reduce((sum, s) => sum + s.totalAvailableBags, 0),
    scheduledActiveCount: activeSchedules.length,
    scheduledQueueBags,
    scheduledCompletedCount,
    deliveredCount: filteredDispatches.filter((d) => resolvedDispatchStatus(d) === "Delivered").length,
    returnedCount: filteredDispatches.filter((d) => resolvedDispatchStatus(d) === "Returned").length,
    heldCount: filteredDispatches.filter((d) => resolvedDispatchStatus(d) === "Held").length
  };
}

export function buildMessengerSummaryText(report) {
  const period = report.isDailyReport ? `Daily (${report.startDate})` : `${report.startDate} to ${report.endDate}`;
  const inc = new Set(report.includedSections);
  const scopeLabel = report.includedSections.length === REPORT_SECTION_OPTIONS.length
    ? "All Sections"
    : report.includedSections.join(", ");
  const lines = [
    "*10K AGRI FEEDS - BULACAN PLANT*",
    `*${report.isDailyReport ? "DAILY" : "PERIOD"} PLANT SUMMARY REPORT*`,
    `Period: ${period} | Plant: ${report.sectionFilter} | Scope: ${scopeLabel}`,
    "=============================="
  ];
  if (inc.has("Inventory")) {
    lines.push(`Available Stock: ${report.totalAvailableStockKg.toFixed(0)} kg (${report.totalAvailableBags.toFixed(1)} bags) across ${report.filteredSummaries.length} SKUs`);
  }
  if (inc.has("Recovery")) {
    lines.push(`Produced: ${report.totalProducedBags} bags | ${report.totalRecoveredKg.toFixed(0)} kg (${report.avgRecoveryPct.toFixed(2)}% recovery)`);
  }
  if (inc.has("Dispatches")) {
    lines.push(`Dispatched: ${report.totalDispatchedKg.toFixed(0)} kg net (${report.filteredDispatches.length} trips: ${report.deliveredCount} Del, ${report.returnedCount} Ret, ${report.heldCount} Held)`);
  }
  if (inc.has("Orders")) {
    lines.push(`Orders in Period: ${report.filteredOrders.length} | Active Open Orders: ${report.activeOpenOrders.length} (${report.totalOpenOrdersKg.toFixed(0)} kg remaining)`);
  }
  if (inc.has("Schedule")) {
    lines.push(`Scheduled Runs in Period: ${report.filteredSchedules.length} (${report.scheduledActiveCount || 0} active / ${report.scheduledQueueBags || 0} bags, ${report.scheduledCompletedCount || 0} completed)`);
  }
  if ((inc.has("Inventory") || inc.has("Recovery")) && report.sectionSummaries?.length) {
    lines.push("", "*By Plant Section:*");
    for (const s of report.sectionSummaries) {
      const parts = [];
      if (inc.has("Inventory")) parts.push(`Avail ${s.totalAvailableBags.toFixed(1)} b (${s.totalAvailableStockKg.toFixed(0)} kg)`);
      if (inc.has("Recovery")) parts.push(`Prod ${s.totalBags} b (${s.recoveryPct.toFixed(1)}%)`);
      lines.push(`• ${s.section}: ${parts.join(" | ")}`);
    }
  }
  if (inc.has("Dispatches") && report.filteredDispatches.length) {
    lines.push("", "*Dispatches:*");
    for (const d of report.filteredDispatches.slice(0, 8)) {
      lines.push(`• ${d.date} | ${d.drReference} | ${d.customer} | ${effectiveDispatchWeightKg(d).toFixed(0)} kg [${resolvedDispatchStatus(d)}]`);
    }
  }
  if (inc.has("Orders") && (report.filteredOrders.length || report.activeOpenOrders.length)) {
    lines.push("", "*Orders:*");
    const list = report.filteredOrders.length ? report.filteredOrders : report.activeOpenOrders;
    for (const o of list.slice(0, 8)) {
      const rem = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
      lines.push(`• ${o.orderCode} | ${o.customer} | ${o.productName} | Rem ${rem.toFixed(0)} kg [${o.status}]`);
    }
  }
  if (inc.has("Schedule") && report.filteredSchedules.length) {
    lines.push("", "*Schedule Runs:*");
    for (const sch of report.filteredSchedules.slice(0, 8)) {
      lines.push(`• ${sch.scheduledDate} | ${sch.section} | ${sch.productName} (${sch.targetBags}b) [${sch.status}]`);
    }
  }
  return lines.join("\n");
}

export function buildDetailedEmailReportText(report) {
  const period = report.isDailyReport ? `Daily (${report.startDate})` : `${report.startDate} to ${report.endDate}`;
  const inc = new Set(report.includedSections);
  const scopeLabel = report.includedSections.length === REPORT_SECTION_OPTIONS.length
    ? "All Sections"
    : report.includedSections.join(", ");
  const lines = [
    "10K AGRI FEEDS - BULACAN PLANT OPERATIONS REPORT",
    `Period: ${period}`,
    `Plant Filter: ${report.sectionFilter} | Included Sections: ${scopeLabel}`,
    "------------------------------------------------------------"
  ];
  if (inc.has("Inventory")) {
    lines.push(`Finished Stock Available: ${report.totalAvailableStockKg.toFixed(0)} kg (${report.totalAvailableBags.toFixed(1)} bags across ${report.filteredSummaries.length} SKUs)`);
  }
  if (inc.has("Recovery")) {
    lines.push(`Production Batches: ${report.filteredBatches.length} runs | ${report.totalProducedBags} bags | ${report.totalRecoveredKg.toFixed(0)} kg (${report.avgRecoveryPct.toFixed(2)}% recovery)`);
  }
  if (inc.has("Dispatches")) {
    lines.push(`Dispatched Deliveries: ${report.filteredDispatches.length} trips | ${report.totalDispatchedKg.toFixed(0)} kg net (${report.deliveredCount} Delivered, ${report.returnedCount} Returned, ${report.heldCount} Held)`);
  }
  if (inc.has("Orders")) {
    lines.push(`Orders in Period: ${report.filteredOrders.length} | Active Open Orders: ${report.activeOpenOrders.length} orders (${report.totalOpenOrdersKg.toFixed(0)} kg remaining)`);
  }
  if (inc.has("Schedule")) {
    lines.push(`Scheduled Runs: ${report.filteredSchedules.length} (${report.scheduledActiveCount || 0} active / ${report.scheduledQueueBags || 0} bags, ${report.scheduledCompletedCount || 0} completed)`);
  }

  if ((inc.has("Inventory") || inc.has("Recovery")) && report.sectionSummaries?.length) {
    lines.push("", "PLANT SECTION BREAKDOWN:");
    for (const s of report.sectionSummaries) {
      const parts = [];
      if (inc.has("Inventory")) parts.push(`Avail ${s.totalAvailableBags.toFixed(1)} b (${s.totalAvailableStockKg.toFixed(0)} kg)`);
      if (inc.has("Recovery")) parts.push(`Produced ${s.totalBags} b (${s.totalRecoveredKg.toFixed(0)} kg, ${s.recoveryPct.toFixed(1)}%)`);
      lines.push(`- ${s.section} (${s.skuCount} SKUs): ${parts.join(" | ")}`);
    }
  }

  if (inc.has("Inventory") && report.filteredSummaries.length) {
    lines.push("", "INVENTORY SKU BALANCE:");
    for (const row of report.filteredSummaries.slice(0, 30)) {
      lines.push(`- [${row.sku.section}] ${row.sku.productName}: Avail ${row.availableBags.toFixed(1)} b (${row.availableStockKg.toFixed(0)} kg) | OpenOrd ${row.openOrdersKg.toFixed(0)} kg | ${row.status}`);
    }
  }

  if (inc.has("Recovery") && report.filteredBatches.length) {
    lines.push("", "PRODUCTION RECOVERY BATCHES:");
    for (const b of report.filteredBatches.slice(0, 25)) {
      lines.push(`- ${b.date} | ${b.section} | ${b.productName} | ${b.bagsProduced} b | Rec ${Number(b.actualRecoveredKg || 0).toFixed(0)} kg (${Number(b.recoveryPct || 100).toFixed(1)}%)`);
    }
  }

  if (inc.has("Dispatches") && report.filteredDispatches.length) {
    lines.push("", "DISPATCHES IN PERIOD:");
    for (const d of report.filteredDispatches.slice(0, 25)) {
      lines.push(`- ${d.date} | ${d.drReference} | ${d.customer} | ${d.productName} | ${d.bagsDispatched} bags (${effectiveDispatchWeightKg(d).toFixed(0)} kg net) | ${resolvedDispatchStatus(d)}`);
    }
  }

  if (inc.has("Schedule") && report.filteredSchedules.length) {
    lines.push("", "SCHEDULED MILLING RUNS:");
    for (const sch of report.filteredSchedules.slice(0, 25)) {
      lines.push(`- ${sch.scheduledDate} | ${sch.section} | ${sch.productName} | ${sch.targetBags} bags (${Number(sch.expectedWeightKg || 0).toFixed(0)} kg) | ${sch.priority} | ${sch.status}`);
    }
  }

  if (inc.has("Orders") && (report.filteredOrders.length || report.activeOpenOrders.length)) {
    if (report.filteredOrders.length) {
      lines.push("", "ORDERS IN PERIOD:");
      for (const o of report.filteredOrders.slice(0, 25)) {
        lines.push(`- ${o.orderCode} | ${o.customer} | ${o.productName} | ${o.orderedBags} b (${Number(o.totalWeightKg || 0).toFixed(0)} kg) | Due ${o.dueDate} | ${o.status}`);
      }
    }
    if (report.activeOpenOrders.length) {
      lines.push("", "ACTIVE OPEN ORDERS:");
      for (const o of report.activeOpenOrders.slice(0, 25)) {
        const rem = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
        lines.push(`- ${o.orderCode} | ${o.customer} | ${o.productName} | ${rem.toFixed(0)} kg left | Due ${o.dueDate} | ${o.status}`);
      }
    }
  }

  lines.push("", "Generated from FeedMill Ops Web Portal.");
  return lines.join("\n");
}

export function buildPlantReportCsv(report) {
  const inc = new Set(report.includedSections);
  const rows = [];
  const pushHeader = (cols) => rows.push(cols);

  pushHeader(["10K AGRI FEEDS - BULACAN PLANT REPORT", report.isDailyReport ? report.startDate : `${report.startDate} to ${report.endDate}`, `Plant: ${report.sectionFilter}`, `Scope: ${report.includedSections.join(", ")}`]);
  rows.push([]);

  if (inc.has("Inventory") || inc.has("Recovery")) {
    pushHeader(["PLANT SECTION SUMMARY"]);
    pushHeader(["Plant Section", "SKUs", "Available Bags", "Available Kg", "Produced Bags", "Recovered Kg", "Recovery %"]);
    for (const s of report.sectionSummaries) {
      rows.push([
        s.section,
        s.skuCount,
        s.totalAvailableBags.toFixed(1),
        s.totalAvailableStockKg.toFixed(1),
        s.totalBags,
        s.totalRecoveredKg.toFixed(1),
        s.recoveryPct.toFixed(2)
      ]);
    }
    rows.push([]);
  }

  if (inc.has("Inventory")) {
    pushHeader(["INVENTORY SKU DETAILS"]);
    pushHeader(["Product", "Section", "Available Bags", "Available Kg", "Produced Kg", "Dispatched Kg", "Open Orders Kg", "Need to Mill Kg", "Status"]);
    for (const r of report.filteredSummaries) {
      rows.push([
        r.sku.productName,
        r.sku.section,
        r.availableBags.toFixed(1),
        r.availableStockKg.toFixed(1),
        r.recoveredKg.toFixed(1),
        r.dispatchedKg.toFixed(1),
        r.openOrdersKg.toFixed(1),
        r.netProductionNeededKg.toFixed(1),
        r.status
      ]);
    }
    rows.push([]);
  }

  if (inc.has("Orders")) {
    pushHeader(["CUSTOMER ORDERS IN PERIOD"]);
    pushHeader(["Order Code", "Order Date", "Due Date", "Customer", "Product", "Ordered Bags", "Total Kg", "Dispatched Kg", "Remaining Kg", "Status"]);
    const orderRows = report.filteredOrders.length ? report.filteredOrders : report.activeOpenOrders;
    for (const o of orderRows) {
      const rem = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
      rows.push([
        o.orderCode,
        o.orderDate || "",
        o.dueDate || "",
        o.customer,
        o.productName,
        o.orderedBags,
        Number(o.totalWeightKg || 0).toFixed(1),
        Number(o.dispatchedWeightKg || 0).toFixed(1),
        rem.toFixed(1),
        o.status
      ]);
    }
    rows.push([]);
  }

  if (inc.has("Schedule")) {
    pushHeader(["SCHEDULED PRODUCTION RUNS"]);
    pushHeader(["Scheduled Date", "Section", "Product", "Target Bags", "Expected Kg", "Priority", "Linked Order", "Status", "Remarks"]);
    for (const sch of report.filteredSchedules) {
      rows.push([
        sch.scheduledDate,
        sch.section,
        sch.productName,
        sch.targetBags,
        Number(sch.expectedWeightKg || 0).toFixed(1),
        sch.priority,
        sch.linkedOrderCode || "",
        sch.status,
        sch.lineRemarks || ""
      ]);
    }
    rows.push([]);
  }

  if (inc.has("Dispatches")) {
    pushHeader(["DISPATCHES IN PERIOD"]);
    pushHeader(["Date", "DR Reference", "Customer", "Product", "Source Plant", "Bags", "Net Weight Kg", "Driver", "Truck", "Status"]);
    for (const d of report.filteredDispatches) {
      rows.push([
        d.date,
        d.drReference,
        d.customer,
        d.productName,
        d.sourcePlant || "",
        d.bagsDispatched,
        effectiveDispatchWeightKg(d).toFixed(1),
        d.driverName || "",
        d.truckNumber || "",
        resolvedDispatchStatus(d)
      ]);
    }
    rows.push([]);
  }

  if (inc.has("Recovery")) {
    pushHeader(["PRODUCTION RECOVERY BATCHES"]);
    pushHeader(["Date", "Section", "Product", "Bags", "Expected Kg", "Recovered Kg", "Recovery %", "Remarks"]);
    for (const b of report.filteredBatches) {
      rows.push([
        b.date,
        b.section,
        b.productName,
        b.bagsProduced,
        Number(b.expectedWeightKg || 0).toFixed(1),
        Number(b.actualRecoveredKg || 0).toFixed(1),
        Number(b.recoveryPct || 100).toFixed(2),
        b.remarks || ""
      ]);
    }
    rows.push([]);
  }

  return rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(",")).join("\n");
}

export function buildDailyLogMessengerText(dayLog, sectionFilter = "ALL") {
  if (!dayLog) return "No daily plant log data available.";
  const rows = (dayLog.skuRows || []).filter(
    (r) => sectionFilter === "ALL" || r.sku.section === sectionFilter
  );
  const lines = [
    "*10K AGRI FEEDS - DAILY PLANT LOG*",
    `Date: ${dayLog.date}${dayLog.isToday ? " (Today)" : ""} | Plant: ${sectionFilter}`,
    "==============================",
    `Closing Stock: ${Number(dayLog.totalClosingStockKg || 0).toFixed(0)} kg`,
    `Produced Today: ${Number(dayLog.totalProducedDayKg || 0).toFixed(0)} kg`,
    `Dispatched Today: ${Number(dayLog.totalDispatchedDayKg || 0).toFixed(0)} kg`,
    `Orders on Date: ${(dayLog.dayOrders || []).length}`,
    "",
    "*Active SKU Movements:*"
  ];
  const moved = rows.filter((r) => r.producedDayKg > 0 || r.dispatchedDayKg > 0 || r.openOrdersSnapshotKg > 0);
  const list = moved.length ? moved : rows.slice(0, 10);
  for (const r of list.slice(0, 15)) {
    lines.push(`• ${r.sku.productName}: Stock ${r.closingBags.toFixed(1)} b | Prod ${r.producedDayBags} b | Disp ${r.dispatchedDayBags} b`);
  }
  return lines.join("\n");
}

export function buildDailyLogCsv(dayLog, sectionFilter = "ALL") {
  if (!dayLog) return buildCsvReport(["Notice"], [["No daily plant log data available."]]);
  const rows = (dayLog.skuRows || []).filter(
    (r) => sectionFilter === "ALL" || r.sku?.section === sectionFilter
  );
  const headers = ["Date", "Product", "Plant Section", "Produced Bags", "Produced Kg", "Dispatched Bags", "Dispatched Kg", "Closing Bags", "Closing Stock Kg", "Open Orders Kg"];
  const data = rows.map((r) => [
    dayLog.date,
    r.sku?.productName || "",
    r.sku?.section || "",
    r.producedDayBags || 0,
    Number(r.producedDayKg || 0).toFixed(1),
    r.dispatchedDayBags || 0,
    Number(r.dispatchedDayKg || 0).toFixed(1),
    Number(r.closingBags || 0).toFixed(1),
    Number(r.closingStockKg || 0).toFixed(1),
    Number(r.openOrdersSnapshotKg || 0).toFixed(1)
  ]);
  return buildCsvReport(headers, data);
}

export function buildMailtoUrl({ to = "", subject = "", body = "" }) {
  const cleanTo = String(to || "").trim();
  const params = new URLSearchParams({
    subject: String(subject || ""),
    body: String(body || "")
  });
  return `mailto:${encodeURIComponent(cleanTo)}?${params.toString().replace(/\+/g, "%20")}`;
}

// =========================================================================
// FIRESTORE PAYLOAD BUILDERS (MATCHING firestore.rules 100%)
// =========================================================================

function sanitizeSectionField(value, fallback = PLANT_SECTIONS[0]) {
  const clean = sanitizePlantName(value);
  if (clean && clean.toUpperCase() !== "ALL") return clean;
  const fb = sanitizePlantName(fallback);
  if (fb && fb.toUpperCase() !== "ALL") return fb;
  return PLANT_SECTIONS[0];
}

export function buildSkuCreatePayload(uid, input, serverTimestampValue) {
  return {
    userId: String(uid).trim(),
    productName: String(input.productName || "").trim().slice(0, 120),
    section: sanitizeSectionField(input.section, PLANT_SECTIONS[0]),
    openingStockKg: Math.max(0, Number(input.openingStockKg || 0)),
    standardBagWeightKg: Math.max(0.1, Number(input.standardBagWeightKg || 25)),
    targetRecoveryPct: Math.min(120, Math.max(1, Number(input.targetRecoveryPct || 99.5))),
    safetyBufferPct: Math.min(200, Math.max(0, Number(input.safetyBufferPct || 15))),
    defaultRemarks: String(input.defaultRemarks || "MIXING/CONVEYOR").trim().slice(0, 120),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildSkuUpdatePayload(input, serverTimestampValue) {
  return {
    productName: String(input.productName || "").trim().slice(0, 120),
    section: sanitizeSectionField(input.section, PLANT_SECTIONS[0]),
    openingStockKg: Math.max(0, Number(input.openingStockKg || 0)),
    standardBagWeightKg: Math.max(0.1, Number(input.standardBagWeightKg || 25)),
    targetRecoveryPct: Math.min(120, Math.max(1, Number(input.targetRecoveryPct || 99.5))),
    safetyBufferPct: Math.min(200, Math.max(0, Number(input.safetyBufferPct || 15))),
    defaultRemarks: String(input.defaultRemarks || "").trim().slice(0, 120),
    updatedAt: serverTimestampValue
  };
}

export function buildOrderCreatePayload(uid, input, serverTimestampValue) {
  const bags = Math.max(1, Math.round(Number(input.orderedBags || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const totalWeightKg = Number((bags * bagWeightKg).toFixed(2));
  const dispatchedWeightKg = Math.max(0, Math.min(totalWeightKg, Number(input.dispatchedWeightKg || 0)));
  const validStatuses = ["Open", "Partially Dispatched", "Fulfilled", "Cancelled"];
  return {
    userId: String(uid).trim(),
    orderCode: String(input.orderCode || `ORD-${Date.now().toString().slice(-6)}`).trim().slice(0, 40),
    orderDate: String(input.orderDate || todayIsoDate()),
    dueDate: String(input.dueDate || input.orderDate || todayIsoDate()),
    productName: String(input.productName || "").trim().slice(0, 120),
    orderedBags: bags,
    bagWeightKg,
    totalWeightKg,
    dispatchedWeightKg,
    customer: String(input.customer || "").trim().slice(0, 120),
    status: validStatuses.includes(input.status) ? input.status : "Open",
    priority: Boolean(input.priority),
    rushOrder: Boolean(input.rushOrder),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildMultipleOrdersCreatePayloads(uid, baseInput = {}, items = [], serverTimestampValue) {
  const baseCode = String(baseInput.orderCode || `ORD-${Date.now().toString().slice(-6)}`).trim().slice(0, 40);
  const cleanCustomer = String(baseInput.customer || "").trim().slice(0, 120);
  const cleanItems = (Array.isArray(items) ? items : [])
    .map((item) => ({
      productName: String(item?.productName || "").trim().slice(0, 120),
      orderedBags: Math.round(Number(item?.orderedBags || 0)),
      bagWeightKg: Number(item?.bagWeightKg || 0)
    }))
    .filter((item) => item.productName && item.orderedBags >= 1 && item.bagWeightKg >= 0.1);

  const orders = cleanItems.map((item, idx) => {
    const itemCode =
      cleanItems.length === 1
        ? baseCode
        : (() => {
            const suffix = `-${idx + 1}`;
            return `${baseCode.slice(0, Math.max(1, 40 - suffix.length))}${suffix}`;
          })();
    return buildOrderCreatePayload(
      uid,
      {
        ...baseInput,
        orderCode: itemCode,
        customer: cleanCustomer,
        productName: item.productName,
        orderedBags: item.orderedBags,
        bagWeightKg: item.bagWeightKg
      },
      serverTimestampValue
    );
  });

  const totalBags = orders.reduce((acc, o) => acc + Number(o.orderedBags || 0), 0);
  const grandTotalKg = Number(orders.reduce((acc, o) => acc + Number(o.totalWeightKg || 0), 0).toFixed(2));
  return { baseOrderCode: baseCode, orders, totalBags, grandTotalKg };
}

export function buildOrderUpdatePayload(input, existingDispatchedKg, serverTimestampValue) {
  const bags = Math.max(1, Math.round(Number(input.orderedBags || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const totalWeightKg = Number((bags * bagWeightKg).toFixed(2));
  const dispKg = Number(existingDispatchedKg || 0);
  let status = input.status;
  if (!["Open", "Partially Dispatched", "Fulfilled", "Cancelled"].includes(status)) {
    status = dispKg >= totalWeightKg - 0.01 ? "Fulfilled" : dispKg > 0 ? "Partially Dispatched" : "Open";
  }
  return {
    dueDate: String(input.dueDate || todayIsoDate()),
    orderedBags: bags,
    bagWeightKg,
    totalWeightKg,
    customer: String(input.customer || "").trim().slice(0, 120),
    priority: Boolean(input.priority),
    rushOrder: Boolean(input.rushOrder),
    status,
    updatedAt: serverTimestampValue
  };
}

export function buildRushOrderCode(drReference) {
  const cleanDr = (String(drReference || "DISP").trim() || "DISP").replace(/\s+/g, "-");
  return `RUSH-${cleanDr.slice(0, 35)}`.slice(0, 40);
}

export function buildDispatchCreatePayload(uid, input, serverTimestampValue) {
  const bags = Math.max(1, Math.round(Number(input.bagsDispatched || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const totalWeightKg = Number((bags * bagWeightKg).toFixed(2));
  const rawSourcePlant = sanitizePlantName(input.sourcePlant);
  const sourcePlant = rawSourcePlant && rawSourcePlant.toUpperCase() !== "ALL" ? rawSourcePlant : "";
  const isHeld = Boolean(input.isHeld);
  const returnConfirmed = Boolean(input.returnConfirmed);
  const hasReturn = Boolean(input.hasReturn || returnConfirmed);
  const returnedBags = returnConfirmed ? Math.min(bags, Math.max(1, Math.round(Number(input.returnedBags || 1)))) : 0;
  const returnedWeightKg = returnConfirmed
    ? Math.min(totalWeightKg, Math.max(0, Number(input.returnedWeightKg || returnedBags * bagWeightKg)))
    : 0;
  const dispatchStatus = isHeld ? "Held" : returnConfirmed ? "Returned" : "Delivered";

  return {
    userId: String(uid).trim(),
    date: String(input.date || todayIsoDate()),
    productName: String(input.productName || "").trim().slice(0, 120),
    bagsDispatched: bags,
    bagWeightKg,
    totalWeightKg,
    drReference: String(input.drReference || "").trim().slice(0, 80),
    customer: String(input.customer || "").trim().slice(0, 120),
    linkedOrderId: String(input.linkedOrderId || "").trim().slice(0, 128),
    sourcePlant,
    driverName: String(input.driverName || "").trim().slice(0, 120),
    truckNumber: String(input.truckNumber || "").trim().slice(0, 40),
    helperName: String(input.helperName || "").trim().slice(0, 120),
    remarks: String(input.remarks || "").trim().slice(0, 300),
    dispatchStatus,
    hasReturn,
    returnConfirmed,
    returnedBags,
    returnedWeightKg: Number(returnedWeightKg.toFixed(2)),
    returnReason: returnConfirmed ? (String(input.returnReason || "Quantity Variance").trim().slice(0, 120) || "Other") : "",
    isHeld,
    heldRemarks: isHeld ? (String(input.heldRemarks || "Held at gate").trim().slice(0, 300) || "Held") : "",
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildDispatchUpdatePayload(input, serverTimestampValue) {
  const base = buildDispatchCreatePayload("unused", input, serverTimestampValue);
  delete base.userId;
  delete base.createdAt;
  return base;
}

export function buildBatchCreatePayload(uid, input, serverTimestampValue) {
  const bags = Math.max(1, Math.round(Number(input.bagsProduced || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const expectedWeightKg = Number((bags * bagWeightKg).toFixed(2));
  const actualRecoveredKg = Math.max(0.1, Number(input.actualRecoveredKg || expectedWeightKg));
  const varianceKg = Number(Math.min(5000000, Math.max(-5000000, actualRecoveredKg - expectedWeightKg)).toFixed(2));
  const recoveryPct = expectedWeightKg > 0
    ? Number(Math.min(200, Math.max(0, (actualRecoveredKg / expectedWeightKg) * 100)).toFixed(2))
    : 100;
  return {
    userId: String(uid).trim(),
    date: String(input.date || todayIsoDate()),
    section: sanitizeSectionField(input.section, PLANT_SECTIONS[0]),
    productName: String(input.productName || "").trim().slice(0, 120),
    bagsProduced: bags,
    bagWeightKg,
    expectedWeightKg,
    actualRecoveredKg,
    varianceKg,
    recoveryPct,
    remarks: String(input.remarks || "").trim().slice(0, 120),
    scheduleRunId: String(input.scheduleRunId || "").trim().slice(0, 128),
    linkedOrderIds: Array.isArray(input.linkedOrderIds) ? input.linkedOrderIds.slice(0, 100) : [],
    linkedOrderCodes: Array.isArray(input.linkedOrderCodes) ? input.linkedOrderCodes.slice(0, 100) : [],
    scheduledForCustomers: Array.isArray(input.scheduledForCustomers) ? input.scheduledForCustomers.slice(0, 100) : [],
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildBatchUpdatePayload(input, serverTimestampValue) {
  const base = buildBatchCreatePayload("unused", input, serverTimestampValue);
  delete base.userId;
  delete base.createdAt;
  return base;
}

export function buildScheduleCreatePayload(uid, input, serverTimestampValue) {
  const bags = Math.max(1, Math.round(Number(input.targetBags || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const expectedWeightKg = Number((bags * bagWeightKg).toFixed(2));
  return {
    userId: String(uid).trim(),
    scheduledDate: String(input.scheduledDate || todayIsoDate()),
    section: sanitizeSectionField(input.section, PLANT_SECTIONS[0]),
    productName: String(input.productName || "").trim().slice(0, 120),
    targetBags: bags,
    bagWeightKg,
    expectedWeightKg,
    lineRemarks: String(input.lineRemarks || "MIXING/CONVEYOR").trim().slice(0, 120) || "MIXING/CONVEYOR",
    priority: SCHEDULE_PRIORITIES.includes(input.priority) ? input.priority : "Order-Driven",
    status: SCHEDULE_STATUSES.includes(input.status) ? input.status : "Scheduled",
    linkedOrderId: String(input.linkedOrderId || "").trim().slice(0, 128),
    linkedOrderCode: String(input.linkedOrderCode || "").trim().slice(0, 40),
    linkedOrderIds: Array.isArray(input.linkedOrderIds) ? input.linkedOrderIds.slice(0, 100) : [],
    linkedOrderCodes: Array.isArray(input.linkedOrderCodes) ? input.linkedOrderCodes.slice(0, 100) : [],
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildMultipleSchedulesCreatePayloads(uid, baseInput = {}, items = [], serverTimestampValue) {
  const cleanItems = (Array.isArray(items) ? items : [])
    .map((item) => ({
      section: sanitizeSectionField(item?.section || baseInput.section, PLANT_SECTIONS[0]),
      productName: String(item?.productName || "").trim().slice(0, 120),
      targetBags: Math.round(Number(item?.targetBags || 0)),
      bagWeightKg: Number(item?.bagWeightKg || 0),
      lineRemarks: String(item?.lineRemarks || baseInput.lineRemarks || "MIXING/CONVEYOR").trim().slice(0, 120) || "MIXING/CONVEYOR",
      linkedOrderId: String(item?.linkedOrderId ?? baseInput.linkedOrderId ?? "").trim().slice(0, 128),
      linkedOrderCode: String(item?.linkedOrderCode ?? baseInput.linkedOrderCode ?? "").trim().slice(0, 40),
      linkedOrderIds: Array.isArray(item?.linkedOrderIds)
        ? item.linkedOrderIds
        : Array.isArray(baseInput.linkedOrderIds)
        ? baseInput.linkedOrderIds
        : [],
      linkedOrderCodes: Array.isArray(item?.linkedOrderCodes)
        ? item.linkedOrderCodes
        : Array.isArray(baseInput.linkedOrderCodes)
        ? baseInput.linkedOrderCodes
        : []
    }))
    .filter((item) => item.productName && item.targetBags >= 1 && item.bagWeightKg >= 0.1);

  const schedules = cleanItems.map((item) =>
    buildScheduleCreatePayload(
      uid,
      {
        scheduledDate: baseInput.scheduledDate,
        priority: baseInput.priority,
        status: baseInput.status || "Scheduled",
        ...item
      },
      serverTimestampValue
    )
  );

  const totalBags = schedules.reduce((acc, s) => acc + Number(s.targetBags || 0), 0);
  const totalExpectedWeightKg = Number(
    schedules.reduce((acc, s) => acc + Number(s.expectedWeightKg || 0), 0).toFixed(2)
  );
  return { schedules, totalBags, totalExpectedWeightKg };
}

export function buildScheduleUpdatePayload(input, serverTimestampValue) {
  const bags = Math.max(1, Math.round(Number(input.targetBags || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const expectedWeightKg = Number((bags * bagWeightKg).toFixed(2));
  return {
    scheduledDate: String(input.scheduledDate || todayIsoDate()),
    targetBags: bags,
    bagWeightKg,
    expectedWeightKg,
    lineRemarks: String(input.lineRemarks || "MIXING/CONVEYOR").trim().slice(0, 120) || "MIXING/CONVEYOR",
    priority: SCHEDULE_PRIORITIES.includes(input.priority) ? input.priority : "Order-Driven",
    status: SCHEDULE_STATUSES.includes(input.status) ? input.status : "Scheduled",
    linkedOrderId: String(input.linkedOrderId || "").trim().slice(0, 128),
    linkedOrderCode: String(input.linkedOrderCode || "").trim().slice(0, 40),
    linkedOrderIds: Array.isArray(input.linkedOrderIds) ? input.linkedOrderIds.slice(0, 100) : [],
    linkedOrderCodes: Array.isArray(input.linkedOrderCodes) ? input.linkedOrderCodes.slice(0, 100) : [],
    updatedAt: serverTimestampValue
  };
}

export function buildRawMaterialCreatePayload(uid, input, serverTimestampValue) {
  const rawStock = Number(input.currentStockKg);
  const rawReorder = Number(input.reorderThresholdKg);
  const rawUsage = Number(input.usageSharePct);
  const rawLead = Number(input.leadTimeDays);
  const rawSafety = Number(input.safetyDays);
  return {
    userId: String(uid).trim(),
    name: String(input.name || "").trim().slice(0, 120),
    category: RAW_CATEGORIES.includes(input.category) ? input.category : RAW_CATEGORIES[0],
    currentStockKg: Math.min(50000000, Math.max(0, Number.isFinite(rawStock) ? rawStock : 0)),
    reorderThresholdKg: Math.min(50000000, Math.max(0, Number.isFinite(rawReorder) ? rawReorder : 0)),
    usageSharePct: Math.min(100, Math.max(0.1, Number.isFinite(rawUsage) && rawUsage > 0 ? rawUsage : 10)),
    leadTimeDays: Math.min(60, Math.max(1, Math.round(Number.isFinite(rawLead) && rawLead > 0 ? rawLead : 3))),
    safetyDays: Math.min(30, Math.max(0, Math.round(Number.isFinite(rawSafety) ? rawSafety : 2))),
    supplierName: String(input.supplierName || "").trim().slice(0, 120),
    alertsEnabled: input.alertsEnabled !== false,
    lastRestockedDate: isValidIsoDateStr(input.lastRestockedDate) ? input.lastRestockedDate : todayIsoDate(),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildRawMaterialUpdatePayload(input, serverTimestampValue) {
  const base = buildRawMaterialCreatePayload("unused", input, serverTimestampValue);
  delete base.userId;
  delete base.createdAt;
  return base;
}

export function buildBomCreatePayload(uid, input, serverTimestampValue) {
  const lines = (Array.isArray(input.lines) ? input.lines : [])
    .filter((l) => String(l.materialName || "").trim())
    .slice(0, 200)
    .map((l) => {
      const rawPct = Number(l.inclusionPct);
      return {
        materialId: String(l.materialId || "").trim().slice(0, 128),
        materialName: String(l.materialName || "").trim().slice(0, 120),
        category: RAW_CATEGORIES.includes(l.category) ? l.category : RAW_CATEGORIES[0],
        inclusionPct: Math.min(100, Math.max(0, Number.isFinite(rawPct) ? rawPct : 0)),
        notes: String(l.notes || "").trim().slice(0, 120)
      };
    });
  const rawBatch = Number(input.batchBaseKg);
  const rawYieldStr = String(input.yieldLossPct ?? "").trim();
  const rawYield = rawYieldStr === "" ? 1.5 : Number(rawYieldStr);
  return {
    userId: String(uid).trim(),
    productName: String(input.productName || "").trim().slice(0, 120),
    section: sanitizeSectionField(input.section, PLANT_SECTIONS[0]),
    batchBaseKg: Math.min(100000, Math.max(1, Number.isFinite(rawBatch) && rawBatch > 0 ? rawBatch : 1000)),
    yieldLossPct: Math.min(50, Math.max(0, Number.isFinite(rawYield) ? rawYield : 1.5)),
    lines,
    notes: formatBomNotesWithType(input.bomType || inferBomType(input), input.notes, input.prodMeta !== undefined ? input.prodMeta : null),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildBomUpdatePayload(input, serverTimestampValue) {
  const base = buildBomCreatePayload("unused", input, serverTimestampValue);
  delete base.userId;
  delete base.createdAt;
  return base;
}

export function buildReprocessCreatePayload(uid, input, serverTimestampValue) {
  const returnedBags = Math.max(1, Math.round(Number(input.returnedBags || 1)));
  const bagWeightKg = Math.max(0.1, Number(input.bagWeightKg || 25));
  const returnedWeightKg = Number(Math.max(0.1, Number(input.returnedWeightKg || returnedBags * bagWeightKg)).toFixed(2));
  const flaggedToInventory = Boolean(input.flaggedToInventory);
  const status = flaggedToInventory
    ? "Flagged to Inventory"
    : REPROCESS_STATUSES.includes(input.status)
    ? input.status
    : "Pending Reprocess";
  const isDamaged = status === "Damaged";
  return {
    userId: String(uid).trim(),
    sourceDispatchId: String(input.sourceDispatchId || "").trim().slice(0, 128),
    drReference: String(input.drReference || "").trim().slice(0, 80),
    customer: String(input.customer || "").trim().slice(0, 120),
    productName: String(input.productName || "").trim().slice(0, 120),
    section: sanitizeSectionField(input.section, PLANT_SECTIONS[0]),
    returnedDate: isValidIsoDateStr(input.returnedDate) ? input.returnedDate : todayIsoDate(),
    returnedBags,
    bagWeightKg,
    returnedWeightKg,
    reprocessedBags: Math.max(0, Math.round(Number(input.reprocessedBags || 0))),
    reprocessedWeightKg: Number(Math.max(0, Number(input.reprocessedWeightKg || 0)).toFixed(2)),
    returnReason: (String(input.returnReason || "Quantity Variance").trim() || "Other").slice(0, 120),
    status,
    fastActionNeeded: isDamaged || flaggedToInventory ? false : input.fastActionNeeded !== false,
    flaggedToInventory,
    reprocessedDate: isValidIsoDateStr(input.reprocessedDate) ? input.reprocessedDate : "",
    actionNotes: String(input.actionNotes || "").trim().slice(0, 300),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildReprocessUpdatePayload(input, serverTimestampValue) {
  const base = buildReprocessCreatePayload("unused", input, serverTimestampValue);
  delete base.userId;
  delete base.createdAt;
  return base;
}

export function buildCustomerCreatePayload(uid, input, serverTimestampValue) {
  return {
    userId: String(uid).trim(),
    name: String(input.name || "").trim().slice(0, 120),
    notes: String(input.notes || "").trim().slice(0, 120),
    priority: Boolean(input.priority),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildCustomerUpdatePayload(input, serverTimestampValue) {
  return {
    name: String(input.name || "").trim().slice(0, 120),
    notes: String(input.notes || "").trim().slice(0, 120),
    priority: Boolean(input.priority),
    updatedAt: serverTimestampValue
  };
}

export function buildSettingsCreatePayload(uid, input, serverTimestampValue) {
  const payload = {
    userId: String(uid).trim(),
    seededOctober2026: input.seededOctober2026 !== false,
    lookbackDays: Math.min(90, Math.max(1, Math.round(Number(input.lookbackDays || 14)))),
    defaultSafetyBufferPct: Math.min(100, Math.max(0, Number(input.defaultSafetyBufferPct ?? 15))),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
  if (Array.isArray(input.plantSections)) {
    payload.plantSections = sanitizePlantSectionsList(input.plantSections, { fallbackToDefaults: true });
  }
  return payload;
}

export function buildSettingsUpdatePayload(input, serverTimestampValue) {
  const payload = {
    seededOctober2026: input.seededOctober2026 !== false,
    lookbackDays: Math.min(90, Math.max(1, Math.round(Number(input.lookbackDays || 14)))),
    defaultSafetyBufferPct: Math.min(100, Math.max(0, Number(input.defaultSafetyBufferPct ?? 15))),
    updatedAt: serverTimestampValue
  };
  if (Array.isArray(input.plantSections)) {
    payload.plantSections = sanitizePlantSectionsList(input.plantSections, { fallbackToDefaults: true });
  }
  return payload;
}

export function buildBreadcrumbPayload(uid, input, serverTimestampValue) {
  const validCategories = [
    "Navigation", "Inventory", "Orders", "Dispatch", "Schedule",
    "Recovery", "Reprocess", "Customers", "Reports", "AI Ops", "System"
  ];
  const validSeverities = ["Info", "Success", "Warning", "Error"];
  const now = new Date();
  const timeLabel = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
  return {
    userId: String(uid).trim(),
    actorType: input.actorType === "System" ? "System" : "User",
    category: validCategories.includes(input.category) ? input.category : "System",
    action: (String(input.action || "Web Action").trim() || "Web Action").slice(0, 160),
    details: String(input.details || "").trim().slice(0, 500),
    screenTab: String(input.screenTab || "Web Portal").trim().slice(0, 60),
    entityRef: String(input.entityRef || "").trim().slice(0, 120),
    trailPath: String(input.trailPath || "Web Portal").trim().slice(0, 240),
    severity: validSeverities.includes(input.severity) ? input.severity : "Info",
    dateStr: todayIsoDate(now),
    timeLabel,
    timestampMillis: Date.now(),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildWorkspaceInvitePayload({
  workspaceOwnerId,
  workspaceName = "Bulacan Plant",
  ownerEmail = "",
  memberEmail,
  memberDisplayName = "",
  role = "Operator",
  invitedByEmail
}, serverTimestampValue) {
  const cleanEmail = String(memberEmail || "").trim().toLowerCase().slice(0, 160);
  const displayName = String(memberDisplayName || "").trim() || cleanEmail.split("@")[0] || "Team Member";
  return {
    workspaceOwnerId: String(workspaceOwnerId || "").trim(),
    workspaceName: String(workspaceName || "Bulacan Plant").trim().slice(0, 120),
    ownerEmail: String(ownerEmail || "").trim().toLowerCase().slice(0, 160),
    memberEmail: cleanEmail,
    memberDisplayName: displayName.slice(0, 120),
    role: resolveRole(role).label,
    status: "Pending",
    memberUid: "",
    invitedByEmail: String(invitedByEmail || ownerEmail || workspaceOwnerId || "").trim().slice(0, 160),
    createdAt: serverTimestampValue,
    updatedAt: serverTimestampValue
  };
}

export function buildMemberRoleUpdatePayload(role, serverTimestampValue) {
  return {
    role: resolveRole(role).label,
    updatedAt: serverTimestampValue
  };
}

export function buildInviteRoleUpdatePayload(role, invitedByEmail, serverTimestampValue) {
  const payload = {
    role: resolveRole(role).label,
    updatedAt: serverTimestampValue
  };
  const cleanEmail = String(invitedByEmail || "").trim().toLowerCase().slice(0, 160);
  if (cleanEmail) {
    payload.invitedByEmail = cleanEmail;
  }
  return payload;
}

export function parseBulkBatchRows(rawText, defaultSection = PLANT_SECTIONS[0], plantSections = PLANT_SECTIONS) {
  const list = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const safeDefault = sanitizeSectionField(defaultSection, list[0] || PLANT_SECTIONS[0]);
  const lines = String(rawText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const results = [];
  for (const line of lines) {
    const parts = line.includes("\t") ? line.split("\t") : line.split(",");
    if (parts.length < 3) continue;
    const trimmed = parts.map((p) => p.trim());
    let date = todayIsoDate();
    let idx = 0;
    if (isValidIsoDateStr(trimmed[0])) {
      date = trimmed[0];
      idx = 1;
    }
    const maybeSection = sanitizePlantName(trimmed[idx]);
    let section = safeDefault;
    const matched = list.find((s) => s.toLowerCase() === maybeSection.toLowerCase());
    if (matched) {
      section = matched;
      idx += 1;
    }
    const productName = trimmed[idx] || "";
    const bagsProduced = Number(trimmed[idx + 1] || 0);
    const bagWeightKg = Number(trimmed[idx + 2] || 25) || 25;
    const actualRecoveredKg = Number(trimmed[idx + 3] || bagsProduced * bagWeightKg);
    const remarks = trimmed[idx + 4] || "MIXING/CONVEYOR";
    if (!productName || !Number.isFinite(bagsProduced) || bagsProduced <= 0) continue;
    results.push({ date, section, productName, bagsProduced, bagWeightKg, actualRecoveredKg, remarks });
  }
  return results;
}

export function resolvePlantSectionInput(
  value,
  fallback = PLANT_SECTIONS[0],
  plantSections = PLANT_SECTIONS,
  { allowCustom = false } = {}
) {
  const list = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const safeFallback = sanitizeSectionField(fallback, list[0] || PLANT_SECTIONS[0]);
  const cleanRaw = sanitizePlantName(value);
  const clean = cleanRaw.toUpperCase();
  if (!clean) return safeFallback;
  const exact = list.find((s) => s.toUpperCase() === clean);
  if (exact) return exact;
  if (clean.includes("SAN ROQUE") || clean === "SR") {
    return list.find((s) => s.toUpperCase().includes("SAN ROQUE")) || "SAN ROQUE";
  }
  if (clean.includes("PANDACAQUI") || clean === "PANDA") {
    return list.find((s) => s.toUpperCase().includes("PANDACAQUI")) || "PANDACAQUI";
  }
  if (clean.includes("LA UNION") || clean.includes("QUAIL") || clean === "LU") {
    return list.find((s) => s.toUpperCase().includes("LA UNION") || s.toUpperCase().includes("QUAIL")) || "LA UNION QUAIL FEEDS";
  }
  if (clean.includes("SELECTA") || clean === "SEL") {
    return list.find((s) => s.toUpperCase().includes("SELECTA")) || "SELECTA";
  }
  if (allowCustom && cleanRaw && clean !== "ALL") return cleanRaw;
  return safeFallback;
}

function isRecognizedPlantSection(value, plantSections = PLANT_SECTIONS) {
  const list = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const clean = sanitizePlantName(value).toUpperCase();
  if (!clean) return false;
  return (
    list.some((s) => s.toUpperCase() === clean) ||
    clean.includes("SAN ROQUE") ||
    clean.includes("PANDACAQUI") ||
    clean.includes("LA UNION") ||
    clean.includes("QUAIL") ||
    clean.includes("SELECTA")
  );
}

function splitCsvRow(line, delimiter = ",") {
  const cells = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function decodeMarkupEntities(text) {
  return String(text || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) ? String.fromCharCode(n) : _;
    });
}

function escapeMarkupCell(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function parseSpreadsheetXmlTable(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "");
  const rows = [];
  const rowMatches = text.match(/<(?:[a-z0-9_-]+:)?Row\b[^>]*>[\s\S]*?<\/(?:[a-z0-9_-]+:)?Row>/gi) || [];
  for (const rowXml of rowMatches) {
    const cells = [];
    const cellRegex = /<(?:[a-z0-9_-]+:)?Cell\b([^>]*)>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?Cell>/gi;
    let match;
    let colIdx = 0;
    while ((match = cellRegex.exec(rowXml)) !== null) {
      const attrs = match[1] || "";
      const body = match[2] || "";
      const indexAttr = attrs.match(/(?:ss:)?Index\s*=\s*["'](\d+)["']/i);
      if (indexAttr) {
        const targetIdx = Math.max(0, Number(indexAttr[1]) - 1);
        while (colIdx < targetIdx) {
          cells.push("");
          colIdx += 1;
        }
      }
      const dataMatch = body.match(/<(?:[a-z0-9_-]+:)?Data\b[^>]*>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?Data>/i);
      const rawCell = dataMatch ? dataMatch[1] : body.replace(/<[^>]+>/g, " ");
      cells.push(decodeMarkupEntities(rawCell.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim());
      colIdx += 1;
    }
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
  }
  return rows;
}

export function parseHtmlTableToRows(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "");
  const tableMatches = text.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi) || [text];
  const parsedTables = tableMatches.map((tableHtml) => {
    const rows = [];
    const trMatches = tableHtml.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
    for (const tr of trMatches) {
      const cells = [];
      const cellRegex = /<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
      let match;
      while ((match = cellRegex.exec(tr)) !== null) {
        const cleaned = decodeMarkupEntities(
          String(match[1] || "")
            .replace(/<br\s*\/?>/gi, " ")
            .replace(/<[^>]+>/g, " ")
        )
          .replace(/\s+/g, " ")
          .trim();
        cells.push(cleaned);
      }
      if (cells.some((c) => c.length > 0)) {
        rows.push(cells);
      }
    }
    return rows;
  });

  const nonEmpty = parsedTables.filter((t) => t.length > 0);
  if (!nonEmpty.length) return [];
  const preferred = nonEmpty.find((t) =>
    t[0]?.some((cell) => /product|sku/i.test(cell))
  );
  if (preferred) return preferred;
  return nonEmpty.sort((a, b) => b.length - a.length)[0];
}

export function parseCsvTable(rawText) {
  const cleaned = String(rawText || "").replace(/^\uFEFF/, "");
  if (
    /<(?:[a-z0-9_-]+:)?Workbook\b/i.test(cleaned) ||
    (/<(?:[a-z0-9_-]+:)?Row\b/i.test(cleaned) && /<(?:[a-z0-9_-]+:)?Cell\b/i.test(cleaned))
  ) {
    const xmlRows = parseSpreadsheetXmlTable(cleaned);
    if (xmlRows.length) return xmlRows;
  }
  if (/<table\b/i.test(cleaned) && /<tr\b/i.test(cleaned)) {
    const htmlRows = parseHtmlTableToRows(cleaned);
    if (htmlRows.length) return htmlRows;
  }

  const lines = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (ch === '"') {
      if (inQuotes && cleaned[i + 1] === '"') {
        current += '""';
        i += 1;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && cleaned[i + 1] === "\n") i += 1;
      if (current.trim().length > 0) lines.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) lines.push(current);
  if (!lines.length) return [];

  const first = lines[0];
  const delimiter =
    first.includes("\t")
      ? "\t"
      : !first.includes(",") && first.includes(";")
      ? ";"
      : ",";

  return lines.map((line) => splitCsvRow(line, delimiter));
}

function parseFiniteNumCell(val) {
  const str = String(val ?? "").replace(/,/g, "").replace(/%$/, "").trim();
  if (!str) return null;
  const num = Number(str);
  return Number.isFinite(num) ? num : null;
}

export function findMatchingExistingSku(existingSkus = [], productName = "", section = "") {
  const nameLower = String(productName || "").trim().toLowerCase();
  if (!nameLower) return null;
  const secUpper = String(section || "").trim().toUpperCase();
  if (secUpper) {
    return (
      existingSkus.find(
        (s) =>
          String(s?.productName || "").trim().toLowerCase() === nameLower &&
          String(s?.section || "").trim().toUpperCase() === secUpper
      ) || null
    );
  }
  return existingSkus.find(
    (s) => String(s?.productName || "").trim().toLowerCase() === nameLower
  ) || null;
}

function normalizeCsvHeader(cell) {
  return String(cell || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function parseBulkSkuCsv(rawText, options = {}) {
  const {
    plantSections = PLANT_SECTIONS,
    defaultSection = PLANT_SECTIONS[0],
    defaultBagWeightKg = 25,
    defaultSafetyBufferPct = 15,
    defaultTargetRecoveryPct = 99.5,
    defaultRemarks = "MIXING/CONVEYOR",
    existingSkus = []
  } = options;

  const validPlants = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const fallbackSection = sanitizeSectionField(defaultSection, validPlants[0] || PLANT_SECTIONS[0]);
  const fallbackBagWt = Math.max(0.1, Number(defaultBagWeightKg || 25) || 25);
  const fallbackBuffer = Math.min(200, Math.max(0, Number(defaultSafetyBufferPct ?? 15)));
  const fallbackRecovery = Math.min(120, Math.max(1, Number(defaultTargetRecoveryPct ?? 99.5)));
  const fallbackRemarks = String(defaultRemarks || "MIXING/CONVEYOR").trim().slice(0, 120) || "MIXING/CONVEYOR";

  const table = parseCsvTable(rawText);
  if (!table.length) {
    return { rows: [], errors: [], duplicateCount: 0 };
  }

  const firstNormalized = table[0].map(normalizeCsvHeader);
  const headerIndex = {
    productName: firstNormalized.findIndex((h) =>
      ["product", "product name", "productname", "sku", "sku name", "feed product", "feed name", "item", "name"].includes(h)
    ),
    section: firstNormalized.findIndex((h) =>
      ["section", "plant", "plant section", "warehouse", "branch"].includes(h)
    ),
    bagWeightKg: firstNormalized.findIndex((h) =>
      ["bag weight", "bag weight kg", "bag kg", "bagwt", "standardbagweightkg", "kg bag", "weight per bag", "bag size"].includes(h)
    ),
    openingStockKg: firstNormalized.findIndex((h) =>
      ["opening stock", "opening stock kg", "openingstockkg", "opening kg", "initial stock", "initial stock kg", "stock kg", "available kg"].includes(h)
    ),
    openingBags: firstNormalized.findIndex((h) =>
      ["opening bags", "available bags", "bags", "initial bags", "stock bags"].includes(h)
    ),
    safetyBufferPct: firstNormalized.findIndex((h) =>
      ["safety buffer", "safety buffer pct", "safetybufferpct", "buffer", "buffer pct", "safety"].includes(h)
    ),
    targetRecoveryPct: firstNormalized.findIndex((h) =>
      ["target recovery", "target recovery pct", "targetrecoverypct", "recovery", "recovery pct"].includes(h)
    ),
    defaultRemarks: firstNormalized.findIndex((h) =>
      ["remarks", "default remarks", "defaultremarks", "line remarks", "line", "notes"].includes(h)
    )
  };

  const hasHeader =
    headerIndex.productName >= 0 ||
    (headerIndex.section >= 0 && (headerIndex.bagWeightKg >= 0 || headerIndex.openingStockKg >= 0 || headerIndex.openingBags >= 0));

  const startIdx = hasHeader ? 1 : 0;
  const rows = [];
  const errors = [];
  const seenKeys = new Set();
  let duplicateCount = 0;

  for (let i = startIdx; i < table.length; i += 1) {
    const lineNumber = i + 1;
    const cells = table[i];
    if (!cells.some((c) => String(c || "").trim())) continue;

    let rawName = "";
    let rawSection = "";
    let rawBagWt = null;
    let rawOpeningKg = null;
    let rawOpeningBags = null;
    let rawBuffer = null;
    let rawRecovery = null;
    let rawRemarks = "";

    if (hasHeader) {
      rawName = headerIndex.productName >= 0 ? cells[headerIndex.productName] : cells[0];
      rawSection = headerIndex.section >= 0 ? cells[headerIndex.section] : "";
      rawBagWt = headerIndex.bagWeightKg >= 0 ? parseFiniteNumCell(cells[headerIndex.bagWeightKg]) : null;
      rawOpeningKg = headerIndex.openingStockKg >= 0 ? parseFiniteNumCell(cells[headerIndex.openingStockKg]) : null;
      rawOpeningBags = headerIndex.openingBags >= 0 ? parseFiniteNumCell(cells[headerIndex.openingBags]) : null;
      rawBuffer = headerIndex.safetyBufferPct >= 0 ? parseFiniteNumCell(cells[headerIndex.safetyBufferPct]) : null;
      rawRecovery = headerIndex.targetRecoveryPct >= 0 ? parseFiniteNumCell(cells[headerIndex.targetRecoveryPct]) : null;
      rawRemarks = headerIndex.defaultRemarks >= 0 ? String(cells[headerIndex.defaultRemarks] || "") : "";
    } else {
      rawName = cells[0] || "";
      let col = 1;
      if (cells[col] !== undefined && isRecognizedPlantSection(cells[col], validPlants)) {
        rawSection = cells[col];
        col += 1;
      }
      if (cells[col] !== undefined) {
        const parsedWt = parseFiniteNumCell(cells[col]);
        if (parsedWt !== null) {
          rawBagWt = parsedWt;
          col += 1;
        }
      }
      if (cells[col] !== undefined) {
        const parsedStock = parseFiniteNumCell(cells[col]);
        if (parsedStock !== null) {
          rawOpeningKg = parsedStock;
          col += 1;
        }
      }
      if (cells[col] !== undefined) {
        const parsedBuffer = parseFiniteNumCell(cells[col]);
        if (parsedBuffer !== null) {
          rawBuffer = parsedBuffer;
          col += 1;
        }
      }
      if (cells[col] !== undefined) {
        const parsedRec = parseFiniteNumCell(cells[col]);
        if (parsedRec !== null) {
          rawRecovery = parsedRec;
          col += 1;
        }
      }
      if (cells[col] !== undefined) {
        rawRemarks = String(cells[col] || "");
      }
    }

    const productName = String(rawName || "").trim().slice(0, 120);
    if (!productName) {
      errors.push(`Line ${lineNumber}: Missing Product Name.`);
      continue;
    }

    const section = rawSection
      ? resolvePlantSectionInput(rawSection, fallbackSection, validPlants, {
          allowCustom: hasHeader && headerIndex.section >= 0
        })
      : fallbackSection;

    const standardBagWeightKg = rawBagWt !== null ? rawBagWt : fallbackBagWt;
    if (!Number.isFinite(standardBagWeightKg) || standardBagWeightKg <= 0 || standardBagWeightKg > 2000) {
      errors.push(`Line ${lineNumber} (${productName}): Bag Weight must be between 0.1 and 2000 kg.`);
      continue;
    }

    let openingStockKg = rawOpeningKg;
    if (openingStockKg === null && rawOpeningBags !== null) {
      openingStockKg = Number((rawOpeningBags * standardBagWeightKg).toFixed(2));
    }
    if (openingStockKg === null) openingStockKg = 0;
    if (!Number.isFinite(openingStockKg) || openingStockKg < 0 || openingStockKg > 10000000) {
      errors.push(`Line ${lineNumber} (${productName}): Opening Stock must be between 0 and 10,000,000 kg.`);
      continue;
    }

    const safetyBufferPct = rawBuffer !== null ? rawBuffer : fallbackBuffer;
    if (!Number.isFinite(safetyBufferPct) || safetyBufferPct < 0 || safetyBufferPct > 200) {
      errors.push(`Line ${lineNumber} (${productName}): Safety Buffer % must be between 0 and 200.`);
      continue;
    }

    const targetRecoveryPct = rawRecovery !== null ? rawRecovery : fallbackRecovery;
    if (!Number.isFinite(targetRecoveryPct) || targetRecoveryPct <= 0 || targetRecoveryPct > 120) {
      errors.push(`Line ${lineNumber} (${productName}): Target Recovery % must be between 1 and 120.`);
      continue;
    }

    const dedupeKey = `${productName.toLowerCase()}__${section}`;
    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      errors.push(`Line ${lineNumber} (${productName} • ${section}): Duplicate entry inside CSV skipped.`);
      continue;
    }
    seenKeys.add(dedupeKey);

    const existingMatch = findMatchingExistingSku(existingSkus, productName, section);
    if (existingMatch) duplicateCount += 1;

    rows.push({
      lineNumber,
      productName,
      section,
      standardBagWeightKg: Number(standardBagWeightKg.toFixed(2)),
      openingStockKg: Number(openingStockKg.toFixed(2)),
      safetyBufferPct: Number(safetyBufferPct.toFixed(2)),
      targetRecoveryPct: Number(targetRecoveryPct.toFixed(2)),
      defaultRemarks: String(rawRemarks || "").trim().slice(0, 120) || fallbackRemarks,
      existingMatch
    });
  }

  return { rows, errors, duplicateCount };
}

export const SKU_IMPORT_TEMPLATE_HEADERS = [
  "Product Name",
  "Section",
  "Bag Weight (kg)",
  "Opening Stock (kg)",
  "Safety Buffer (%)",
  "Target Recovery (%)",
  "Default Remarks"
];

export const SKU_IMPORT_TEMPLATE_SAMPLE_ROWS = [
  ["10K HOG STARTER PELLET", "SAN ROQUE", "25", "1500", "15", "99.5", "PELLETING"],
  ["10K BROILER GROWER CRUMBLE", "PANDACAQUI", "25", "2000", "15", "99.5", "CRUMBLER"],
  ["10K QUAIL LAYER MASH", "LA UNION QUAIL FEEDS", "50", "1000", "15", "99.0", "MIXING/CONVEYOR"]
];

export function buildSkuImportCsvTemplate() {
  return buildCsvReport(SKU_IMPORT_TEMPLATE_HEADERS, SKU_IMPORT_TEMPLATE_SAMPLE_ROWS);
}

export function buildSkuImportTemplateHeadersTsv() {
  return SKU_IMPORT_TEMPLATE_HEADERS.join("\t");
}

export function buildSkuImportTemplateTsv() {
  return [SKU_IMPORT_TEMPLATE_HEADERS, ...SKU_IMPORT_TEMPLATE_SAMPLE_ROWS]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function buildSkuImportTemplateXls() {
  const thHtml = SKU_IMPORT_TEMPLATE_HEADERS.map(
    (h) => `<th style="background:#0f5132;color:#ffffff;font-weight:bold;">${escapeMarkupCell(h)}</th>`
  ).join("");
  const bodyHtml = SKU_IMPORT_TEMPLATE_SAMPLE_ROWS.map(
    (row) =>
      `<tr>${row
        .map((cell, idx) =>
          idx <= 1 || idx === 6
            ? `<td style="mso-number-format:'\\@';">${escapeMarkupCell(cell)}</td>`
            : `<td>${escapeMarkupCell(cell)}</td>`
        )
        .join("")}</tr>`
  ).join("");
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h2>10K AGRI FEEDS • FINISHED GOODS SKU IMPORT TEMPLATE</h2><p>Valid Sections: SAN ROQUE, PANDACAQUI, LA UNION QUAIL FEEDS, SELECTA. Fill or copy rows below, then Import XLS/CSV or paste directly.</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></body></html>`;
}

export function buildSkuInventoryTsv(summaries = []) {
  const headers = [
    "Product Name",
    "Section",
    "Bag Weight (kg)",
    "Opening Stock (kg)",
    "Available Bags",
    "Available Kg",
    "Open Orders Kg",
    "Need Kg",
    "Cover Days",
    "Safety Buffer (%)",
    "Target Recovery (%)",
    "Default Remarks",
    "Status"
  ];
  const rows = summaries.map((s) => [
    s.sku?.productName || "",
    s.sku?.section || "",
    Number(s.sku?.standardBagWeightKg || 25).toFixed(2).replace(/\.00$/, ""),
    Number(s.sku?.openingStockKg || 0).toFixed(2).replace(/\.00$/, ""),
    Number(s.availableBags || 0).toFixed(1),
    Number(s.availableStockKg || 0).toFixed(1),
    Number(s.openOrdersKg || 0).toFixed(1),
    Number(s.netProductionNeededKg || 0).toFixed(1),
    Number.isFinite(s.daysOfCover) ? Number(s.daysOfCover).toFixed(1) : "Inf",
    Number(s.sku?.safetyBufferPct ?? 15).toFixed(1).replace(/\.0$/, ""),
    Number(s.sku?.targetRecoveryPct ?? 99.5).toFixed(1).replace(/\.0$/, ""),
    s.sku?.defaultRemarks || "MIXING/CONVEYOR",
    s.status || "Healthy"
  ]);
  return [headers, ...rows]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function buildSkuInventoryXlsHtml(summaries = [], sectionFilter = "ALL", exportDate = "") {
  const headers = [
    "Product Name",
    "Section",
    "Bag Weight (kg)",
    "Opening Stock (kg)",
    "Available Bags",
    "Available Kg",
    "Open Orders Kg",
    "Need Kg",
    "Cover Days",
    "Safety Buffer (%)",
    "Target Recovery (%)",
    "Default Remarks",
    "Status"
  ];
  const thHtml = headers
    .map((h) => `<th style="background:#0f5132;color:#ffffff;font-weight:bold;">${escapeMarkupCell(h)}</th>`)
    .join("");
  const rowsHtml = summaries
    .map((s) => {
      const cells = [
        { v: s.sku?.productName || "", text: true },
        { v: s.sku?.section || "", text: true },
        { v: Number(s.sku?.standardBagWeightKg || 25).toFixed(2) },
        { v: Number(s.sku?.openingStockKg || 0).toFixed(2) },
        { v: Number(s.availableBags || 0).toFixed(1) },
        { v: Number(s.availableStockKg || 0).toFixed(1) },
        { v: Number(s.openOrdersKg || 0).toFixed(1) },
        { v: Number(s.netProductionNeededKg || 0).toFixed(1) },
        { v: Number.isFinite(s.daysOfCover) ? Number(s.daysOfCover).toFixed(1) : "Inf", text: !Number.isFinite(s.daysOfCover) },
        { v: Number(s.sku?.safetyBufferPct ?? 15).toFixed(1) },
        { v: Number(s.sku?.targetRecoveryPct ?? 99.5).toFixed(1) },
        { v: s.sku?.defaultRemarks || "MIXING/CONVEYOR", text: true },
        { v: s.status || "Healthy", text: true }
      ];
      return `<tr>${cells
        .map((c) =>
          c.text
            ? `<td style="mso-number-format:'\\@';">${escapeMarkupCell(c.v)}</td>`
            : `<td>${escapeMarkupCell(c.v)}</td>`
        )
        .join("")}</tr>`;
    })
    .join("");

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h2>10K AGRI FEEDS • FINISHED GOODS &amp; SKU STOCK${exportDate ? ` (${escapeMarkupCell(exportDate)})` : ""}</h2><p>Plant Filter: ${escapeMarkupCell(sectionFilter || "ALL")} | SKUs: ${summaries.length}</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${thHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvReport(headers = [], rows = []) {
  const allRows = [headers, ...rows];
  return allRows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\n");
}

// =========================================================================
// MESSENGER SNAPSHOT PAYLOADS (MATCHING ANDROID SnapshotBitmapRenderer.kt)
// =========================================================================

export function formatKg(value) {
  return Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function formatBags(value) {
  const rounded = Math.round(Number(value || 0) * 10) / 10;
  if (Math.abs(rounded % 1) < 1e-9) {
    return Math.trunc(rounded).toLocaleString("en-US");
  }
  return rounded.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
}

export function displayProductNameForSection(productName, sectionName) {
  const name = String(productName || "");
  const suffix = ` [${String(sectionName || "")}]`;
  if (suffix.length > 3 && name.toLowerCase().endsWith(suffix.toLowerCase())) {
    return name.slice(0, name.length - suffix.length).trimEnd();
  }
  return name;
}

export function orderedSectionsForNames(sectionNames = [], preferredOrder = PLANT_SECTIONS) {
  const names = Array.from(sectionNames || []).filter(Boolean);
  const canonical = sanitizePlantSectionsList(preferredOrder, { fallbackToDefaults: true });
  const inCanonical = canonical.filter((label) =>
    names.some((n) => String(n).toLowerCase() === label.toLowerCase())
  );
  const extras = [];
  for (const n of names) {
    const clean = sanitizePlantName(n);
    if (!clean) continue;
    const isCanonical = canonical.some((label) => label.toLowerCase() === clean.toLowerCase());
    if (!isCanonical && !extras.some((x) => x.toLowerCase() === clean.toLowerCase())) extras.push(clean);
  }
  return [...inCanonical, ...extras];
}

export function availablePlantSections(report, preferredOrder = PLANT_SECTIONS) {
  if (!report) return [];
  const productRows = Array.isArray(report.productRows) && report.productRows.length
    ? report.productRows
    : (report.filteredSummaries || []).map((s) => ({ section: s.sku?.section }));
  const sections = productRows.length
    ? productRows.map((r) => r.section)
    : (report.sectionSummaries || []).map((s) => s.section);
  return orderedSectionsForNames(sections, preferredOrder);
}

export function availableDailyLogSections(dayLog, sectionFilter = "ALL", preferredOrder = PLANT_SECTIONS) {
  if (!dayLog) return [];
  const filtered = (dayLog.skuRows || []).filter(
    (r) => sectionFilter === "ALL" || r.sku?.section === sectionFilter
  );
  return orderedSectionsForNames(filtered.map((r) => r.sku?.section), preferredOrder);
}

export function availableSummarySections(summaries = [], preferredOrder = PLANT_SECTIONS) {
  return orderedSectionsForNames((summaries || []).map((s) => s.sku?.section), preferredOrder);
}

export const SNAPSHOT_ALL_BRANCH_KEY = "ALL";
export const SNAPSHOT_DEFAULT_MODULES = ["finished_goods"];
export const SNAPSHOT_TAB_OPTIONS = [
  { id: "finished_goods", label: "Finished Goods", shortLabel: "Finished Goods", group: "Inventory" },
  { id: "orders", label: "Orders", shortLabel: "Orders", group: "Operations" },
  { id: "dispatched", label: "Dispatched", shortLabel: "Dispatched", group: "Operations" },
  { id: "schedule", label: "Schedule", shortLabel: "Schedule", group: "Operations" },
  { id: "recovery", label: "Recovery & Logs", shortLabel: "Recovery", group: "Operations" },
  { id: "raw_materials", label: "Raw Materials", shortLabel: "Raw Materials", group: "Inventory" },
  { id: "feed_bom", label: "Feed BOM", shortLabel: "Feed BOM", group: "Inventory" },
  { id: "reprocess", label: "Reprocess", shortLabel: "Reprocess", group: "Inventory" },
  { id: "customers", label: "Customers", shortLabel: "Customers", group: "Operations" },
  { id: "reports", label: "Reports", shortLabel: "Reports", group: "Insights" },
  { id: "agri_bot", label: "10K Agri bot", shortLabel: "10K Agri bot", group: "Insights" },
  { id: "team_access", label: "Team & Access", shortLabel: "Team & Access", group: "Workspace" },
  { id: "history", label: "History", shortLabel: "History", group: "Workspace" }
];

const SNAPSHOT_TAB_ORDER = SNAPSHOT_TAB_OPTIONS.map((t) => t.id);
const SNAPSHOT_TAB_META_BY_ID = new Map(SNAPSHOT_TAB_OPTIONS.map((t) => [t.id, t]));

export function normalizeSnapshotBranchKey(branch = SNAPSHOT_ALL_BRANCH_KEY, plantSections = PLANT_SECTIONS) {
  const raw = sanitizePlantName(branch);
  if (!raw || raw.toUpperCase() === SNAPSHOT_ALL_BRANCH_KEY) return SNAPSHOT_ALL_BRANCH_KEY;
  const canonicalList = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const canonical = canonicalList.find((sec) => sec.toLowerCase() === raw.toLowerCase());
  return canonical || raw;
}

export function getSnapshotBranchKeys(extraSections = [], plantSections = PLANT_SECTIONS) {
  const baseList = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  return [SNAPSHOT_ALL_BRANCH_KEY, ...orderedSectionsForNames([...baseList, ...(extraSections || [])], baseList)];
}

export function getDefaultSnapshotModulesForBranch(_branch = SNAPSHOT_ALL_BRANCH_KEY) {
  return [...SNAPSHOT_DEFAULT_MODULES];
}

export function normalizeSnapshotModulesList(modules, { allowEmpty = false } = {}) {
  const inputSet = new Set(
    (Array.isArray(modules) ? modules : [])
      .map((m) => String(m || "").trim())
      .filter((id) => SNAPSHOT_TAB_META_BY_ID.has(id))
  );
  const ordered = SNAPSHOT_TAB_ORDER.filter((id) => inputSet.has(id));
  if (!allowEmpty && ordered.length === 0) {
    return [...SNAPSHOT_DEFAULT_MODULES];
  }
  return ordered;
}

export function normalizeSnapshotBranchSelections(rawMap = {}, extraBranches = [], plantSections = PLANT_SECTIONS) {
  const source = rawMap && typeof rawMap === "object" ? rawMap : {};
  const result = {};
  const branchKeys = getSnapshotBranchKeys([...Object.keys(source), ...(extraBranches || [])], plantSections);

  for (const key of branchKeys) {
    const normalizedKey = normalizeSnapshotBranchKey(key, plantSections);
    const matchingKey = Object.keys(source).find(
      (k) => normalizeSnapshotBranchKey(k, plantSections).toLowerCase() === normalizedKey.toLowerCase()
    );
    if (matchingKey !== undefined && Array.isArray(source[matchingKey])) {
      result[normalizedKey] = normalizeSnapshotModulesList(source[matchingKey], { allowEmpty: true });
    } else {
      result[normalizedKey] = getDefaultSnapshotModulesForBranch(normalizedKey);
    }
  }
  return result;
}

export function resolveSnapshotModulesForBranch(
  selectionsMap = {},
  branch = SNAPSHOT_ALL_BRANCH_KEY,
  plantSections = PLANT_SECTIONS
) {
  const key = normalizeSnapshotBranchKey(branch, plantSections);
  const source = selectionsMap && typeof selectionsMap === "object" ? selectionsMap : {};
  const matchingKey = Object.keys(source).find(
    (k) => normalizeSnapshotBranchKey(k, plantSections).toLowerCase() === key.toLowerCase()
  );
  if (matchingKey !== undefined && Array.isArray(source[matchingKey])) {
    return normalizeSnapshotModulesList(source[matchingKey], { allowEmpty: true });
  }
  return getDefaultSnapshotModulesForBranch(key);
}

export function buildFinishedGoodsSnapshotPayload(
  summaries = [],
  sectionFilter = "ALL",
  asOfDate = todayIsoDate(),
  now = new Date()
) {
  const cleanFilter = sectionFilter || "ALL";
  const targetLower = cleanFilter === "ALL" ? null : String(cleanFilter).toLowerCase();
  const filtered = (summaries || []).filter((s) => {
    const sec = s.sku?.section || s.section || "";
    return !targetLower || String(sec).toLowerCase() === targetLower;
  });

  const rowsBySection = new Map();
  for (const s of filtered) {
    const sec = s.sku?.section || s.section || "UNASSIGNED";
    if (!rowsBySection.has(sec)) rowsBySection.set(sec, []);
    rowsBySection.get(sec).push(s);
  }

  const invDayTag = asOfDate === todayIsoDate(now) ? "TODAY" : asOfDate;
  const sectionOrder = orderedSectionsForNames(rowsBySection.keys());
  const tables = sectionOrder.map((sectionName) => {
    const sectionRows = [...(rowsBySection.get(sectionName) || [])].sort((a, b) =>
      displayProductNameForSection(a.sku?.productName || a.productName || "", sectionName)
        .toLowerCase()
        .localeCompare(
          displayProductNameForSection(b.sku?.productName || b.productName || "", sectionName).toLowerCase()
        )
    );
    const secBags = sectionRows.reduce((sum, r) => sum + Math.max(0, Number(r.availableBags || 0)), 0);
    const secKg = sectionRows.reduce((sum, r) => sum + Math.max(0, Number(r.availableStockKg || 0)), 0);
    return {
      leftHeader: sectionName.toUpperCase(),
      rightHeaderTop: "AVAILABLE",
      rightHeaderBottom: `INVENTORY (${invDayTag})`,
      rows: sectionRows.map((r) => ({
        label: displayProductNameForSection(r.sku?.productName || r.productName || "", sectionName),
        value: formatBags(r.availableBags)
      })),
      totalLabel: `TOTAL ${sectionName.toUpperCase()}`,
      totalValue: `${formatBags(secBags)} bags (${formatKg(secKg)} kg)`
    };
  });

  const totalBags = filtered.reduce((sum, r) => sum + Math.max(0, Number(r.availableBags || 0)), 0);
  const totalKg = filtered.reduce((sum, r) => sum + Math.max(0, Number(r.availableStockKg || 0)), 0);

  if (cleanFilter === "ALL") {
    const combined = groupSkuSummariesByProduct(filtered);
    if (combined.some((r) => r.isAggregated)) {
      const sortedCombined = [...combined].sort((a, b) =>
        String(a.sku?.productName || "").toLowerCase().localeCompare(String(b.sku?.productName || "").toLowerCase())
      );
      tables.push({
        leftHeader: "ALL PLANTS COMBINED",
        rightHeaderTop: "TOTAL",
        rightHeaderBottom: `INVENTORY (${invDayTag})`,
        rows: sortedCombined.map((r) => ({
          label: r.isAggregated
            ? `${r.sku?.productName || ""} (${r.plantCount} plants)`
            : r.sku?.productName || "",
          value: formatBags(r.availableBags)
        })),
        totalLabel: "GRAND TOTAL ALL PLANTS",
        totalValue: `${formatBags(totalBags)} bags (${formatKg(totalKg)} kg)`
      });
    }
  }

  const plantSlug = cleanFilter.replace(/\s+/g, "_");
  const stamp = formatSnapshotStamp(now);

  return {
    title: "10K AGRI FEEDS – BULACAN PLANT",
    subtitle: `Date: ${asOfDate}  •  Plant: ${cleanFilter}`,
    kpiSummary: `Available: ${formatBags(totalBags)} bags (${formatKg(totalKg)} kg)`,
    tables,
    fileName: `Bulacan_Finished_Goods_Snapshot_${plantSlug}_${asOfDate}_${stamp}.jpg`
  };
}

export function buildMultiTabBranchSnapshotPayload({
  selectedBranch = SNAPSHOT_ALL_BRANCH_KEY,
  selectedModules = SNAPSHOT_DEFAULT_MODULES,
  asOfDate = todayIsoDate(),
  state = {},
  summaries = [],
  kpis = null,
  now = new Date()
} = {}) {
  const workspacePlants = resolveWorkspacePlants(state);
  const activeBranch = normalizeSnapshotBranchKey(selectedBranch, workspacePlants);
  const cleanModules = normalizeSnapshotModulesList(selectedModules, { allowEmpty: true });
  const isAll = activeBranch === SNAPSHOT_ALL_BRANCH_KEY;
  const branchLower = activeBranch.toLowerCase();
  const invDayTag = asOfDate === todayIsoDate(now) ? "TODAY" : asOfDate;

  const skus = Array.isArray(state.skus) ? state.skus : [];
  const orders = Array.isArray(state.orders) ? state.orders : [];
  const dispatches = Array.isArray(state.dispatches) ? state.dispatches : [];
  const schedules = Array.isArray(state.schedules) ? state.schedules : [];
  const batches = Array.isArray(state.batches) ? state.batches : [];
  const rawMaterials = Array.isArray(state.rawMaterials) ? state.rawMaterials : [];
  const boms = Array.isArray(state.boms) ? state.boms : [];
  const reprocessItems = Array.isArray(state.reprocessItems) ? state.reprocessItems : [];
  const customers = Array.isArray(state.customers) ? state.customers : [];
  const breadcrumbs = Array.isArray(state.breadcrumbs) ? state.breadcrumbs : [];
  const teamMembers = Array.isArray(state.teamMembers) ? state.teamMembers : [];
  const workspaceInvites = Array.isArray(state.workspaceInvites) ? state.workspaceInvites : [];

  const productSectionMap = new Map();
  const productBagWtMap = new Map();
  for (const sku of skus) {
    const key = String(sku.productName || "").trim().toLowerCase();
    if (key && sku.section) productSectionMap.set(key, sku.section);
    if (key && Number(sku.standardBagWeightKg || 0) > 0) {
      productBagWtMap.set(key, Number(sku.standardBagWeightKg));
    }
  }
  const resolveSection = (recordSection, productName) => {
    const sec = String(recordSection || "").trim();
    if (sec) return sec;
    return productSectionMap.get(String(productName || "").trim().toLowerCase()) || "";
  };
  const matchesBranch = (recordSection, productName) => {
    if (isAll) return true;
    const sec = resolveSection(recordSection, productName);
    return sec.toLowerCase() === branchLower;
  };

  const tables = [];
  const kpiParts = [];
  const moduleCounts = {};

  if (cleanModules.length === 0) {
    tables.push({
      leftHeader: `BRANCH SNAPSHOT • ${isAll ? "ALL PLANTS" : activeBranch.toUpperCase()}`,
      rightHeaderTop: "SELECTED",
      rightHeaderBottom: "TABS",
      rows: [{ label: "No tabs selected for this branch — check one or more tabs above", value: "0 tabs" }],
      totalLabel: "BRANCH SELECTION",
      totalValue: "0 tabs selected"
    });
  }

  for (const modId of cleanModules) {
    if (modId === "finished_goods") {
      const filteredSummaries = (summaries || []).filter((s) =>
        matchesBranch(s.sku?.section || s.section, s.sku?.productName || s.productName)
      );
      moduleCounts.finished_goods = filteredSummaries.length;
      const totalBags = filteredSummaries.reduce((sum, r) => sum + Math.max(0, Number(r.availableBags || 0)), 0);
      const totalKg = filteredSummaries.reduce((sum, r) => sum + Math.max(0, Number(r.availableStockKg || 0)), 0);
      kpiParts.push(`Stock: ${formatBags(totalBags)}b (${formatKg(totalKg)} kg)`);

      if (!filteredSummaries.length) {
        tables.push({
          leftHeader: `${isAll ? "FINISHED GOODS" : `${activeBranch.toUpperCase()} STOCK`}`,
          rightHeaderTop: "AVAILABLE",
          rightHeaderBottom: `INVENTORY (${invDayTag})`,
          rows: [{ label: "No finished goods SKUs in this branch", value: "0" }],
          totalLabel: "TOTAL AVAILABLE",
          totalValue: "0 bags (0.00 kg)"
        });
      } else {
        const fgPayload = buildFinishedGoodsSnapshotPayload(summaries, activeBranch, asOfDate, now);
        tables.push(...fgPayload.tables);
      }
      continue;
    }

    if (modId === "orders") {
      const branchOrders = [...orders]
        .filter((o) => matchesBranch(o.section, o.productName))
        .sort((a, b) => {
          const isOpenA = a.status === "Open" || a.status === "Partially Dispatched" ? 0 : 1;
          const isOpenB = b.status === "Open" || b.status === "Partially Dispatched" ? 0 : 1;
          if (isOpenA !== isOpenB) return isOpenA - isOpenB;
          const scoreA = (a.rushOrder ? 2 : 0) + (a.priority ? 1 : 0);
          const scoreB = (b.rushOrder ? 2 : 0) + (b.priority ? 1 : 0);
          if (scoreA !== scoreB) return scoreB - scoreA;
          return String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
        });
      const openOrders = branchOrders.filter(
        (o) => o.status === "Open" || o.status === "Partially Dispatched"
      );
      moduleCounts.orders = branchOrders.length;

      let openRemKg = 0;
      let openRemBags = 0;
      const rows = branchOrders.map((o) => {
        const totalKg = Math.max(0, Number(o.totalWeightKg || 0));
        const dispKg = Math.max(0, Number(o.dispatchedWeightKg || 0));
        const remKg = Math.max(0, totalKg - dispKg);
        const prodKey = String(o.productName || "").trim().toLowerCase();
        const bagWt = Math.max(1, Number(o.bagWeightKg || productBagWtMap.get(prodKey) || 25));
        const orderedBags = Number(o.orderedBags || (bagWt > 0 ? totalKg / bagWt : 0));
        const remBags = bagWt > 0 ? remKg / bagWt : 0;
        if (o.status === "Open" || o.status === "Partially Dispatched") {
          openRemKg += remKg;
          openRemBags += remBags;
        }
        const tags = [];
        if (o.rushOrder) tags.push("RUSH");
        if (o.priority) tags.push("PRIORITY");
        const tagText = tags.length ? ` [${tags.join(" • ")}]` : "";
        const sec = resolveSection(o.section, o.productName);
        return {
          label: `${o.orderCode || "PO"}${tagText} • ${o.customer || "Customer"}\n${displayProductNameForSection(o.productName, sec)} (${formatBags(orderedBags)}b / ${formatKg(totalKg)} kg) • Due: ${o.dueDate || "—"}`,
          value: `${formatBags(remBags)} bags\n(${formatKg(remKg)} kg • ${o.status || "Open"})`
        };
      });

      kpiParts.push(`Orders: ${openOrders.length} open (${formatBags(openRemBags)}b / ${formatKg(openRemKg)} kg)`);
      tables.push({
        leftHeader: `ORDERS (${branchOrders.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "REMAINING",
        rightHeaderBottom: "BAGS / KG",
        rows: rows.length ? rows : [{ label: "No customer orders for this branch", value: "0" }],
        totalLabel: `OPEN ORDERS (${openOrders.length})`,
        totalValue: `${formatBags(openRemBags)} bags (${formatKg(openRemKg)} kg)`
      });
      continue;
    }

    if (modId === "dispatched") {
      const branchDispatches = [...dispatches]
        .filter((d) => matchesBranch(d.sourcePlant, d.productName))
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      moduleCounts.dispatched = branchDispatches.length;

      let totalNetKg = 0;
      let totalDispBags = 0;
      const rows = branchDispatches.map((d) => {
        const netKg = effectiveDispatchWeightKg(d);
        const prodKey = String(d.productName || "").trim().toLowerCase();
        const bagWt = Math.max(1, Number(d.bagWeightKg || productBagWtMap.get(prodKey) || 25));
        const netBags = Math.max(0, Number(d.bagsDispatched || 0) - Number(d.returnedBags || 0));
        const bagsVal = d.returnConfirmed ? netBags : Number(d.bagsDispatched || (bagWt > 0 ? netKg / bagWt : 0));
        totalNetKg += netKg;
        totalDispBags += bagsVal;
        const fleet = [d.driverName, d.truckNumber].map((v) => String(v || "").trim()).filter(Boolean).join(" / ");
        const sec = resolveSection(d.sourcePlant, d.productName);
        return {
          label: `DR ${d.drReference || "—"} • ${d.customer || "Walk-in"}\n${displayProductNameForSection(d.productName, sec)} • ${d.date || "—"}${fleet ? ` • ${fleet}` : ""}`,
          value: `${formatBags(bagsVal)} bags\n(${formatKg(netKg)} kg • ${resolvedDispatchStatus(d)})`
        };
      });

      kpiParts.push(`Dispatched: ${branchDispatches.length} trips (${formatBags(totalDispBags)}b)`);
      tables.push({
        leftHeader: `DISPATCHED (${branchDispatches.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "DISPATCHED",
        rightHeaderBottom: "BAGS / KG",
        rows: rows.length ? rows : [{ label: "No dispatches recorded for this branch", value: "0" }],
        totalLabel: `TOTAL DISPATCHED (${branchDispatches.length})`,
        totalValue: `${formatBags(totalDispBags)} bags (${formatKg(totalNetKg)} kg)`
      });
      continue;
    }

    if (modId === "schedule") {
      const branchSchedules = [...schedules]
        .filter((s) => matchesBranch(s.section, s.productName))
        .sort((a, b) => String(a.scheduledDate || "").localeCompare(String(b.scheduledDate || "")));
      moduleCounts.schedule = branchSchedules.length;

      const activeRuns = branchSchedules.filter((s) => s.status === "Scheduled" || s.status === "In Progress");
      const totalTargetBags = branchSchedules.reduce((sum, s) => sum + Number(s.targetBags || 0), 0);
      const totalTargetKg = branchSchedules.reduce((sum, s) => sum + Number(s.expectedWeightKg || 0), 0);
      const activeBags = activeRuns.reduce((sum, s) => sum + Number(s.targetBags || 0), 0);

      const rows = branchSchedules.map((s) => {
        const codes = [
          ...(Array.isArray(s.linkedOrderCodes) ? s.linkedOrderCodes : []),
          s.linkedOrderCode
        ]
          .map((c) => String(c || "").trim())
          .filter(Boolean);
        const poNote = codes.length ? ` • POs: ${[...new Set(codes)].join(", ")}` : "";
        const remarksNote = s.lineRemarks ? ` • ${s.lineRemarks}` : "";
        return {
          label: `${s.scheduledDate || "—"} • ${s.section || "—"}\n${displayProductNameForSection(s.productName, s.section)} • ${s.priority || "Order-Driven"}${remarksNote}${poNote}`,
          value: `${formatBags(s.targetBags)} bags\n(${formatKg(s.expectedWeightKg)} kg • ${s.status || "Scheduled"})`
        };
      });

      kpiParts.push(`Schedule: ${activeRuns.length} active (${formatBags(activeBags)}b)`);
      tables.push({
        leftHeader: `SCHEDULE (${branchSchedules.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "TARGET",
        rightHeaderBottom: "BAGS / STATUS",
        rows: rows.length ? rows : [{ label: "No scheduled milling runs for this branch", value: "0" }],
        totalLabel: `TOTAL SCHEDULED (${branchSchedules.length})`,
        totalValue: `${formatBags(totalTargetBags)} bags (${formatKg(totalTargetKg)} kg)`
      });
      continue;
    }

    if (modId === "recovery") {
      const branchBatches = [...batches]
        .filter((b) => matchesBranch(b.section, b.productName))
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      moduleCounts.recovery = branchBatches.length;

      const totalBags = branchBatches.reduce((sum, b) => sum + Number(b.bagsProduced || 0), 0);
      const totalExpKg = branchBatches.reduce((sum, b) => sum + Number(b.expectedWeightKg || 0), 0);
      const totalRecKg = branchBatches.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0);
      const avgPct = totalExpKg > 0 ? (totalRecKg / totalExpKg) * 100 : 100;

      const rows = branchBatches.map((b) => ({
        label: `${b.date || "—"} • ${b.section || ""} • ${displayProductNameForSection(b.productName, b.section)}\nExp: ${formatKg(b.expectedWeightKg)} kg • Rec: ${Number(b.recoveryPct || 100).toFixed(1)}% • Var: ${formatKg(b.varianceKg)} kg${b.remarks ? ` • ${b.remarks}` : ""}`,
        value: `${formatBags(b.bagsProduced)} bags\n(${formatKg(b.actualRecoveredKg)} kg)`
      }));

      kpiParts.push(`Recovery: ${formatBags(totalBags)}b (${avgPct.toFixed(1)}%)`);
      tables.push({
        leftHeader: `RECOVERY & LOGS (${branchBatches.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "RECOVERED",
        rightHeaderBottom: "BAGS / KG",
        rows: rows.length ? rows : [{ label: "No production batches logged for this branch", value: "0" }],
        totalLabel: `TOTAL PRODUCED (${branchBatches.length})`,
        totalValue: `${formatBags(totalBags)} bags (${formatKg(totalRecKg)} kg • ${avgPct.toFixed(1)}%)`
      });
      continue;
    }

    if (modId === "raw_materials") {
      const allForecasts = computeRawMaterialForecasts({
        materials: rawMaterials,
        batches,
        schedules,
        boms,
        lookbackDays: Number(state.simLookbackDays || 14),
        demandMultiplier: Number(state.rawDemandMultiplier || 1.0),
        includeScheduledDemand: Boolean(state.rawIncludeScheduled),
        leadTimeOverrideDays: state.rawLeadOverrideDays || null
      });
      let scopedForecasts = allForecasts;
      let scopeNote = "PLANT-WIDE STOCK";
      if (!isAll) {
        const branchBoms = boms.filter((bom) => matchesBranch(bom.section, bom.productName));
        if (branchBoms.length > 0) {
          const matIdSet = new Set();
          const matNameSet = new Set();
          for (const bom of branchBoms) {
            for (const line of bom.lines || []) {
              if (line.materialId) matIdSet.add(line.materialId);
              if (line.materialName) matNameSet.add(String(line.materialName).trim().toLowerCase());
            }
          }
          const matched = allForecasts.filter(
            (f) =>
              matIdSet.has(f.material.id) ||
              matNameSet.has(String(f.material.name || "").trim().toLowerCase())
          );
          if (matched.length > 0) {
            scopedForecasts = matched;
            scopeNote = `${activeBranch.toUpperCase()} BOM`;
          }
        }
      }
      moduleCounts.raw_materials = scopedForecasts.length;

      const urgentCount = scopedForecasts.filter((f) => f.status !== "Healthy").length;
      const totalStockKg = scopedForecasts.reduce((sum, f) => sum + Math.max(0, Number(f.material.currentStockKg || 0)), 0);
      const rows = scopedForecasts.map((f) => ({
        label: `${f.material.name} [${f.movementTag}]\n${f.projectedRunOutLabel} • Min: ${formatKg(f.material.reorderThresholdKg)} kg • Restock: +${formatKg(f.recommendedRestockKg)} kg`,
        value: `${formatKg(f.material.currentStockKg)} kg\n(${f.status})`
      }));

      kpiParts.push(`Raw: ${urgentCount} alerts / ${scopedForecasts.length}`);
      tables.push({
        leftHeader: `RAW MATERIALS (${scopedForecasts.length}) • ${scopeNote}`,
        rightHeaderTop: "ON HAND",
        rightHeaderBottom: "KG / STATUS",
        rows: rows.length ? rows : [{ label: "No raw materials tracked", value: "0 kg" }],
        totalLabel: `TOTAL RAW (${urgentCount} ALERTS)`,
        totalValue: `${formatKg(totalStockKg)} kg on hand`
      });
      continue;
    }

    if (modId === "feed_bom") {
      const matById = new Map(rawMaterials.map((m) => [m.id, m]));
      const matByName = new Map(rawMaterials.map((m) => [String(m.name || "").trim().toLowerCase(), m]));
      const scaleOverrideKg = state.bomBatchScaleKg ? Math.max(1, Number(state.bomBatchScaleKg)) : null;
      const branchBoms = boms.filter((bom) => matchesBranch(bom.section, bom.productName));
      moduleCounts.feed_bom = branchBoms.length;

      let readyFormulas = 0;
      const rows = branchBoms.map((bom) => {
        const effectiveBase = scaleOverrideKg || Number(bom.batchBaseKg || 1000);
        const bomMeta = getBomTypeMeta(bom);
        let macroPct = 0;
        let microPct = 0;
        let liquidPct = 0;
        let premixPct = 0;
        let basemixPct = 0;
        let minBatches = Infinity;
        for (const l of bom.lines || []) {
          const pct = Number(l.inclusionPct || 0);
          const reqKg = (effectiveBase * pct) / 100;
          const nameLower = String(l.materialName || "").trim().toLowerCase();
          const mat = matById.get(l.materialId) || matByName.get(nameLower);
          const kind = classifyIngredientKind(mat || { name: l.materialName, category: l.category, supplierName: l.notes });
          const sector = inferMaterialSector(mat || { name: l.materialName, category: l.category, supplierName: l.notes });
          if (kind === "BASEMIX") basemixPct += pct;
          else if (kind === "PREMIX") premixPct += pct;
          else if (kind === "LIQUID") liquidPct += pct;
          else if (sector.isMicro) microPct += pct;
          else macroPct += pct;
          const onHand = mat ? Number(mat.currentStockKg || 0) : 0;
          const maxB = reqKg > 0 ? Math.floor(onHand / reqKg) : 999;
          if (maxB < minBatches) minBatches = maxB;
        }
        const readyBatches = Number.isFinite(minBatches) ? minBatches : 0;
        if (readyBatches >= 1) readyFormulas += 1;
        const readinessLabel = readyBatches >= 3 ? "Healthy" : readyBatches >= 1 ? "Low Watch" : "Short";
        const parts = [`Raw ${macroPct.toFixed(0)}%`, `Micro ${microPct.toFixed(0)}%`];
        if (liquidPct > 0) parts.push(`Liquid ${liquidPct.toFixed(0)}%`);
        if (premixPct > 0) parts.push(`Premix ${premixPct.toFixed(0)}%`);
        if (basemixPct > 0) parts.push(`Basemix ${basemixPct.toFixed(0)}%`);
        return {
          label: `[${bomMeta.shortLabel.toUpperCase()}] ${displayProductNameForSection(bom.productName, bom.section)} [${bom.section || "—"}]\nBatch ${formatKg(effectiveBase)} kg • ${(bom.lines || []).length} ingr (${parts.join(" / ")})`,
          value: `${readyBatches} batches\n(${readinessLabel})`
        };
      });

      kpiParts.push(`BOM: ${readyFormulas}/${branchBoms.length} ready`);
      tables.push({
        leftHeader: `FEED BOM (${branchBoms.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "READINESS",
        rightHeaderBottom: "MAX BATCHES",
        rows: rows.length ? rows : [{ label: "No Feed BOM formulas in this branch", value: "0" }],
        totalLabel: "READY TO MILL",
        totalValue: `${readyFormulas} / ${branchBoms.length} formulas`
      });
      continue;
    }

    if (modId === "reprocess") {
      const branchReprocess = [...reprocessItems]
        .filter((r) => matchesBranch(r.section, r.productName))
        .sort((a, b) => String(b.returnedDate || "").localeCompare(String(a.returnedDate || "")));
      moduleCounts.reprocess = branchReprocess.length;

      const pendingItems = branchReprocess.filter(
        (r) => !r.flaggedToInventory && String(r.status || "").toLowerCase() !== "damaged"
      );
      const pendingBags = pendingItems.reduce((sum, r) => sum + Number(r.returnedBags || 0), 0);
      const totalRetKg = branchReprocess.reduce((sum, r) => sum + Number(r.returnedWeightKg || 0), 0);

      const rows = branchReprocess.map((r) => ({
        label: `${r.returnedDate || "—"} • ${displayProductNameForSection(r.productName, r.section)}\n${r.returnReason || "Returned"}${r.fastActionNeeded ? " [FAST ACTION]" : ""}${r.drReference ? ` • DR ${r.drReference}` : ""}`,
        value: `${formatBags(r.returnedBags)} bags\n(${formatKg(r.returnedWeightKg)} kg • ${r.status || "Pending"})`
      }));

      kpiParts.push(`Reprocess: ${pendingItems.length} pending`);
      tables.push({
        leftHeader: `REPROCESS (${branchReprocess.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "RETURNED",
        rightHeaderBottom: "BAGS / STATUS",
        rows: rows.length ? rows : [{ label: "No reprocess items in this branch", value: "0" }],
        totalLabel: `PENDING (${pendingItems.length})`,
        totalValue: `${formatBags(pendingBags)} bags (${formatKg(totalRetKg)} kg total)`
      });
      continue;
    }

    if (modId === "customers") {
      const branchOrders = orders.filter((o) => matchesBranch(o.section, o.productName));
      const branchDispatches = dispatches.filter((d) => matchesBranch(d.sourcePlant, d.productName));
      const activeCustNames = new Set(
        [...branchOrders, ...branchDispatches]
          .map((row) => String(row.customer || "").trim().toLowerCase())
          .filter(Boolean)
      );

      // Include every directory customer (for ALL) or active-in-branch customers, plus any customer seen in orders/dispatches
      const customerMap = new Map();
      const registerCustomer = (entry) => {
        const cleanName = String(entry?.name || "").trim();
        if (!cleanName) return;
        const key = cleanName.toLowerCase();
        if (!customerMap.has(key)) {
          customerMap.set(key, {
            name: cleanName,
            priority: Boolean(entry?.priority),
            notes: String(entry?.notes || "").trim()
          });
        }
      };
      for (const c of customers) {
        const key = String(c.name || "").trim().toLowerCase();
        if (isAll || activeCustNames.has(key)) registerCustomer(c);
      }
      for (const row of [...branchOrders, ...branchDispatches]) {
        registerCustomer({ name: row.customer });
      }

      const scopedCustomers = [...customerMap.values()].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      moduleCounts.customers = scopedCustomers.length;

      let withOpenCount = 0;
      let totalAllOpenKg = 0;
      let totalAllOpenBags = 0;
      let totalAllDispKg = 0;
      let totalAllDispBags = 0;

      const rows = scopedCustomers.map((c) => {
        const custKey = c.name.toLowerCase();
        const custOpenOrders = branchOrders.filter(
          (o) =>
            String(o.customer || "").trim().toLowerCase() === custKey &&
            (o.status === "Open" || o.status === "Partially Dispatched")
        );
        if (custOpenOrders.length > 0) withOpenCount += 1;

        let openKg = 0;
        let openBags = 0;
        for (const o of custOpenOrders) {
          const remKg = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
          const prodKey = String(o.productName || "").trim().toLowerCase();
          const bagWt = Math.max(1, Number(o.bagWeightKg || productBagWtMap.get(prodKey) || 25));
          openKg += remKg;
          openBags += bagWt > 0 ? remKg / bagWt : 0;
        }
        totalAllOpenKg += openKg;
        totalAllOpenBags += openBags;

        let dispKg = 0;
        let dispBags = 0;
        for (const d of branchDispatches) {
          if (String(d.customer || "").trim().toLowerCase() !== custKey) continue;
          const netKg = effectiveDispatchWeightKg(d);
          const prodKey = String(d.productName || "").trim().toLowerCase();
          const bagWt = Math.max(1, Number(d.bagWeightKg || productBagWtMap.get(prodKey) || 25));
          const netBags = Math.max(0, Number(d.bagsDispatched || 0) - Number(d.returnedBags || 0));
          const bagsVal = d.returnConfirmed ? netBags : Number(d.bagsDispatched || (bagWt > 0 ? netKg / bagWt : 0));
          dispKg += netKg;
          dispBags += bagsVal;
        }
        totalAllDispKg += dispKg;
        totalAllDispBags += dispBags;

        const openSummary = custOpenOrders.length > 0
          ? `${custOpenOrders.length} open POs (${formatBags(openBags)} bags / ${formatKg(openKg)} kg rem)`
          : "0 open POs";
        return {
          label: `${c.name}${c.priority ? " [PRIORITY]" : ""}\n${openSummary}${c.notes ? ` • ${c.notes}` : ""}`,
          value: `${formatBags(dispBags)} bags\n(${formatKg(dispKg)} kg disp)`
        };
      });

      kpiParts.push(`Customers: ${scopedCustomers.length} (${withOpenCount} open POs)`);
      tables.push({
        leftHeader: `CUSTOMERS (${scopedCustomers.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "DISPATCHED",
        rightHeaderBottom: "BAGS / KG",
        rows: rows.length ? rows : [{ label: "No customers active in this branch", value: "0" }],
        totalLabel: `CUSTOMERS (${scopedCustomers.length} • ${withOpenCount} open POs)`,
        totalValue: `${formatBags(totalAllDispBags)} bags disp (${formatKg(totalAllDispKg)} kg) • Open: ${formatBags(totalAllOpenBags)} bags (${formatKg(totalAllOpenKg)} kg)`
      });
      continue;
    }

    if (modId === "reports") {
      const report = buildPlantReport({
        startDate: asOfDate,
        endDate: asOfDate,
        sectionFilter: activeBranch,
        includedSections: REPORT_SECTION_OPTIONS,
        skus,
        batches,
        dispatches,
        orders,
        schedules,
        summaries
      });
      moduleCounts.reports = 5;
      tables.push({
        leftHeader: `REPORTS DIGEST (${asOfDate})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "SUMMARY",
        rightHeaderBottom: "METRICS",
        rows: [
          {
            label: `Available Stock (${report.filteredSummaries.length} SKUs)`,
            value: `${formatBags(report.totalAvailableBags)} bags\n(${formatKg(report.totalAvailableStockKg)} kg)`
          },
          {
            label: `Active Open Orders (${report.activeOpenOrders.length} POs)`,
            value: `${formatKg(report.totalOpenOrdersKg)} kg`
          },
          {
            label: `Scheduled Milling Runs (${report.filteredSchedules.length})`,
            value: `${formatBags(report.scheduledQueueBags)} bags\n(${report.scheduledActiveCount || 0} active)`
          },
          {
            label: `Dispatched (${report.filteredDispatches.length} trips)`,
            value: `${formatKg(report.totalDispatchedKg)} kg\n(${report.deliveredCount} Del / ${report.heldCount} Held)`
          },
          {
            label: `Production Recovery (${report.filteredBatches.length} batches)`,
            value: `${formatBags(report.totalProducedBags)} bags\n(${Number(report.avgRecoveryPct || 100).toFixed(1)}% avg)`
          }
        ],
        totalLabel: `REPORT SCOPE: ${activeBranch}`,
        totalValue: `Date ${asOfDate}`
      });
      continue;
    }

    if (modId === "agri_bot") {
      const branchSummaries = (summaries || []).filter((s) =>
        matchesBranch(s.sku?.section || s.section, s.sku?.productName || s.productName)
      );
      const branchOrders = orders.filter((o) => matchesBranch(o.section, o.productName));
      const branchDispatches = dispatches.filter((d) => matchesBranch(d.sourcePlant, d.productName));
      const branchBatches = batches.filter((b) => matchesBranch(b.section, b.productName));
      const branchSchedules = schedules.filter((s) => matchesBranch(s.section, s.productName));
      const branchReprocess = reprocessItems.filter((r) => matchesBranch(r.section, r.productName));
      const branchKpis = isAll && kpis
        ? kpis
        : computeKpis({
            summaries: branchSummaries,
            orders: branchOrders,
            dispatches: branchDispatches,
            batches: branchBatches,
            rawMaterials,
            schedules: branchSchedules
          });

      const insight = buildLocalAgriBotInsight({
        kpis: branchKpis,
        summaries: branchSummaries,
        orders: branchOrders,
        dispatches: branchDispatches,
        batches: branchBatches,
        rawMaterials,
        schedules: branchSchedules,
        boms: boms.filter((bom) => matchesBranch(bom.section, bom.productName)),
        reprocessItems: branchReprocess
      });
      const rows = [
        {
          label: `Executive Brief\n${insight.executiveSummary}`,
          value: `${Number(branchKpis.criticalSkus || 0)} crit`
        }
      ];
      for (const a of insight.stockoutAlerts || []) {
        rows.push({ label: `Stock Alert: ${a}`, value: "Stockout" });
      }
      for (const a of insight.orderPriorityAlerts || []) {
        rows.push({ label: `Order Priority: ${a}`, value: "Order" });
      }
      for (const a of insight.recoveryWarnings || []) {
        rows.push({ label: `Recovery / Hold: ${a}`, value: "Recovery" });
      }
      for (const a of insight.rawMaterialAlerts || []) {
        rows.push({ label: `Raw Watch: ${a}`, value: "Raw Mat" });
      }
      for (const a of insight.shiftRecommendations || []) {
        rows.push({ label: `Shift Plan: ${a}`, value: "Action" });
      }
      moduleCounts.agri_bot = Math.max(0, rows.length - 1);
      tables.push({
        leftHeader: `10K AGRI BOT${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "SIGNAL",
        rightHeaderBottom: "PRIORITY",
        rows,
        totalLabel: "BOT ALERTS",
        totalValue: `${moduleCounts.agri_bot} insights`
      });
      continue;
    }

    if (modId === "team_access") {
      const pendingInvites = workspaceInvites.filter((inv) => inv.status === "Pending");
      const ownerLabel =
        state.ownerEmail ||
        workspaceInvites.find((inv) => inv.ownerEmail)?.ownerEmail ||
        state.user?.email ||
        "Workspace Owner";
      const rows = [
        {
          label: `Workspace Owner\n${ownerLabel}`,
          value: "Admin"
        },
        ...teamMembers.map((m) => ({
          label: `${m.displayName || m.email || "Member"}\n${m.email || ""}`,
          value: resolveRole(m.role).label
        }))
      ];
      moduleCounts.team_access = rows.length;
      tables.push({
        leftHeader: "TEAM & ACCESS (WORKSPACE-WIDE)",
        rightHeaderTop: "ROLE",
        rightHeaderBottom: "ACCESS",
        rows,
        totalLabel: `TEAM (${rows.length} MEMBERS)`,
        totalValue: `${pendingInvites.length} pending invites`
      });
      continue;
    }

    if (modId === "history") {
      const scopedHistory = breadcrumbs.filter((b) => {
        if (isAll) return true;
        const hay = `${b.action || ""} ${b.details || ""} ${b.category || ""} ${b.screenTab || ""}`.toLowerCase();
        return hay.includes(branchLower);
      });
      moduleCounts.history = scopedHistory.length;
      const rows = scopedHistory.map((b) => ({
        label: `${b.dateStr || ""} ${b.timeLabel || ""} • [${b.category || "System"}]\n${b.action || ""}${b.details ? ` — ${b.details}` : ""}`,
        value: String(b.severity || "Info")
      }));
      tables.push({
        leftHeader: `HISTORY (${scopedHistory.length})${isAll ? "" : ` • ${activeBranch.toUpperCase()}`}`,
        rightHeaderTop: "SEVERITY",
        rightHeaderBottom: "AUDIT",
        rows: rows.length
          ? rows
          : [{ label: `No audit entries mentioning ${activeBranch}`, value: "0" }],
        totalLabel: `AUDIT TRAIL (${scopedHistory.length})`,
        totalValue: `Showing all ${scopedHistory.length}`
      });
    }
  }

  const branchSlug = activeBranch.replace(/\s+/g, "_");
  const stamp = formatSnapshotStamp(now);
  const selectedLabels = cleanModules.map((id) => SNAPSHOT_TAB_META_BY_ID.get(id)?.shortLabel || id);
  const tabsSubtitle =
    selectedLabels.length === SNAPSHOT_TAB_OPTIONS.length
      ? `All ${selectedLabels.length} Tabs`
      : selectedLabels.length > 0
      ? selectedLabels.join(", ")
      : "None Selected";

  return {
    title: "10K AGRI FEEDS – BULACAN PLANT SNAPSHOT",
    subtitle: `Date: ${asOfDate}  •  Branch: ${activeBranch === "ALL" ? "ALL PLANTS" : activeBranch}  •  Tabs: ${tabsSubtitle}`,
    kpiSummary: kpiParts.join("   |   "),
    tables,
    activeBranch,
    selectedModules: cleanModules,
    moduleCounts,
    fileName: `Bulacan_Snapshot_${branchSlug}_${asOfDate}_${stamp}.jpg`
  };
}

function formatSnapshotStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${y}${m}${d}_${hh}${mm}${ss}`;
}

export function buildPlantSnapshotPayload(report, targetPlantSection = null, now = new Date()) {
  const inc = new Set(report.includedSections || REPORT_SECTION_OPTIONS);
  const includes = (name) => inc.has(name);
  const targetLower = targetPlantSection ? String(targetPlantSection).toLowerCase() : null;
  const matchesTarget = (sec) => !targetLower || String(sec || "").toLowerCase() === targetLower;

  const invDayTag =
    report.isDailyReport && report.startDate === todayIsoDate(now)
      ? "TODAY"
      : report.isDailyReport
      ? report.startDate
      : `${report.startDate} to ${report.endDate}`;
  const periodLabel = report.isDailyReport
    ? `Date: ${report.startDate}`
    : `Period: ${report.startDate} to ${report.endDate}`;
  const scopePlant = targetPlantSection || report.sectionFilter || "ALL";

  const productRows = Array.isArray(report.productRows) && report.productRows.length
    ? report.productRows
    : (report.filteredSummaries || []).map((s) => ({
        productName: s.sku?.productName || "",
        section: s.sku?.section || "",
        availableBags: s.availableBags || 0,
        availableStockKg: s.availableStockKg || 0
      }));

  const tables = [];

  if (includes("Inventory")) {
    const rowsBySection = new Map();
    for (const r of productRows) {
      if (!matchesTarget(r.section)) continue;
      if (!rowsBySection.has(r.section)) rowsBySection.set(r.section, []);
      rowsBySection.get(r.section).push(r);
    }
    const sectionOrder = orderedSectionsForNames(rowsBySection.keys());
    for (const sectionName of sectionOrder) {
      const rows = rowsBySection.get(sectionName) || [];
      const secSummary = (report.sectionSummaries || []).find(
        (s) => String(s.section || "").toLowerCase() === sectionName.toLowerCase()
      );
      const secBags = secSummary
        ? secSummary.totalAvailableBags
        : rows.reduce((sum, r) => sum + Math.max(0, Number(r.availableBags || 0)), 0);
      const secKg = secSummary
        ? secSummary.totalAvailableStockKg
        : rows.reduce((sum, r) => sum + Math.max(0, Number(r.availableStockKg || 0)), 0);
      tables.push({
        leftHeader: sectionName.toUpperCase(),
        rightHeaderTop: "AVAILABLE",
        rightHeaderBottom: `INVENTORY (${invDayTag})`,
        rows: rows.map((r) => ({
          label: displayProductNameForSection(r.productName, sectionName),
          value: formatBags(r.availableBags)
        })),
        totalLabel: `TOTAL ${sectionName}`,
        totalValue: `${formatBags(secBags)} bags (${formatKg(secKg)} kg)`
      });
    }
  }

  if (!includes("Inventory") || tables.length === 0) {
    if (includes("Recovery")) {
      const sections = (report.sectionSummaries || []).filter((s) => matchesTarget(s.section));
      for (const sec of sections) {
        const batches = sec.batches || [];
        tables.push({
          leftHeader: `${sec.section} PRODUCTION`,
          rightHeaderTop: "RECOVERED",
          rightHeaderBottom: "BAGS / KG",
          rows: !batches.length
            ? [{ label: "No production batches logged", value: "-" }]
            : batches.map((b) => {
                const custList = Array.isArray(b.scheduledForCustomers)
                  ? b.scheduledForCustomers.map((c) => String(c || "").trim()).filter(Boolean)
                  : [];
                const custNote = custList.length ? ` • For: ${[...new Set(custList)].join(", ")}` : "";
                const remarksNote = b.remarks && String(b.remarks).trim() ? ` • ${b.remarks}` : "";
                return {
                  label: `${b.date} • ${displayProductNameForSection(b.productName, sec.section)}\nRecovery: ${Number(b.recoveryPct || 100).toFixed(1)}% • Expected: ${formatKg(b.expectedWeightKg)} kg • Var: ${formatKg(b.varianceKg)} kg${remarksNote}${custNote}`,
                  value: `${b.bagsProduced} bags\n(${formatKg(b.actualRecoveredKg)} kg)`
                };
              }),
          totalLabel: "TOTAL PRODUCED",
          totalValue: `${sec.totalBags} bags\n(${formatKg(sec.totalRecoveredKg)} kg)`
        });
      }
    }

    if (includes("Dispatches")) {
      const dispatches = report.filteredDispatches || report.dispatches || [];
      tables.push({
        leftHeader: `DISPATCHES (${dispatches.length})`,
        rightHeaderTop: "DISPATCHED",
        rightHeaderBottom: "KG / BAGS",
        rows: !dispatches.length
          ? [{ label: "No dispatches in period", value: "-" }]
          : dispatches.map((d) => {
              const fleet = [d.driverName, d.truckNumber].map((x) => String(x || "").trim()).filter(Boolean).join(" / ");
              const fleetPart = fleet ? ` • Fleet: ${fleet}` : "";
              const linkedOrder =
                (report.filteredOrders || report.orders || []).find((o) => o.id && o.id === d.linkedOrderId) ||
                (report.activeOpenOrders || []).find((o) => o.id && o.id === d.linkedOrderId);
              const orderPart = linkedOrder?.orderCode ? ` • PO: ${linkedOrder.orderCode}` : "";
              const plantPart = d.sourcePlant && String(d.sourcePlant).trim() ? ` • ${d.sourcePlant}` : "";
              const remarksPart = d.remarks && String(d.remarks).trim() ? ` • ${d.remarks}` : "";
              return {
                label: `DR ${d.drReference} • ${d.customer}${orderPart}\n${d.productName}${plantPart}\nDate: ${d.date} • Status: ${resolvedDispatchStatus(d)}${fleetPart}${remarksPart}`,
                value: `${formatKg(effectiveDispatchWeightKg(d))} kg\n(${d.bagsDispatched} bags)`
              };
            }),
        totalLabel: "TOTAL DISPATCHED",
        totalValue: `${formatKg(report.totalDispatchedKg)} kg`
      });
    }

    if (includes("Orders")) {
      const openOrders = report.activeOpenOrders || [];
      tables.push({
        leftHeader: `ACTIVE OPEN ORDERS (${openOrders.length})`,
        rightHeaderTop: "REMAINING",
        rightHeaderBottom: "WEIGHT (KG)",
        rows: !openOrders.length
          ? [{ label: "No active open orders", value: "-" }]
          : openOrders.map((o) => {
              const remKg = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
              const bagWt = Number(o.bagWeightKg || 0);
              const remBags = bagWt > 0 ? remKg / bagWt : 0;
              const tags = [];
              if (o.priority) tags.push("PRIORITY");
              if (o.rushOrder) tags.push("RUSH");
              const tagSuffix = tags.length ? ` [${tags.join(" • ")}]` : "";
              const sentPart = Number(o.dispatchedWeightKg || 0) > 0 ? ` • Sent: ${formatKg(o.dispatchedWeightKg)} kg` : "";
              return {
                label: `${o.orderCode}${tagSuffix} • ${o.customer}\n${o.productName}\nOrdered: ${o.orderedBags} bags (${formatKg(o.totalWeightKg)} kg)${sentPart} • Due: ${o.dueDate} • ${o.status}`,
                value: `${formatKg(remKg)} kg\n(${formatBags(remBags)} bags)`
              };
            }),
        totalLabel: "TOTAL OPEN ORDERS",
        totalValue: `${formatKg(report.totalOpenOrdersKg)} kg`
      });
    }

    if (includes("Schedule")) {
      const allSchedules = report.filteredSchedules || report.schedules || [];
      const filteredSchedules = allSchedules.filter((s) => matchesTarget(s.section));
      const totalSchedBags = filteredSchedules.reduce((sum, s) => sum + Number(s.targetBags || 0), 0);
      tables.push({
        leftHeader: `SCHEDULED RUNS (${filteredSchedules.length})`,
        rightHeaderTop: "TARGET",
        rightHeaderBottom: "BAGS / STATUS",
        rows: !filteredSchedules.length
          ? [{ label: "No scheduled runs in period", value: "-" }]
          : filteredSchedules.map((s) => {
              const codes = [
                ...(Array.isArray(s.linkedOrderCodes) ? s.linkedOrderCodes : []),
                s.linkedOrderCode
              ]
                .map((c) => String(c || "").trim())
                .filter(Boolean);
              const uniqueCodes = [...new Set(codes)];
              const ordTag = uniqueCodes.length ? ` • POs: ${uniqueCodes.join(", ")}` : "";
              const remarksPart = s.lineRemarks && String(s.lineRemarks).trim() ? ` • ${s.lineRemarks}` : "";
              return {
                label: `${s.scheduledDate} • ${s.section}\n${displayProductNameForSection(s.productName, s.section)}\n${s.priority}${remarksPart}${ordTag}`,
                value: `${s.targetBags} bags\n(${s.status})`
              };
            }),
        totalLabel: "TOTAL SCHEDULED",
        totalValue: `${totalSchedBags} bags (${filteredSchedules.length} runs)`
      });
    }
  }

  const kpiParts = [];
  if (includes("Inventory")) {
    const filteredRows = productRows.filter((r) => matchesTarget(r.section));
    const bags = filteredRows.reduce((sum, r) => sum + Math.max(0, Number(r.availableBags || 0)), 0);
    const kg = filteredRows.reduce((sum, r) => sum + Math.max(0, Number(r.availableStockKg || 0)), 0);
    kpiParts.push(`Available: ${formatBags(bags)} bags (${formatKg(kg)} kg)`);
  }
  if (includes("Recovery")) {
    const filteredSecs = (report.sectionSummaries || []).filter((s) => matchesTarget(s.section));
    const bags = targetPlantSection ? filteredSecs.reduce((sum, s) => sum + Number(s.totalBags || 0), 0) : report.totalProducedBags;
    const kg = targetPlantSection ? filteredSecs.reduce((sum, s) => sum + Number(s.totalRecoveredKg || 0), 0) : report.totalRecoveredKg;
    kpiParts.push(`Produced: ${bags}b (${formatKg(kg)} kg)`);
  }
  if (includes("Dispatches") && !targetPlantSection) {
    const dispatches = report.filteredDispatches || report.dispatches || [];
    kpiParts.push(`Dispatched: ${formatKg(report.totalDispatchedKg)} kg (${dispatches.length} trips)`);
  }
  if (includes("Orders") && !targetPlantSection) {
    kpiParts.push(`Open Orders: ${formatKg(report.totalOpenOrdersKg)} kg`);
  }
  if (includes("Schedule")) {
    const allSchedules = report.filteredSchedules || report.schedules || [];
    const filteredSchedules = allSchedules.filter((s) => matchesTarget(s.section));
    const activeScheds = filteredSchedules.filter((s) => String(s.status || "").toLowerCase() !== "completed");
    const activeBags = activeScheds.reduce((sum, s) => sum + Number(s.targetBags || 0), 0);
    kpiParts.push(`Schedule: ${filteredSchedules.length} runs (${activeScheds.length} active / ${activeBags}b)`);
  }

  const stamp = formatSnapshotStamp(now);
  const plantSlug = String(scopePlant).replace(/ /g, "_");
  const fileName = `Bulacan_Snapshot_${plantSlug}_${report.startDate}_${stamp}.jpg`;

  return {
    title: "10K AGRI FEEDS - BULACAN PLANT",
    subtitle: `${periodLabel}  •  Plant: ${scopePlant}`,
    kpiSummary: kpiParts.join("   |   "),
    tables,
    fileName
  };
}

export function buildDailyLogSnapshotPayload(dayLog, sectionFilter = "ALL", targetPlantSection = null, now = new Date()) {
  const invTag = dayLog.isToday ? "TODAY" : dayLog.date;
  const effectiveFilter = targetPlantSection || sectionFilter || "ALL";
  const targetLower = targetPlantSection ? String(targetPlantSection).toLowerCase() : null;
  const filteredSkus = (dayLog.skuRows || []).filter(
    (r) =>
      (sectionFilter === "ALL" || r.sku?.section === sectionFilter) &&
      (!targetLower || String(r.sku?.section || "").toLowerCase() === targetLower)
  );

  const rowsBySection = new Map();
  for (const r of filteredSkus) {
    const sec = r.sku?.section || "";
    if (!rowsBySection.has(sec)) rowsBySection.set(sec, []);
    rowsBySection.get(sec).push(r);
  }
  const sectionOrder = orderedSectionsForNames(rowsBySection.keys());

  const tables = sectionOrder.map((sectionName) => {
    const rows = rowsBySection.get(sectionName) || [];
    const secBags = rows.reduce((sum, r) => sum + Math.max(0, Number(r.closingBags || 0)), 0);
    const secKg = rows.reduce((sum, r) => sum + Math.max(0, Number(r.closingStockKg || 0)), 0);
    return {
      leftHeader: sectionName.toUpperCase(),
      rightHeaderTop: "CLOSING",
      rightHeaderBottom: `INVENTORY (${invTag})`,
      rows: rows.map((row) => ({
        label: displayProductNameForSection(row.sku?.productName, sectionName),
        value: formatBags(row.closingBags)
      })),
      totalLabel: `TOTAL ${sectionName}`,
      totalValue: `${formatBags(secBags)} bags (${formatKg(secKg)} kg)`
    };
  });

  const totalBags = filteredSkus.reduce((sum, r) => sum + Math.max(0, Number(r.closingBags || 0)), 0);
  const totalKg = filteredSkus.reduce((sum, r) => sum + Math.max(0, Number(r.closingStockKg || 0)), 0);
  const stamp = formatSnapshotStamp(now);
  const plantSlug = String(effectiveFilter).replace(/ /g, "_");
  const fileName = `Bulacan_Daily_Snapshot_${plantSlug}_${dayLog.date}_${stamp}.jpg`;

  return {
    title: "10K AGRI FEEDS - DAILY LOG SNAPSHOT",
    subtitle: `Date: ${dayLog.date}  •  Plant: ${effectiveFilter}`,
    kpiSummary: `Closing Stock: ${formatBags(totalBags)} bags (${formatKg(totalKg)} kg)   |   Day Prod: ${formatKg(dayLog.totalProducedDayKg)} kg   |   Day Disp: ${formatKg(dayLog.totalDispatchedDayKg)} kg`,
    tables,
    fileName
  };
}

export function wrapTextLines(text, maxWidth, measureText) {
  if (!text) return [""];
  const safeMaxW = Math.max(24, Number(maxWidth || 24));
  const out = [];
  for (const rawParagraph of String(text).split("\n")) {
    const trimmed = rawParagraph.trim();
    if (!trimmed) {
      out.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    const flushWordByChar = (longWord) => {
      let chunk = "";
      for (const ch of longWord) {
        const candidate = chunk + ch;
        if (chunk && measureText(candidate) > safeMaxW) {
          out.push(chunk);
          chunk = ch;
        } else {
          chunk = candidate;
        }
      }
      if (chunk) current = chunk;
    };
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureText(candidate) <= safeMaxW) {
        current = candidate;
      } else {
        if (current) {
          out.push(current);
          current = "";
        }
        if (measureText(word) <= safeMaxW) {
          current = word;
        } else {
          flushWordByChar(word);
        }
      }
    }
    if (current) out.push(current);
  }
  return out.length ? out : [""];
}

export function isAppCheckOrAuthError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("app check") ||
    msg.includes("app-check") ||
    msg.includes("[401]") ||
    msg.includes("unauthenticated") ||
    msg.includes("[403]") ||
    msg.includes("permission_denied") ||
    msg.includes("token is invalid")
  );
}

export function isCloudAiFallbackableError(err, hasPersonalKey = false) {
  if (isAppCheckOrAuthError(err)) return true;
  if (hasPersonalKey) return false;
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("ai/fetch-error") ||
    msg.includes("firebasevertexai") ||
    msg.includes("generativelanguage") ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("not found") ||
    msg.includes("[404]") ||
    msg.includes("[400]") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("empty response")
  );
}

function summarizeAgriBotState({
  kpis = {},
  summaries = [],
  batches = [],
  schedules = [],
  orders = [],
  dispatches = [],
  rawMaterials = [],
  boms = [],
  reprocessItems = [],
  plantSettings = null,
  plantSections = null
}) {
  const safeSummaries = Array.isArray(summaries) ? summaries : [];
  const safeBatches = Array.isArray(batches) ? batches : [];
  const safeSchedules = Array.isArray(schedules) ? schedules : [];
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safeDispatches = Array.isArray(dispatches) ? dispatches : [];
  const safeRaw = Array.isArray(rawMaterials) ? rawMaterials : [];
  const safeBoms = Array.isArray(boms) ? boms : [];
  const safeReprocess = Array.isArray(reprocessItems) ? reprocessItems : [];
  const activePlants = Array.isArray(plantSections) && plantSections.length
    ? sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true })
    : resolveWorkspacePlants({
        plantSettings,
        skus: safeSummaries.map((s) => s?.sku).filter(Boolean),
        batches: safeBatches,
        schedules: safeSchedules,
        boms: safeBoms,
        dispatches: safeDispatches,
        reprocessItems: safeReprocess
      });

  const summaryByProduct = new Map();
  for (const s of safeSummaries) {
    const key = String(s.sku?.productName || "").trim().toLowerCase();
    if (key) summaryByProduct.set(key, s);
  }

  const activeSchedules = safeSchedules.filter(
    (sc) => sc.status !== "Completed" && sc.status !== "Cancelled"
  );
  const activeSchedBagsByProduct = new Map();
  for (const sc of activeSchedules) {
    const key = String(sc.productName || "").trim().toLowerCase();
    if (key) {
      activeSchedBagsByProduct.set(key, (activeSchedBagsByProduct.get(key) || 0) + Number(sc.targetBags || 0));
    }
  }

  const sectionStats = activePlants.map((sec) => {
    const secUpper = sec.toUpperCase();
    const secSums = safeSummaries.filter((s) => String(s.sku?.section || "").toUpperCase() === secUpper);
    const availKg = secSums.reduce((sum, s) => sum + Math.max(0, Number(s.availableStockKg || 0)), 0);
    const availBags = secSums.reduce((sum, s) => sum + Math.max(0, Number(s.availableBags || 0)), 0);
    const openOrdKg = secSums.reduce((sum, s) => sum + Math.max(0, Number(s.openOrdersKg || 0)), 0);
    const criticalCount = secSums.filter((s) => s.status === "Critical").length;
    const secBatches = safeBatches.filter((b) => String(b.section || "").toUpperCase() === secUpper);
    const expKg = secBatches.reduce((sum, b) => sum + Number(b.expectedWeightKg || 0), 0);
    const actKg = secBatches.reduce((sum, b) => sum + Number(b.actualRecoveredKg || 0), 0);
    const avgRec = expKg > 0 ? (actKg / expKg) * 100 : 100;
    const schedBags = activeSchedules
      .filter((sc) => String(sc.section || "").toUpperCase() === secUpper)
      .reduce((sum, sc) => sum + Number(sc.targetBags || 0), 0);
    return { section: sec, skuCount: secSums.length, criticalCount, availKg, availBags, openOrdKg, avgRec, schedBags };
  });

  const rankedUrgentSkus = safeSummaries
    .map((s) => {
      const availKg = Number(s.availableStockKg || 0);
      const openOrdKg = Number(s.openOrdersKg || 0);
      const shortfallKg = Math.max(0, openOrdKg - Math.max(0, availKg));
      const schedBags = activeSchedBagsByProduct.get(String(s.sku?.productName || "").trim().toLowerCase()) || 0;
      const suggestedBags = Number(s.suggestedBags || 0);
      const unscheduledBags = Math.max(0, suggestedBags - schedBags);
      return { ...s, shortfallKg, schedBags, unscheduledBags };
    })
    .filter((s) => s.status !== "Healthy" || s.openOrdersKg > 0 || s.netProductionNeededKg > 0)
    .sort((a, b) => {
      if ((a.status === "Critical") !== (b.status === "Critical")) return a.status === "Critical" ? -1 : 1;
      if (b.shortfallKg !== a.shortfallKg) return b.shortfallKg - a.shortfallKg;
      const covA = Number.isFinite(a.daysOfCover) ? a.daysOfCover : 9999;
      const covB = Number.isFinite(b.daysOfCover) ? b.daysOfCover : 9999;
      if (covA !== covB) return covA - covB;
      return Number(b.netProductionNeededKg || 0) - Number(a.netProductionNeededKg || 0);
    });

  const openOrders = safeOrders
    .filter((o) => o.status !== "Fulfilled" && o.status !== "Cancelled")
    .map((o) => {
      const remKg = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
      const bagW = Number(o.bagWeightKg || 25) > 0 ? Number(o.bagWeightKg) : 25;
      const remBags = remKg / bagW;
      const prodSum = summaryByProduct.get(String(o.productName || "").trim().toLowerCase());
      const availKg = Math.max(0, Number(prodSum?.availableStockKg || 0));
      const shortfallKg = Math.max(0, remKg - availKg);
      const shortfallBags = Math.ceil(shortfallKg / bagW);
      const schedBags = activeSchedBagsByProduct.get(String(o.productName || "").trim().toLowerCase()) || 0;
      return {
        ...o,
        remKg,
        remBags,
        availKg,
        shortfallKg,
        shortfallBags,
        schedBags,
        section: prodSum?.sku?.section || activePlants[0] || PLANT_SECTIONS[0],
        lineRemarks: prodSum?.sku?.defaultRemarks || "MIXING/CONVEYOR"
      };
    })
    .sort((a, b) => {
      if (Boolean(b.rushOrder) !== Boolean(a.rushOrder)) return b.rushOrder ? 1 : -1;
      if (Boolean(b.priority) !== Boolean(a.priority)) return b.priority ? 1 : -1;
      const dCmp = String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999"));
      if (dCmp !== 0) return dCmp;
      return b.shortfallKg - a.shortfallKg;
    });

  const lowRecBatches = safeBatches
    .filter((b) => Number(b.recoveryPct ?? 100) < 98.5)
    .sort((a, b) => Number(a.recoveryPct ?? 100) - Number(b.recoveryPct ?? 100));

  const heldDispatches = safeDispatches.filter(
    (d) => Boolean(d.isHeld) || String(d.dispatchStatus || "").toLowerCase() === "held"
  );
  const returnedDispatches = safeDispatches.filter(
    (d) => Boolean(d.hasReturn) || Boolean(d.returnConfirmed) || String(d.dispatchStatus || "").toLowerCase() === "returned"
  );
  const activeReprocess = safeReprocess.filter(
    (r) => !r.flaggedToInventory && r.status !== "Flagged to Inventory"
  );

  const rawForecasts = safeRaw.length > 0
    ? computeRawMaterialForecasts({ materials: safeRaw, batches: safeBatches, schedules: safeSchedules, boms: safeBoms })
    : [];
  const urgentRaw = rawForecasts.filter((f) => f.status !== "Healthy");

  return {
    kpis,
    safeSummaries,
    safeBatches,
    activeSchedules,
    sectionStats,
    rankedUrgentSkus,
    openOrders,
    lowRecBatches,
    heldDispatches,
    returnedDispatches,
    activeReprocess,
    rawForecasts,
    urgentRaw,
    boms: safeBoms
  };
}

export function buildAiPlantContextSnapshot({
  kpis = {},
  summaries = [],
  batches = [],
  schedules = [],
  orders = [],
  dispatches = [],
  rawMaterials = [],
  boms = [],
  reprocessItems = []
}) {
  const snap = summarizeAgriBotState({
    kpis,
    summaries,
    batches,
    schedules,
    orders,
    dispatches,
    rawMaterials,
    boms,
    reprocessItems
  });

  const criticalSkusCount = Number(
    kpis.criticalSkus ??
      kpis.criticalSkuCount ??
      snap.safeSummaries.filter((s) => s.status === "Critical").length
  );
  const skusNeedingProdCount = Number(
    kpis.skusNeedingProd ??
      snap.safeSummaries.filter((s) => Number(s.netProductionNeededKg || 0) > 0).length
  );

  const lines = [
    `KPIs: TotalAvail=${formatKg(kpis.totalStockKg)}kg (${formatBags(kpis.totalBags)} bags), TotalDispatched=${formatKg(kpis.totalDispatchedKg)}kg, OpenOrders=${formatKg(kpis.openOrderKg)}kg, AvgRecovery=${Number(kpis.avgRecoveryPct ?? 100).toFixed(2)}%, SKUsNeedingProd=${skusNeedingProdCount}, CriticalSKUs=${criticalSkusCount}, ActiveOrders=${snap.openOrders.length}, ActiveSched=${snap.activeSchedules.length}`
  ];

  lines.push("Plant Sections Overview:");
  for (const sec of snap.sectionStats) {
    lines.push(
      `- ${sec.section}: ${sec.skuCount} SKUs (${sec.criticalCount} critical), Avail=${formatKg(sec.availKg)}kg (${formatBags(sec.availBags)} bags), OpenOrd=${formatKg(sec.openOrdKg)}kg, ActiveSched=${sec.schedBags}b, AvgRec=${sec.avgRec.toFixed(2)}%`
    );
  }

  lines.push(`Urgent / Critical / Watch & Order-Active SKUs (${snap.rankedUrgentSkus.length} of ${snap.safeSummaries.length} total):`);
  for (const s of snap.rankedUrgentSkus.slice(0, 40)) {
    const cover = !Number.isFinite(s.daysOfCover) ? "No recent dispatch" : `${Number(s.daysOfCover).toFixed(1)}d`;
    lines.push(
      `- ${s.sku.productName} [${s.sku.section}]: Avail=${formatKg(s.availableStockKg)}kg (${formatBags(s.availableBags)}b), OpenOrd=${formatKg(s.openOrdersKg)}kg, Shortfall=${formatKg(s.shortfallKg)}kg, AvgDisp=${formatKg(s.avgDailyDispatchKg)}kg/d, Cover=${cover}, NetNeeded=${formatKg(s.netProductionNeededKg)}kg (${s.suggestedBags}b), Sched=${s.schedBags}b, UnschedGap=${s.unscheduledBags}b, Status=${s.status}, Line=${s.sku.defaultRemarks || ""}`
    );
  }
  const healthySkus = snap.safeSummaries.filter((s) => s.status === "Healthy" && Number(s.openOrdersKg || 0) <= 0);
  if (healthySkus.length > 0) {
    const topHealthy = [...healthySkus]
      .sort((a, b) => Number(b.availableStockKg || 0) - Number(a.availableStockKg || 0))
      .slice(0, 8)
      .map((s) => `${s.sku.productName}: ${formatBags(s.availableBags)}b (${formatKg(s.availableStockKg)}kg)`)
      .join("; ");
    lines.push(`Healthy Stocked SKUs (${healthySkus.length}): ${topHealthy}`);
  }

  lines.push(`Active Customer Orders (${snap.openOrders.length}):`);
  if (snap.openOrders.length === 0) {
    lines.push("- None");
  } else {
    for (const o of snap.openOrders.slice(0, 25)) {
      const flags = [o.rushOrder ? "RUSH" : "", o.priority ? "PRIORITY" : ""].filter(Boolean).join(",") || "Standard";
      lines.push(
        `- ${o.orderCode} | ${o.customer} | ${o.productName} | Rem=${formatKg(o.remKg)}kg (${formatBags(o.remBags)}b) of ${formatKg(o.totalWeightKg)}kg | Due=${o.dueDate} | ${o.status} | Flags=${flags} | StockShortfall=${formatKg(o.shortfallKg)}kg`
      );
    }
  }

  const totalVarKg = snap.safeBatches.reduce((sum, b) => sum + Number(b.varianceKg || 0), 0);
  lines.push(`Total Production Batches=${snap.safeBatches.length}, CumulativeVariance=${formatKg(totalVarKg)}kg`);
  lines.push(
    `Low Recovery Batches (<98.5%): ${
      snap.lowRecBatches.length === 0
        ? "None"
        : snap.lowRecBatches
            .slice(0, 15)
            .map((b) => `${b.date} ${b.productName}: ${Number(b.recoveryPct || 0).toFixed(2)}% (${formatKg(b.varianceKg)}kg)`)
            .join("; ")
    }`
  );

  lines.push(`Active Scheduled Queue (${snap.activeSchedules.length}):`);
  if (snap.activeSchedules.length === 0) {
    lines.push("- None");
  } else {
    for (const sc of snap.activeSchedules.slice(0, 15)) {
      const poStr = Array.isArray(sc.linkedOrderCodes) && sc.linkedOrderCodes.length
        ? ` | POs=${sc.linkedOrderCodes.join(",")}`
        : sc.linkedOrderCode
          ? ` | POs=${sc.linkedOrderCode}`
          : "";
      lines.push(
        `- ${sc.scheduledDate} | ${sc.section} | ${sc.productName} | ${sc.targetBags} bags (${formatKg(sc.expectedWeightKg)}kg) | ${sc.lineRemarks} | ${sc.priority} | ${sc.status}${poStr}`
      );
    }
  }

  lines.push(
    `Dispatches & Gate Status: TotalDispatches=${dispatches.length}, HeldLoads=${snap.heldDispatches.length}, ReturnedDispatches=${snap.returnedDispatches.length}, ActiveReprocessQueue=${snap.activeReprocess.length}`
  );
  for (const d of snap.heldDispatches.slice(0, 8)) {
    lines.push(`- HELD DR ${d.drReference} | ${d.customer} | ${d.productName} | ${formatKg(d.totalWeightKg)}kg | Remarks=${d.heldRemarks || ""}`);
  }
  for (const r of snap.activeReprocess.slice(0, 10)) {
    lines.push(`- REPROCESS ${r.status}: ${r.productName} [${r.section}] | ${r.returnedBags}b (${formatKg(r.returnedWeightKg)}kg) | Reason=${r.returnReason} | FastAction=${Boolean(r.fastActionNeeded)}`);
  }

  if (rawMaterials.length > 0) {
    lines.push(
      `Raw Materials Alert Watch (${snap.urgentRaw.length}/${rawMaterials.length}): ${
        snap.urgentRaw.length === 0
          ? "All raw materials healthy"
          : snap.urgentRaw
              .slice(0, 15)
              .map((f) => {
                const usedIn = snap.boms
                  .filter((bom) => (bom.lines || []).some((l) => l.materialId === f.material.id || String(l.materialName || "").toLowerCase() === String(f.material.name || "").toLowerCase()))
                  .slice(0, 3)
                  .map((b) => b.productName)
                  .join(",");
                const bomPart = usedIn ? `, UsedIn=[${usedIn}]` : "";
                return `${f.material.name} (${formatKg(f.material.currentStockKg)}kg on hand, ${f.projectedRunOutLabel}, Lead=${f.material.leadTimeDays}d, RecRestock=${formatKg(f.recommendedRestockKg)}kg, ${f.status}${bomPart})`;
              })
              .join("; ")
      }`
    );
  }

  return lines.join("\n");
}

export function buildLocalAgriBotInsight(payload = {}) {
  const snap = summarizeAgriBotState(payload);
  const kpis = snap.kpis || {};
  const criticalSkusCount = Number(
    kpis.criticalSkus ??
      kpis.criticalSkuCount ??
      snap.safeSummaries.filter((s) => s.status === "Critical").length
  );
  const zeroStockCount = snap.safeSummaries.filter((s) => Number(s.availableStockKg || 0) <= 0).length;
  const unscheduledCritical = snap.rankedUrgentSkus.filter((s) => s.unscheduledBags > 0);
  const totalUnschedBags = unscheduledCritical.reduce((sum, s) => sum + s.unscheduledBags, 0);

  const executiveSummary =
    `Bulacan Plant holds ${formatKg(kpis.totalStockKg)} kg (${formatBags(kpis.totalBags)} bags) across ${snap.safeSummaries.length} SKUs, ` +
    `with ${criticalSkusCount} critical SKUs (${zeroStockCount} at zero stock) and ${snap.openOrders.length} active customer POs totaling ${formatKg(kpis.openOrderKg)} kg. ` +
    `Average production recovery stands at ${Number(kpis.avgRecoveryPct ?? 100).toFixed(2)}% across ${snap.safeBatches.length} batches, ` +
    `with ${snap.activeSchedules.length} active scheduled runs and ${formatBags(totalUnschedBags)} bags of unscheduled production deficit.`;

  const stockoutAlerts = snap.rankedUrgentSkus.slice(0, 8).map((s) => {
    const covLabel = !Number.isFinite(s.daysOfCover)
      ? (Number(s.availableStockKg || 0) <= 0 ? "0.0d (Out of Stock)" : "No recent dispatch")
      : `${Number(s.daysOfCover).toFixed(1)}d cover`;
    const gapNote = s.shortfallKg > 0 ? ` • PO shortfall ${formatKg(s.shortfallKg)} kg` : "";
    const schedNote = s.schedBags > 0 ? ` • ${s.schedBags}b scheduled` : " • Unscheduled";
    return `${s.sku.productName} [${s.sku.section}]: ${formatKg(s.availableStockKg)} kg (${formatBags(s.availableBags)} bags), ${covLabel}${gapNote}${schedNote}. Need ${s.suggestedBags} bags.`;
  });

  const orderPriorityAlerts = snap.openOrders.slice(0, 6).map((o) => {
    const tag = o.rushOrder ? "[RUSH] " : o.priority ? "[PRIORITY] " : "";
    const statusDesc = o.shortfallKg > 0
      ? `SHORT ${o.shortfallBags} bags (${formatKg(o.shortfallKg)} kg) vs ${formatKg(o.availKg)} kg avail`
      : `Stock ready (${formatKg(o.availKg)} kg avail for dispatch)`;
    return `${tag}${o.orderCode} • ${o.customer}: ${o.productName} — ${formatBags(o.remBags)} bags (${formatKg(o.remKg)} kg) remaining, due ${o.dueDate} • ${statusDesc}.`;
  });

  const recoveryWarnings = [];
  for (const b of snap.lowRecBatches.slice(0, 6)) {
    recoveryWarnings.push(
      `${b.date} • ${b.productName} [${b.section}]: ${Number(b.recoveryPct || 0).toFixed(2)}% recovery (${formatKg(b.varianceKg)} kg variance on ${b.remarks || "line"}).`
    );
  }
  for (const h of snap.heldDispatches.slice(0, 3)) {
    recoveryWarnings.push(
      `GATE HOLD DR ${h.drReference} (${h.customer}): ${h.productName} (${formatKg(h.totalWeightKg)} kg) — ${h.heldRemarks || "Pending release"}.`
    );
  }
  for (const r of snap.activeReprocess.slice(0, 3)) {
    recoveryWarnings.push(
      `REPROCESS (${r.status}): ${r.productName} [${r.section}] • ${r.returnedBags} bags (${formatKg(r.returnedWeightKg)} kg) — ${r.returnReason}.`
    );
  }

  const rawMaterialAlerts = snap.urgentRaw.slice(0, 6).map((f) => {
    const usedIn = snap.boms
      .filter((bom) => (bom.lines || []).some((l) => l.materialId === f.material.id || String(l.materialName || "").toLowerCase() === String(f.material.name || "").toLowerCase()))
      .slice(0, 3)
      .map((b) => b.productName)
      .join(", ");
    const bomNote = usedIn ? ` (Used in: ${usedIn})` : "";
    return `${f.material.name} [${f.status}]: ${formatKg(f.material.currentStockKg)} kg on hand (${f.projectedRunOutLabel}, lead ${f.material.leadTimeDays}d) — recommended restock ${formatKg(f.recommendedRestockKg)} kg${bomNote}.`;
  });

  const shiftRecommendations = [];
  const lineGroups = new Map();
  for (const s of unscheduledCritical.slice(0, 10)) {
    const key = `${s.sku.section} | ${s.sku.defaultRemarks || "MIXING/CONVEYOR"}`;
    if (!lineGroups.has(key)) lineGroups.set(key, []);
    lineGroups.get(key).push(`${s.sku.productName} (${s.unscheduledBags} bags)`);
  }
  for (const [lineKey, items] of lineGroups.entries()) {
    shiftRecommendations.push(`Schedule on ${lineKey}: ${items.join(", ")}.`);
  }
  if (shiftRecommendations.length === 0 && snap.activeSchedules.length > 0) {
    for (const sc of snap.activeSchedules.slice(0, 5)) {
      shiftRecommendations.push(
        `Execute ${sc.scheduledDate} ${sc.section} (${sc.lineRemarks}): ${sc.productName} — ${sc.targetBags} bags (${sc.priority}, ${sc.status}).`
      );
    }
  }

  return {
    executiveSummary,
    stockoutAlerts,
    orderPriorityAlerts,
    recoveryWarnings,
    rawMaterialAlerts,
    shiftRecommendations,
    engineMode: "telemetry"
  };
}

export function answerLocalAgriBotQuestion(question, payload = {}) {
  const q = String(question || "").trim();
  const ql = q.toLowerCase();
  const snap = summarizeAgriBotState(payload);
  const kpis = snap.kpis || {};
  const criticalSkusCount = Number(
    kpis.criticalSkus ??
      kpis.criticalSkuCount ??
      snap.safeSummaries.filter((s) => s.status === "Critical").length
  );

  // Check if user asked about a specific Plant Section
  const matchedSection = snap.sectionStats
    .map((x) => x.section)
    .find((sec) => {
      const sl = sec.toLowerCase();
      return ql.includes(sl) || (sl.includes("la union") && ql.includes("quail"));
    });
  if (matchedSection) {
    const secStat = snap.sectionStats.find((x) => x.section === matchedSection);
    const secCritical = snap.rankedUrgentSkus.filter((s) => s.sku.section === matchedSection);
    const secOrders = snap.openOrders.filter((o) => o.section === matchedSection);
    const secSched = snap.activeSchedules.filter((sc) => sc.section === matchedSection);
    const lines = [
      `${matchedSection} Section Summary:`,
      `• Stock: ${formatKg(secStat?.availKg)} kg (${formatBags(secStat?.availBags)} bags) across ${secStat?.skuCount || 0} SKUs (${secStat?.criticalCount || 0} critical)`,
      `• Open Demand: ${formatKg(secStat?.openOrdKg)} kg across ${secOrders.length} active POs | Active Schedules: ${secSched.length} runs (${secStat?.schedBags || 0} bags) | Avg Recovery: ${(secStat?.avgRec ?? 100).toFixed(2)}%`
    ];
    if (secCritical.length) {
      lines.push("\nTop Priority SKUs:");
      for (const s of secCritical.slice(0, 8)) {
        lines.push(`• ${s.sku.productName}: ${formatBags(s.availableBags)}b avail (${formatKg(s.availableStockKg)} kg), Need ${s.suggestedBags}b (${s.lineRemarks || s.sku.defaultRemarks})`);
      }
    }
    if (secOrders.length) {
      lines.push("\nActive Orders:");
      for (const o of secOrders.slice(0, 5)) {
        lines.push(`• ${o.orderCode} (${o.customer}): ${o.productName} — ${formatBags(o.remBags)}b left, due ${o.dueDate}`);
      }
    }
    return lines.join("\n");
  }

  // Overall plant summary / overview / greetings / help
  if (
    ql === "hi" ||
    ql === "hello" ||
    ql === "help" ||
    ql.includes("summary") && !ql.includes("recovery") ||
    ql.includes("overview") ||
    ql.includes("today") ||
    ql.includes("status") ||
    ql.includes("what can you")
  ) {
    const zeroCount = snap.safeSummaries.filter((s) => Number(s.availableStockKg || 0) <= 0).length;
    const lines = [
      `10K Agri bot • Bulacan Plant Live Overview:`,
      `• Inventory: ${formatKg(kpis.totalStockKg)} kg (${formatBags(kpis.totalBags)} bags) across ${snap.safeSummaries.length} SKUs — ${criticalSkusCount} critical (${zeroCount} out of stock)`,
      `• Orders & Dispatches: ${snap.openOrders.length} active POs (${formatKg(kpis.openOrderKg)} kg remaining) • ${formatKg(kpis.totalDispatchedKg)} kg total dispatched • ${snap.heldDispatches.length} gate holds`,
      `• Milling & Recovery: ${Number(kpis.avgRecoveryPct ?? 100).toFixed(2)}% avg recovery (${snap.lowRecBatches.length} batches < 98.5%) • ${snap.activeSchedules.length} scheduled runs • ${snap.urgentRaw.length} raw material alerts`
    ];
    lines.push("\nPlant Section Breakdown:");
    for (const sec of snap.sectionStats) {
      lines.push(`• ${sec.section}: ${formatBags(sec.availBags)}b (${formatKg(sec.availKg)} kg) • ${sec.criticalCount} critical • ${sec.schedBags}b scheduled`);
    }
    if (snap.openOrders.length) {
      lines.push("\nMost Urgent Customer Order:");
      const topO = snap.openOrders[0];
      lines.push(`• ${topO.rushOrder ? "[RUSH] " : ""}${topO.orderCode} (${topO.customer}): ${topO.productName} — ${formatBags(topO.remBags)}b left, due ${topO.dueDate}`);
    }
    return lines.join("\n");
  }

  // Raw Material / BOM query
  if (ql.includes("raw") || ql.includes("material") || ql.includes("bom") || ql.includes("corn") || ql.includes("soya") || ql.includes("restock") || ql.includes("ingredient") || ql.includes("premix")) {
    if (snap.rawForecasts.length === 0) {
      return "No raw materials are loaded yet in this workspace. Open Raw Materials to sync or add Macro, Micro & Premix stock.";
    }
    const urgent = snap.urgentRaw;
    const lines = [
      `Raw Material & BOM Forecast (${urgent.length} alerts out of ${snap.rawForecasts.length} materials):`
    ];
    const bomUsageText = (f) => {
      const usedIn = snap.boms
        .filter((bom) => (bom.lines || []).some((l) => l.materialId === f.material.id || String(l.materialName || "").toLowerCase() === String(f.material.name || "").toLowerCase()))
        .slice(0, 3)
        .map((b) => b.productName)
        .join(", ");
      return usedIn ? ` • UsedIn: ${usedIn}` : "";
    };
    if (urgent.length === 0) {
      lines.push("All Macro, Micro & Premix raw materials currently have healthy stock cover above lead-time reorder thresholds.");
      const lowest = [...snap.rawForecasts]
        .filter((f) => Number.isFinite(f.daysUntilRunOut))
        .sort((a, b) => a.daysUntilRunOut - b.daysUntilRunOut)
        .slice(0, 5);
      if (lowest.length) {
        lines.push("\nEarliest Projected Drawdown:");
        for (const f of lowest) {
          lines.push(`• ${f.material.name}: ${formatKg(f.material.currentStockKg)} kg (${f.projectedRunOutLabel})${bomUsageText(f)}`);
        }
      }
    } else {
      for (const f of urgent.slice(0, 12)) {
        lines.push(
          `• [${f.status}] ${f.material.name}: ${formatKg(f.material.currentStockKg)} kg on hand • ${f.projectedRunOutLabel} • Lead ${f.material.leadTimeDays}d • Restock ${formatKg(f.recommendedRestockKg)} kg${bomUsageText(f)}`
        );
      }
    }
    return lines.join("\n");
  }

  // Dispatches / Fleet / DR / Gate Holds query
  if (ql.includes("dispatch") || ql.includes("deliver") || ql.includes("dr-") || ql.includes("truck") || ql.includes("driver") || ql.includes("weighbridge") || ql.includes("fleet")) {
    const safeDispatches = Array.isArray(payload.dispatches) ? payload.dispatches : [];
    const lines = [
      `Dispatches & Gate Status (${safeDispatches.length} total logs • ${formatKg(kpis.totalDispatchedKg)} kg net delivered • ${snap.heldDispatches.length} held loads • ${snap.returnedDispatches.length} returned):`
    ];
    if (snap.heldDispatches.length) {
      lines.push("\nActive Gate Holds:");
      for (const h of snap.heldDispatches.slice(0, 6)) {
        lines.push(`• HELD DR ${h.drReference} (${h.customer}): ${h.productName} ${formatKg(h.totalWeightKg)} kg — ${h.heldRemarks || "Pending release"}`);
      }
    }
    if (safeDispatches.length) {
      lines.push("\nRecent Dispatches:");
      for (const d of safeDispatches.slice(0, 8)) {
        const fleet = [d.driverName, d.truckNumber].filter(Boolean).join(" / ");
        const fleetTag = fleet ? ` • ${fleet}` : "";
        lines.push(`• ${d.date} | DR ${d.drReference || "N/A"} | ${d.customer}: ${d.productName} (${formatBags(d.bagsDispatched)}b, ${formatKg(d.totalWeightKg)} kg) [${d.dispatchStatus || "Delivered"}]${fleetTag}`);
      }
    } else {
      lines.push("• No dispatch records found in this workspace yet.");
    }
    return lines.join("\n");
  }

  // Customer Orders / POs query
  if (ql.includes("order") || ql.includes("customer") || ql.includes("po-") || ql.includes("rush") || (ql.includes("risk") && ql.includes("order"))) {
    if (snap.openOrders.length === 0) {
      return `There are 0 open customer orders right now (${formatKg(kpis.totalStockKg)} kg total finished stock available).`;
    }
    const atRisk = snap.openOrders.filter((o) => o.shortfallKg > 0);
    const ready = snap.openOrders.filter((o) => o.shortfallKg <= 0);
    const lines = [
      `Customer Order Intelligence (${snap.openOrders.length} active POs • ${formatKg(kpis.openOrderKg)} kg remaining • ${atRisk.length} short on stock, ${ready.length} ready to load):`
    ];
    if (atRisk.length) {
      lines.push("\nOrders Facing Stock Shortfall (Produce First):");
      for (const o of atRisk.slice(0, 10)) {
        const tag = o.rushOrder ? "[RUSH] " : o.priority ? "[PRIORITY] " : "";
        lines.push(
          `• ${tag}${o.orderCode} • ${o.customer}: ${o.productName} (${o.section}) — ${formatBags(o.remBags)}b needed, ${formatKg(o.availKg)} kg avail -> SHORT ${o.shortfallBags} bags (${formatKg(o.shortfallKg)} kg), due ${o.dueDate}`
        );
      }
    }
    if (ready.length) {
      lines.push("\nOrders Ready for Dispatch:");
      for (const o of ready.slice(0, 6)) {
        lines.push(`• ${o.orderCode} • ${o.customer}: ${o.productName} (${formatBags(o.remBags)}b left, due ${o.dueDate})`);
      }
    }
    return lines.join("\n");
  }

  // Recovery / Batch Variance / Reprocess query
  if (ql.includes("recovery") || ql.includes("variance") || ql.includes("loss") || ql.includes("batch") || ql.includes("98.5") || ql.includes("reprocess") || ql.includes("return") || ql.includes("hold")) {
    const totalVar = snap.safeBatches.reduce((sum, b) => sum + Number(b.varianceKg || 0), 0);
    const lines = [
      `Production Recovery & Quality Summary (${snap.safeBatches.length} batches • Avg Recovery: ${Number(kpis.avgRecoveryPct ?? 100).toFixed(2)}% • Net Variance: ${formatKg(totalVar)} kg):`
    ];
    if (snap.lowRecBatches.length === 0) {
      lines.push("• Zero production batches recorded below 98.5% recovery.");
    } else {
      lines.push(`\nBatches Below 98.5% Target (${snap.lowRecBatches.length}):`);
      for (const b of snap.lowRecBatches.slice(0, 10)) {
        lines.push(
          `• ${b.date} | ${b.productName} [${b.section}]: ${Number(b.recoveryPct || 0).toFixed(2)}% (${formatKg(b.varianceKg)} kg variance, ${b.bagsProduced}b, ${b.remarks || ""})`
        );
      }
    }
    if (snap.heldDispatches.length || snap.activeReprocess.length) {
      lines.push(`\nGate Holds (${snap.heldDispatches.length}) & Active Reprocess Queue (${snap.activeReprocess.length}):`);
      for (const h of snap.heldDispatches.slice(0, 5)) {
        lines.push(`• HELD DR ${h.drReference} (${h.customer}): ${h.productName} ${formatKg(h.totalWeightKg)} kg — ${h.heldRemarks || ""}`);
      }
      for (const r of snap.activeReprocess.slice(0, 6)) {
        lines.push(`• ${r.status}: ${r.productName} [${r.section}] ${r.returnedBags}b (${formatKg(r.returnedWeightKg)} kg) — ${r.returnReason}`);
      }
    }
    return lines.join("\n");
  }

  // Shift Planning / Schedule query
  if (ql.includes("shift") || ql.includes("plan") || ql.includes("schedule") || ql.includes("line") || ql.includes("mixing") || ql.includes("grinding") || ql.includes("tomorrow") || ql.includes("24h")) {
    const unsched = snap.rankedUrgentSkus.filter((s) => s.unscheduledBags > 0);
    const lines = [
      `Next 24h Milling Shift Plan (${unsched.length} unscheduled SKUs needing production • ${snap.activeSchedules.length} already queued):`
    ];
    if (snap.activeSchedules.length) {
      lines.push("\nCurrently Queued Schedules:");
      for (const sc of snap.activeSchedules.slice(0, 8)) {
        lines.push(`• ${sc.scheduledDate} | ${sc.section} | ${sc.lineRemarks}: ${sc.productName} — ${sc.targetBags} bags (${sc.priority}, ${sc.status})`);
      }
    }
    if (unsched.length) {
      lines.push("\nRecommended Additions by Section & Milling Line:");
      const grouped = new Map();
      for (const s of unsched.slice(0, 14)) {
        const key = `${s.sku.section} • ${s.sku.defaultRemarks || "MIXING/CONVEYOR"}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(s);
      }
      for (const [groupKey, list] of grouped.entries()) {
        const summaryStr = list.map((s) => `${s.sku.productName}: ${s.unscheduledBags}b`).join("; ");
        lines.push(`• ${groupKey}: ${summaryStr}`);
      }
    } else if (snap.activeSchedules.length === 0) {
      lines.push("All active SKUs currently have sufficient stock and zero unscheduled demand.");
    }
    if (snap.urgentRaw.length) {
      lines.push(`\nIngredient Watch Before Milling: ${snap.urgentRaw.slice(0, 4).map((f) => `${f.material.name} (${f.projectedRunOutLabel})`).join(", ")}.`);
    }
    return lines.join("\n");
  }

  // Specific SKU or Customer search match inside question
  const tokens = ql.replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((t) => t.length >= 4 && !["which", "what", "will", "stock", "first", "about", "plant", "check", "plan", "should", "need", "show"].includes(t));
  if (tokens.length > 0) {
    const matchedSkus = snap.safeSummaries.filter((s) => {
      const name = String(s.sku?.productName || "").toLowerCase();
      return tokens.some((t) => name.includes(t));
    });
    const matchedOrders = snap.openOrders.filter((o) => {
      const hay = `${o.orderCode} ${o.customer} ${o.productName}`.toLowerCase();
      return tokens.some((t) => hay.includes(t));
    });
    if ((matchedSkus.length > 0 && matchedSkus.length <= 10) || matchedOrders.length > 0) {
      const lines = [];
      if (matchedSkus.length > 0 && matchedSkus.length <= 10) {
        lines.push(`Matched SKU Telemetry (${matchedSkus.length}):`);
        for (const s of matchedSkus) {
          const cov = !Number.isFinite(s.daysOfCover) ? "No recent dispatch" : `${Number(s.daysOfCover).toFixed(1)}d`;
          lines.push(`• ${s.sku.productName} [${s.sku.section}]: ${formatBags(s.availableBags)}b (${formatKg(s.availableStockKg)} kg), OpenOrd=${formatKg(s.openOrdersKg)} kg, Cover=${cov}, NetNeeded=${s.suggestedBags}b (${s.status})`);
        }
      }
      if (matchedOrders.length) {
        lines.push(lines.length ? "\nRelated Open Orders:" : `Matched Open Orders (${matchedOrders.length}):`);
        for (const o of matchedOrders.slice(0, 8)) {
          lines.push(`• ${o.orderCode} (${o.customer}): ${o.productName} — ${formatBags(o.remBags)}b left, due ${o.dueDate}`);
        }
      }
      if (lines.length) return lines.join("\n");
    }
  }

  // Default: Stockout Risk & Overall Plant Verdict (also handles "Which SKUs will stock out first?")
  const zeroSkus = snap.rankedUrgentSkus.filter((s) => Number(s.availableStockKg || 0) <= 0);
  const lowCoverSkus = snap.rankedUrgentSkus.filter((s) => Number(s.availableStockKg || 0) > 0);
  const lines = [
    `10K Agri bot Stockout & Plant Priorities (${criticalSkusCount} Critical SKUs • ${zeroSkus.length} Zero-Stock • ${formatKg(kpis.totalStockKg)} kg total avail):`
  ];
  if (zeroSkus.length) {
    lines.push(`\nImmediate Zero-Stock SKUs (Showing top ${Math.min(10, zeroSkus.length)} of ${zeroSkus.length}):`);
    for (const s of zeroSkus.slice(0, 10)) {
      const ordTag = s.openOrdersKg > 0 ? ` | Open POs: ${formatKg(s.openOrdersKg)} kg` : "";
      lines.push(`• ${s.sku.productName} [${s.sku.section}]: 0 bags avail${ordTag} | Target: ${s.suggestedBags}b (${s.sku.defaultRemarks})`);
    }
  }
  if (lowCoverSkus.length) {
    lines.push("\nLowest Days-of-Cover Stocked SKUs:");
    for (const s of lowCoverSkus.slice(0, 8)) {
      const cov = !Number.isFinite(s.daysOfCover) ? "Watch" : `${Number(s.daysOfCover).toFixed(1)}d`;
      lines.push(`• ${s.sku.productName} [${s.sku.section}]: ${formatBags(s.availableBags)}b (${formatKg(s.availableStockKg)} kg) • ${cov} • Need ${s.suggestedBags}b`);
    }
  }
  lines.push("\nSection Breakdown:");
  for (const sec of snap.sectionStats) {
    lines.push(`• ${sec.section}: ${formatBags(sec.availBags)} bags (${formatKg(sec.availKg)} kg) • ${sec.criticalCount} critical`);
  }
  return lines.join("\n");
}


export function resolveWorkspaceSelection({
  savedWorkspaceId = "",
  personalUid = "",
  myInvites = [],
  deepLinkParams = {}
}) {
  const cleanPersonal = String(personalUid || "").trim();
  const cleanSaved = String(savedWorkspaceId || "").trim();
  const activeShared = (Array.isArray(myInvites) ? myInvites : []).filter(
    (inv) => inv && inv.status === "Active" && inv.workspaceOwnerId && inv.workspaceOwnerId !== cleanPersonal
  );
  const validOwnerIds = new Set([cleanPersonal, ...activeShared.map((i) => i.workspaceOwnerId)].filter(Boolean));

  const linkedOwnerId = String(deepLinkParams?.workspaceOwnerId || "").trim();
  const linkedInviteId = String(deepLinkParams?.inviteId || "").trim();

  const matchingPendingInvite = (Array.isArray(myInvites) ? myInvites : []).find(
    (inv) =>
      inv &&
      inv.status === "Pending" &&
      ((linkedInviteId && inv.id === linkedInviteId) || (linkedOwnerId && inv.workspaceOwnerId === linkedOwnerId))
  ) || null;

  let targetWorkspaceId = cleanPersonal;
  if (linkedOwnerId && validOwnerIds.has(linkedOwnerId)) {
    targetWorkspaceId = linkedOwnerId;
  } else if (cleanSaved && validOwnerIds.has(cleanSaved)) {
    targetWorkspaceId = cleanSaved;
  } else if (!cleanSaved && activeShared.length > 0) {
    targetWorkspaceId = activeShared[0].workspaceOwnerId;
  }

  return {
    targetWorkspaceId,
    pinnedPendingInvite: matchingPendingInvite,
    linkedOwnerPendingJoin: Boolean(linkedOwnerId && !validOwnerIds.has(linkedOwnerId))
  };
}

export const WORKSPACE_EXPLICIT_STORAGE_PREFIX = "feedmill_web_ws_explicit_";
export const LEGACY_WORKSPACE_STORAGE_PREFIX = "feedmill_web_ws_";

export function readExplicitWorkspaceChoice({
  explicitValue = "",
  legacyValue = "",
  personalUid = ""
} = {}) {
  const cleanExplicit = String(explicitValue || "").trim();
  const cleanLegacy = String(legacyValue || "").trim();
  const cleanPersonal = String(personalUid || "").trim();

  if (cleanExplicit) {
    return { savedWorkspaceId: cleanExplicit, hasExplicitChoice: true };
  }
  // Ignore legacy personal-UID entries because previous versions auto-wrote user.uid on startup
  // and inadvertently prevented auto-switching to joined shared workspaces.
  if (cleanLegacy && cleanLegacy !== cleanPersonal) {
    return { savedWorkspaceId: cleanLegacy, hasExplicitChoice: true };
  }
  return { savedWorkspaceId: "", hasExplicitChoice: false };
}

export function getWorkspaceSyncErrorSummary(workspaceSync = {}) {
  if (!workspaceSync || typeof workspaceSync !== "object") return "";
  const parts = [];
  if (workspaceSync.inviteError) parts.push(`Invites: ${workspaceSync.inviteError}`);
  if (workspaceSync.membershipError) parts.push(`Membership: ${workspaceSync.membershipError}`);
  const colErrors = workspaceSync.collectionErrors;
  if (colErrors && typeof colErrors === "object") {
    for (const [colName, msg] of Object.entries(colErrors)) {
      if (msg) parts.push(`${colName}: ${msg}`);
    }
  } else if (workspaceSync.collectionError) {
    parts.push(String(workspaceSync.collectionError));
  }
  return parts.join(" | ");
}

export const TOTAL_WORKSPACE_COLLECTIONS = 13;

export function computeHeaderSyncStatus({
  workspaceSync = {},
  hydratedCollectionsCount = 0,
  totalCollectionsCount = TOTAL_WORKSPACE_COLLECTIONS,
  isOnline = true,
  isSharedWorkspace = false
} = {}) {
  const errorSummary = getWorkspaceSyncErrorSummary(workspaceSync);
  const lastSyncTime = String(workspaceSync?.lastSyncTime || "").trim();
  const safeHydrated = Math.max(0, Number(hydratedCollectionsCount || 0));
  const safeTotal = Math.max(1, Number(totalCollectionsCount || TOTAL_WORKSPACE_COLLECTIONS));

  if (!isOnline) {
    return {
      level: "offline",
      label: "Offline",
      detail: lastSyncTime ? `Last synced ${lastSyncTime}` : "Browser offline • cached view",
      errorSummary
    };
  }
  if (errorSummary) {
    return {
      level: "warn",
      label: "Sync Warning",
      detail: errorSummary,
      errorSummary
    };
  }
  if (safeHydrated < safeTotal) {
    return {
      level: "connecting",
      label: `Syncing (${safeHydrated}/${safeTotal})`,
      detail: isSharedWorkspace ? "Connecting shared workspace..." : "Connecting personal workspace...",
      errorSummary: ""
    };
  }
  return {
    level: "live",
    label: "Synced Live",
    detail: lastSyncTime ? `Updated ${lastSyncTime}` : isSharedWorkspace ? "Shared real-time" : "Personal real-time",
    errorSummary: ""
  };
}

export function summarizeSelectedOrders(orders = [], selectedIds = new Set()) {
  const idSet = selectedIds instanceof Set ? selectedIds : new Set(Array.isArray(selectedIds) ? selectedIds : []);
  const selectedOrders = (Array.isArray(orders) ? orders : []).filter((o) => o && idSet.has(o.id));
  const activeOrders = selectedOrders.filter(
    (o) => o.status === "Open" || o.status === "Partially Dispatched"
  );
  const cancelledOrders = selectedOrders.filter((o) => o.status === "Cancelled");
  const fulfilledOrders = selectedOrders.filter((o) => o.status === "Fulfilled");

  const customerSet = new Set();
  const activeProductSet = new Set();
  let totalOrderedBags = 0;
  let totalOrderedKg = 0;
  let totalDispatchedBags = 0;
  let totalDispatchedKg = 0;
  let totalRemainingBags = 0;
  let totalRemainingKg = 0;

  for (const o of selectedOrders) {
    const custKey = String(o.customer || "").trim().toLowerCase();
    if (custKey) customerSet.add(custKey);
    const bags = Math.max(0, Number(o.orderedBags || 0));
    const bagWt = Math.max(0.1, Number(o.bagWeightKg || 25));
    const totalKg = Math.max(0, Number(o.totalWeightKg || bags * bagWt));
    const dispKg = Math.max(0, Number(o.dispatchedWeightKg || 0));
    totalOrderedBags += bags;
    totalOrderedKg += totalKg;
    totalDispatchedKg += dispKg;
    if (dispKg > 0.01) {
      totalDispatchedBags += Number((dispKg / bagWt).toFixed(1));
    }

    if (o.status === "Open" || o.status === "Partially Dispatched") {
      const prodKey = String(o.productName || "").trim().toLowerCase();
      if (prodKey) activeProductSet.add(prodKey);
      const remKg = Math.max(0, totalKg - dispKg);
      totalRemainingKg += remKg;
      if (remKg > 0.01) {
        totalRemainingBags += Math.max(1, Math.ceil(remKg / bagWt));
      }
    }
  }

  return {
    selectedOrders,
    activeOrders,
    cancelledOrders,
    fulfilledOrders,
    totalCount: selectedOrders.length,
    activeCount: activeOrders.length,
    cancelledCount: cancelledOrders.length,
    fulfilledCount: fulfilledOrders.length,
    customerCount: customerSet.size,
    productRunCount: activeProductSet.size,
    totalOrderedBags,
    totalOrderedKg: Number(totalOrderedKg.toFixed(2)),
    totalDispatchedBags: Number(totalDispatchedBags.toFixed(1)),
    totalDispatchedKg: Number(totalDispatchedKg.toFixed(2)),
    totalRemainingBags,
    totalRemainingKg: Number(totalRemainingKg.toFixed(2))
  };
}

export function buildGroupedScheduleSeedsFromOrders({ selectedOrders = [], skus = [], summaries = null } = {}) {
  const activeOrders = (Array.isArray(selectedOrders) ? selectedOrders : []).filter(
    (o) => o && (o.status === "Open" || o.status === "Partially Dispatched")
  );
  if (!activeOrders.length) {
    return { priority: "Order-Driven", items: [] };
  }

  const skuList = Array.isArray(skus) ? skus : [];
  const skuByLower = new Map();
  for (const s of skuList) {
    const key = String(s?.productName || "").trim().toLowerCase();
    if (key) skuByLower.set(key, s);
  }

  const summaryList = Array.isArray(summaries)
    ? summaries
    : computeSkuSummaries({ skus: skuList, orders: activeOrders });
  const summaryByLower = new Map();
  for (const sum of summaryList) {
    const key = String(sum?.productName || "").trim().toLowerCase();
    if (key) summaryByLower.set(key, sum);
  }

  const grouped = new Map();
  for (const o of activeOrders) {
    const rawName = String(o.productName || "").trim();
    const key = rawName.toLowerCase();
    if (!key) continue;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(o);
  }

  const items = [];
  for (const [key, group] of grouped.entries()) {
    const sku = skuByLower.get(key);
    const summary = summaryByLower.get(key);
    const productName = sku?.productName || String(group[0]?.productName || "").trim();
    const bagWeightKg = Math.max(0.1, Number(sku?.standardBagWeightKg || group[0]?.bagWeightKg || 25));

    const totalRemainingKg = group.reduce((sum, o) => {
      const totalKg = Math.max(0, Number(o.totalWeightKg || Number(o.orderedBags || 0) * Number(o.bagWeightKg || bagWeightKg)));
      const dispKg = Math.max(0, Number(o.dispatchedWeightKg || 0));
      return sum + Math.max(0, totalKg - dispKg);
    }, 0);

    const availableStockKg = Math.max(0, Number(summary?.availableStockKg ?? sku?.openingStockKg ?? 0));
    const shortfallKg = Math.max(0, Number((totalRemainingKg - availableStockKg).toFixed(2)));
    const targetKg = shortfallKg > 0 ? shortfallKg : Math.max(bagWeightKg, totalRemainingKg);
    const targetBags = Math.max(1, Math.ceil(targetKg / bagWeightKg));

    const section = sanitizeSectionField(sku?.section || group[0]?.section, PLANT_SECTIONS[0]);
    const lineRemarks = String(sku?.defaultRemarks || LINE_REMARKS_OPTIONS[0]).trim() || LINE_REMARKS_OPTIONS[0];
    const hasPriorityOrder = group.some((o) => Boolean(o.priority || o.rushOrder));
    const itemPriority = hasPriorityOrder || shortfallKg > 0 ? "Urgent" : "Order-Driven";

    const linkedOrderIds = group.map((o) => String(o.id || "").trim()).filter(Boolean).slice(0, 100);
    const linkedOrderCodes = group.map((o) => String(o.orderCode || "").trim()).filter(Boolean).slice(0, 100);
    const customers = [...new Set(group.map((o) => String(o.customer || "").trim()).filter(Boolean))];

    items.push({
      section,
      productName,
      targetBags,
      bagWeightKg,
      lineRemarks,
      priority: itemPriority,
      linkedOrderId: linkedOrderIds[0] || "",
      linkedOrderCode: linkedOrderCodes[0] || "",
      linkedOrderIds,
      linkedOrderCodes,
      customers,
      availableStockKg: Number(availableStockKg.toFixed(2)),
      availableStockBags: Number((availableStockKg / bagWeightKg).toFixed(1)),
      totalRemainingKg: Number(totalRemainingKg.toFixed(2)),
      totalRemainingBags: totalRemainingKg > 0.01 ? Math.max(1, Math.ceil(totalRemainingKg / bagWeightKg)) : 0,
      shortfallKg,
      shortfallBags: shortfallKg > 0.01 ? Math.max(1, Math.ceil(shortfallKg / bagWeightKg)) : 0
    });
  }

  const priority = items.some((it) => it.priority === "Urgent") ? "Urgent" : "Order-Driven";
  return { priority, items };
}

export function buildOrderBatchDispatchSeedRows({ selectedOrders = [], skus = [], baseDr = "" } = {}) {
  const activeOrders = (Array.isArray(selectedOrders) ? selectedOrders : []).filter(
    (o) => o && (o.status === "Open" || o.status === "Partially Dispatched")
  );
  const skuByLower = new Map();
  for (const s of Array.isArray(skus) ? skus : []) {
    const key = String(s?.productName || "").trim().toLowerCase();
    if (key) skuByLower.set(key, s);
  }
  const cleanBase = String(baseDr || "").trim();
  return activeOrders.map((ord, idx) => {
    const sku = skuByLower.get(String(ord.productName || "").trim().toLowerCase());
    const bagWeightKg = Math.max(0.1, Number(ord.bagWeightKg || sku?.standardBagWeightKg || 25));
    const totalKg = Math.max(0, Number(ord.totalWeightKg || Number(ord.orderedBags || 0) * bagWeightKg));
    const dispKg = Math.max(0, Number(ord.dispatchedWeightKg || 0));
    const remainingKg = Math.max(0, Number((totalKg - dispKg).toFixed(2)));
    const remainingBags = remainingKg > 0.01 ? Math.max(1, Math.ceil(remainingKg / bagWeightKg)) : 0;
    const bagsDispatched = Math.max(1, remainingBags || 1);
    const rawOrdPlant = sanitizePlantName(ord.section || sku?.section);
    const sourcePlant = rawOrdPlant && rawOrdPlant.toUpperCase() !== "ALL" ? rawOrdPlant : "";
    const drReference = cleanBase
      ? (activeOrders.length === 1 ? cleanBase : `${cleanBase}-${idx + 1}`).slice(0, 80)
      : "";
    return {
      orderId: String(ord.id || ""),
      orderCode: String(ord.orderCode || ""),
      customer: String(ord.customer || ""),
      productName: String(ord.productName || ""),
      orderedBags: Math.max(1, Math.round(Number(ord.orderedBags || bagsDispatched))),
      bagWeightKg,
      totalKg: Number(totalKg.toFixed(2)),
      remainingKg,
      remainingBags,
      bagsDispatched,
      sourcePlant,
      drReference
    };
  });
}

export const SELECTIVE_RESET_COLLECTION_OPTIONS = [
  { key: "orders", label: "Customer Orders" },
  { key: "dispatches", label: "Dispatched Deliveries" },
  { key: "schedules", label: "Production Schedules" },
  { key: "production_batches", label: "Production Batches" },
  { key: "reprocess_items", label: "Reprocess Queue" },
  { key: "customers", label: "Customer Directory" },
  { key: "raw_materials", label: "Raw Materials" },
  { key: "boms", label: "Feed BOM Formulas" },
  { key: "daily_logs", label: "Daily Log Archives" },
  { key: "breadcrumbs", label: "Activity History Logs" },
  { key: "skus", label: "Finished Goods SKUs" }
];

const VALID_RESET_COLLECTION_KEYS = new Set(SELECTIVE_RESET_COLLECTION_OPTIONS.map((o) => o.key));

export function validateSelectiveResetInput({ collections = [], confirmWord = "" } = {}) {
  const uniqueClean = [
    ...new Set(
      (Array.isArray(collections) ? collections : [])
        .map((c) => String(c || "").trim())
        .filter((c) => VALID_RESET_COLLECTION_KEYS.has(c))
    )
  ];
  if (!uniqueClean.length) {
    return {
      valid: false,
      error: "Select at least one data collection to delete.",
      collections: []
    };
  }
  if (String(confirmWord || "").trim().toUpperCase() !== "RESET") {
    return {
      valid: false,
      error: "Type RESET in the confirmation box to proceed.",
      collections: uniqueClean
    };
  }
  return {
    valid: true,
    error: "",
    collections: uniqueClean
  };
}

export function buildResetViewStateDefaults({ today = todayIsoDate() } = {}) {
  return {
    searchText: "",
    sectionFilter: "ALL",
    dailySectionFilter: "ALL",
    reportSectionFilter: "ALL",
    inventoryStatusFilter: "ALL",
    simLookbackDays: 14,
    simBufferPct: null,
    orderStatusFilter: "ALL",
    dispatchStatusFilter: "ALL",
    scheduleStatusFilter: "ALL",
    rawSectorFilter: "ALL",
    rawRiskFilter: "ALL",
    rawDemandMultiplier: 1.0,
    rawIncludeScheduled: false,
    rawLeadOverrideDays: null,
    bomBatchScaleKg: null,
    reprocessFilter: "ALL",
    historyCategoryFilter: "ALL",
    historyDateFrom: "",
    historyDateTo: "",
    dailyArchiveDateFrom: "",
    dailyArchiveDateTo: "",
    dailyArchiveSearch: "",
    dailyActivityOnly: false,
    reportStartDate: today,
    reportEndDate: today,
    reportIncludedSections: [...REPORT_SECTION_OPTIONS]
  };
}

export function summarizeSelectedSkus(summaries = [], selectedIds = new Set()) {
  const idSet = selectedIds instanceof Set ? selectedIds : new Set(Array.isArray(selectedIds) ? selectedIds : []);
  const matchedRows = (Array.isArray(summaries) ? summaries : []).filter((row) => {
    const sku = row?.sku || row;
    return sku && idSet.has(sku.id);
  });
  let totalStockKg = 0;
  let totalBags = 0;
  let criticalCount = 0;
  const selectedSkus = [];

  for (const row of matchedRows) {
    const sku = row?.sku || row;
    selectedSkus.push(sku);
    const kg = Math.max(0, Number(row?.availableStockKg ?? sku.openingStockKg ?? 0));
    const bagWt = Math.max(0.1, Number(sku.standardBagWeightKg || 25));
    const bags = row?.availableBags !== undefined ? Math.max(0, Number(row.availableBags || 0)) : kg / bagWt;
    totalStockKg += kg;
    totalBags += bags;
    if (row?.status === "Critical") criticalCount += 1;
  }

  return {
    selectedSkus,
    totalCount: selectedSkus.length,
    totalStockKg: Number(totalStockKg.toFixed(2)),
    totalBags: Number(totalBags.toFixed(1)),
    criticalCount
  };
}

function parseBreadcrumbBomRun(bc) {
  const action = String(bc?.action || "").trim();
  const isPremix = /^produced\s+premix\s+bom/i.test(action);
  const isBasemix = /^produced\s+basemix\s+bom/i.test(action);
  const isFg = /^produced\s+finished\s+goods\s+bom/i.test(action);
  if (!isPremix && !isBasemix && !isFg) return null;
  const bomType = isPremix ? "PREMIX" : isBasemix ? "BASEMIX" : "FINISHED_GOODS";
  const details = String(bc?.details || "");
  // New structured format: "NAME | Output: X kg | Batch: Y kg | Deducted: Z kg | Date: YYYY-MM-DD"
  const prodNameMatch = details.match(/^([^|(]+?)(?:\s*\||\s*\(|$)/);
  const outputMatch = details.match(/Output:\s*([\d.,]+)\s*kg/i) || details.match(/\+([\d.,]+)\s*kg/i);
  const batchMatch = details.match(/Batch:\s*([\d.,]+)\s*kg/i) || details.match(/\(([\d.,]+)\s*kg/i);
  const deductedMatch = details.match(/Deducted:\s*([\d.,]+)\s*kg/i) || details.match(/-([\d.,]+)\s*kg\s*stock/i);
  const dateMatch = details.match(/Date:\s*(\d{4}-\d{2}-\d{2})/i);
  const parseNum = (m) => (m ? Number(String(m[1]).replace(/,/g, "")) || 0 : 0);
  const batchKg = parseNum(batchMatch);
  const outputKg = parseNum(outputMatch) || batchKg;
  const deductedKg = parseNum(deductedMatch);
  return {
    id: bc.id || "",
    bomId: String(bc.entityRef || "").trim(),
    bomType,
    productName: prodNameMatch ? prodNameMatch[1].trim() : "",
    date: dateMatch ? dateMatch[1] : String(bc.dateStr || "").trim(),
    timeLabel: String(bc.timeLabel || "").trim(),
    batchKg: Number(batchKg.toFixed(2)),
    outputKg: Number(outputKg.toFixed(2)),
    deductedKg: Number(deductedKg.toFixed(2)),
    source: "BOM Production",
    timestampMillis: Number(bc.timestampMillis || 0)
  };
}

export function buildBomProductionSummary({
  boms = [],
  rawMaterials = [],
  breadcrumbs = [],
  batches = [],
  sectionFilter = "ALL",
  startDate = "",
  endDate = ""
} = {}) {
  const secFilter = String(sectionFilter || "ALL").trim();
  const matchesSection = (sec) => secFilter === "ALL" || String(sec || "").trim().toLowerCase() === secFilter.toLowerCase();
  const inDateRange = (dateStr) => {
    const d = String(dateStr || "").trim();
    if (!d) return !startDate && !endDate;
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  };

  const matByName = new Map(
    (rawMaterials || []).map((m) => [String(m?.name || "").trim().toLowerCase(), m])
  );
  const bomById = new Map((boms || []).filter((b) => b?.id).map((b) => [b.id, b]));
  const scopedBoms = (boms || []).filter((b) => matchesSection(b?.section));

  const parsedBcRuns = (breadcrumbs || [])
    .map(parseBreadcrumbBomRun)
    .filter(Boolean)
    .map((run) => {
      const matchedBom = bomById.get(run.bomId);
      return {
        ...run,
        section: matchedBom?.section || "",
        productName: run.productName || matchedBom?.productName || ""
      };
    });

  // Index breadcrumb runs by bomId and by normalized productName+type
  const bcRunsByBom = new Map();
  for (const run of parsedBcRuns) {
    const key = run.bomId || `${run.bomType}::${run.productName.toLowerCase()}`;
    if (!bcRunsByBom.has(key)) bcRunsByBom.set(key, []);
    bcRunsByBom.get(key).push(run);
  }

  // Also include FG production batches when matching a FINISHED_GOODS BOM
  const batchRunsByProduct = new Map();
  for (const bat of batches || []) {
    const pKey = String(bat?.productName || "").trim().toLowerCase();
    if (!pKey) continue;
    if (!batchRunsByProduct.has(pKey)) batchRunsByProduct.set(pKey, []);
    batchRunsByProduct.get(pKey).push({
      id: bat.id || "",
      bomType: "FINISHED_GOODS",
      productName: bat.productName,
      section: bat.section || "",
      date: String(bat.date || "").trim(),
      timeLabel: "",
      batchKg: Number(bat.expectedWeightKg || bat.actualRecoveredKg || 0),
      outputKg: Number(bat.actualRecoveredKg || 0),
      deductedKg: 0,
      source: "Batch Log",
      timestampMillis: 0
    });
  }

  const byStage = {
    PREMIX: { bomCount: 0, producedBomCount: 0, totalRuns: 0, totalOutputKg: 0, currentStockKg: 0 },
    BASEMIX: { bomCount: 0, producedBomCount: 0, totalRuns: 0, totalOutputKg: 0, currentStockKg: 0 },
    FINISHED_GOODS: { bomCount: 0, producedBomCount: 0, totalRuns: 0, totalOutputKg: 0, currentStockKg: 0 }
  };

  const bomRows = scopedBoms
    .map((bom) => {
      const bomType = inferBomType(bom);
      const bomMeta = getBomTypeMeta(bomType);
      const storedMeta = extractBomProductionMeta(bom);
      const pKey = String(bom.productName || "").trim().toLowerCase();
      const matchedMat = bomType === "PREMIX" || bomType === "BASEMIX" ? matByName.get(pKey) || null : null;

      const bcMatches = [
        ...(bcRunsByBom.get(bom.id) || []),
        ...(bcRunsByBom.get(`${bomType}::${pKey}`) || [])
      ];
      const bcTotalKg = bcMatches.reduce((s, r) => s + Number(r.outputKg || 0), 0);
      const bcSorted = [...bcMatches].sort((a, b) => {
        if (b.date !== a.date) return String(b.date).localeCompare(String(a.date));
        return (b.timestampMillis || 0) - (a.timestampMillis || 0);
      });

      let runs = storedMeta.runs;
      let totalKg = storedMeta.totalKg;
      let lastKg = storedMeta.lastKg;
      let lastDate = storedMeta.lastDate;

      if (bcMatches.length > runs) {
        runs = bcMatches.length;
        totalKg = Number(Math.max(totalKg, bcTotalKg).toFixed(2));
      }
      if (bcSorted.length && (!lastDate || bcSorted[0].date >= lastDate)) {
        if (!lastDate || bcSorted[0].date > lastDate) {
          lastDate = bcSorted[0].date;
          lastKg = bcSorted[0].outputKg;
        } else if (lastKg <= 0) {
          lastKg = bcSorted[0].outputKg;
        }
      }

      const stageBucket = byStage[bomType] || byStage.FINISHED_GOODS;
      stageBucket.bomCount += 1;
      if (runs > 0) stageBucket.producedBomCount += 1;
      stageBucket.totalRuns += runs;
      stageBucket.totalOutputKg = Number((stageBucket.totalOutputKg + totalKg).toFixed(2));
      const curStockKg = matchedMat ? Number(matchedMat.currentStockKg || 0) : 0;
      if (matchedMat) {
        stageBucket.currentStockKg = Number((stageBucket.currentStockKg + curStockKg).toFixed(2));
      }

      return {
        bomId: bom.id || "",
        bomType,
        stageNumber: bomMeta.stageNumber,
        stageLabel: bomMeta.label,
        stageShort: bomMeta.shortLabel,
        pillClass: bomMeta.pillClass,
        productName: String(bom.productName || "").trim(),
        section: String(bom.section || "").trim(),
        batchBaseKg: Number(bom.batchBaseKg || 1000),
        ingredientCount: (bom.lines || []).length,
        runs,
        totalKg: Number(totalKg.toFixed(2)),
        lastKg: Number(lastKg.toFixed(2)),
        lastDate: lastDate || "",
        currentStockKg: curStockKg,
        inInventory: Boolean(matchedMat),
        fromProduction: matchedMat ? isMaterialFromProduction(matchedMat) : false
      };
    })
    .sort((a, b) => {
      if (a.stageNumber !== b.stageNumber) return a.stageNumber - b.stageNumber;
      if (b.lastDate !== a.lastDate) return String(b.lastDate).localeCompare(String(a.lastDate));
      return a.productName.localeCompare(b.productName);
    });

  // Collect recent run rows scoped by section & date
  const recentRuns = [];
  for (const run of parsedBcRuns) {
    if (run.section && !matchesSection(run.section)) continue;
    if (!inDateRange(run.date)) continue;
    recentRuns.push({
      ...run,
      stageLabel: getBomTypeMeta(run.bomType).shortLabel,
      pillClass: getBomTypeMeta(run.bomType).pillClass
    });
  }
  const seenFgRunKey = new Set(
    recentRuns
      .filter((r) => r.bomType === "FINISHED_GOODS")
      .map((r) => `${r.date}|${r.productName.toLowerCase()}|${Math.round(r.outputKg)}`)
  );
  for (const bom of scopedBoms) {
    if (inferBomType(bom) !== "FINISHED_GOODS") continue;
    const pKey = String(bom.productName || "").trim().toLowerCase();
    for (const br of batchRunsByProduct.get(pKey) || []) {
      if (!matchesSection(br.section) || !inDateRange(br.date)) continue;
      const key = `${br.date}|${br.productName.toLowerCase()}|${Math.round(br.outputKg)}`;
      if (seenFgRunKey.has(key)) continue;
      seenFgRunKey.add(key);
      recentRuns.push({
        ...br,
        bomId: bom.id || "",
        stageLabel: "Finished Goods",
        pillClass: "pill-fg"
      });
    }
  }
  recentRuns.sort((a, b) => {
    if (b.date !== a.date) return String(b.date).localeCompare(String(a.date));
    return (b.timestampMillis || 0) - (a.timestampMillis || 0);
  });

  return {
    sectionFilter: secFilter,
    startDate,
    endDate,
    totalBoms: bomRows.length,
    producedBomCount: bomRows.filter((r) => r.runs > 0).length,
    totalRuns: bomRows.reduce((s, r) => s + r.runs, 0),
    totalProducedKg: Number(bomRows.reduce((s, r) => s + r.totalKg, 0).toFixed(2)),
    byStage,
    bomRows,
    recentRuns
  };
}

export function buildBomProductionSummaryText(summary) {
  const lines = [
    "*10K AGRI FEEDS - FEED BOM PRODUCTION SUMMARY*",
    `Plant Scope: ${summary.sectionFilter || "ALL"}`,
    `Formulas: ${summary.totalBoms} (${summary.producedBomCount} produced) | Total Runs: ${summary.totalRuns} | Total Output: ${formatKg(summary.totalProducedKg)} kg`,
    "------------------------------",
    `1. Premix BOM: ${summary.byStage.PREMIX.bomCount} formulas | ${summary.byStage.PREMIX.totalRuns} runs | ${formatKg(summary.byStage.PREMIX.totalOutputKg)} kg produced | Stock: ${formatKg(summary.byStage.PREMIX.currentStockKg)} kg`,
    `2. Basemix BOM: ${summary.byStage.BASEMIX.bomCount} formulas | ${summary.byStage.BASEMIX.totalRuns} runs | ${formatKg(summary.byStage.BASEMIX.totalOutputKg)} kg produced | Stock: ${formatKg(summary.byStage.BASEMIX.currentStockKg)} kg`,
    `3. Finished Goods BOM: ${summary.byStage.FINISHED_GOODS.bomCount} formulas | ${summary.byStage.FINISHED_GOODS.totalRuns} runs | ${formatKg(summary.byStage.FINISHED_GOODS.totalOutputKg)} kg produced`
  ];
  if (summary.bomRows.length) {
    lines.push("", "*Per-BOM Breakdown:*");
    for (const r of summary.bomRows) {
      const prodTxt = r.runs > 0
        ? `${r.runs} run(s) | ${formatKg(r.totalKg)} kg total | Last: ${formatKg(r.lastKg)} kg (${r.lastDate || "—"})`
        : "Not produced yet";
      lines.push(`• [${r.stageShort}] ${r.productName} (${r.section}): ${prodTxt}${r.inInventory ? ` | Stock ${formatKg(r.currentStockKg)} kg${r.fromProduction ? " [From Production]" : ""}` : ""}`);
    }
  }
  return lines.join("\n");
}

export function buildBomProductionCsvRows(summary) {
  const rows = [
    ["Stage", "Formula Name", "Plant Section", "Base Batch (kg)", "Ingredients", "Production Runs", "Total Produced (kg)", "Last Produced (kg)", "Last Production Date", "Current Mix Stock (kg)", "Source Flag"]
  ];
  for (const r of summary.bomRows || []) {
    rows.push([
      r.stageLabel,
      r.productName,
      r.section,
      r.batchBaseKg,
      r.ingredientCount,
      r.runs,
      r.totalKg.toFixed(2),
      r.runs > 0 ? r.lastKg.toFixed(2) : "",
      r.lastDate || "",
      r.inInventory ? r.currentStockKg.toFixed(2) : "",
      r.fromProduction ? "From Production" : r.inInventory ? "Manual / Synced" : ""
    ]);
  }
  return rows;
}

export function getEarliestRecordDate({
  batches = [],
  dispatches = [],
  orders = [],
  schedules = [],
  reprocessItems = [],
  savedDailyLogs = [],
  localDailyLogs = [],
  breadcrumbs = [],
  todayIso = todayIsoDate()
} = {}) {
  let earliest = isValidIsoDateStr(todayIso) ? todayIso : todayIsoDate();
  const consider = (raw) => {
    const clean = String(raw || "").trim().slice(0, 10);
    if (isValidIsoDateStr(clean) && clean < earliest) earliest = clean;
  };
  for (const b of batches) {
    consider(b?.date);
    consider(timestampToIsoDate(b?.createdAt));
    consider(timestampToIsoDate(b?.updatedAt));
  }
  for (const d of dispatches) {
    consider(d?.date);
    consider(timestampToIsoDate(d?.createdAt));
    consider(timestampToIsoDate(d?.updatedAt));
  }
  for (const o of orders) {
    consider(o?.orderDate);
    consider(o?.dueDate);
    consider(timestampToIsoDate(o?.createdAt));
    consider(timestampToIsoDate(o?.updatedAt));
  }
  for (const sc of schedules) {
    consider(sc?.scheduledDate);
    consider(timestampToIsoDate(sc?.createdAt));
  }
  for (const r of reprocessItems) {
    consider(r?.returnedDate);
    consider(r?.reprocessedDate);
  }
  for (const dl of savedDailyLogs) consider(dl?.date);
  for (const dl of localDailyLogs) consider(dl?.date);
  for (const bc of breadcrumbs) {
    consider(bc?.dateStr);
    if (bc?.timestampMillis) consider(timestampToIsoDate(Number(bc.timestampMillis)));
  }
  return earliest;
}

export function filterHistoryBreadcrumbs(
  breadcrumbs = [],
  { searchText = "", categoryFilter = "ALL", dateFrom = "", dateTo = "" } = {}
) {
  const q = String(searchText || "").trim().toLowerCase();
  const cat = String(categoryFilter || "ALL");
  const from = isValidIsoDateStr(dateFrom) ? dateFrom : "";
  const to = isValidIsoDateStr(dateTo) ? dateTo : "";
  return (Array.isArray(breadcrumbs) ? breadcrumbs : [])
    .filter((b) => {
      if (!b) return false;
      const matchesCat = cat === "ALL" || b.category === cat;
      if (!matchesCat) return false;
      const dateStr = String(b.dateStr || "").trim().slice(0, 10);
      if (from && (!dateStr || dateStr < from)) return false;
      if (to && (!dateStr || dateStr > to)) return false;
      if (!q) return true;
      return (
        String(b.action || "").toLowerCase().includes(q) ||
        String(b.details || "").toLowerCase().includes(q) ||
        String(b.category || "").toLowerCase().includes(q) ||
        dateStr.includes(q) ||
        String(b.entityRef || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => Number(b.timestampMillis || 0) - Number(a.timestampMillis || 0));
}

export function filterArchivedDailyLogs(
  mergedArchive = [],
  { searchText = "", dateFrom = "", dateTo = "" } = {}
) {
  const q = String(searchText || "").trim().toLowerCase();
  const from = isValidIsoDateStr(dateFrom) ? dateFrom : "";
  const to = isValidIsoDateStr(dateTo) ? dateTo : "";
  return (Array.isArray(mergedArchive) ? mergedArchive : [])
    .filter((rec) => {
      if (!rec?.date) return false;
      const dateStr = String(rec.date).trim().slice(0, 10);
      if (from && dateStr < from) return false;
      if (to && dateStr > to) return false;
      if (!q) return true;
      return (
        dateStr.includes(q) ||
        String(rec.saveMode || "").toLowerCase().includes(q) ||
        String(rec.savedByEmail || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

export const GOOGLE_SHEETS_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file"
];

export const GOOGLE_SHEETS_MODULES = [
  { key: "summary", label: "Summary & KPIs", sheetName: "Summary" },
  { key: "skus", label: "Finished Goods", sheetName: "Finished Goods" },
  { key: "orders", label: "Orders", sheetName: "Orders" },
  { key: "dispatches", label: "Dispatched", sheetName: "Dispatched" },
  { key: "schedules", label: "Schedule", sheetName: "Schedule" },
  { key: "batches", label: "Production Batches", sheetName: "Production Batches" },
  { key: "materials", label: "Raw Materials", sheetName: "Raw Materials" },
  { key: "boms", label: "Feed BOM", sheetName: "Feed BOM" },
  { key: "reprocess", label: "Reprocess", sheetName: "Reprocess" },
  { key: "customers", label: "Customers", sheetName: "Customers" },
  { key: "daily_logs", label: "Daily Log Archive (All)", sheetName: "Daily Log Archive" },
  { key: "history", label: "Full History / Audit (All)", sheetName: "History Audit" }
];

export const DEFAULT_GOOGLE_SHEETS_MODULES = GOOGLE_SHEETS_MODULES.map((m) => m.key);

export function parseGoogleSpreadsheetId(input) {
  const raw = String(input || "").trim();
  if (!raw) return "";
  const urlMatch = raw.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]{15,120})(?:[/?#]|$)/i);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{15,120}$/.test(raw)) return raw;
  return "";
}

export function buildGoogleSpreadsheetUrl(spreadsheetId) {
  const id = parseGoogleSpreadsheetId(spreadsheetId);
  if (!id) return "";
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/edit`;
}

export function sanitizeSpreadsheetCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? Number(value.toFixed(4)) : "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

export function normalizeSidebarTabPrefs(prefs, defaultTabIds = []) {
  const validList = Array.from(new Set((Array.isArray(defaultTabIds) ? defaultTabIds : []).map((id) => String(id || "").trim()).filter(Boolean)));
  const validSet = new Set(validList);

  const rawOrder = Array.isArray(prefs?.order) ? prefs.order : [];
  const order = [];
  const seen = new Set();
  for (const id of rawOrder) {
    const clean = String(id || "").trim();
    if (validSet.has(clean) && !seen.has(clean)) {
      order.push(clean);
      seen.add(clean);
    }
  }
  // Append any tabs not yet present in saved order so newly added tabs always show up
  for (const id of validList) {
    if (!seen.has(id)) {
      order.push(id);
      seen.add(id);
    }
  }

  const rawHidden = Array.isArray(prefs?.hidden) ? prefs.hidden : [];
  const hiddenSet = new Set();
  for (const id of rawHidden) {
    const clean = String(id || "").trim();
    if (validSet.has(clean)) hiddenSet.add(clean);
  }
  // Always keep at least one tab visible so the user cannot lock themselves out
  if (order.length > 0 && hiddenSet.size >= order.length) {
    hiddenSet.delete(order[0]);
  }

  return {
    order,
    hidden: order.filter((id) => hiddenSet.has(id))
  };
}

export function resolveVisibleOrderedTabs(tabs = [], prefs = null) {
  const list = Array.isArray(tabs) ? tabs : [];
  const defaultIds = list.map((t) => t.id);
  const byId = new Map(list.map((t) => [t.id, t]));
  const normalized = normalizeSidebarTabPrefs(prefs, defaultIds);
  const hiddenSet = new Set(normalized.hidden);
  const orderedTabs = normalized.order.map((id) => byId.get(id)).filter(Boolean);
  const visibleTabs = orderedTabs.filter((t) => !hiddenSet.has(t.id));
  const hiddenTabs = orderedTabs.filter((t) => hiddenSet.has(t.id));
  return { orderedTabs, visibleTabs, hiddenTabs, prefs: normalized };
}

export function reorderSidebarTabIds(order = [], sourceId = "", targetId = "") {
  const list = Array.isArray(order) ? [...order] : [];
  const srcIdx = list.indexOf(sourceId);
  const tgtIdx = list.indexOf(targetId);
  if (srcIdx === -1 || tgtIdx === -1 || srcIdx === tgtIdx) return list;
  const [moved] = list.splice(srcIdx, 1);
  list.splice(tgtIdx, 0, moved);
  return list;
}

export function moveSidebarTabByOffset(order = [], tabId = "", offset = 0) {
  const list = Array.isArray(order) ? [...order] : [];
  const idx = list.indexOf(tabId);
  if (idx === -1 || !offset) return list;
  const nextIdx = Math.max(0, Math.min(list.length - 1, idx + offset));
  if (nextIdx === idx) return list;
  const [moved] = list.splice(idx, 1);
  list.splice(nextIdx, 0, moved);
  return list;
}

// =========================================================================
// RAW MATERIALS BULK ADD / CSV & XLS IMPORT / TEMPLATE HELPERS
// =========================================================================

export const RAW_IMPORT_TEMPLATE_HEADERS = [
  "Material Name",
  "Sector",
  "Category",
  "Current Stock (kg)",
  "Reorder Threshold (kg)",
  "Usage Share (%)",
  "Lead Time (days)",
  "Safety Days",
  "Supplier Tag",
  "Last Restocked Date",
  "Alerts Enabled"
];

export const RAW_IMPORT_TEMPLATE_SAMPLE_ROWS = [
  ["Yellow Corn (Sample)", "MACRO", "Grains & Energy", "12000", "3000", "40", "3", "2", "Macro Grain Supply", "2026-12-28", "Yes"],
  ["L-Lysine HCl (Sample)", "MICRO_FAST", "Premix & Additives", "250", "80", "2", "5", "2", "Micro • Fast Moving", "2026-12-28", "Yes"],
  ["Swine Grower Basemix (Sample)", "BASEMIX", "Premix & Additives", "500", "150", "10", "2", "1", "Basemix Materials", "2026-12-28", "Yes"]
];

export function resolveMaterialSectorInput(rawValue, fallback = "MACRO") {
  const clean = String(rawValue || "").trim();
  const safeFallback = MATERIAL_SECTOR_OPTIONS.some((s) => s.id === fallback) ? fallback : "MACRO";
  if (!clean) return safeFallback;
  const upper = clean.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (MATERIAL_SECTOR_OPTIONS.some((s) => s.id === upper)) return upper;
  const lower = clean.toLowerCase();
  if (/base\s*mix/.test(lower)) return "BASEMIX";
  if (/pre\s*mix/.test(lower)) return "PREMIX";
  if (/non\s*-?\s*mov|trial|micro.*non/.test(lower)) return "MICRO_NON_MOVING";
  if (/slow/.test(lower)) return "MICRO_SLOW";
  if (/fast/.test(lower)) return "MICRO_FAST";
  if (/micro/.test(lower)) return "MICRO_FAST";
  if (/macro|raw|grain|liquid|oil/.test(lower)) return "MACRO";
  return safeFallback;
}

export function resolveRawCategoryInput(rawValue, sectorId = "MACRO", fallbackCategory = "") {
  const clean = String(rawValue || "").trim();
  if (clean) {
    const exact = RAW_CATEGORIES.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (exact) return exact;
    const lower = clean.toLowerCase();
    if (/liquid|oil|molasses|fat/.test(lower)) return "Liquids & Oils";
    if (/premix|basemix|additive|vitamin|amino|enzyme|toxin|micro/.test(lower)) return "Premix & Additives";
    if (/mineral|salt|lime|calcium|phosphate|dcp|mdcp/.test(lower)) return "Minerals & Salt";
    if (/protein|soy|sbm|fish|meat|meal|copra|ddgs/.test(lower)) return "Protein Meals";
    if (/grain|corn|wheat|rice|bran|pollard|energy/.test(lower)) return "Grains & Energy";
  }
  if (fallbackCategory && RAW_CATEGORIES.includes(fallbackCategory)) return fallbackCategory;
  if (sectorId === "PREMIX" || sectorId === "BASEMIX" || String(sectorId).startsWith("MICRO_")) {
    return "Premix & Additives";
  }
  return RAW_CATEGORIES[0];
}

export function findMatchingExistingRawMaterial(existingMaterials = [], name = "") {
  const nameLower = String(name || "").trim().toLowerCase();
  if (!nameLower) return null;
  return (
    (Array.isArray(existingMaterials) ? existingMaterials : []).find(
      (m) => String(m?.name || "").trim().toLowerCase() === nameLower
    ) || null
  );
}

function parseBoolCell(rawVal, fallback = true) {
  const lower = String(rawVal ?? "").trim().toLowerCase();
  if (!lower) return fallback;
  if (["false", "no", "0", "off", "n", "disabled"].includes(lower)) return false;
  if (["true", "yes", "1", "on", "y", "enabled"].includes(lower)) return true;
  return fallback;
}

export function parseBulkRawMaterialCsv(rawText, options = {}) {
  const {
    defaultSector = "MACRO",
    defaultCategory = "",
    defaultReorderThresholdKg = 100,
    defaultUsageSharePct = 5,
    defaultLeadTimeDays = 3,
    defaultSafetyDays = 2,
    existingMaterials = []
  } = options;

  const fallbackSector = resolveMaterialSectorInput(defaultSector, "MACRO");
  const fallbackDate = todayIsoDate();
  const table = parseCsvTable(rawText);
  if (!table.length) {
    return { rows: [], errors: [], duplicateCount: 0 };
  }

  const firstNormalized = table[0].map(normalizeCsvHeader);
  const headerIndex = {
    name: firstNormalized.findIndex((h) => h === "material name" || h === "material" || h === "name" || h === "item" || h === "ingredient" || h.includes("material name")),
    sector: firstNormalized.findIndex((h) => h === "sector" || h.includes("sector") || h.includes("group") || h === "movement"),
    category: firstNormalized.findIndex((h) => h === "category" || h === "cat" || h === "type"),
    currentStockKg: firstNormalized.findIndex((h) => h.includes("current stock") || h.includes("on hand") || h === "stock" || h === "qty" || h.includes("stock kg")),
    reorderThresholdKg: firstNormalized.findIndex((h) => h.includes("reorder") || h.includes("threshold") || h.includes("min stock") || h === "min"),
    usageSharePct: firstNormalized.findIndex((h) => h.includes("usage share") || h.includes("share") || h.includes("usage pct")),
    leadTimeDays: firstNormalized.findIndex((h) => h.includes("lead time") || h === "lead" || h.includes("lead days")),
    safetyDays: firstNormalized.findIndex((h) => h.includes("safety day") || h === "safety"),
    supplierName: firstNormalized.findIndex((h) => h.includes("supplier") || h.includes("tag") || h === "notes"),
    lastRestockedDate: firstNormalized.findIndex((h) => h.includes("restock") || h.includes("updated") || h === "date"),
    alertsEnabled: firstNormalized.findIndex((h) => h.includes("alert"))
  };

  const hasHeader =
    headerIndex.name >= 0 &&
    (headerIndex.sector >= 0 ||
      headerIndex.category >= 0 ||
      headerIndex.currentStockKg >= 0 ||
      headerIndex.reorderThresholdKg >= 0 ||
      headerIndex.supplierName >= 0);

  const startIdx = hasHeader ? 1 : 0;
  const rows = [];
  const errors = [];
  const seenKeys = new Set();
  let duplicateCount = 0;

  for (let i = startIdx; i < table.length; i += 1) {
    const cells = table[i];
    if (!cells || !cells.some((c) => String(c ?? "").trim().length > 0)) continue;
    const lineNumber = i + 1;

    let rawName = "";
    let rawSector = "";
    let rawCategory = "";
    let rawStock = null;
    let rawReorder = null;
    let rawUsage = null;
    let rawLead = null;
    let rawSafety = null;
    let rawSupplier = "";
    let rawDate = "";
    let rawAlerts = "";

    if (hasHeader) {
      rawName = cells[headerIndex.name];
      if (headerIndex.sector >= 0) rawSector = cells[headerIndex.sector];
      if (headerIndex.category >= 0) rawCategory = cells[headerIndex.category];
      if (headerIndex.currentStockKg >= 0) rawStock = parseFiniteNumCell(cells[headerIndex.currentStockKg]);
      if (headerIndex.reorderThresholdKg >= 0) rawReorder = parseFiniteNumCell(cells[headerIndex.reorderThresholdKg]);
      if (headerIndex.usageSharePct >= 0) rawUsage = parseFiniteNumCell(cells[headerIndex.usageSharePct]);
      if (headerIndex.leadTimeDays >= 0) rawLead = parseFiniteNumCell(cells[headerIndex.leadTimeDays]);
      if (headerIndex.safetyDays >= 0) rawSafety = parseFiniteNumCell(cells[headerIndex.safetyDays]);
      if (headerIndex.supplierName >= 0) rawSupplier = cells[headerIndex.supplierName];
      if (headerIndex.lastRestockedDate >= 0) rawDate = String(cells[headerIndex.lastRestockedDate] || "").trim();
      if (headerIndex.alertsEnabled >= 0) rawAlerts = cells[headerIndex.alertsEnabled];
    } else {
      rawName = cells[0];
      rawSector = cells[1] || "";
      rawCategory = cells[2] || "";
      rawStock = parseFiniteNumCell(cells[3]);
      rawReorder = parseFiniteNumCell(cells[4]);
      rawUsage = parseFiniteNumCell(cells[5]);
      rawLead = parseFiniteNumCell(cells[6]);
      rawSafety = parseFiniteNumCell(cells[7]);
      rawSupplier = cells[8] || "";
      rawDate = String(cells[9] || "").trim();
      rawAlerts = cells[10] || "";
    }

    const name = String(rawName || "").trim().slice(0, 120);
    if (!name) {
      errors.push(`Line ${lineNumber}: Missing Material Name.`);
      continue;
    }

    const sectorId = rawSector ? resolveMaterialSectorInput(rawSector, fallbackSector) : fallbackSector;
    const category = resolveRawCategoryInput(rawCategory, sectorId, defaultCategory);
    const currentStockKg = rawStock !== null ? rawStock : 0;
    if (!Number.isFinite(currentStockKg) || currentStockKg < 0 || currentStockKg > 50000000) {
      errors.push(`Line ${lineNumber} (${name}): Current Stock must be between 0 and 50,000,000 kg.`);
      continue;
    }

    const reorderThresholdKg =
      rawReorder !== null
        ? rawReorder
        : sectorId === "PREMIX"
        ? 50
        : sectorId === "BASEMIX"
        ? 150
        : Math.max(0, Number(defaultReorderThresholdKg || 100));
    if (!Number.isFinite(reorderThresholdKg) || reorderThresholdKg < 0 || reorderThresholdKg > 50000000) {
      errors.push(`Line ${lineNumber} (${name}): Reorder Threshold must be 0 or greater.`);
      continue;
    }

    const usageSharePct =
      rawUsage !== null
        ? rawUsage
        : sectorId === "PREMIX"
        ? 1
        : sectorId === "BASEMIX"
        ? 10
        : Number(defaultUsageSharePct || 5);
    const safeUsage = Math.min(100, Math.max(0.1, Number.isFinite(usageSharePct) ? usageSharePct : 5));
    const leadTimeDays = Math.min(60, Math.max(1, Math.round(rawLead !== null ? rawLead : Number(defaultLeadTimeDays || 3))));
    const safetyDays = Math.min(30, Math.max(0, Math.round(rawSafety !== null ? rawSafety : Number(defaultSafetyDays || 2))));
    const supplierName = formatSupplierTagForSector(sectorId, rawSupplier);
    const lastRestockedDate = isValidIsoDateStr(rawDate) ? rawDate : fallbackDate;
    const alertsEnabled = parseBoolCell(rawAlerts, true);

    const dedupeKey = name.toLowerCase();
    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      errors.push(`Line ${lineNumber} (${name}): Duplicate material inside file skipped.`);
      continue;
    }
    seenKeys.add(dedupeKey);

    const existingMatch = findMatchingExistingRawMaterial(existingMaterials, name);
    if (existingMatch) duplicateCount += 1;

    rows.push({
      lineNumber,
      name,
      sectorId,
      category,
      currentStockKg: Number(currentStockKg.toFixed(2)),
      reorderThresholdKg: Number(reorderThresholdKg.toFixed(2)),
      usageSharePct: Number(safeUsage.toFixed(2)),
      leadTimeDays,
      safetyDays,
      supplierName,
      lastRestockedDate,
      alertsEnabled,
      existingMatch
    });
  }

  return { rows, errors, duplicateCount };
}

export function buildRawMaterialImportCsvTemplate() {
  return buildCsvReport(RAW_IMPORT_TEMPLATE_HEADERS, RAW_IMPORT_TEMPLATE_SAMPLE_ROWS);
}

export function buildRawMaterialImportTemplateHeadersTsv() {
  return RAW_IMPORT_TEMPLATE_HEADERS.join("\t");
}

export function buildRawMaterialImportTemplateTsv() {
  return [RAW_IMPORT_TEMPLATE_HEADERS, ...RAW_IMPORT_TEMPLATE_SAMPLE_ROWS]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function buildRawMaterialImportTemplateXls() {
  const thHtml = RAW_IMPORT_TEMPLATE_HEADERS.map(
    (h) => `<th style="background:#0f5132;color:#ffffff;font-weight:bold;">${escapeMarkupCell(h)}</th>`
  ).join("");
  const bodyHtml = RAW_IMPORT_TEMPLATE_SAMPLE_ROWS.map(
    (row) =>
      `<tr>${row
        .map((cell, idx) =>
          idx <= 2 || idx >= 8
            ? `<td style="mso-number-format:'\\@';">${escapeMarkupCell(cell)}</td>`
            : `<td>${escapeMarkupCell(cell)}</td>`
        )
        .join("")}</tr>`
  ).join("");
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h2>10K AGRI FEEDS • RAW MATERIALS IMPORT TEMPLATE</h2><p>Valid Sectors: MACRO, MICRO_FAST, MICRO_SLOW, MICRO_NON_MOVING, PREMIX, BASEMIX. Valid Categories: Grains &amp; Energy, Protein Meals, Minerals &amp; Salt, Premix &amp; Additives, Liquids &amp; Oils.</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></body></html>`;
}

export function buildRawMaterialsInventoryTsv(materials = []) {
  const rows = (Array.isArray(materials) ? materials : []).map((m) => {
    const sector = inferMaterialSector(m);
    return [
      m.name || "",
      sector.id,
      m.category || RAW_CATEGORIES[0],
      Number(m.currentStockKg || 0).toFixed(2).replace(/\.00$/, ""),
      Number(m.reorderThresholdKg || 0).toFixed(2).replace(/\.00$/, ""),
      Number(m.usageSharePct || 10).toFixed(1).replace(/\.0$/, ""),
      Number(m.leadTimeDays || 3),
      Number(m.safetyDays || 2),
      m.supplierName || "",
      m.lastRestockedDate || todayIsoDate(),
      m.alertsEnabled !== false ? "Yes" : "No"
    ];
  });
  return [RAW_IMPORT_TEMPLATE_HEADERS, ...rows]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function buildRawMaterialsXlsHtml(forecasts = [], exportDate = "") {
  const headers = [
    "Material Name",
    "Sector",
    "Movement",
    "Category",
    "Current Stock (kg)",
    "Reorder Threshold (kg)",
    "Usage/Day (kg)",
    "Runway",
    "Recommended Restock (kg)",
    "Supplier Tag",
    "Last Restocked Date",
    "Status"
  ];
  const thHtml = headers
    .map((h) => `<th style="background:#0f5132;color:#ffffff;font-weight:bold;">${escapeMarkupCell(h)}</th>`)
    .join("");
  const rowsHtml = (Array.isArray(forecasts) ? forecasts : [])
    .map((f) => {
      const m = f.material || {};
      const cells = [
        { v: m.name || "", text: true },
        { v: f.sector?.label || inferMaterialSector(m).label, text: true },
        { v: f.movementTag || inferMovementTag(m), text: true },
        { v: m.category || "", text: true },
        { v: Number(m.currentStockKg || 0).toFixed(2) },
        { v: Number(m.reorderThresholdKg || 0).toFixed(2) },
        { v: Number(f.simulatedAvgDailyKg || 0).toFixed(1) },
        { v: f.projectedRunOutLabel || "", text: true },
        { v: Number(f.recommendedRestockKg || 0).toFixed(0) },
        { v: m.supplierName || "", text: true },
        { v: m.lastRestockedDate || "", text: true },
        { v: f.status || "Healthy", text: true }
      ];
      return `<tr>${cells
        .map((c) =>
          c.text
            ? `<td style="mso-number-format:'\\@';">${escapeMarkupCell(c.v)}</td>`
            : `<td>${escapeMarkupCell(c.v)}</td>`
        )
        .join("")}</tr>`;
    })
    .join("");
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h2>10K AGRI FEEDS • RAW MATERIALS STOCK &amp; FORECAST${exportDate ? ` (${escapeMarkupCell(exportDate)})` : ""}</h2><p>Items: ${(Array.isArray(forecasts) ? forecasts : []).length}</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${thHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
}

// =========================================================================
// FEED BOM BULK ADD / CSV & XLS IMPORT / TEMPLATE HELPERS
// =========================================================================

export const BOM_IMPORT_TEMPLATE_HEADERS = [
  "BOM Stage",
  "Formula Name",
  "Plant Section",
  "Batch Base (kg)",
  "Yield Loss (%)",
  "Ingredient Name",
  "Ingredient Category",
  "Inclusion (%)",
  "Line Notes",
  "Formula Notes"
];

export const BOM_IMPORT_TEMPLATE_SAMPLE_ROWS = [
  ["PREMIX", "Swine Vitamin Premix (Sample)", "SAN ROQUE", "100", "0.5", "L-Lysine HCl (Sample)", "Premix & Additives", "60", "Micro • Fast Moving", "Sample starter premix"],
  ["PREMIX", "Swine Vitamin Premix (Sample)", "SAN ROQUE", "100", "0.5", "DL-Methionine (Sample)", "Premix & Additives", "40", "Micro • Fast Moving", "Sample starter premix"],
  ["FINISHED_GOODS", "10K Hog Grower Mash (Sample)", "SAN ROQUE", "1000", "1.5", "Yellow Corn (Sample)", "Grains & Energy", "65", "Macro Grain Supply", "Sample mash formula"],
  ["FINISHED_GOODS", "10K Hog Grower Mash (Sample)", "SAN ROQUE", "1000", "1.5", "Soybean Meal (Sample)", "Protein Meals", "35", "Macro Grain Supply", "Sample mash formula"]
];

export function resolveBomTypeInput(rawValue, fallback = "FINISHED_GOODS") {
  const safeFallback =
    fallback === "PREMIX" || fallback === "BASEMIX" || fallback === "FINISHED_GOODS"
      ? fallback
      : "FINISHED_GOODS";
  const lower = String(rawValue || "").trim().toLowerCase();
  if (!lower) return safeFallback;
  if (/pre\s*mix/.test(lower)) return "PREMIX";
  if (/base\s*mix/.test(lower)) return "BASEMIX";
  if (/finish|fg|feed/.test(lower)) return "FINISHED_GOODS";
  return safeFallback;
}

export function findMatchingExistingBom(existingBoms = [], productName = "", bomType = "FINISHED_GOODS", section = "") {
  const nameLower = String(productName || "").trim().toLowerCase();
  if (!nameLower) return null;
  const targetType = resolveBomTypeInput(bomType, "FINISHED_GOODS");
  const secUpper = String(section || "").trim().toUpperCase();
  const list = Array.isArray(existingBoms) ? existingBoms : [];
  if (secUpper) {
    const exactAll = list.find(
      (b) =>
        String(b?.productName || "").trim().toLowerCase() === nameLower &&
        inferBomType(b) === targetType &&
        String(b?.section || "").trim().toUpperCase() === secUpper
    );
    if (exactAll) return exactAll;
  }
  return (
    list.find(
      (b) =>
        String(b?.productName || "").trim().toLowerCase() === nameLower &&
        inferBomType(b) === targetType
    ) ||
    list.find((b) => String(b?.productName || "").trim().toLowerCase() === nameLower) ||
    null
  );
}

export function parseBulkBomCsv(rawText, options = {}) {
  const {
    plantSections = PLANT_SECTIONS,
    defaultSection = PLANT_SECTIONS[0],
    defaultBomType = "FINISHED_GOODS",
    defaultBatchBaseKg = 1000,
    defaultYieldLossPct = 1.5,
    existingBoms = [],
    existingMaterials = []
  } = options;

  const validPlants = sanitizePlantSectionsList(plantSections, { fallbackToDefaults: true });
  const fallbackSection = sanitizeSectionField(defaultSection, validPlants[0] || PLANT_SECTIONS[0]);
  const fallbackBomType = resolveBomTypeInput(defaultBomType, "FINISHED_GOODS");
  const fallbackBatchKg = Math.min(100000, Math.max(1, Number(defaultBatchBaseKg || 1000) || 1000));
  const fallbackLossPct = Math.min(50, Math.max(0, Number(defaultYieldLossPct ?? 1.5)));

  const matByLower = new Map(
    (Array.isArray(existingMaterials) ? existingMaterials : []).map((m) => [
      String(m?.name || "").trim().toLowerCase(),
      m
    ])
  );

  const table = parseCsvTable(rawText);
  if (!table.length) {
    return { boms: [], lineRows: [], errors: [], duplicateCount: 0 };
  }

  const firstNormalized = table[0].map(normalizeCsvHeader);
  const headerIndex = {
    bomType: firstNormalized.findIndex((h) => h.includes("bom stage") || h === "stage" || h.includes("bom type") || h === "type"),
    productName: firstNormalized.findIndex((h) => h.includes("formula name") || h === "formula" || h === "product" || h === "product name" || h === "bom name"),
    section: firstNormalized.findIndex((h) => h === "section" || h.includes("plant") || h.includes("branch")),
    batchBaseKg: firstNormalized.findIndex((h) => h.includes("batch base") || h.includes("batch kg") || h.includes("base kg")),
    yieldLossPct: firstNormalized.findIndex((h) => h.includes("yield") || h.includes("loss")),
    materialName: firstNormalized.findIndex((h) => h.includes("ingredient name") || h === "ingredient" || h.includes("material name") || h === "material"),
    category: firstNormalized.findIndex((h) => h.includes("ingredient cat") || h === "category" || h === "cat"),
    inclusionPct: firstNormalized.findIndex((h) => h.includes("inclusion") || h === "pct" || h === "percent" || h.includes("percentage")),
    lineNotes: firstNormalized.findIndex((h) => h.includes("line note") || h.includes("supplier") || h === "tag"),
    notes: firstNormalized.findIndex((h) => h.includes("formula note") || h === "notes" || h === "remarks")
  };

  const hasHeader =
    headerIndex.productName >= 0 &&
    (headerIndex.materialName >= 0 || headerIndex.inclusionPct >= 0 || headerIndex.bomType >= 0);

  const startIdx = hasHeader ? 1 : 0;
  const lineRows = [];
  const errors = [];
  const grouped = new Map();
  let duplicateCount = 0;

  for (let i = startIdx; i < table.length; i += 1) {
    const cells = table[i];
    if (!cells || !cells.some((c) => String(c ?? "").trim().length > 0)) continue;
    const lineNumber = i + 1;

    let rawStage = "";
    let rawProduct = "";
    let rawSection = "";
    let rawBatchKg = null;
    let rawLoss = null;
    let rawMatName = "";
    let rawCategory = "";
    let rawPct = null;
    let rawLineNotes = "";
    let rawFormulaNotes = "";

    if (hasHeader) {
      if (headerIndex.bomType >= 0) rawStage = cells[headerIndex.bomType];
      rawProduct = cells[headerIndex.productName];
      if (headerIndex.section >= 0) rawSection = cells[headerIndex.section];
      if (headerIndex.batchBaseKg >= 0) rawBatchKg = parseFiniteNumCell(cells[headerIndex.batchBaseKg]);
      if (headerIndex.yieldLossPct >= 0) rawLoss = parseFiniteNumCell(cells[headerIndex.yieldLossPct]);
      if (headerIndex.materialName >= 0) rawMatName = cells[headerIndex.materialName];
      if (headerIndex.category >= 0) rawCategory = cells[headerIndex.category];
      if (headerIndex.inclusionPct >= 0) rawPct = parseFiniteNumCell(cells[headerIndex.inclusionPct]);
      if (headerIndex.lineNotes >= 0) rawLineNotes = cells[headerIndex.lineNotes];
      if (headerIndex.notes >= 0) rawFormulaNotes = cells[headerIndex.notes];
    } else {
      rawStage = cells[0] || "";
      rawProduct = cells[1] || "";
      rawSection = cells[2] || "";
      rawBatchKg = parseFiniteNumCell(cells[3]);
      rawLoss = parseFiniteNumCell(cells[4]);
      rawMatName = cells[5] || "";
      rawCategory = cells[6] || "";
      rawPct = parseFiniteNumCell(cells[7]);
      rawLineNotes = cells[8] || "";
      rawFormulaNotes = cells[9] || "";
    }

    const productName = String(rawProduct || "").trim().slice(0, 120);
    if (!productName) {
      errors.push(`Line ${lineNumber}: Missing Formula Name.`);
      continue;
    }
    const materialName = String(rawMatName || "").trim().slice(0, 120);
    if (!materialName) {
      errors.push(`Line ${lineNumber} (${productName}): Missing Ingredient Name.`);
      continue;
    }
    if (rawPct === null || !Number.isFinite(rawPct) || rawPct < 0 || rawPct > 100) {
      errors.push(`Line ${lineNumber} (${productName} • ${materialName}): Inclusion % must be between 0 and 100.`);
      continue;
    }

    const bomType = rawStage ? resolveBomTypeInput(rawStage, fallbackBomType) : fallbackBomType;
    const section = rawSection
      ? resolvePlantSectionInput(rawSection, fallbackSection, validPlants, {
          allowCustom: hasHeader && headerIndex.section >= 0
        })
      : fallbackSection;
    const batchBaseKg = Math.min(100000, Math.max(1, rawBatchKg !== null ? rawBatchKg : fallbackBatchKg));
    const yieldLossPct = Math.min(50, Math.max(0, rawLoss !== null ? rawLoss : fallbackLossPct));

    const matchedMat = matByLower.get(materialName.toLowerCase()) || null;
    const category = resolveRawCategoryInput(rawCategory, matchedMat ? inferMaterialSector(matchedMat).id : "MACRO", matchedMat?.category || "");
    const lineNotes = String(rawLineNotes || "").trim().slice(0, 120);
    const formulaNotes = String(rawFormulaNotes || "").trim().slice(0, 240);

    const groupKey = `${bomType}__${productName.toLowerCase()}__${section.toUpperCase()}`;
    if (!grouped.has(groupKey)) {
      const existingMatch = findMatchingExistingBom(existingBoms, productName, bomType, section);
      if (existingMatch) duplicateCount += 1;
      grouped.set(groupKey, {
        key: groupKey,
        bomType,
        productName,
        section,
        batchBaseKg: Number(batchBaseKg.toFixed(2)),
        yieldLossPct: Number(yieldLossPct.toFixed(2)),
        notes: formulaNotes,
        lines: [],
        missingMaterials: [],
        existingMatch
      });
    }
    const group = grouped.get(groupKey);
    if (!group.notes && formulaNotes) group.notes = formulaNotes;
    if (group.lines.some((l) => l.materialName.toLowerCase() === materialName.toLowerCase())) {
      errors.push(`Line ${lineNumber} (${productName}): Duplicate ingredient "${materialName}" merged skipped.`);
      continue;
    }
    const lineObj = {
      materialId: matchedMat?.id || "",
      materialName,
      category,
      inclusionPct: Number(rawPct.toFixed(4)),
      notes: lineNotes || matchedMat?.supplierName || ""
    };
    group.lines.push(lineObj);
    if (!matchedMat && !group.missingMaterials.some((m) => m.name.toLowerCase() === materialName.toLowerCase())) {
      group.missingMaterials.push({
        name: materialName,
        category,
        currentStockKg: 0,
        reorderThresholdKg: 100,
        usageSharePct: Math.min(100, Math.max(0.1, Number(rawPct || 5))),
        leadTimeDays: 3,
        safetyDays: 2,
        supplierName: lineNotes || "Added via BOM Import",
        alertsEnabled: true
      });
    }
    lineRows.push({
      lineNumber,
      bomType,
      productName,
      section,
      batchBaseKg: group.batchBaseKg,
      yieldLossPct: group.yieldLossPct,
      materialName,
      category,
      inclusionPct: lineObj.inclusionPct,
      lineNotes: lineObj.notes,
      formulaNotes
    });
  }

  const boms = [...grouped.values()].map((g) => ({
    ...g,
    totalPct: Number(g.lines.reduce((s, l) => s + Number(l.inclusionPct || 0), 0).toFixed(4))
  }));

  return { boms, lineRows, errors, duplicateCount };
}

export function buildBomImportCsvTemplate() {
  return buildCsvReport(BOM_IMPORT_TEMPLATE_HEADERS, BOM_IMPORT_TEMPLATE_SAMPLE_ROWS);
}

export function buildBomImportTemplateHeadersTsv() {
  return BOM_IMPORT_TEMPLATE_HEADERS.join("\t");
}

export function buildBomImportTemplateTsv() {
  return [BOM_IMPORT_TEMPLATE_HEADERS, ...BOM_IMPORT_TEMPLATE_SAMPLE_ROWS]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function buildBomImportTemplateXls() {
  const thHtml = BOM_IMPORT_TEMPLATE_HEADERS.map(
    (h) => `<th style="background:#0f5132;color:#ffffff;font-weight:bold;">${escapeMarkupCell(h)}</th>`
  ).join("");
  const bodyHtml = BOM_IMPORT_TEMPLATE_SAMPLE_ROWS.map(
    (row) =>
      `<tr>${row
        .map((cell, idx) =>
          idx === 3 || idx === 4 || idx === 7
            ? `<td>${escapeMarkupCell(cell)}</td>`
            : `<td style="mso-number-format:'\\@';">${escapeMarkupCell(cell)}</td>`
        )
        .join("")}</tr>`
  ).join("");
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h2>10K AGRI FEEDS • FEED BOM IMPORT TEMPLATE</h2><p>Valid Stages: PREMIX, BASEMIX, FINISHED_GOODS. Repeat the same Formula Name on multiple rows to add all ingredients for one BOM.</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></body></html>`;
}

export function buildBomExportTsv(boms = []) {
  const rows = [];
  for (const bom of Array.isArray(boms) ? boms : []) {
    const bomType = inferBomType(bom);
    const cleanNote = stripBomTypeTag(bom.notes);
    for (const l of bom.lines || []) {
      rows.push([
        bomType,
        bom.productName || "",
        bom.section || PLANT_SECTIONS[0],
        Number(bom.batchBaseKg || 1000).toFixed(2).replace(/\.00$/, ""),
        Number(bom.yieldLossPct ?? 1.5).toFixed(2).replace(/\.00$/, ""),
        l.materialName || "",
        l.category || RAW_CATEGORIES[0],
        Number(l.inclusionPct || 0).toFixed(4).replace(/\.?0+$/, "") || "0",
        l.notes || "",
        cleanNote
      ]);
    }
  }
  return [BOM_IMPORT_TEMPLATE_HEADERS, ...rows]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function buildBomExportXlsHtml(boms = [], scaleOverrideKg = null, exportDate = "") {
  const headers = [
    "BOM Stage",
    "Formula Name",
    "Plant Section",
    "Batch Base (kg)",
    "Yield Loss (%)",
    "Ingredient Type",
    "Ingredient Name",
    "Ingredient Category",
    "Inclusion (%)",
    "Required (kg)",
    "Line Notes"
  ];
  const thHtml = headers
    .map((h) => `<th style="background:#0f5132;color:#ffffff;font-weight:bold;">${escapeMarkupCell(h)}</th>`)
    .join("");
  const rowHtmls = [];
  for (const bom of Array.isArray(boms) ? boms : []) {
    const bomMeta = getBomTypeMeta(bom);
    const baseKg = Number(scaleOverrideKg || bom.batchBaseKg || 1000);
    for (const l of bom.lines || []) {
      const pct = Number(l.inclusionPct || 0);
      const reqKg = (baseKg * pct) / 100;
      const kind = classifyIngredientKind({ name: l.materialName, category: l.category, supplierName: l.notes });
      const cells = [
        { v: bomMeta.shortLabel, text: true },
        { v: bom.productName || "", text: true },
        { v: bom.section || "", text: true },
        { v: baseKg.toFixed(2) },
        { v: Number(bom.yieldLossPct ?? 1.5).toFixed(2) },
        { v: kind, text: true },
        { v: l.materialName || "", text: true },
        { v: l.category || "", text: true },
        { v: pct.toFixed(4) },
        { v: reqKg.toFixed(2) },
        { v: l.notes || "", text: true }
      ];
      rowHtmls.push(
        `<tr>${cells
          .map((c) =>
            c.text
              ? `<td style="mso-number-format:'\\@';">${escapeMarkupCell(c.v)}</td>`
              : `<td>${escapeMarkupCell(c.v)}</td>`
          )
          .join("")}</tr>`
      );
    }
  }
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h2>10K AGRI FEEDS • FEED BILL OF MATERIALS${exportDate ? ` (${escapeMarkupCell(exportDate)})` : ""}</h2><p>Formulas: ${(Array.isArray(boms) ? boms : []).length} | Lines: ${rowHtmls.length}</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${thHtml}</tr></thead><tbody>${rowHtmls.join("")}</tbody></table></body></html>`;
}


