import {
  GOOGLE_SHEETS_MODULES,
  buildGoogleSpreadsheetUrl,
  classifyIngredientKind,
  computeDailyLogs,
  computeRawMaterialForecasts,
  effectiveDispatchWeightKg,
  extractBomProductionMeta,
  getBomTypeMeta,
  isMaterialFlaggedForRestock,
  isMaterialFromProduction,
  parseGoogleSpreadsheetId,
  resolvedDispatchStatus,
  sanitizeSpreadsheetCell,
  stripBomTypeTag,
  todayIsoDate
} from "./operations.js?v=20261228f";

const SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets";
const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3/files";

function quoteSheetRange(sheetName, range = "") {
  const escaped = String(sheetName || "Sheet1").replace(/'/g, "''");
  return range ? `'${escaped}'!${range}` : `'${escaped}'`;
}

function buildRows(rows) {
  return rows.map((row) => row.map((cell) => sanitizeSpreadsheetCell(cell)));
}

async function googleApiFetch(url, accessToken, options = {}) {
  const token = String(accessToken || "").trim();
  if (!token) {
    const err = new Error("Connect Google Sheets first to authorize access.");
    err.status = 401;
    throw err;
  }
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  let payload = null;
  try {
    payload = await res.json();
  } catch (_) {
    payload = null;
  }
  if (!res.ok) {
    const apiMsg = payload?.error?.message || `Google API error (${res.status})`;
    const err = new Error(
      res.status === 401
        ? "Google Sheets session expired. Click 'Connect / Reconnect Google Sheets' to refresh access."
        : res.status === 403
          ? `Google Sheets permission denied: ${apiMsg}. Click 'Reconnect Google Sheets' and allow Sheets & Drive access.`
          : apiMsg
    );
    err.status = res.status;
    throw err;
  }
  return payload;
}

export async function getGoogleSpreadsheetMeta(accessToken, rawSpreadsheetId) {
  const spreadsheetId = parseGoogleSpreadsheetId(rawSpreadsheetId);
  if (!spreadsheetId) {
    throw new Error("Enter a valid Google Sheets URL or spreadsheet ID.");
  }
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,properties.title,sheets(properties(sheetId,title))`;
  const data = await googleApiFetch(url, accessToken);
  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    title: data.properties?.title || "Untitled Spreadsheet",
    url: buildGoogleSpreadsheetUrl(data.spreadsheetId || spreadsheetId),
    sheets: (data.sheets || []).map((s) => ({
      sheetId: s.properties?.sheetId,
      title: s.properties?.title || ""
    }))
  };
}

export async function createGoogleSpreadsheet(accessToken, title, sheetNames = []) {
  const cleanTitle = String(title || "10K Agri Ops - Plant Sync").trim().slice(0, 140) || "10K Agri Ops - Plant Sync";
  const uniqueNames = Array.from(new Set(sheetNames.filter(Boolean)));
  const body = {
    properties: { title: cleanTitle },
    sheets: (uniqueNames.length ? uniqueNames : ["Summary"]).map((name, idx) => ({
      properties: { title: String(name).slice(0, 99), index: idx }
    }))
  };
  const data = await googleApiFetch(SHEETS_API_BASE, accessToken, {
    method: "POST",
    body: JSON.stringify(body)
  });
  const spreadsheetId = data.spreadsheetId || "";
  return {
    spreadsheetId,
    title: data.properties?.title || cleanTitle,
    url: buildGoogleSpreadsheetUrl(spreadsheetId),
    sheets: (data.sheets || []).map((s) => ({
      sheetId: s.properties?.sheetId,
      title: s.properties?.title || ""
    }))
  };
}

export async function listDriveSpreadsheets(accessToken) {
  const q = encodeURIComponent("mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
  const fields = encodeURIComponent("files(id,name,modifiedTime)");
  const url = `${DRIVE_API_BASE}?q=${q}&orderBy=modifiedTime%20desc&pageSize=25&fields=${fields}`;
  const data = await googleApiFetch(url, accessToken);
  return (data.files || [])
    .map((f) => ({
      spreadsheetId: f.id,
      title: f.name || "Untitled Spreadsheet",
      modifiedTime: f.modifiedTime || "",
      url: buildGoogleSpreadsheetUrl(f.id)
    }))
    .filter((f) => f.spreadsheetId);
}

export function buildGoogleSheetTabsData(state, summaries = [], kpis = null, selectedModuleKeys = []) {
  const selectedSet = new Set(selectedModuleKeys);
  const nowStr = new Date().toISOString();
  const todayStr = todayIsoDate();
  const tabs = [];

  const mergedDailyArchive = [...(state.savedDailyLogs || [])];
  for (const localRow of state.localDailyLogs || []) {
    if (localRow?.date && !mergedDailyArchive.some((c) => c.date === localRow.date)) {
      mergedDailyArchive.push(localRow);
    }
  }
  mergedDailyArchive.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  const dailyLogs = computeDailyLogs({
    skus: state.skus || [],
    batches: state.batches || [],
    dispatches: state.dispatches || [],
    orders: state.orders || [],
    savedDailyLogs: mergedDailyArchive,
    todayIso: todayStr
  });

  const forecasts = computeRawMaterialForecasts({
    materials: state.rawMaterials || [],
    batches: state.batches || [],
    schedules: state.schedules || [],
    boms: state.boms || [],
    lookbackDays: state.simLookbackDays || 14,
    demandMultiplier: state.rawDemandMultiplier || 1.0,
    includeScheduledDemand: Boolean(state.rawIncludeScheduled),
    leadTimeOverrideDays: state.rawLeadOverrideDays || null
  });

  const want = (key) => selectedSet.has(key);
  const sheetNameFor = (key) =>
    GOOGLE_SHEETS_MODULES.find((m) => m.key === key)?.sheetName || key;

  if (want("summary")) {
    tabs.push({
      key: "summary",
      sheetName: sheetNameFor("summary"),
      values: buildRows([
        ["Metric", "Value", "Notes"],
        ["Workspace Owner ID", state.activeWorkspaceOwnerId || "", ""],
        ["Synced At (UTC)", nowStr, "All timeline records included"],
        ["Synced By", state.user?.email || "", ""],
        ["Finished Goods SKUs", (state.skus || []).length, ""],
        ["Total Available Stock (kg)", kpis?.totalAvailableStockKg ?? 0, ""],
        ["Open Orders Count", kpis?.openOrdersCount ?? 0, ""],
        ["Open Orders Remaining (kg)", kpis?.openOrdersRemainingKg ?? 0, ""],
        ["Dispatches Logged", (state.dispatches || []).length, "All-time"],
        ["Production Batches Logged", (state.batches || []).length, "All-time"],
        ["Raw Materials Tracked", (state.rawMaterials || []).length, ""],
        ["Feed BOM Formulas", (state.boms || []).length, "Premix / Basemix / Finished Goods"],
        ["Daily Log Dates Archived", mergedDailyArchive.length, "All-time"],
        ["History / Audit Entries", (state.breadcrumbs || []).length, "All-time"]
      ])
    });
  }

  if (want("skus")) {
    const rows = [
      ["Product Name", "Plant Section", "Opening Stock (kg)", "Available Stock (kg)", "Available Bags", "Bag Weight (kg)", "Days of Cover", "Target Recovery %", "Safety Buffer %", "Status", "Default Remarks"]
    ];
    for (const s of summaries) {
      const sku = s.sku || {};
      rows.push([
        sku.productName || "",
        sku.section || "",
        Number(sku.openingStockKg || 0),
        Number(s.availableStockKg || 0),
        Number(s.availableBags || 0),
        Number(sku.standardBagWeightKg || 25),
        Number.isFinite(s.daysOfCover) ? Number(s.daysOfCover) : "",
        Number(sku.targetRecoveryPct || 0),
        Number(sku.safetyBufferPct || 0),
        s.status || "",
        sku.defaultRemarks || ""
      ]);
    }
    tabs.push({ key: "skus", sheetName: sheetNameFor("skus"), values: buildRows(rows) });
  }

  if (want("orders")) {
    const rows = [
      ["Order Code", "Order Date", "Due Date", "Customer", "Product Name", "Ordered Bags", "Bag Weight (kg)", "Total (kg)", "Dispatched (kg)", "Remaining (kg)", "Status", "Priority", "Rush Order"]
    ];
    for (const o of [...(state.orders || [])].sort((a, b) => String(b.orderDate || "").localeCompare(String(a.orderDate || "")))) {
      const rem = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
      rows.push([
        o.orderCode || "",
        o.orderDate || "",
        o.dueDate || "",
        o.customer || "",
        o.productName || "",
        Number(o.orderedBags || 0),
        Number(o.bagWeightKg || 25),
        Number(o.totalWeightKg || 0),
        Number(o.dispatchedWeightKg || 0),
        rem,
        o.status || "",
        Boolean(o.priority),
        Boolean(o.rushOrder)
      ]);
    }
    tabs.push({ key: "orders", sheetName: sheetNameFor("orders"), values: buildRows(rows) });
  }

  if (want("dispatches")) {
    const rows = [
      ["Date", "DR Reference", "Customer", "Product Name", "Source Plant", "Bags Dispatched", "Total Weight (kg)", "Effective Weight (kg)", "Status", "Returned Bags", "Returned (kg)", "Return Reason", "Held", "Held Remarks", "Driver", "Truck #", "Helper", "Remarks"]
    ];
    for (const d of [...(state.dispatches || [])].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))) {
      rows.push([
        d.date || "",
        d.drReference || "",
        d.customer || "",
        d.productName || "",
        d.sourcePlant || "",
        Number(d.bagsDispatched || 0),
        Number(d.totalWeightKg || 0),
        effectiveDispatchWeightKg(d),
        resolvedDispatchStatus(d),
        Number(d.returnedBags || 0),
        Number(d.returnedWeightKg || 0),
        d.returnReason || "",
        Boolean(d.isHeld),
        d.heldRemarks || "",
        d.driverName || "",
        d.truckNumber || "",
        d.helperName || "",
        d.remarks || ""
      ]);
    }
    tabs.push({ key: "dispatches", sheetName: sheetNameFor("dispatches"), values: buildRows(rows) });
  }

  if (want("schedules")) {
    const rows = [
      ["Scheduled Date", "Plant Section", "Product Name", "Target Bags", "Bag Weight (kg)", "Expected Weight (kg)", "Priority", "Status", "Linked Order Code", "Line Remarks"]
    ];
    for (const sc of [...(state.schedules || [])].sort((a, b) => String(b.scheduledDate || "").localeCompare(String(a.scheduledDate || "")))) {
      rows.push([
        sc.scheduledDate || "",
        sc.section || "",
        sc.productName || "",
        Number(sc.targetBags || 0),
        Number(sc.bagWeightKg || 25),
        Number(sc.expectedWeightKg || 0),
        sc.priority || "",
        sc.status || "",
        sc.linkedOrderCode || "",
        sc.lineRemarks || ""
      ]);
    }
    tabs.push({ key: "schedules", sheetName: sheetNameFor("schedules"), values: buildRows(rows) });
  }

  if (want("batches")) {
    const rows = [
      ["Date", "Plant Section", "Product Name", "Bags Produced", "Bag Weight (kg)", "Expected (kg)", "Actual Recovered (kg)", "Variance (kg)", "Recovery %", "Remarks", "Linked Orders"]
    ];
    for (const b of [...(state.batches || [])].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))) {
      rows.push([
        b.date || "",
        b.section || "",
        b.productName || "",
        Number(b.bagsProduced || 0),
        Number(b.bagWeightKg || 25),
        Number(b.expectedWeightKg || 0),
        Number(b.actualRecoveredKg || 0),
        Number(b.varianceKg || 0),
        Number(b.recoveryPct || 0),
        b.remarks || "",
        Array.isArray(b.linkedOrderCodes) ? b.linkedOrderCodes.join(", ") : ""
      ]);
    }
    tabs.push({ key: "batches", sheetName: sheetNameFor("batches"), values: buildRows(rows) });
  }

  if (want("materials")) {
    const rows = [
      ["Material Name", "Sector", "Kind", "Category", "Current Stock (kg)", "Reorder Threshold (kg)", "Run-Out Status", "Days Left / Run-Out", "From Production", "Restock Flagged", "Last Restocked Date", "Supplier / Tags"]
    ];
    for (const f of forecasts) {
      const m = f.material || {};
      rows.push([
        m.name || "",
        f.sector?.label || "",
        classifyIngredientKind(m),
        m.category || "",
        Number(m.currentStockKg || 0),
        Number(m.reorderThresholdKg || 0),
        f.status || "",
        f.projectedRunOutLabel || "",
        isMaterialFromProduction(m),
        isMaterialFlaggedForRestock(m),
        m.lastRestockedDate || "",
        m.supplierName || ""
      ]);
    }
    tabs.push({ key: "materials", sheetName: sheetNameFor("materials"), values: buildRows(rows) });
  }

  if (want("boms")) {
    const rows = [
      ["Stage", "Formula Name", "Plant Section", "Base Batch (kg)", "Yield Loss %", "Ingredients Count", "Production Runs", "Last Produced (kg)", "Last Production Date", "Notes", "Ingredients Breakdown"]
    ];
    for (const bom of state.boms || []) {
      const meta = getBomTypeMeta(bom);
      const prodMeta = extractBomProductionMeta(bom.notes || "");
      const linesTxt = (bom.lines || [])
        .map((l) => `${l.materialName || ""}: ${Number(l.sharePct || 0)}%`)
        .join(" | ");
      rows.push([
        meta.label,
        stripBomTypeTag(bom.productName || ""),
        bom.section || "",
        Number(bom.batchBaseKg || 100),
        Number(bom.yieldLossPct || 0),
        (bom.lines || []).length,
        prodMeta.runs || 0,
        prodMeta.lastKg || 0,
        prodMeta.lastDate || "",
        prodMeta.cleanNotes || "",
        linesTxt
      ]);
    }
    tabs.push({ key: "boms", sheetName: sheetNameFor("boms"), values: buildRows(rows) });
  }

  if (want("reprocess")) {
    const rows = [
      ["Returned Date", "DR Reference", "Customer", "Product Name", "Plant Section", "Returned Bags", "Returned (kg)", "Reprocessed Bags", "Reprocessed (kg)", "Return Reason", "Status", "Flagged to Inventory", "Reprocessed Date", "Action Notes"]
    ];
    for (const r of [...(state.reprocessItems || [])].sort((a, b) => String(b.returnedDate || "").localeCompare(String(a.returnedDate || "")))) {
      rows.push([
        r.returnedDate || "",
        r.drReference || "",
        r.customer || "",
        r.productName || "",
        r.section || "",
        Number(r.returnedBags || 0),
        Number(r.returnedWeightKg || 0),
        Number(r.reprocessedBags || 0),
        Number(r.reprocessedWeightKg || 0),
        r.returnReason || "",
        r.status || "",
        Boolean(r.flaggedToInventory),
        r.reprocessedDate || "",
        r.actionNotes || ""
      ]);
    }
    tabs.push({ key: "reprocess", sheetName: sheetNameFor("reprocess"), values: buildRows(rows) });
  }

  if (want("customers")) {
    const rows = [["Customer Name", "Priority", "Notes"]];
    for (const c of state.customers || []) {
      rows.push([c.name || "", Boolean(c.priority), c.notes || ""]);
    }
    tabs.push({ key: "customers", sheetName: sheetNameFor("customers"), values: buildRows(rows) });
  }

  if (want("daily_logs")) {
    const rows = [
      ["Date", "Closing Stock (kg)", "Closing Bags", "Produced (kg)", "Produced Bags", "Dispatched (kg)", "Dispatched Bags", "Open Orders (kg)", "Orders Count", "Orders Placed", "Orders Due", "SKUs Edited", "Mode", "Saved Time", "Saved By"]
    ];
    for (const log of dailyLogs) {
      const archived = mergedDailyArchive.find((a) => a.date === log.date);
      rows.push([
        log.date,
        Number(log.totalClosingStockKg || 0),
        Number(log.totalClosingBags || 0),
        Number(log.totalProducedDayKg || 0),
        Number(log.totalProducedDayBags || 0),
        Number(log.totalDispatchedDayKg || 0),
        Number(log.totalDispatchedDayBags || 0),
        Number(log.totalOpenOrdersSnapshotKg || 0),
        (log.orderRows || []).length,
        Number(log.ordersPlacedCount || 0),
        Number(log.ordersDueCount || 0),
        Number(log.skusEditedCount || 0),
        archived?.saveMode || "Live",
        archived?.savedTimeLabel || "",
        archived?.savedByEmail || ""
      ]);
    }
    tabs.push({ key: "daily_logs", sheetName: sheetNameFor("daily_logs"), values: buildRows(rows) });
  }

  if (want("history")) {
    const rows = [
      ["Date", "Time", "Category", "Action", "Details", "Severity", "Actor", "Entity Ref", "Trail Path"]
    ];
    const sorted = [...(state.breadcrumbs || [])].sort(
      (a, b) => Number(b.timestampMillis || 0) - Number(a.timestampMillis || 0)
    );
    for (const b of sorted) {
      rows.push([
        b.dateStr || "",
        b.timeLabel || "",
        b.category || "",
        b.action || "",
        b.details || "",
        b.severity || "",
        b.actorType || "",
        b.entityRef || "",
        b.trailPath || ""
      ]);
    }
    tabs.push({ key: "history", sheetName: sheetNameFor("history"), values: buildRows(rows) });
  }

  return tabs;
}

export async function syncWorkspaceToGoogleSheet({ accessToken, spreadsheetId: rawId, tabsData = [] }) {
  const spreadsheetId = parseGoogleSpreadsheetId(rawId);
  if (!spreadsheetId) throw new Error("Invalid Google Spreadsheet ID or URL.");
  if (!tabsData.length) throw new Error("Select at least one data section to sync.");

  const meta = await getGoogleSpreadsheetMeta(accessToken, spreadsheetId);
  const existingByTitle = new Map(meta.sheets.map((s) => [s.title, s.sheetId]));
  const missingTitles = tabsData.map((t) => t.sheetName).filter((title) => !existingByTitle.has(title));

  if (missingTitles.length > 0) {
    const addRes = await googleApiFetch(`${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`, accessToken, {
      method: "POST",
      body: JSON.stringify({
        requests: missingTitles.map((title) => ({
          addSheet: { properties: { title } }
        }))
      })
    });
    for (const reply of addRes?.replies || []) {
      const p = reply?.addSheet?.properties;
      if (p?.title) existingByTitle.set(p.title, p.sheetId);
    }
  }

  // Clear previous contents on synced tabs
  await googleApiFetch(`${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchClear`, accessToken, {
    method: "POST",
    body: JSON.stringify({
      ranges: tabsData.map((t) => quoteSheetRange(t.sheetName))
    })
  });

  // Write values using RAW to prevent formula injection from user-entered text
  await googleApiFetch(`${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`, accessToken, {
    method: "POST",
    body: JSON.stringify({
      valueInputOption: "RAW",
      data: tabsData.map((t) => ({
        range: quoteSheetRange(t.sheetName, "A1"),
        majorDimension: "ROWS",
        values: t.values
      }))
    })
  });

  // Style header row (bold + light green tint + frozen row 1)
  const formatRequests = [];
  for (const t of tabsData) {
    const sheetId = existingByTitle.get(t.sheetName);
    if (sheetId === undefined || sheetId === null) continue;
    formatRequests.push({
      updateSheetProperties: {
        properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
        fields: "gridProperties.frozenRowCount"
      }
    });
    formatRequests.push({
      repeatCell: {
        range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
        cell: {
          userEnteredFormat: {
            textFormat: { bold: true, foregroundColor: { red: 0.086, green: 0.306, blue: 0.212 } },
            backgroundColor: { red: 0.91, green: 0.96, blue: 0.93 }
          }
        },
        fields: "userEnteredFormat(textFormat,backgroundColor)"
      }
    });
  }
  if (formatRequests.length > 0) {
    await googleApiFetch(`${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`, accessToken, {
      method: "POST",
      body: JSON.stringify({ requests: formatRequests })
    }).catch(() => {});
  }

  const totalRows = tabsData.reduce((sum, t) => sum + Math.max(0, (t.values || []).length - 1), 0);
  return {
    spreadsheetId,
    spreadsheetTitle: meta.title,
    spreadsheetUrl: meta.url,
    syncedTabs: tabsData.length,
    totalRows,
    syncedAt: new Date().toISOString()
  };
}
