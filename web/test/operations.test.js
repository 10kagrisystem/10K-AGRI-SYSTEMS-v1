import test from "node:test";
import assert from "node:assert/strict";
import {
  FIREBASE_CONFIG,
  FIRESTORE_DATABASE_ID,
  GOOGLE_SHEETS_MODULES,
  HOSTED_WEB_URL,
  MATERIAL_SECTOR_OPTIONS,
  SELECTIVE_RESET_COLLECTION_OPTIONS,
  SNAPSHOT_ALL_BRANCH_KEY,
  SNAPSHOT_TAB_OPTIONS,
  PLANT_SECTIONS,
  TOTAL_WORKSPACE_COLLECTIONS,
  WORKSPACE_ROLE_OPTIONS,
  answerLocalAgriBotQuestion,
  availableDailyLogSections,
  availablePlantSections,
  availableSummarySections,
  buildFinishedGoodsSnapshotPayload,
  buildGoogleSpreadsheetUrl,
  buildLocalAgriBotInsight,
  buildMultiTabBranchSnapshotPayload,
  buildResetViewStateDefaults,
  countRecordsUsingPlant,
  filterArchivedDailyLogs,
  filterHistoryBreadcrumbs,
  getConfiguredWorkspacePlants,
  getDefaultSnapshotModulesForBranch,
  getEarliestRecordDate,
  getMaterialSectorBadgeMeta,
  getSnapshotBranchKeys,
  getWorkspaceSyncErrorSummary,
  isAppCheckOrAuthError,
  isCloudAiFallbackableError,
  parseGoogleSpreadsheetId,
  readExplicitWorkspaceChoice,
  sanitizeSpreadsheetCell,
  buildAiPlantContextSnapshot,
  buildBatchCreatePayload,
  buildBatchDeleteMaterialPlan,
  buildBomCreatePayload,
  buildBomExportTsv,
  buildBomExportXlsHtml,
  buildBomImportCsvTemplate,
  buildBomImportTemplateTsv,
  buildBomImportTemplateXls,
  buildBomProductionCsvRows,
  buildBomProductionSummary,
  buildBomProductionSummaryText,
  buildRawMaterialImportCsvTemplate,
  buildRawMaterialImportTemplateTsv,
  buildRawMaterialImportTemplateXls,
  buildRawMaterialsInventoryTsv,
  buildRawMaterialsXlsHtml,
  parseBulkBomCsv,
  parseBulkRawMaterialCsv,
  buildBreadcrumbPayload,
  extractBomProductionMeta,
  formatBomNotesWithProduction,
  isMaterialFlaggedForRestock,
  isMaterialFromProduction,
  markSupplierAsFromProduction,
  markSupplierNeedsRestock,
  buildCsvReport,
  buildCustomerCreatePayload,
  buildDailyLogCreatePayload,
  buildDailyLogCsv,
  buildDailyLogMessengerText,
  buildDailyLogSnapshotPayload,
  buildDailyLogUpdatePayload,
  buildDetailedEmailReportText,
  buildDispatchCreatePayload,
  buildGmailWebComposeUrl,
  buildGroupedScheduleSeedsFromOrders,
  buildInviteDocId,
  buildInviteEmailPayload,
  buildInviteRoleUpdatePayload,
  buildMailtoUrl,
  buildMemberRoleUpdatePayload,
  buildMessengerSummaryText,
  buildMultipleOrdersCreatePayloads,
  buildMultipleSchedulesCreatePayloads,
  buildOrderBatchDispatchSeedRows,
  buildOrderCreatePayload,
  buildOrderUpdatePayload,
  buildPlantReport,
  buildPlantReportCsv,
  buildPlantSnapshotPayload,
  buildRawMaterialCreatePayload,
  buildReprocessCreatePayload,
  buildScheduleCreatePayload,
  buildSettingsCreatePayload,
  buildSettingsUpdatePayload,
  buildSkuCreatePayload,
  buildSkuImportCsvTemplate,
  buildSkuImportTemplateHeadersTsv,
  buildSkuImportTemplateTsv,
  buildSkuImportTemplateXls,
  buildSkuInventoryTsv,
  buildSkuInventoryXlsHtml,
  buildSkuUpdatePayload,
  buildUnifiedBomMaterialList,
  buildWebInviteLink,
  buildWorkspaceInviteCode,
  buildWorkspaceInvitePayload,
  classifyIngredientKind,
  computeBomDeltaPlan,
  computeBomStockPlan,
  computeDailyLogFingerprint,
  computeDailyLogs,
  computeHeaderSyncStatus,
  computeKpis,
  computeRawMaterialForecasts,
  computeSkuSummaries,
  displayProductNameForSection,
  extractPlantFromWorkspaceName,
  filterUnifiedBomMaterials,
  findMatchingBomForProduct,
  findMatchingExistingSku,
  findMatchingInviteByCodeOrLink,
  formatBags,
  formatBomNotesWithType,
  formatKg,
  formatPlantWorkspaceName,
  formatSupplierTagForSector,
  generatePendingInvitePass,
  getBomTypeMeta,
  getIngredientKindMeta,
  groupSkuSummariesByProduct,
  inferBomType,
  inferMaterialSector,
  inferMovementTag,
  missingCatalogEntities,
  moveSidebarTabByOffset,
  normalizeCustomMaterialAdjustments,
  normalizePlantSectionTarget,
  normalizeSidebarTabPrefs,
  normalizeSnapshotBranchKey,
  normalizeSnapshotBranchSelections,
  normalizeSnapshotModulesList,
  orderedSectionsForNames,
  parseBulkBatchRows,
  reorderSidebarTabIds,
  resolveVisibleOrderedTabs,
  stripBomTypeTag,
  parseBulkSkuCsv,
  parseCsvTable,
  parseHtmlTableToRows,
  parseInviteQueryParams,
  parseSpreadsheetXmlTable,
  resolvePlantSectionInput,
  resolveSnapshotModulesForBranch,
  resolveWorkspacePlants,
  resolveWorkspaceSelection,
  sanitizePlantName,
  sanitizePlantSectionsList,
  summarizeSelectedOrders,
  summarizeSelectedSkus,
  validateSelectiveResetInput,
  wrapTextLines
} from "../operations.js";

test("targets the exact named Firestore database ID", () => {
  assert.equal(
    FIRESTORE_DATABASE_ID,
    "ai-studio-android-feedmill-ebaf442b-0447-4046-8dd2-306eb64b2b23"
  );
});

test("buildInviteDocId matches deterministic SHA-256 format used by Android PlantRepository", async () => {
  const id1 = await buildInviteDocId("owner_1", " Teammate@Gmail.com ");
  const id2 = await buildInviteDocId("owner_1", "teammate@gmail.com");
  assert.equal(id1, id2);
  assert.match(id1, /^inv_owner_1_[0-9a-f]{24}$/);
});

test("buildWebInviteLink and parseInviteQueryParams round-trip cleanly", () => {
  const url = new URL(
    buildWebInviteLink({
      baseUrl: HOSTED_WEB_URL,
      workspaceOwnerId: "owner_abc",
      recipientEmail: "Worker@Gmail.com",
      role: "Operator",
      inviteId: "inv_123"
    })
  );
  const parsed = parseInviteQueryParams(url.search);
  assert.equal(parsed.action, "team_invite");
  assert.equal(parsed.workspaceOwnerId, "owner_abc");
  assert.equal(parsed.email, "worker@gmail.com");
  assert.equal(parsed.role, "Operator");
  assert.equal(parsed.inviteId, "inv_123");
});

test("buildInviteEmailPayload and buildGmailWebComposeUrl include web portal invite link", () => {
  const payload = buildInviteEmailPayload({
    recipientEmail: "op@10kfeeds.ph",
    recipientName: "Maria",
    role: "Operator",
    inviterEmail: "admin@10kfeeds.ph",
    workspaceOwnerId: "owner_1",
    inviteId: "inv_1"
  });
  assert.match(payload.body, /https:\/\/gen-lang-client-0966719090\.web\.app\/\?action=team_invite/);
  const gmailUrl = buildGmailWebComposeUrl({
    to: "op@10kfeeds.ph",
    subject: payload.subject,
    body: payload.body
  });
  assert.ok(gmailUrl.startsWith("https://mail.google.com/mail/?"));
  assert.match(gmailUrl, /to=op%4010kfeeds\.ph/);
});

test("computeSkuSummaries and computeKpis match Android stock math", () => {
  const skus = [
    {
      productName: "Hog Starter Crumble",
      section: "SAN ROQUE",
      openingStockKg: 500,
      standardBagWeightKg: 25,
      safetyBufferPct: 20
    }
  ];
  const batches = [
    { productName: "Hog Starter Crumble", date: "2026-11-20", actualRecoveredKg: 1000 }
  ];
  const dispatches = [
    {
      productName: "Hog Starter Crumble",
      date: "2026-11-21",
      totalWeightKg: 300,
      returnConfirmed: false,
      returnedWeightKg: 0
    }
  ];
  const orders = [
    {
      productName: "Hog Starter Crumble",
      status: "Open",
      totalWeightKg: 400,
      dispatchedWeightKg: 100
    }
  ];

  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders });
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].availableStockKg, 1200);
  assert.equal(summaries[0].availableBags, 48);
  assert.equal(summaries[0].openOrdersKg, 300);

  const kpis = computeKpis({ summaries, orders, dispatches, batches, rawMaterials: [], schedules: [] });
  assert.equal(kpis.totalStockKg, 1200);
  assert.equal(kpis.openOrdersCount, 1);
  assert.equal(kpis.openOrderKg, 300);
  assert.equal(kpis.totalDispatchedKg, 300);
});

test("Firestore create payload builders emit exact allowed schema keys", () => {
  const ts = "SERVER_TS";
  const sku = buildSkuCreatePayload("uid_1", { productName: "Chick Booster" }, ts);
  assert.deepEqual(
    Object.keys(sku).sort(),
    [
      "createdAt",
      "defaultRemarks",
      "openingStockKg",
      "productName",
      "safetyBufferPct",
      "section",
      "standardBagWeightKg",
      "targetRecoveryPct",
      "updatedAt",
      "userId"
    ]
  );

  const order = buildOrderCreatePayload("uid_1", { productName: "Chick Booster", customer: "Farm A", orderedBags: 10, bagWeightKg: 25 }, ts);
  assert.equal(order.totalWeightKg, 250);
  assert.equal(order.status, "Open");

  const dispatch = buildDispatchCreatePayload("uid_1", { productName: "Chick Booster", customer: "Farm A", bagsDispatched: 4, bagWeightKg: 25, drReference: "DR-1" }, ts);
  assert.equal(dispatch.totalWeightKg, 100);
  assert.equal(dispatch.dispatchStatus, "Delivered");

  const batch = buildBatchCreatePayload("uid_1", { productName: "Chick Booster", bagsProduced: 10, bagWeightKg: 25, actualRecoveredKg: 245 }, ts);
  assert.equal(batch.varianceKg, -5);
  assert.equal(batch.recoveryPct, 98);

  const sched = buildScheduleCreatePayload("uid_1", { productName: "Chick Booster", targetBags: 10, bagWeightKg: 25 }, ts);
  assert.equal(sched.status, "Scheduled");

  const raw = buildRawMaterialCreatePayload("uid_1", { name: "Yellow Corn", currentStockKg: 5000, reorderThresholdKg: 1000 }, ts);
  assert.equal(raw.category, "Grains & Energy");

  const invite = buildWorkspaceInvitePayload({ workspaceOwnerId: "uid_1", memberEmail: "New@Gmail.com", invitedByEmail: "owner@10kfeeds.ph" }, ts);
  assert.equal(invite.memberEmail, "new@gmail.com");
  assert.equal(invite.status, "Pending");
});

test("buildCsvReport escapes commas and quotes properly", () => {
  const csv = buildCsvReport(["Name", "Notes"], [['Farm "Alpha", Inc.', "25kg"]]);
  assert.equal(csv, 'Name,Notes\n"Farm ""Alpha"", Inc.",25kg');
});

test("role update payload builders restrict keys to Firestore rules allowed fields", () => {
  assert.deepEqual(WORKSPACE_ROLE_OPTIONS, ["Viewer", "Operator", "Admin"]);
  const memberUpdate = buildMemberRoleUpdatePayload("operator", "SERVER_TS");
  assert.deepEqual(memberUpdate, {
    role: "Operator",
    updatedAt: "SERVER_TS"
  });

  const inviteUpdate = buildInviteRoleUpdatePayload("admin", " Owner@10kfeeds.ph ", "SERVER_TS");
  assert.deepEqual(inviteUpdate, {
    role: "Admin",
    invitedByEmail: "owner@10kfeeds.ph",
    updatedAt: "SERVER_TS"
  });
});

test("computeRawMaterialForecasts uses BOM inclusion percentages and simulation multipliers", () => {
  const materials = [
    {
      id: "m_corn",
      name: "Whole Yellow Corn/Balanok Corn",
      category: "Grains & Energy",
      currentStockKg: 2000,
      reorderThresholdKg: 800,
      leadTimeDays: 3,
      safetyDays: 2,
      usageSharePct: 10
    }
  ];
  const boms = [
    {
      productName: "Hog Starter Crumble",
      lines: [{ materialId: "m_corn", materialName: "Whole Yellow Corn/Balanok Corn", inclusionPct: 50 }]
    }
  ];
  const batches = [
    { date: "2026-11-25", productName: "Hog Starter Crumble", expectedWeightKg: 1400, actualRecoveredKg: 1400 }
  ];
  const schedules = [
    { status: "Scheduled", productName: "Hog Starter Crumble", expectedWeightKg: 7000 }
  ];

  const base = computeRawMaterialForecasts({ materials, batches, schedules, boms, lookbackDays: 7 });
  assert.equal(base.length, 1);
  assert.equal(base[0].sector.id, "MACRO");
  assert.equal(base[0].historicalAvgDailyKg, 100);
  assert.equal(base[0].simulatedAvgDailyKg, 100);

  const sim = computeRawMaterialForecasts({
    materials,
    batches,
    schedules,
    boms,
    lookbackDays: 7,
    demandMultiplier: 2,
    includeScheduledDemand: true
  });
  assert.equal(sim[0].simulatedAvgDailyKg, 700);
  assert.equal(sim[0].status, "Order Now");
});

test("computeDailyLogs and buildPlantReport summarize daily and multi-section activity", () => {
  const skus = [{ productName: "Hog Starter Crumble", section: "SAN ROQUE", openingStockKg: 500, standardBagWeightKg: 25 }];
  const batches = [{ date: "2026-11-25", section: "SAN ROQUE", productName: "Hog Starter Crumble", bagsProduced: 40, expectedWeightKg: 1000, actualRecoveredKg: 990 }];
  const dispatches = [{ date: "2026-11-25", sourcePlant: "SAN ROQUE", productName: "Hog Starter Crumble", bagsDispatched: 10, totalWeightKg: 250 }];
  const orders = [{ orderDate: "2026-11-25", dueDate: "2026-11-26", productName: "Hog Starter Crumble", totalWeightKg: 500, dispatchedWeightKg: 250, status: "Partially Dispatched" }];
  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders });

  const logs = computeDailyLogs({ skus, batches, dispatches, orders, todayIso: "2026-11-26" });
  const log25 = logs.find((l) => l.date === "2026-11-25");
  assert.ok(log25);
  assert.equal(log25.totalProducedDayKg, 990);
  assert.equal(log25.totalDispatchedDayKg, 250);
  assert.equal(log25.skuRows[0].closingStockKg, 1240);

  const report = buildPlantReport({
    startDate: "2026-11-25",
    endDate: "2026-11-25",
    sectionFilter: "SAN ROQUE",
    skus,
    batches,
    dispatches,
    orders,
    summaries
  });
  assert.equal(report.isDailyReport, true);
  assert.equal(report.totalProducedBags, 40);
  assert.equal(report.totalDispatchedKg, 250);
  assert.match(buildMessengerSummaryText(report), /DAILY PLANT SUMMARY REPORT/);
});

test("parseBulkBatchRows, missingCatalogEntities, and additional payload builders", () => {
  const parsed = parseBulkBatchRows(
    "2026-11-25, PANDACAQUI, Chick Booster, 50, 25, 1240, MIXING/CONVEYOR\nInvalidLine",
    "SAN ROQUE"
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].section, "PANDACAQUI");
  assert.equal(parsed[0].actualRecoveredKg, 1240);

  const missingMacro = missingCatalogEntities([{ name: "Whole Yellow Corn/Balanok Corn" }], false);
  assert.equal(missingMacro.length, 8);

  const ts = "TS";
  assert.equal(buildSkuUpdatePayload({ productName: "Test SKU", openingStockKg: 100 }, ts).updatedAt, ts);
  assert.equal(buildOrderUpdatePayload({ orderedBags: 10, bagWeightKg: 25 }, 100, ts).status, "Partially Dispatched");

  const bom = buildBomCreatePayload("uid1", {
    productName: "Hog Starter Crumble",
    lines: [{ materialId: "m1", materialName: "US Soya", inclusionPct: 24 }]
  }, ts);
  assert.deepEqual(Object.keys(bom).sort(), [
    "batchBaseKg", "createdAt", "lines", "notes", "productName", "section", "updatedAt", "userId", "yieldLossPct"
  ]);

  const rep = buildReprocessCreatePayload("uid1", {
    productName: "Hog Starter Crumble",
    returnedBags: 2,
    bagWeightKg: 25,
    status: "Damaged",
    fastActionNeeded: true
  }, ts);
  assert.equal(rep.fastActionNeeded, false);
  assert.equal(rep.flaggedToInventory, false);

  const cust = buildCustomerCreatePayload("uid1", { name: "Bulacan Agro", priority: true }, ts);
  assert.equal(cust.priority, true);

  const settings = buildSettingsCreatePayload("uid1", { lookbackDays: 21, defaultSafetyBufferPct: 20 }, ts);
  assert.deepEqual(Object.keys(settings).sort(), [
    "createdAt", "defaultSafetyBufferPct", "lookbackDays", "seededOctober2026", "updatedAt", "userId"
  ]);

  const bc = buildBreadcrumbPayload("uid1", { category: "Orders", action: "Test" }, ts);
  assert.equal(bc.category, "Orders");
  assert.equal(bc.actorType, "User");
});

test("buildDetailedEmailReportText, buildDailyLogMessengerText, and buildMailtoUrl format report sharing outputs", () => {
  const skus = [{ productName: "Hog Starter Crumble", section: "SAN ROQUE", openingStockKg: 500, standardBagWeightKg: 25 }];
  const batches = [{ date: "2026-11-26", section: "SAN ROQUE", productName: "Hog Starter Crumble", bagsProduced: 20, expectedWeightKg: 500, actualRecoveredKg: 495 }];
  const dispatches = [{ date: "2026-11-26", drReference: "DR-900", customer: "Farm One", sourcePlant: "SAN ROQUE", productName: "Hog Starter Crumble", bagsDispatched: 10, totalWeightKg: 250 }];
  const orders = [{ orderDate: "2026-11-26", dueDate: "2026-11-27", orderCode: "PO-900", customer: "Farm One", productName: "Hog Starter Crumble", totalWeightKg: 500, dispatchedWeightKg: 250, status: "Partially Dispatched" }];
  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders });

  const report = buildPlantReport({
    startDate: "2026-11-26",
    endDate: "2026-11-26",
    sectionFilter: "ALL",
    skus,
    batches,
    dispatches,
    orders,
    summaries
  });

  const emailText = buildDetailedEmailReportText(report);
  assert.match(emailText, /10K AGRI FEEDS - BULACAN PLANT OPERATIONS REPORT/);
  assert.match(emailText, /DR-900/);
  assert.match(emailText, /PO-900/);

  const logs = computeDailyLogs({ skus, batches, dispatches, orders, todayIso: "2026-11-26" });
  const dailyMsg = buildDailyLogMessengerText(logs[0], "SAN ROQUE");
  assert.match(dailyMsg, /\*10K AGRI FEEDS - DAILY PLANT LOG\*/);
  assert.match(dailyMsg, /Hog Starter Crumble/);

  const mailto = buildMailtoUrl({
    to: "manager@10kfeeds.ph",
    subject: "Plant Report",
    body: "Hello Team"
  });
  assert.equal(mailto, "mailto:manager%4010kfeeds.ph?subject=Plant%20Report&body=Hello%20Team");

  const ordersOnlyReport = buildPlantReport({
    startDate: "2026-11-26",
    endDate: "2026-11-26",
    sectionFilter: "ALL",
    includedSections: ["Orders"],
    skus,
    batches,
    dispatches,
    orders,
    summaries
  });
  const ordersCsv = buildPlantReportCsv(ordersOnlyReport);
  assert.match(ordersCsv, /CUSTOMER ORDERS IN PERIOD/);
  assert.match(ordersCsv, /PO-900/);
  assert.doesNotMatch(ordersCsv, /PRODUCTION RECOVERY BATCHES/);
});

test("buildPlantSnapshotPayload and buildDailyLogSnapshotPayload match Android SnapshotBitmapRenderer layouts", () => {
  assert.equal(formatKg(1250), "1,250.00");
  assert.equal(formatBags(12), "12");
  assert.equal(formatBags(12.5), "12.5");
  assert.equal(displayProductNameForSection("Chick Booster [SAN ROQUE]", "SAN ROQUE"), "Chick Booster");
  assert.deepEqual(orderedSectionsForNames(["TRUCKSCALE", "SAN ROQUE"]), ["SAN ROQUE", "TRUCKSCALE"]);

  const skus = [
    { productName: "Chick Booster [SAN ROQUE]", section: "SAN ROQUE", openingStockKg: 500, standardBagWeightKg: 25 },
    { productName: "Hog Grower", section: "PANDACAQUI", openingStockKg: 1000, standardBagWeightKg: 50 }
  ];
  const batches = [
    {
      date: "2026-11-26",
      section: "SAN ROQUE",
      productName: "Chick Booster [SAN ROQUE]",
      bagsProduced: 10,
      expectedWeightKg: 250,
      actualRecoveredKg: 248,
      varianceKg: -2,
      recoveryPct: 99.2,
      remarks: "MIXING/CONVEYOR",
      scheduledForCustomers: ["Farm One"]
    }
  ];
  const dispatches = [
    {
      id: "d1",
      date: "2026-11-26",
      drReference: "DR-777",
      customer: "Farm One",
      sourcePlant: "SAN ROQUE",
      productName: "Chick Booster [SAN ROQUE]",
      bagsDispatched: 4,
      totalWeightKg: 100,
      linkedOrderId: "o1",
      driverName: "Juan",
      truckNumber: "ABC-123"
    }
  ];
  const orders = [
    {
      id: "o1",
      orderDate: "2026-11-26",
      dueDate: "2026-11-27",
      orderCode: "PO-777",
      customer: "Farm One",
      productName: "Chick Booster [SAN ROQUE]",
      orderedBags: 10,
      bagWeightKg: 25,
      totalWeightKg: 250,
      dispatchedWeightKg: 100,
      priority: true,
      rushOrder: false,
      status: "Partially Dispatched"
    }
  ];
  const schedules = [
    {
      scheduledDate: "2026-11-26",
      section: "SAN ROQUE",
      productName: "Chick Booster [SAN ROQUE]",
      targetBags: 20,
      priority: "Order-Driven",
      status: "Scheduled",
      linkedOrderCodes: ["PO-777"]
    }
  ];

  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders });
  const now = new Date("2026-11-26T10:30:00");

  const fullReport = buildPlantReport({
    startDate: "2026-11-26",
    endDate: "2026-11-26",
    sectionFilter: "ALL",
    skus,
    batches,
    dispatches,
    orders,
    schedules,
    summaries
  });

  assert.deepEqual(availablePlantSections(fullReport), ["SAN ROQUE", "PANDACAQUI"]);

  const invAllSnap = buildPlantSnapshotPayload(fullReport, null, now);
  assert.equal(invAllSnap.title, "10K AGRI FEEDS - BULACAN PLANT");
  assert.equal(invAllSnap.tables.length, 2);
  assert.equal(invAllSnap.tables[0].leftHeader, "SAN ROQUE");
  assert.equal(invAllSnap.tables[0].rows[0].label, "Chick Booster");
  assert.equal(invAllSnap.tables[0].totalLabel, "TOTAL SAN ROQUE");
  assert.match(invAllSnap.fileName, /^Bulacan_Snapshot_ALL_2026-11-26_/);

  const invSingleSnap = buildPlantSnapshotPayload(fullReport, "PANDACAQUI", now);
  assert.equal(invSingleSnap.tables.length, 1);
  assert.equal(invSingleSnap.tables[0].leftHeader, "PANDACAQUI");
  assert.match(invSingleSnap.subtitle, /Plant: PANDACAQUI/);

  const detailOnlyReport = buildPlantReport({
    startDate: "2026-11-26",
    endDate: "2026-11-26",
    sectionFilter: "SAN ROQUE",
    includedSections: ["Recovery", "Dispatches", "Orders", "Schedule"],
    skus,
    batches,
    dispatches,
    orders,
    schedules,
    summaries
  });
  const detailSnap = buildPlantSnapshotPayload(detailOnlyReport, null, now);
  assert.equal(detailSnap.tables.length, 4);
  assert.equal(detailSnap.tables[0].leftHeader, "SAN ROQUE PRODUCTION");
  assert.match(detailSnap.tables[1].rows[0].label, /DR DR-777/);
  assert.match(detailSnap.tables[2].rows[0].label, /PO-777 \[PRIORITY\]/);
  assert.match(detailSnap.tables[3].rows[0].label, /POs: PO-777/);

  const logs = computeDailyLogs({ skus, batches, dispatches, orders, todayIso: "2026-11-26" });
  const log26 = logs.find((l) => l.date === "2026-11-26");
  assert.ok(log26);
  assert.deepEqual(availableDailyLogSections(log26, "ALL"), ["SAN ROQUE", "PANDACAQUI"]);
  const dailySnap = buildDailyLogSnapshotPayload(log26, "ALL", "SAN ROQUE", now);
  assert.equal(dailySnap.title, "10K AGRI FEEDS - DAILY LOG SNAPSHOT");
  assert.equal(dailySnap.tables.length, 1);
  assert.equal(dailySnap.tables[0].rightHeaderTop, "CLOSING");
  assert.match(dailySnap.fileName, /^Bulacan_Daily_Snapshot_SAN_ROQUE_2026-11-26_/);

  const dailyCsv = buildDailyLogCsv(log26, "SAN ROQUE");
  assert.match(dailyCsv, /Chick Booster \[SAN ROQUE\]/);
  assert.doesNotMatch(dailyCsv, /Hog Grower/);
});

test("wrapTextLines wraps paragraphs, words, and unbroken tokens cleanly", () => {
  const monoMeasure = (s) => s.length * 10;
  assert.deepEqual(wrapTextLines("", 100, monoMeasure), [""]);
  assert.deepEqual(
    wrapTextLines("Line one here\nSupercalifragilistic", 80, monoMeasure),
    ["Line one", "here", "Supercal", "ifragili", "stic"]
  );
});

test("daily log auto-save payloads, fingerprint, AI context builder, and workspace resolver", () => {
  const skus = [
    { productName: "Hog Starter Crumble", section: "SAN ROQUE", openingStockKg: 500, standardBagWeightKg: 25 }
  ];
  const batches = [
    { date: "2026-11-27", section: "SAN ROQUE", productName: "Hog Starter Crumble", bagsProduced: 20, expectedWeightKg: 500, actualRecoveredKg: 490, recoveryPct: 98.0, varianceKg: -10 }
  ];
  const dispatches = [
    { id: "d1", date: "2026-11-27", productName: "Hog Starter Crumble", bagsDispatched: 4, totalWeightKg: 100, linkedOrderId: "o1" }
  ];
  const orders = [
    { id: "o1", orderCode: "PO-1", orderDate: "2026-11-27", dueDate: "2026-11-28", productName: "Hog Starter Crumble", customer: "Farm A", totalWeightKg: 300, dispatchedWeightKg: 100, status: "Partially Dispatched" }
  ];
  const logs = computeDailyLogs({
    skus,
    batches,
    dispatches,
    orders,
    savedDailyLogs: [{ date: "2026-11-20" }],
    todayIso: "2026-11-27"
  });
  assert.ok(logs.some((l) => l.date === "2026-11-20"));
  const log27 = logs.find((l) => l.date === "2026-11-27");
  assert.ok(log27);
  assert.equal(log27.orderRows.length, 1);
  assert.equal(log27.orderRows[0].dispatchedOnDayKg, 100);
  assert.equal(log27.totalProducedDayBags, 20);
  assert.equal(log27.totalDispatchedDayBags, 4);

  const fp1 = computeDailyLogFingerprint(log27);
  assert.ok(fp1.startsWith("2026-11-27_"));

  const createPayload = buildDailyLogCreatePayload("owner_1", log27, { saveMode: "Auto", savedByEmail: "Op@10K.ph" }, "TS");
  assert.deepEqual(Object.keys(createPayload).sort(), [
    "createdAt", "date", "orderRows", "ordersCount", "ordersDueCount", "ordersPlacedCount",
    "saveMode", "savedByEmail", "savedTimeLabel", "skuRows", "skusCount", "skusEditedCount",
    "snapshotHash", "totalClosingBags", "totalClosingStockKg", "totalDispatchedDayBags",
    "totalDispatchedDayKg", "totalOpenOrdersSnapshotKg", "totalProducedDayBags", "totalProducedDayKg",
    "updatedAt", "userId"
  ]);
  assert.equal(createPayload.savedByEmail, "op@10k.ph");
  const updatePayload = buildDailyLogUpdatePayload(log27, { saveMode: "Manual" }, "TS2");
  assert.equal(updatePayload.saveMode, "Manual");
  assert.equal("userId" in updatePayload, false);

  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders });
  const kpis = computeKpis({ summaries, orders, dispatches, batches, rawMaterials: [], schedules: [] });
  const aiCtx = buildAiPlantContextSnapshot({ kpis, summaries, batches, schedules: [] });
  assert.match(aiCtx, /KPIs: TotalAvail=/);
  assert.match(aiCtx, /Low Recovery Batches \(<98.5%\): 2026-11-27 Hog Starter Crumble: 98.00%/);

  const invList = [
    { id: "inv_active", status: "Active", workspaceOwnerId: "owner_shared" },
    { id: "inv_pending", status: "Pending", workspaceOwnerId: "owner_pending" }
  ];
  assert.equal(
    resolveWorkspaceSelection({
      savedWorkspaceId: "uid_me",
      personalUid: "uid_me",
      myInvites: invList,
      deepLinkParams: { workspaceOwnerId: "owner_shared" }
    }).targetWorkspaceId,
    "owner_shared"
  );
  assert.equal(
    resolveWorkspaceSelection({
      savedWorkspaceId: "",
      personalUid: "uid_me",
      myInvites: invList,
      deepLinkParams: {}
    }).targetWorkspaceId,
    "owner_shared"
  );
  const pendingRes = resolveWorkspaceSelection({
    savedWorkspaceId: "uid_me",
    personalUid: "uid_me",
    myInvites: invList,
    deepLinkParams: { inviteId: "inv_pending", workspaceOwnerId: "owner_pending" }
  });
  assert.equal(pendingRes.targetWorkspaceId, "uid_me");
  assert.equal(pendingRes.pinnedPendingInvite?.id, "inv_pending");
  assert.equal(pendingRes.linkedOwnerPendingJoin, true);
});

test("FIREBASE_CONFIG defines non-empty appId matching active Android Firebase project and workspace persistence ignores stale personal-UID fallback", () => {
  assert.equal(FIREBASE_CONFIG.projectId, "gen-lang-client-0966719090");
  assert.equal(FIREBASE_CONFIG.messagingSenderId, "730709933770");
  assert.equal(HOSTED_WEB_URL, "https://gen-lang-client-0966719090.web.app");
  assert.ok(FIREBASE_CONFIG.appId && FIREBASE_CONFIG.appId.startsWith("1:730709933770:"));

  // Stale legacy key equal to personalUid should NOT block auto-switching to a shared workspace
  const legacyPersonal = readExplicitWorkspaceChoice({
    explicitValue: "",
    legacyValue: "uid_me",
    personalUid: "uid_me"
  });
  assert.equal(legacyPersonal.savedWorkspaceId, "");
  assert.equal(legacyPersonal.hasExplicitChoice, false);

  // Legacy shared workspace ID should still be preserved
  const legacyShared = readExplicitWorkspaceChoice({
    explicitValue: "",
    legacyValue: "owner_shared",
    personalUid: "uid_me"
  });
  assert.equal(legacyShared.savedWorkspaceId, "owner_shared");
  assert.equal(legacyShared.hasExplicitChoice, true);

  // Explicit personal choice overrides legacy
  const explicitPersonal = readExplicitWorkspaceChoice({
    explicitValue: "uid_me",
    legacyValue: "owner_shared",
    personalUid: "uid_me"
  });
  assert.equal(explicitPersonal.savedWorkspaceId, "uid_me");
  assert.equal(explicitPersonal.hasExplicitChoice, true);

  // Sync error summary combines multiple errors without masking
  const summary = getWorkspaceSyncErrorSummary({
    inviteError: "Invites blocked",
    membershipError: "Member missing",
    collectionErrors: { team_members: "Denied", daily_logs: "" }
  });
  assert.match(summary, /Invites: Invites blocked/);
  assert.match(summary, /Membership: Member missing/);
  assert.match(summary, /team_members: Denied/);
  assert.doesNotMatch(summary, /daily_logs/);
  assert.equal(getWorkspaceSyncErrorSummary({ collectionErrors: {} }), "");
});

test("computeHeaderSyncStatus reports offline, warn, connecting, and live states cleanly", () => {
  const offline = computeHeaderSyncStatus({
    workspaceSync: { lastSyncTime: "10:15:00" },
    hydratedCollectionsCount: TOTAL_WORKSPACE_COLLECTIONS,
    isOnline: false,
    isSharedWorkspace: true
  });
  assert.equal(offline.level, "offline");
  assert.equal(offline.label, "Offline");
  assert.match(offline.detail, /10:15:00/);

  const warn = computeHeaderSyncStatus({
    workspaceSync: { collectionErrors: { orders: "Missing or insufficient permissions" } },
    hydratedCollectionsCount: TOTAL_WORKSPACE_COLLECTIONS,
    isOnline: true,
    isSharedWorkspace: true
  });
  assert.equal(warn.level, "warn");
  assert.equal(warn.label, "Sync Warning");
  assert.match(warn.detail, /orders: Missing or insufficient permissions/);

  const connecting = computeHeaderSyncStatus({
    workspaceSync: { collectionErrors: {} },
    hydratedCollectionsCount: 5,
    totalCollectionsCount: TOTAL_WORKSPACE_COLLECTIONS,
    isOnline: true,
    isSharedWorkspace: true
  });
  assert.equal(connecting.level, "connecting");
  assert.equal(connecting.label, `Syncing (5/${TOTAL_WORKSPACE_COLLECTIONS})`);
  assert.match(connecting.detail, /shared workspace/i);

  const live = computeHeaderSyncStatus({
    workspaceSync: { collectionErrors: {}, lastSyncTime: "10:20:05" },
    hydratedCollectionsCount: TOTAL_WORKSPACE_COLLECTIONS,
    totalCollectionsCount: TOTAL_WORKSPACE_COLLECTIONS,
    isOnline: true,
    isSharedWorkspace: false
  });
  assert.equal(live.level, "live");
  assert.equal(live.label, "Synced Live");
  assert.equal(live.detail, "Updated 10:20:05");
});

test("plant-scoped pending invite generator creates deterministic codes, links, and matches codes/links cleanly", async () => {
  assert.equal(normalizePlantSectionTarget("san roque"), "SAN ROQUE");
  assert.equal(normalizePlantSectionTarget("unknown"), "ALL");
  assert.equal(formatPlantWorkspaceName("ALL"), "Bulacan Plant");
  assert.equal(formatPlantWorkspaceName("SAN ROQUE"), "Bulacan Plant • SAN ROQUE");
  assert.equal(extractPlantFromWorkspaceName("Bulacan Plant • LA UNION QUAIL FEEDS"), "LA UNION QUAIL FEEDS");
  assert.equal(extractPlantFromWorkspaceName("Bulacan Plant"), "ALL");

  const pass = await generatePendingInvitePass({
    ownerId: "owner_42",
    ownerEmail: "boss@10kfeeds.ph",
    inviterEmail: "boss@10kfeeds.ph",
    memberEmail: " Tech.Lead@Gmail.com ",
    memberDisplayName: "Tech Lead",
    plantSection: "SAN ROQUE",
    role: "Operator",
    baseUrl: HOSTED_WEB_URL,
    timestampValue: "SERVER_TS"
  });

  assert.equal(pass.workspaceName, "Bulacan Plant • SAN ROQUE");
  assert.equal(pass.plantSection, "SAN ROQUE");
  assert.equal(pass.memberEmail, "tech.lead@gmail.com");
  assert.match(pass.inviteCode, /^10K-SRQ-[0-9A-F]{6}$/);
  assert.equal(pass.firestorePayload.workspaceName, "Bulacan Plant • SAN ROQUE");
  assert.equal(pass.firestorePayload.status, "Pending");

  const parsed = parseInviteQueryParams(new URL(pass.inviteLink).search);
  assert.equal(parsed.inviteId, pass.inviteId);
  assert.equal(parsed.plant, "SAN ROQUE");
  assert.equal(parsed.inviteCode, pass.inviteCode);
  assert.equal(parsed.role, "Operator");

  const storedInvite = {
    id: pass.inviteId,
    workspaceOwnerId: "owner_42",
    workspaceName: pass.workspaceName,
    role: "Operator",
    status: "Pending"
  };

  const byCode = findMatchingInviteByCodeOrLink([storedInvite], pass.inviteCode);
  assert.equal(byCode?.invite.id, pass.inviteId);
  assert.equal(byCode?.plantSection, "SAN ROQUE");

  const byLink = findMatchingInviteByCodeOrLink([storedInvite], pass.inviteLink);
  assert.equal(byLink?.invite.id, pass.inviteId);
  assert.equal(byLink?.plantSection, "SAN ROQUE");

  const byId = findMatchingInviteByCodeOrLink([storedInvite], pass.inviteId);
  assert.equal(byId?.invite.id, pass.inviteId);

  assert.equal(findMatchingInviteByCodeOrLink([storedInvite], "10K-SRQ-000000"), null);
});

test("10K Agri bot telemetry context, App Check detector, structured insight, and chat Q&A cover all plant modules", () => {
  assert.equal(isAppCheckOrAuthError(new Error("[401] Firebase App Check token is invalid. (AI/fetch-error)")), true);
  assert.equal(isAppCheckOrAuthError(new Error("Network timeout")), false);
  assert.equal(isCloudAiFallbackableError(new Error("AI/fetch-error: Failed to fetch"), false), true);
  assert.equal(isCloudAiFallbackableError(new Error("API key expired"), true), false);
  assert.equal(isCloudAiFallbackableError(new Error("[401] App Check token is invalid"), true), true);

  const skus = [
    {
      productName: "Hog Starter Crumble",
      section: "SAN ROQUE",
      openingStockKg: 0,
      standardBagWeightKg: 25,
      safetyBufferPct: 20,
      defaultRemarks: "MIXING/CONVEYOR"
    },
    {
      productName: "Quail Layer Mash",
      section: "LA UNION QUAIL FEEDS",
      openingStockKg: 1500,
      standardBagWeightKg: 25,
      safetyBufferPct: 20,
      defaultRemarks: "GRINDING"
    }
  ];
  const batches = [
    {
      date: "2026-11-26",
      section: "SAN ROQUE",
      productName: "Hog Starter Crumble",
      bagsProduced: 4,
      expectedWeightKg: 100,
      actualRecoveredKg: 96,
      varianceKg: -4,
      recoveryPct: 96.0,
      remarks: "MIXING/CONVEYOR"
    }
  ];
  const dispatches = [
    {
      id: "d1",
      date: "2026-11-26",
      drReference: "DR-501",
      customer: "Farm Alpha",
      sourcePlant: "SAN ROQUE",
      productName: "Hog Starter Crumble",
      bagsDispatched: 2,
      totalWeightKg: 50,
      driverName: "Mario",
      truckNumber: "XYZ-101",
      dispatchStatus: "Held",
      isHeld: true,
      heldRemarks: "Waiting weighbridge clearance"
    }
  ];
  const orders = [
    {
      id: "o1",
      orderCode: "PO-888",
      customer: "Bulacan Swine Co.",
      productName: "Hog Starter Crumble",
      orderedBags: 20,
      bagWeightKg: 25,
      totalWeightKg: 500,
      dispatchedWeightKg: 0,
      dueDate: "2026-11-27",
      priority: true,
      rushOrder: true,
      status: "Open"
    }
  ];
  const schedules = [
    {
      scheduledDate: "2026-11-27",
      section: "SAN ROQUE",
      productName: "Hog Starter Crumble",
      targetBags: 10,
      expectedWeightKg: 250,
      lineRemarks: "MIXING/CONVEYOR",
      priority: "Order-Driven",
      status: "Scheduled",
      linkedOrderCodes: ["PO-888"]
    }
  ];
  const rawMaterials = [
    {
      id: "m_corn",
      name: "Whole Yellow Corn/Balanok Corn",
      category: "Grains & Energy",
      currentStockKg: 100,
      reorderThresholdKg: 500,
      leadTimeDays: 3,
      safetyDays: 2,
      usageSharePct: 50
    }
  ];
  const boms = [
    {
      productName: "Hog Starter Crumble",
      lines: [{ materialId: "m_corn", materialName: "Whole Yellow Corn/Balanok Corn", inclusionPct: 50 }]
    }
  ];
  const reprocessItems = [
    {
      productName: "Hog Starter Crumble",
      section: "SAN ROQUE",
      returnedBags: 3,
      returnedWeightKg: 75,
      status: "Pending Reprocess",
      returnReason: "Torn sacks",
      fastActionNeeded: true,
      flaggedToInventory: false
    }
  ];

  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders, reprocessItems });
  const kpis = computeKpis({ summaries, orders, dispatches, batches, rawMaterials, schedules });
  assert.equal(kpis.criticalSkus, 1);
  const fullPayload = { kpis, summaries, batches, schedules, orders, dispatches, rawMaterials, boms, reprocessItems };

  const snapshot = buildAiPlantContextSnapshot(fullPayload);
  assert.match(snapshot, /CriticalSKUs=1/);
  assert.match(snapshot, /Plant Sections Overview:/);
  assert.match(snapshot, /SAN ROQUE:/);
  assert.match(snapshot, /PO-888 \| Bulacan Swine Co\./);
  assert.match(snapshot, /HELD DR DR-501/);
  assert.match(snapshot, /REPROCESS Pending Reprocess: Hog Starter Crumble/);
  assert.match(snapshot, /Whole Yellow Corn\/Balanok Corn/);

  const insight = buildLocalAgriBotInsight(fullPayload);
  assert.equal(insight.engineMode, "telemetry");
  assert.match(insight.executiveSummary, /with 1 critical SKUs/);
  assert.ok(insight.stockoutAlerts.some((x) => x.includes("Hog Starter Crumble")));
  assert.ok(insight.orderPriorityAlerts.some((x) => x.includes("[RUSH] PO-888")));
  assert.ok(insight.recoveryWarnings.some((x) => x.includes("96.00%")));
  assert.ok(insight.rawMaterialAlerts.some((x) => x.includes("Whole Yellow Corn") && x.includes("Hog Starter Crumble")));
  assert.ok(insight.shiftRecommendations.length >= 1);

  assert.match(answerLocalAgriBotQuestion("Which SKUs will stock out first?", fullPayload), /1 Critical SKUs/);
  assert.match(answerLocalAgriBotQuestion("Which SKUs will stock out first?", fullPayload), /Hog Starter Crumble/);
  assert.match(answerLocalAgriBotQuestion("Which customer orders are at risk?", fullPayload), /PO-888/);
  assert.match(answerLocalAgriBotQuestion("Check dispatches and trucks", fullPayload), /DR-501/);
  assert.match(answerLocalAgriBotQuestion("Give me today's overview", fullPayload), /Bulacan Plant Live Overview/);
  assert.match(answerLocalAgriBotQuestion("Status for Bulacan Swine", fullPayload), /PO-888/);
  assert.match(answerLocalAgriBotQuestion("Summarize recovery losses < 98.5%", fullPayload), /96\.00%/);
  assert.match(answerLocalAgriBotQuestion("Check raw material & BOM urgency", fullPayload), /UsedIn: Hog Starter Crumble/);
  assert.match(answerLocalAgriBotQuestion("How is LA UNION QUAIL FEEDS doing?", fullPayload), /LA UNION QUAIL FEEDS Section Summary/);
});

test("buildFinishedGoodsSnapshotPayload generates Picture 3 inventory-only layout by plant section", () => {
  const summaries = [
    { sku: { productName: "MB BROODSOW MASH", section: "SAN ROQUE" }, availableBags: 414, availableStockKg: 20700 },
    { sku: { productName: "BALANOK CORN", section: "SAN ROQUE" }, availableBags: 0, availableStockKg: 0 },
    { sku: { productName: "BARAKO DUCK PELLET", section: "PANDACAQUI" }, availableBags: 200, availableStockKg: 10000 }
  ];

  assert.deepEqual(availableSummarySections(summaries), ["SAN ROQUE", "PANDACAQUI"]);

  const fixedNow = new Date(2026, 10, 28, 10, 42, 0);
  const payload = buildFinishedGoodsSnapshotPayload(summaries, "ALL", "2026-11-28", fixedNow);
  assert.equal(payload.title, "10K AGRI FEEDS – BULACAN PLANT");
  assert.equal(payload.subtitle, "Date: 2026-11-28  •  Plant: ALL");
  assert.equal(payload.kpiSummary, "Available: 614 bags (30,700.00 kg)");
  assert.equal(payload.tables.length, 2);
  assert.equal(payload.tables[0].leftHeader, "SAN ROQUE");
  assert.equal(payload.tables[0].rightHeaderTop, "AVAILABLE");
  assert.equal(payload.tables[0].rows[0].label, "BALANOK CORN");
  assert.equal(payload.tables[0].rows[1].label, "MB BROODSOW MASH");
  assert.equal(payload.tables[0].totalLabel, "TOTAL SAN ROQUE");
  assert.equal(payload.tables[0].totalValue, "414 bags (20,700.00 kg)");

  const singlePlant = buildFinishedGoodsSnapshotPayload(summaries, "PANDACAQUI", "2026-11-28", fixedNow);
  assert.equal(singlePlant.tables.length, 1);
  assert.equal(singlePlant.tables[0].leftHeader, "PANDACAQUI");
  assert.equal(singlePlant.kpiSummary, "Available: 200 bags (10,000.00 kg)");
});

test("buildBomCreatePayload preserves 60+ materials (including edited and custom materials) up to 200 lines", () => {
  const ts = "SERVER_TS";
  const lines = Array.from({ length: 65 }, (_, idx) => ({
    materialId: `mat_${idx + 1}`,
    materialName: `Custom Feed Material ${idx + 1}`,
    inclusionPct: idx < 20 ? 4.5 : 0.222
  }));
  const payload = buildBomCreatePayload(
    "uid_1",
    {
      productName: "Full Blend Feed",
      batchSizeKg: 1000,
      lines
    },
    ts
  );
  assert.equal(payload.lines.length, 65);
  assert.equal(payload.lines[64].materialName, "Custom Feed Material 65");
});

test("parseBulkSkuCsv parses headered CSV with BOM, quoted names, bag-to-kg conversion, and existing match detection", () => {
  const existingSkus = [
    { id: "sku_1", productName: "10K HOG STARTER", section: "SAN ROQUE", standardBagWeightKg: 25 }
  ];
  const csv = [
    "\uFEFFProduct Name,Plant Section,Bag Weight (kg),Available Bags,Safety Buffer (%),Target Recovery (%),Default Remarks",
    '"10K HOG, STARTER SPECIAL",la union,50,12,20,98.5,PELLETING',
    "10K HOG STARTER,SR,25,10,15,99.5,MIXING"
  ].join("\r\n");

  const result = parseBulkSkuCsv(csv, { existingSkus });
  assert.equal(result.errors.length, 0);
  assert.equal(result.rows.length, 2);
  assert.equal(result.duplicateCount, 1);

  assert.equal(result.rows[0].productName, "10K HOG, STARTER SPECIAL");
  assert.equal(result.rows[0].section, "LA UNION QUAIL FEEDS");
  assert.equal(result.rows[0].standardBagWeightKg, 50);
  assert.equal(result.rows[0].openingStockKg, 600);
  assert.equal(result.rows[0].safetyBufferPct, 20);
  assert.equal(result.rows[0].targetRecoveryPct, 98.5);
  assert.equal(result.rows[0].defaultRemarks, "PELLETING");
  assert.equal(result.rows[0].existingMatch, null);

  assert.equal(result.rows[1].productName, "10K HOG STARTER");
  assert.equal(result.rows[1].section, "SAN ROQUE");
  assert.equal(result.rows[1].openingStockKg, 250);
  assert.equal(result.rows[1].existingMatch?.id, "sku_1");
});

test("parseBulkSkuCsv supports headerless TSV paste, enforces bounds, and skips intra-CSV duplicates", () => {
  const tsv = [
    "DUCK FINISHER PELLET\tPANDACAQUI\t25\t1250\t15\t99.5\tPELLETING",
    "DUCK FINISHER PELLET\tPANDACAQUI\t25\t900",
    "BAD BAG WEIGHT SKU\tSELECTA\t2500\t100",
    "DEFAULT SECTION SKU\t50\t500"
  ].join("\n");

  const result = parseBulkSkuCsv(tsv, { defaultSection: "SELECTA" });
  assert.equal(result.rows.length, 2);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0], /Duplicate entry inside CSV/);
  assert.match(result.errors[1], /Bag Weight must be between/);

  assert.equal(result.rows[0].section, "PANDACAQUI");
  assert.equal(result.rows[0].openingStockKg, 1250);
  assert.equal(result.rows[1].productName, "DEFAULT SECTION SKU");
  assert.equal(result.rows[1].section, "SELECTA");
  assert.equal(result.rows[1].standardBagWeightKg, 50);
  assert.equal(result.rows[1].openingStockKg, 500);
});

test("buildSkuImportCsvTemplate and resolvePlantSectionInput round-trip cleanly", () => {
  assert.equal(resolvePlantSectionInput("quail", "SAN ROQUE"), "LA UNION QUAIL FEEDS");
  assert.equal(resolvePlantSectionInput("panda", "SAN ROQUE"), "PANDACAQUI");
  assert.equal(resolvePlantSectionInput("", "SELECTA"), "SELECTA");

  const templateCsv = buildSkuImportCsvTemplate();
  const parsed = parseBulkSkuCsv(templateCsv);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.rows[0].productName, "10K HOG STARTER PELLET");
  assert.equal(parsed.rows[2].section, "LA UNION QUAIL FEEDS");
});

test("buildSkuImportTemplateXls, buildSkuImportTemplateTsv, and buildSkuInventoryXlsHtml round-trip via parseBulkSkuCsv", () => {
  const xlsTpl = buildSkuImportTemplateXls();
  assert.match(xlsTpl, /<table/i);
  const parsedTplXls = parseBulkSkuCsv(xlsTpl);
  assert.equal(parsedTplXls.errors.length, 0);
  assert.equal(parsedTplXls.rows.length, 3);
  assert.equal(parsedTplXls.rows[1].productName, "10K BROILER GROWER CRUMBLE");
  assert.equal(parsedTplXls.rows[1].section, "PANDACAQUI");

  const tsvClip = buildSkuImportTemplateTsv();
  const parsedClip = parseBulkSkuCsv(tsvClip);
  assert.equal(parsedClip.errors.length, 0);
  assert.equal(parsedClip.rows.length, 3);
  assert.equal(buildSkuImportTemplateHeadersTsv().split("\t").length, 7);

  const sampleSummaries = [
    {
      sku: {
        productName: "10K DUCK & LAYER",
        section: "SAN ROQUE",
        standardBagWeightKg: 50,
        openingStockKg: 2500,
        safetyBufferPct: 20,
        targetRecoveryPct: 99,
        defaultRemarks: "PELLETING"
      },
      availableBags: 50,
      availableStockKg: 2500,
      openOrdersKg: 500,
      netProductionNeededKg: 0,
      daysOfCover: 12.5,
      status: "Healthy"
    }
  ];
  const exportedXls = buildSkuInventoryXlsHtml(sampleSummaries, "SAN ROQUE", "2026-12-03");
  const parsedExport = parseBulkSkuCsv(exportedXls);
  assert.equal(parsedExport.errors.length, 0);
  assert.equal(parsedExport.rows.length, 1);
  assert.equal(parsedExport.rows[0].productName, "10K DUCK & LAYER");
  assert.equal(parsedExport.rows[0].standardBagWeightKg, 50);
  assert.equal(parsedExport.rows[0].openingStockKg, 2500);
  assert.equal(parsedExport.rows[0].safetyBufferPct, 20);

  const exportedTsv = buildSkuInventoryTsv(sampleSummaries);
  const parsedTsv = parseBulkSkuCsv(exportedTsv);
  assert.equal(parsedTsv.rows.length, 1);
  assert.equal(parsedTsv.rows[0].productName, "10K DUCK & LAYER");
});

test("parseBulkSkuCsv parses Excel SpreadsheetML 2003 XML (.xls) with ss:Index sparse cells", () => {
  const spreadsheetXml = `<?xml version="1.0"?>
    <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
      <Worksheet ss:Name="SKUs">
        <Table>
          <Row>
            <Cell><Data ss:Type="String">Product Name</Data></Cell>
            <Cell><Data ss:Type="String">Section</Data></Cell>
            <Cell><Data ss:Type="String">Bag Weight (kg)</Data></Cell>
            <Cell><Data ss:Type="String">Opening Stock (kg)</Data></Cell>
            <Cell><Data ss:Type="String">Default Remarks</Data></Cell>
          </Row>
          <Row>
            <Cell><Data ss:Type="String">XML STARTER MASH</Data></Cell>
            <Cell><Data ss:Type="String">SELECTA</Data></Cell>
            <Cell><Data ss:Type="Number">25</Data></Cell>
            <Cell ss:Index="5"><Data ss:Type="String">CRUMBLER</Data></Cell>
          </Row>
        </Table>
      </Worksheet>
    </Workbook>`;

  const parsed = parseBulkSkuCsv(spreadsheetXml);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].productName, "XML STARTER MASH");
  assert.equal(parsed.rows[0].section, "SELECTA");
  assert.equal(parsed.rows[0].standardBagWeightKg, 25);
  assert.equal(parsed.rows[0].openingStockKg, 0);
  assert.equal(parsed.rows[0].defaultRemarks, "CRUMBLER");
});

test("buildUnifiedBomMaterialList merges existing, newly added, catalog, BOM history, and draft materials without duplicates", () => {
  const unified = buildUnifiedBomMaterialList({
    rawMaterials: [
      {
        id: "raw_corn",
        name: "Whole Yellow Corn",
        category: "Grains & Energy",
        currentStockKg: 4200,
        usageSharePct: 48
      },
      {
        id: "raw_custom1",
        name: "Fermented Copra Cake",
        category: "Protein Meals",
        currentStockKg: 850,
        usageSharePct: 12
      }
    ],
    extraMaterials: [
      {
        id: "raw_new_inline",
        name: "Nano Trace Selenium",
        category: "Minerals & Premix",
        currentStockKg: 45,
        usageSharePct: 0.5
      }
    ],
    boms: [
      {
        productName: "Older Formula",
        lines: [
          { materialId: "", materialName: "Whole Yellow Corn", category: "Grains & Energy", inclusionPct: 50 },
          { materialId: "hist_1", materialName: "Imported Fishmeal 65%", category: "Protein Meals", inclusionPct: 6 }
        ]
      }
    ],
    draftLines: [
      { materialId: "", materialName: "Organic Toxin Binder Plus", category: "Additives & Binders", inclusionPct: 0.25 }
    ]
  });

  const byLower = new Map(unified.map((m) => [m.name.toLowerCase(), m]));
  // Includes live inventory (overrides catalog defaults & historical BOM line)
  assert.equal(byLower.get("whole yellow corn")?.inInventory, true);
  assert.equal(byLower.get("whole yellow corn")?.currentStockKg, 4200);
  // Deduplicates case-insensitively
  assert.equal(unified.filter((m) => m.name.toLowerCase() === "whole yellow corn").length, 1);
  // Includes previously user-added inventory item
  assert.equal(byLower.get("fermented copra cake")?.inInventory, true);
  assert.equal(byLower.get("fermented copra cake")?.currentStockKg, 850);
  // Includes inline-added material (for current & future BOMs)
  assert.equal(byLower.get("nano trace selenium")?.inInventory, true);
  assert.equal(byLower.get("nano trace selenium")?.currentStockKg, 45);
  // Includes historical BOM custom material & draft line material
  assert.equal(byLower.get("imported fishmeal 65%")?.sourceLabel, "Previous BOM Material");
  assert.equal(byLower.get("organic toxin binder plus")?.sourceLabel, "Previous BOM Material");
  // Also still includes remaining standard FEED_MATERIAL_CATALOG items
  assert.ok(unified.length >= 55);

  const cornMatches = filterUnifiedBomMaterials(unified, "corn");
  assert.ok(cornMatches.some((m) => m.name === "Whole Yellow Corn"));
  const multiTermMatches = filterUnifiedBomMaterials(unified, "protein fishmeal");
  assert.equal(multiTermMatches.length, 1);
  assert.equal(multiTermMatches[0].name, "Imported Fishmeal 65%");
  assert.equal(filterUnifiedBomMaterials(unified, "").length, unified.length);
});

test("summarizeSelectedOrders aggregates counts, remaining bags/kg, and statuses", () => {
  const orders = [
    {
      id: "ord_1",
      orderCode: "PO-101",
      customer: "Allan De Guzman",
      productName: "BARAKO 2000",
      orderedBags: 100,
      bagWeightKg: 50,
      totalWeightKg: 5000,
      dispatchedWeightKg: 0,
      status: "Open"
    },
    {
      id: "ord_2",
      orderCode: "PO-102",
      customer: "allan de guzman",
      productName: "SUPREMO STARTER",
      orderedBags: 40,
      bagWeightKg: 25,
      totalWeightKg: 1000,
      dispatchedWeightKg: 250,
      status: "Partially Dispatched"
    },
    {
      id: "ord_3",
      orderCode: "PO-103",
      customer: "Bulacan Agro",
      productName: "BARAKO 2000",
      orderedBags: 20,
      bagWeightKg: 50,
      totalWeightKg: 1000,
      dispatchedWeightKg: 0,
      status: "Cancelled"
    }
  ];

  const sum = summarizeSelectedOrders(orders, new Set(["ord_1", "ord_2", "ord_3"]));
  assert.equal(sum.totalCount, 3);
  assert.equal(sum.activeCount, 2);
  assert.equal(sum.cancelledCount, 1);
  assert.equal(sum.fulfilledCount, 0);
  assert.equal(sum.customerCount, 2);
  assert.equal(sum.productRunCount, 2);
  assert.equal(sum.totalOrderedKg, 7000);
  assert.equal(sum.totalOrderedBags, 160);
  assert.equal(sum.totalDispatchedKg, 250);
  assert.equal(sum.totalDispatchedBags, 10);
  assert.equal(sum.totalRemainingKg, 5750);
  assert.equal(sum.totalRemainingBags, 130);
});

test("buildGroupedScheduleSeedsFromOrders combines matching products and computes shortfall bags", () => {
  const skus = [
    {
      productName: "BARAKO 2000",
      section: "PANDACAQUI",
      standardBagWeightKg: 50,
      openingStockKg: 1000,
      defaultRemarks: "PELLET MILL 1"
    },
    {
      productName: "BALANOK CORN",
      section: "SAN ROQUE",
      standardBagWeightKg: 50,
      openingStockKg: 5000,
      defaultRemarks: "BAGGER LINE"
    }
  ];
  const selectedOrders = [
    {
      id: "o1",
      orderCode: "PO-1",
      customer: "Farm A",
      productName: "BARAKO 2000",
      orderedBags: 60,
      bagWeightKg: 50,
      totalWeightKg: 3000,
      dispatchedWeightKg: 0,
      status: "Open"
    },
    {
      id: "o2",
      orderCode: "PO-2",
      customer: "Farm B",
      productName: "barako 2000",
      orderedBags: 40,
      bagWeightKg: 50,
      totalWeightKg: 2000,
      dispatchedWeightKg: 500,
      status: "Partially Dispatched"
    },
    {
      id: "o3",
      orderCode: "PO-3",
      customer: "Farm C",
      productName: "BALANOK CORN",
      orderedBags: 20,
      bagWeightKg: 50,
      totalWeightKg: 1000,
      dispatchedWeightKg: 0,
      status: "Open"
    },
    {
      id: "o4",
      orderCode: "PO-4",
      customer: "Farm D",
      productName: "BALANOK CORN",
      orderedBags: 10,
      bagWeightKg: 50,
      totalWeightKg: 500,
      dispatchedWeightKg: 0,
      status: "Cancelled"
    }
  ];

  const grouped = buildGroupedScheduleSeedsFromOrders({ selectedOrders, skus });
  assert.equal(grouped.items.length, 2);
  assert.equal(grouped.priority, "Urgent");

  const barako = grouped.items.find((it) => it.productName === "BARAKO 2000");
  assert.ok(barako);
  assert.equal(barako.section, "PANDACAQUI");
  assert.equal(barako.totalRemainingKg, 4500);
  assert.equal(barako.totalRemainingBags, 90);
  assert.equal(barako.availableStockKg, 1000);
  assert.equal(barako.availableStockBags, 20);
  assert.equal(barako.shortfallKg, 3500);
  assert.equal(barako.shortfallBags, 70);
  assert.equal(barako.targetBags, 70);
  assert.equal(barako.lineRemarks, "PELLET MILL 1");
  assert.deepEqual(barako.linkedOrderIds, ["o1", "o2"]);
  assert.deepEqual(barako.linkedOrderCodes, ["PO-1", "PO-2"]);

  const corn = grouped.items.find((it) => it.productName === "BALANOK CORN");
  assert.ok(corn);
  assert.equal(corn.totalRemainingKg, 1000);
  assert.equal(corn.totalRemainingBags, 20);
  assert.equal(corn.availableStockBags, 100);
  assert.equal(corn.shortfallKg, 0);
  assert.equal(corn.shortfallBags, 0);
  assert.equal(corn.targetBags, 20);
  assert.deepEqual(corn.linkedOrderIds, ["o3"]);
});

test("buildOrderBatchDispatchSeedRows filters active orders and numbers DR refs", () => {
  const skus = [{ productName: "BARAKO 2000", section: "PANDACAQUI", standardBagWeightKg: 50 }];
  const rows = buildOrderBatchDispatchSeedRows({
    selectedOrders: [
      {
        id: "o1",
        orderCode: "PO-10",
        customer: "Allan De Guzman",
        productName: "BARAKO 2000",
        orderedBags: 100,
        bagWeightKg: 50,
        totalWeightKg: 5000,
        dispatchedWeightKg: 1500,
        status: "Partially Dispatched"
      },
      {
        id: "o2",
        orderCode: "PO-11",
        customer: "Done Cust",
        productName: "BARAKO 2000",
        orderedBags: 10,
        bagWeightKg: 50,
        totalWeightKg: 500,
        dispatchedWeightKg: 500,
        status: "Fulfilled"
      }
    ],
    skus,
    baseDr: "DR-9901"
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].orderId, "o1");
  assert.equal(rows[0].totalKg, 5000);
  assert.equal(rows[0].remainingKg, 3500);
  assert.equal(rows[0].remainingBags, 70);
  assert.equal(rows[0].bagsDispatched, 70);
  assert.equal(rows[0].sourcePlant, "PANDACAQUI");
  assert.equal(rows[0].drReference, "DR-9901");

  const twoRows = buildOrderBatchDispatchSeedRows({
    selectedOrders: [
      { id: "a", orderCode: "PO-A", customer: "A", productName: "BARAKO 2000", orderedBags: 10, bagWeightKg: 50, totalWeightKg: 500, dispatchedWeightKg: 0, status: "Open" },
      { id: "b", orderCode: "PO-B", customer: "B", productName: "BARAKO 2000", orderedBags: 20, bagWeightKg: 50, totalWeightKg: 1000, dispatchedWeightKg: 0, status: "Open" }
    ],
    skus,
    baseDr: "DR-9901"
  });
  assert.equal(twoRows[0].drReference, "DR-9901-1");
  assert.equal(twoRows[1].drReference, "DR-9901-2");
});

test("buildMultipleOrdersCreatePayloads preserves base code for 1 item and suffixes multiple items", () => {
  const ts = "SERVER_TS";
  const single = buildMultipleOrdersCreatePayloads(
    "uid_1",
    {
      orderCode: "ORD-500",
      customer: "Bulacan Farm Supply",
      orderDate: "2026-12-09",
      dueDate: "2026-12-10",
      priority: false,
      rushOrder: false
    },
    [{ productName: "BALANOK CORN", orderedBags: 40, bagWeightKg: 50 }],
    ts
  );
  assert.equal(single.orders.length, 1);
  assert.equal(single.orders[0].orderCode, "ORD-500");
  assert.equal(single.orders[0].totalWeightKg, 2000);
  assert.equal(single.totalBags, 40);
  assert.equal(single.grandTotalKg, 2000);

  const multi = buildMultipleOrdersCreatePayloads(
    "uid_1",
    {
      orderCode: "ORD-500",
      customer: "Bulacan Farm Supply",
      orderDate: "2026-12-09",
      dueDate: "2026-12-10",
      priority: true,
      rushOrder: true
    },
    [
      { productName: "BALANOK CORN", orderedBags: 40, bagWeightKg: 50 },
      { productName: "BARAKO 2000", orderedBags: 60, bagWeightKg: 50 },
      { productName: "DUCK LAYER PELLET", orderedBags: 20, bagWeightKg: 25 }
    ],
    ts
  );
  assert.equal(multi.orders.length, 3);
  assert.deepEqual(
    multi.orders.map((o) => o.orderCode),
    ["ORD-500-1", "ORD-500-2", "ORD-500-3"]
  );
  assert.deepEqual(
    multi.orders.map((o) => o.productName),
    ["BALANOK CORN", "BARAKO 2000", "DUCK LAYER PELLET"]
  );
  assert.equal(multi.totalBags, 120);
  assert.equal(multi.grandTotalKg, 5500);
  assert.equal(multi.orders[0].priority, true);
  assert.equal(multi.orders[1].rushOrder, true);
});

test("buildMultipleSchedulesCreatePayloads queues multiple feed product runs with sections and linked orders", () => {
  const ts = "SERVER_TS";
  const result = buildMultipleSchedulesCreatePayloads(
    "uid_1",
    {
      scheduledDate: "2026-12-09",
      priority: "Urgent"
    },
    [
      {
        productName: "BALANOK CORN",
        section: "SAN ROQUE",
        targetBags: 80,
        bagWeightKg: 50,
        lineRemarks: "GRINDING /MIXING",
        linkedOrderId: "ord_1",
        linkedOrderCode: "ORD-101",
        linkedOrderIds: ["ord_1"],
        linkedOrderCodes: ["ORD-101"]
      },
      {
        productName: "BARAKO 2000",
        section: "PANDACAQUI",
        targetBags: 50,
        bagWeightKg: 50,
        lineRemarks: "PELLETING"
      }
    ],
    ts
  );

  assert.equal(result.schedules.length, 2);
  assert.equal(result.totalBags, 130);
  assert.equal(result.totalExpectedWeightKg, 6500);
  assert.equal(result.schedules[0].section, "SAN ROQUE");
  assert.equal(result.schedules[0].priority, "Urgent");
  assert.equal(result.schedules[0].linkedOrderId, "ord_1");
  assert.deepEqual(result.schedules[0].linkedOrderCodes, ["ORD-101"]);
  assert.equal(result.schedules[1].section, "PANDACAQUI");
  assert.equal(result.schedules[1].lineRemarks, "PELLETING");
});

test("validateSelectiveResetInput validates collections, daily_logs support, and RESET keyword case-insensitively", () => {
  assert.ok(SELECTIVE_RESET_COLLECTION_OPTIONS.some((o) => o.key === "daily_logs"));
  assert.ok(SELECTIVE_RESET_COLLECTION_OPTIONS.some((o) => o.key === "skus"));

  const emptyCols = validateSelectiveResetInput({ collections: [], confirmWord: "RESET" });
  assert.equal(emptyCols.valid, false);
  assert.match(emptyCols.error, /Select at least one/);

  const unknownOnly = validateSelectiveResetInput({ collections: ["nonexistent_col"], confirmWord: "RESET" });
  assert.equal(unknownOnly.valid, false);

  const wrongWord = validateSelectiveResetInput({ collections: ["orders"], confirmWord: "delete" });
  assert.equal(wrongWord.valid, false);
  assert.match(wrongWord.error, /Type RESET/);

  const valid = validateSelectiveResetInput({
    collections: ["orders", "daily_logs", "orders", "skus"],
    confirmWord: "  reset "
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.error, "");
  assert.deepEqual(valid.collections, ["orders", "daily_logs", "skus"]);
});

test("buildResetViewStateDefaults restores clean filter and simulator defaults", () => {
  const defaults = buildResetViewStateDefaults({ today: "2026-12-13" });
  assert.equal(defaults.searchText, "");
  assert.equal(defaults.sectionFilter, "ALL");
  assert.equal(defaults.dailySectionFilter, "ALL");
  assert.equal(defaults.reportSectionFilter, "ALL");
  assert.equal(defaults.inventoryStatusFilter, "ALL");
  assert.equal(defaults.simLookbackDays, 14);
  assert.equal(defaults.simBufferPct, null);
  assert.equal(defaults.rawDemandMultiplier, 1.0);
  assert.equal(defaults.rawIncludeScheduled, false);
  assert.equal(defaults.rawLeadOverrideDays, null);
  assert.equal(defaults.bomBatchScaleKg, null);
  assert.equal(defaults.reportStartDate, "2026-12-13");
  assert.equal(defaults.reportEndDate, "2026-12-13");
  assert.ok(defaults.reportIncludedSections.length >= 5);
});

test("summarizeSelectedSkus aggregates selected Finished Goods SKU stock and bags", () => {
  const summaries = [
    {
      sku: { id: "sku_1", productName: "BALANOK CORN", standardBagWeightKg: 50, openingStockKg: 2500 },
      availableStockKg: 2500,
      availableBags: 50,
      status: "Healthy"
    },
    {
      sku: { id: "sku_2", productName: "BARAKO 2000", standardBagWeightKg: 50, openingStockKg: 0 },
      availableStockKg: 0,
      availableBags: 0,
      status: "Critical"
    },
    {
      sku: { id: "sku_3", productName: "DUCK LAYER", standardBagWeightKg: 25, openingStockKg: 500 },
      availableStockKg: 500,
      availableBags: 20,
      status: "Low Watch"
    }
  ];

  const sum = summarizeSelectedSkus(summaries, new Set(["sku_1", "sku_2"]));
  assert.equal(sum.totalCount, 2);
  assert.equal(sum.totalStockKg, 2500);
  assert.equal(sum.totalBags, 50);
  assert.equal(sum.criticalCount, 1);
  assert.deepEqual(sum.selectedSkus.map((s) => s.id), ["sku_1", "sku_2"]);
});

test("SNAPSHOT_TAB_OPTIONS exposes Finished Goods plus all 12 navigation tabs", () => {
  const ids = SNAPSHOT_TAB_OPTIONS.map((t) => t.id);
  assert.deepEqual(ids, [
    "finished_goods",
    "orders",
    "dispatched",
    "schedule",
    "recovery",
    "raw_materials",
    "feed_bom",
    "reprocess",
    "customers",
    "reports",
    "agri_bot",
    "team_access",
    "history"
  ]);
});

test("per-branch snapshot selection helpers maintain independent selections per branch", () => {
  const normalized = normalizeSnapshotBranchSelections({
    "san roque": ["orders", "schedule", "invalid_id", "orders"],
    ALL: ["finished_goods", "orders", "raw_materials"]
  });

  assert.deepEqual(resolveSnapshotModulesForBranch(normalized, "SAN ROQUE"), ["orders", "schedule"]);
  assert.deepEqual(resolveSnapshotModulesForBranch(normalized, "PANDACAQUI"), ["finished_goods"]);
  assert.deepEqual(resolveSnapshotModulesForBranch(normalized, SNAPSHOT_ALL_BRANCH_KEY), [
    "finished_goods",
    "orders",
    "raw_materials"
  ]);

  assert.equal(normalizeSnapshotBranchKey("la union quail feeds"), "LA UNION QUAIL FEEDS");
  assert.equal(normalizeSnapshotBranchKey("all"), "ALL");
  assert.ok(getSnapshotBranchKeys().includes("SELECTA"));
  assert.deepEqual(getDefaultSnapshotModulesForBranch("SAN ROQUE"), ["finished_goods"]);
  assert.deepEqual(normalizeSnapshotModulesList([], { allowEmpty: true }), []);
  assert.deepEqual(normalizeSnapshotModulesList([], { allowEmpty: false }), ["finished_goods"]);
});

test("buildMultiTabBranchSnapshotPayload scopes all 13 tab modules per selected branch", () => {
  const skus = [
    { id: "sku_sr", productName: "BALANOK CORN", section: "SAN ROQUE", standardBagWeightKg: 50, openingStockKg: 2500 },
    { id: "sku_pq", productName: "BARAKO 2000", section: "PANDACAQUI", standardBagWeightKg: 50, openingStockKg: 1000 }
  ];
  const orders = [
    {
      id: "ord_sr",
      orderCode: "PO-101",
      customer: "Farm SR",
      productName: "BALANOK CORN",
      orderedBags: 40,
      bagWeightKg: 50,
      totalWeightKg: 2000,
      dispatchedWeightKg: 500,
      dueDate: "2026-12-15",
      status: "Partially Dispatched",
      rushOrder: true
    },
    {
      id: "ord_pq",
      orderCode: "PO-202",
      customer: "Farm PQ",
      productName: "BARAKO 2000",
      orderedBags: 20,
      bagWeightKg: 50,
      totalWeightKg: 1000,
      dispatchedWeightKg: 0,
      dueDate: "2026-12-16",
      status: "Open"
    }
  ];
  const dispatches = [
    {
      id: "d_sr",
      drReference: "DR-901",
      customer: "Farm SR",
      productName: "BALANOK CORN",
      sourcePlant: "SAN ROQUE",
      bagsDispatched: 10,
      bagWeightKg: 50,
      totalWeightKg: 500,
      date: "2026-12-14",
      dispatchStatus: "Delivered"
    }
  ];
  const schedules = [
    {
      id: "sch_sr",
      scheduledDate: "2026-12-14",
      section: "SAN ROQUE",
      productName: "BALANOK CORN",
      targetBags: 60,
      expectedWeightKg: 3000,
      priority: "Urgent",
      status: "Scheduled",
      linkedOrderCodes: ["PO-101"]
    }
  ];
  const batches = [
    {
      id: "b_sr",
      date: "2026-12-14",
      section: "SAN ROQUE",
      productName: "BALANOK CORN",
      bagsProduced: 50,
      expectedWeightKg: 2500,
      actualRecoveredKg: 2475,
      varianceKg: -25,
      recoveryPct: 99.0
    }
  ];
  const rawMaterials = [
    { id: "raw_corn", name: "Whole Yellow Corn", currentStockKg: 5000, reorderThresholdKg: 2000, leadTimeDays: 4 },
    { id: "raw_soya", name: "US Soya", currentStockKg: 400, reorderThresholdKg: 1000, leadTimeDays: 5 }
  ];
  const boms = [
    {
      id: "bom_sr",
      productName: "BALANOK CORN",
      section: "SAN ROQUE",
      batchBaseKg: 1000,
      lines: [{ materialId: "raw_corn", materialName: "Whole Yellow Corn", inclusionPct: 50 }]
    }
  ];
  const reprocessItems = [
    {
      id: "rep_sr",
      returnedDate: "2026-12-14",
      section: "SAN ROQUE",
      productName: "BALANOK CORN",
      returnedBags: 4,
      returnedWeightKg: 200,
      returnReason: "Quantity Variance",
      status: "Pending Reprocess"
    }
  ];
  const customers = [
    { id: "c_sr", name: "Farm SR", priority: true, notes: "Morning delivery" },
    { id: "c_pq", name: "Farm PQ", priority: false }
  ];
  const breadcrumbs = [
    { id: "br_1", dateStr: "2026-12-14", timeLabel: "08:30", category: "Orders", action: "Logged PO-101", details: "SAN ROQUE BALANOK CORN", severity: "Info" },
    { id: "br_2", dateStr: "2026-12-14", timeLabel: "09:00", category: "Orders", action: "Logged PO-202", details: "PANDACAQUI BARAKO 2000", severity: "Info" }
  ];

  const state = {
    user: { email: "admin@10kfeeds.ph" },
    skus,
    orders,
    dispatches,
    schedules,
    batches,
    rawMaterials,
    boms,
    reprocessItems,
    customers,
    breadcrumbs,
    teamMembers: [{ displayName: "Shift Lead", email: "lead@10kfeeds.ph", role: "Operator" }],
    workspaceInvites: [{ status: "Pending" }]
  };
  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders, reprocessItems });

  const srAllPayload = buildMultiTabBranchSnapshotPayload({
    selectedBranch: "SAN ROQUE",
    selectedModules: SNAPSHOT_TAB_OPTIONS.map((t) => t.id),
    asOfDate: "2026-12-14",
    state,
    summaries
  });

  assert.equal(srAllPayload.activeBranch, "SAN ROQUE");
  assert.equal(srAllPayload.tables.length, 13);
  assert.equal(srAllPayload.moduleCounts.finished_goods, 1);
  assert.equal(srAllPayload.moduleCounts.orders, 1);
  assert.equal(srAllPayload.moduleCounts.customers, 1);
  assert.equal(srAllPayload.moduleCounts.raw_materials, 1); // Only Whole Yellow Corn used in SAN ROQUE BOM
  assert.equal(srAllPayload.moduleCounts.history, 1);
  const ordersTable = srAllPayload.tables.find((t) => t.leftHeader.startsWith("ORDERS"));
  assert.ok(ordersTable);
  assert.equal(ordersTable.rows.length, 1);
  assert.match(ordersTable.rows[0].label, /PO-101/);
  assert.match(ordersTable.rows[0].value, /30 bags/);

  const pqPayload = buildMultiTabBranchSnapshotPayload({
    selectedBranch: "PANDACAQUI",
    selectedModules: ["orders", "dispatched"],
    asOfDate: "2026-12-14",
    state,
    summaries
  });
  assert.equal(pqPayload.tables.length, 2);
  assert.equal(pqPayload.moduleCounts.orders, 1);
  assert.equal(pqPayload.moduleCounts.dispatched, 0);
  const pqOrdersTable = pqPayload.tables[0];
  assert.match(pqOrdersTable.rows[0].label, /PO-202/);
  const pqDispTable = pqPayload.tables[1];
  assert.match(pqDispTable.rows[0].label, /No dispatches recorded/);
});

test("buildMultiTabBranchSnapshotPayload includes all customers and records without truncation", () => {
  const customers = Array.from({ length: 65 }, (_, i) => ({
    id: `cust_${i + 1}`,
    name: `Customer ${String(i + 1).padStart(2, "0")}`,
    priority: i < 3
  }));
  const orders = Array.from({ length: 30 }, (_, i) => ({
    id: `ord_${i + 1}`,
    orderCode: `PO-${100 + i}`,
    customer: i === 0 ? "Order-Only Walk-In Farm" : `Customer ${String((i % 65) + 1).padStart(2, "0")}`,
    productName: "BALANOK CORN",
    section: "SAN ROQUE",
    orderedBags: 10,
    bagWeightKg: 50,
    totalWeightKg: 500,
    dispatchedWeightKg: 0,
    dueDate: "2026-12-16",
    status: "Open"
  }));
  const state = {
    skus: [{ id: "sku_1", productName: "BALANOK CORN", section: "SAN ROQUE", standardBagWeightKg: 50 }],
    customers,
    orders,
    dispatches: [],
    schedules: [],
    batches: [],
    rawMaterials: [],
    boms: [],
    reprocessItems: [],
    breadcrumbs: [],
    teamMembers: [],
    workspaceInvites: []
  };

  const payload = buildMultiTabBranchSnapshotPayload({
    selectedBranch: "ALL",
    selectedModules: ["customers", "orders"],
    asOfDate: "2026-12-15",
    state,
    summaries: []
  });

  const custTable = payload.tables.find((t) => t.leftHeader.startsWith("CUSTOMERS"));
  const ordTable = payload.tables.find((t) => t.leftHeader.startsWith("ORDERS"));
  assert.ok(custTable);
  assert.ok(ordTable);
  assert.equal(custTable.rows.length, 66); // 65 directory customers + 1 order-only customer
  assert.equal(ordTable.rows.length, 30);
  assert.ok(custTable.rows.some((r) => r.label.includes("Order-Only Walk-In Farm")));
  assert.ok(!custTable.rows.some((r) => r.label.includes("more customers")));
  assert.ok(!ordTable.rows.some((r) => r.label.includes("more orders")));
});

test("Premix Materials sector classification, supplier formatting, Feed BOM pool, and snapshot percentages", () => {
  assert.ok(MATERIAL_SECTOR_OPTIONS.some((s) => s.id === "PREMIX" && s.label === "Premix Materials"));

  // Sector formatting & persistence tag
  assert.equal(formatSupplierTagForSector("PREMIX", ""), "Premix Materials");
  assert.equal(formatSupplierTagForSector("PREMIX", "Macro Grain Supply"), "Premix Materials");
  assert.equal(formatSupplierTagForSector("PREMIX", "Micro • Fast Moving"), "Premix Materials");
  assert.equal(formatSupplierTagForSector("PREMIX", "AgriBlend Corp"), "Premix • AgriBlend Corp");
  assert.equal(formatSupplierTagForSector("MACRO", "Premix • AgriBlend Corp"), "Macro • AgriBlend Corp");

  // Reclassified catalog item + brand new custom premix item
  const customPremix = {
    id: "raw_premix_1",
    name: "Starter Hog Base Mix",
    category: "Premix & Additives",
    currentStockKg: 250,
    reorderThresholdKg: 50,
    usageSharePct: 2,
    supplierName: formatSupplierTagForSector("PREMIX", "")
  };
  const namedPremix = {
    id: "raw_premix_2",
    name: "Broiler Finisher Premix",
    category: "Premix & Additives",
    currentStockKg: 120,
    reorderThresholdKg: 30,
    usageSharePct: 1,
    supplierName: ""
  };
  const reclassifiedCatalog = {
    id: "raw_swine_mineral_1",
    name: "Swine Mineral 1 (Premix)",
    category: "Minerals & Salt",
    currentStockKg: 200,
    supplierName: "Premix Materials"
  };

  assert.equal(inferMaterialSector(customPremix).id, "PREMIX");
  assert.equal(inferMaterialSector(customPremix).isPremix, true);
  assert.equal(inferMaterialSector(customPremix).isMicro, false);
  assert.equal(inferMovementTag(customPremix), "PREMIX");

  assert.equal(inferMaterialSector(namedPremix).id, "PREMIX");
  assert.equal(inferMaterialSector(reclassifiedCatalog).id, "PREMIX");

  // Forecasts & unified BOM list preserve Premix Materials
  const forecasts = computeRawMaterialForecasts({
    materials: [customPremix, namedPremix],
    batches: [],
    schedules: [],
    boms: []
  });
  assert.equal(forecasts.filter((f) => f.sector.isPremix).length, 2);

  const unified = buildUnifiedBomMaterialList({
    rawMaterials: [
      { id: "m_corn", name: "Whole Yellow Corn/Balanok Corn", category: "Grains & Energy", currentStockKg: 5000 },
      customPremix
    ]
  });
  const bomPremix = unified.find((m) => m.name === "Starter Hog Base Mix");
  assert.ok(bomPremix);
  assert.equal(bomPremix.sector.id, "PREMIX");
  assert.equal(bomPremix.movementTag, "PREMIX");

  // Feed BOM snapshot shows Premix % when formula includes Premix materials
  const bomSnapshot = buildMultiTabBranchSnapshotPayload({
    selectedBranch: "SAN ROQUE",
    selectedModules: ["feed_bom"],
    asOfDate: "2026-12-17",
    state: {
      skus: [{ id: "s1", productName: "STARTER HOG", section: "SAN ROQUE", standardBagWeightKg: 50 }],
      rawMaterials: [
        { id: "m_corn", name: "Whole Yellow Corn/Balanok Corn", category: "Grains & Energy", currentStockKg: 5000 },
        customPremix
      ],
      boms: [
        {
          id: "b1",
          productName: "STARTER HOG",
          section: "SAN ROQUE",
          batchBaseKg: 1000,
          lines: [
            { materialId: "m_corn", materialName: "Whole Yellow Corn/Balanok Corn", category: "Grains & Energy", inclusionPct: 98 },
            { materialId: "raw_premix_1", materialName: "Starter Hog Base Mix", category: "Premix & Additives", inclusionPct: 2 }
          ]
        }
      ]
    },
    summaries: []
  });
  const bomTable = bomSnapshot.tables.find((t) => t.leftHeader.startsWith("FEED BOM"));
  assert.ok(bomTable);
  assert.match(bomTable.rows[0].label, /\[FINISHED GOODS\]/);
  assert.match(bomTable.rows[0].label, /Raw 98% \/ Micro 0% \/ Premix 2%/);
});

test("editable plants: configure, add, rename, delete, and propagate across payloads, reports, snapshots, CSV import, and AgriBot", async () => {
  // Sanitization & fallback behavior
  assert.equal(sanitizePlantName("  Malolos   South  "), "Malolos South");
  assert.deepEqual(
    sanitizePlantSectionsList(["  SAN ROQUE ", "san roque", "MALOLOS PLANT", ""]),
    ["SAN ROQUE", "MALOLOS PLANT"]
  );
  assert.deepEqual(getConfiguredWorkspacePlants(null), PLANT_SECTIONS);

  const customSettings = {
    plantSections: ["SAN ROQUE", "MALOLOS PLANT"]
  };
  assert.deepEqual(getConfiguredWorkspacePlants(customSettings), ["SAN ROQUE", "MALOLOS PLANT"]);

  // resolveWorkspacePlants merges configured plants + any unlisted legacy records
  const resolved = resolveWorkspacePlants({
    plantSettings: customSettings,
    skus: [{ productName: "Feed A", section: "MALOLOS PLANT" }],
    batches: [{ productName: "Feed B", section: "PANDI PLANT" }]
  });
  assert.deepEqual(resolved, ["SAN ROQUE", "MALOLOS PLANT", "PANDI PLANT"]);

  // countRecordsUsingPlant tallies across all 6 plant-bearing collections
  const usage = countRecordsUsingPlant("malolos plant", {
    skus: [{ id: "s1", section: "MALOLOS PLANT" }],
    batches: [{ id: "b1", section: "MALOLOS PLANT" }, { id: "b2", section: "SAN ROQUE" }],
    schedules: [{ id: "sch1", section: "MALOLOS PLANT" }],
    dispatches: [{ id: "d1", sourcePlant: "MALOLOS PLANT" }],
    boms: [{ id: "bom1", section: "MALOLOS PLANT" }],
    reprocessItems: [{ id: "r1", section: "MALOLOS PLANT" }]
  });
  assert.equal(usage.skus, 1);
  assert.equal(usage.batches, 1);
  assert.equal(usage.schedules, 1);
  assert.equal(usage.dispatches, 1);
  assert.equal(usage.boms, 1);
  assert.equal(usage.reprocessItems, 1);
  assert.equal(usage.total, 6);

  // Settings create/update payloads preserve plantSections only when provided
  const settingsWithoutPlants = buildSettingsCreatePayload("uid_1", { lookbackDays: 14, defaultSafetyBufferPct: 15 }, "TS");
  assert.equal("plantSections" in settingsWithoutPlants, false);
  const settingsWithPlants = buildSettingsUpdatePayload(
    { lookbackDays: 14, defaultSafetyBufferPct: 15, plantSections: ["SAN ROQUE", "MALOLOS PLANT"] },
    "TS"
  );
  assert.deepEqual(settingsWithPlants.plantSections, ["SAN ROQUE", "MALOLOS PLANT"]);

  // Entity payloads accept custom / renamed plants instead of coercing to SAN ROQUE
  const skuPayload = buildSkuCreatePayload("uid_1", { productName: "Grower Pellet", section: "MALOLOS PLANT" }, "TS");
  assert.equal(skuPayload.section, "MALOLOS PLANT");
  const skuUpd = buildSkuUpdatePayload({ productName: "Grower Pellet", section: "MALOLOS NORTH" }, "TS");
  assert.equal(skuUpd.section, "MALOLOS NORTH");
  const dispPayload = buildDispatchCreatePayload(
    "uid_1",
    { date: "2026-12-17", productName: "Grower Pellet", bagsDispatched: 10, bagWeightKg: 50, drReference: "DR-1", customer: "Farm", sourcePlant: "MALOLOS PLANT" },
    "TS"
  );
  assert.equal(dispPayload.sourcePlant, "MALOLOS PLANT");
  const batPayload = buildBatchCreatePayload(
    "uid_1",
    { date: "2026-12-17", section: "MALOLOS PLANT", productName: "Grower Pellet", bagsProduced: 10, bagWeightKg: 50, actualRecoveredKg: 495 },
    "TS"
  );
  assert.equal(batPayload.section, "MALOLOS PLANT");
  const schPayload = buildScheduleCreatePayload(
    "uid_1",
    { scheduledDate: "2026-12-17", section: "MALOLOS PLANT", productName: "Grower Pellet", targetBags: 20, bagWeightKg: 50 },
    "TS"
  );
  assert.equal(schPayload.section, "MALOLOS PLANT");
  const bomPayload = buildBomCreatePayload(
    "uid_1",
    { productName: "Grower Pellet", section: "MALOLOS PLANT", lines: [{ materialName: "Corn", inclusionPct: 100 }] },
    "TS"
  );
  assert.equal(bomPayload.section, "MALOLOS PLANT");
  const repPayload = buildReprocessCreatePayload(
    "uid_1",
    { productName: "Grower Pellet", section: "MALOLOS PLANT", returnedDate: "2026-12-17", returnedBags: 2, bagWeightKg: 50, returnReason: "Damaged Bag" },
    "TS"
  );
  assert.equal(repPayload.section, "MALOLOS PLANT");

  // CSV SKU importer resolves custom plant names
  const csvResult = parseBulkSkuCsv(
    "Product Name,Plant Section,Opening Stock (kg),Bag Weight (kg)\nCustom Feed A,MALOLOS PLANT,500,50",
    { existingSkus: [], plantSections: ["SAN ROQUE", "MALOLOS PLANT"] }
  );
  assert.equal(csvResult.errors.length, 0);
  assert.equal(csvResult.rows.length, 1);
  assert.equal(csvResult.rows[0].section, "MALOLOS PLANT");

  // Plant report & snapshot branch keys reflect configured custom plants
  const report = buildPlantReport({
    startDate: "2026-12-17",
    endDate: "2026-12-17",
    sectionFilter: "ALL",
    skus: [{ id: "s1", productName: "Grower Pellet", section: "MALOLOS PLANT", standardBagWeightKg: 50 }],
    batches: [{ id: "b1", date: "2026-12-17", section: "MALOLOS PLANT", productName: "Grower Pellet", bagsProduced: 20, bagWeightKg: 50, expectedWeightKg: 1000, actualRecoveredKg: 990 }],
    dispatches: [],
    orders: [],
    schedules: [],
    summaries: [],
    plantSections: ["SAN ROQUE", "MALOLOS PLANT"]
  });
  assert.deepEqual(
    report.sectionSummaries.map((s) => s.section),
    ["SAN ROQUE", "MALOLOS PLANT"]
  );
  assert.equal(report.sectionSummaries[1].totalRecoveredKg, 990);

  const branchKeys = getSnapshotBranchKeys(["MALOLOS PLANT"], ["SAN ROQUE", "MALOLOS PLANT"]);
  assert.deepEqual(branchKeys, ["ALL", "SAN ROQUE", "MALOLOS PLANT"]);

  // AgriBot local Q&A recognizes configured custom plants
  const botPayload = {
    kpis: { totalStockKg: 500, totalBatches: 1, avgRecoveryPct: 99 },
    summaries: [
      {
        sku: { productName: "Grower Pellet", section: "MALOLOS PLANT", standardBagWeightKg: 50 },
        availableStockKg: 500,
        availableBags: 10,
        status: "HEALTHY"
      }
    ],
    batches: [{ productName: "Grower Pellet", section: "MALOLOS PLANT", bagsProduced: 10, actualRecoveredKg: 500, expectedWeightKg: 500, date: "2026-12-17" }],
    schedules: [],
    orders: [],
    dispatches: [],
    rawMaterials: [],
    plantSections: ["SAN ROQUE", "MALOLOS PLANT"]
  };
  const botSectionReply = answerLocalAgriBotQuestion("How is MALOLOS PLANT doing?", botPayload);
  assert.match(botSectionReply, /MALOLOS PLANT Section Summary/);
  const botOverviewReply = answerLocalAgriBotQuestion("Give me today's overview", botPayload);
  assert.match(botOverviewReply, /SAN ROQUE/);
  assert.match(botOverviewReply, /MALOLOS PLANT/);

  // Custom plant invite generation & matching round-trip
  const customPass = await generatePendingInvitePass({
    ownerId: "owner_77",
    ownerEmail: "owner@10kfeeds.ph",
    inviterEmail: "owner@10kfeeds.ph",
    memberEmail: "op@10kfeeds.ph",
    plantSection: "MALOLOS PLANT",
    plantSections: ["SAN ROQUE", "MALOLOS PLANT"],
    role: "Operator",
    timestampValue: "TS"
  });
  assert.equal(customPass.plantSection, "MALOLOS PLANT");
  assert.equal(customPass.workspaceName, "Bulacan Plant • MALOLOS PLANT");
  const matchedInvite = findMatchingInviteByCodeOrLink(
    [{ id: customPass.inviteId, workspaceOwnerId: "owner_77", workspaceName: customPass.workspaceName }],
    customPass.inviteCode,
    ["SAN ROQUE", "MALOLOS PLANT"]
  );
  assert.equal(matchedInvite?.plantSection, "MALOLOS PLANT");
});

test("3-stage Feed BOM supports BASEMIX sector, distinct ingredient kinds, and notes encoding", () => {
  assert.ok(MATERIAL_SECTOR_OPTIONS.some((s) => s.id === "BASEMIX" && /Basemix/i.test(s.label)));
  assert.equal(formatSupplierTagForSector("BASEMIX", ""), "Basemix Materials");
  assert.equal(formatSupplierTagForSector("BASEMIX", "Premix • Custom Blend"), "Basemix • Custom Blend");

  const bmSector = inferMaterialSector({ name: "Grower Concentrate", category: "Premix & Additives", supplierName: "Basemix Materials" });
  assert.equal(bmSector.id, "BASEMIX");
  assert.equal(bmSector.isBasemix, true);
  assert.equal(bmSector.isPremix, false);
  assert.equal(bmSector.isMicro, false);
  assert.equal(inferMovementTag({ name: "Grower Concentrate", supplierName: "Basemix Materials" }), "BASEMIX");

  // Infer from name when category is Premix & Additives
  assert.equal(inferMaterialSector({ name: "Starter Basemix A", category: "Premix & Additives" }).id, "BASEMIX");

  // Distinct ingredient kinds: RAW, LIQUID, PREMIX, BASEMIX
  assert.equal(classifyIngredientKind({ name: "Whole Yellow Corn", category: "Grains & Energy" }), "RAW");
  assert.equal(classifyIngredientKind({ name: "Coco Oil", category: "Liquids & Oils" }), "LIQUID");
  assert.equal(classifyIngredientKind({ name: "Vitamin Pack", category: "Premix & Additives", supplierName: "Premix Materials" }), "PREMIX");
  assert.equal(classifyIngredientKind({ name: "Grower Basemix", category: "Premix & Additives", supplierName: "Basemix Materials" }), "BASEMIX");
  assert.equal(getIngredientKindMeta("LIQUID").pillClass, "pill-liquid");
  assert.equal(getIngredientKindMeta("PREMIX").pillClass, "pill-premix");
  assert.equal(getIngredientKindMeta("BASEMIX").pillClass, "pill-basemix");
  assert.equal(getIngredientKindMeta("FINISHED_GOODS").pillClass, "pill-fg");

  // Stage notes encoding & backwards compatibility
  const premixPayload = buildBomCreatePayload(
    "u1",
    {
      bomType: "PREMIX",
      productName: "Swine Vitamin Premix",
      section: "SAN ROQUE",
      batchBaseKg: 100,
      yieldLossPct: 1,
      notes: "High potency vitamin pack",
      lines: [{ materialId: "m1", materialName: "L-Lysine HCI", category: "Premix & Additives", inclusionPct: 100 }]
    },
    "TS"
  );
  assert.equal(premixPayload.notes, "[Premix BOM] High potency vitamin pack");
  assert.equal(inferBomType(premixPayload), "PREMIX");
  assert.equal(stripBomTypeTag(premixPayload.notes), "High potency vitamin pack");

  const basemixPayload = buildBomCreatePayload(
    "u1",
    {
      bomType: "BASEMIX",
      productName: "Swine Grower Basemix",
      section: "SAN ROQUE",
      batchBaseKg: 500,
      yieldLossPct: 2,
      notes: "",
      lines: [{ materialId: "m2", materialName: "Swine Vitamin Premix", category: "Premix & Additives", inclusionPct: 20 }]
    },
    "TS"
  );
  assert.equal(basemixPayload.notes, "[Basemix BOM]");
  assert.equal(inferBomType(basemixPayload), "BASEMIX");
  assert.equal(formatBomNotesWithType("FINISHED_GOODS", "[Basemix BOM] Legacy note"), "Legacy note");

  const fgPayload = buildBomCreatePayload(
    "u1",
    {
      productName: "GROWER PELLET",
      section: "SAN ROQUE",
      batchBaseKg: 1000,
      yieldLossPct: 1.5,
      notes: "Standard FG",
      lines: [{ materialId: "m3", materialName: "Swine Grower Basemix", category: "Premix & Additives", inclusionPct: 10 }]
    },
    "TS"
  );
  assert.equal(fgPayload.notes, "Standard FG");
  assert.equal(inferBomType(fgPayload), "FINISHED_GOODS");
  assert.equal(getBomTypeMeta(fgPayload).stageNumber, 3);
});

test("buildUnifiedBomMaterialList includes saved Premix & Basemix BOMs and computeBomStockPlan reduces all 3 stages accurately", () => {
  const rawMaterials = [
    { id: "r_corn", name: "Yellow Corn", category: "Grains & Energy", currentStockKg: 2000, supplierName: "Macro Grain Supply" },
    { id: "r_oil", name: "Coco Oil", category: "Liquids & Oils", currentStockKg: 200, supplierName: "Macro Grain Supply" },
    { id: "r_vit", name: "Pure Vitamin A", category: "Premix & Additives", currentStockKg: 50, supplierName: "Micro • Fast Moving" }
  ];
  const premixBom = {
    id: "bom_pre",
    productName: "Swine Premix 1",
    section: "SAN ROQUE",
    batchBaseKg: 100,
    yieldLossPct: 2,
    notes: "[Premix BOM]",
    lines: [
      { materialId: "r_vit", materialName: "Pure Vitamin A", category: "Premix & Additives", inclusionPct: 20 },
      { materialId: "r_corn", materialName: "Yellow Corn", category: "Grains & Energy", inclusionPct: 80 }
    ]
  };
  const basemixBom = {
    id: "bom_base",
    productName: "Grower Basemix 1",
    section: "SAN ROQUE",
    batchBaseKg: 500,
    yieldLossPct: 1,
    notes: "[Basemix BOM]",
    lines: [
      { materialId: "r_corn", materialName: "Yellow Corn", category: "Grains & Energy", inclusionPct: 80 },
      { materialId: "", materialName: "Swine Premix 1", category: "Premix & Additives", inclusionPct: 10 },
      { materialId: "r_oil", materialName: "Coco Oil", category: "Liquids & Oils", inclusionPct: 10 }
    ]
  };
  const fgBom = {
    id: "bom_fg",
    productName: "GROWER PELLET",
    section: "SAN ROQUE",
    batchBaseKg: 1000,
    yieldLossPct: 1.5,
    notes: "",
    lines: [
      { materialId: "r_corn", materialName: "Yellow Corn", category: "Grains & Energy", inclusionPct: 75 },
      { materialId: "r_oil", materialName: "Coco Oil", category: "Liquids & Oils", inclusionPct: 5 },
      { materialId: "", materialName: "Grower Basemix 1", category: "Premix & Additives", inclusionPct: 20 }
    ]
  };

  // Saved Premix & Basemix BOMs appear automatically in unified picker before stock is added
  const unified = buildUnifiedBomMaterialList({ rawMaterials, boms: [premixBom, basemixBom, fgBom] });
  const preItem = unified.find((m) => m.name === "Swine Premix 1");
  const baseItem = unified.find((m) => m.name === "Grower Basemix 1");
  assert.ok(preItem);
  assert.equal(preItem.ingredientKind, "PREMIX");
  assert.equal(preItem.fromBomOutput, true);
  assert.ok(baseItem);
  assert.equal(baseItem.ingredientKind, "BASEMIX");
  assert.equal(baseItem.fromBomOutput, true);

  // Stage 1: Produce 100 kg Premix -> deducts 20 kg Vit A + 80 kg Corn, adds 98 kg Premix (2% yield loss)
  const stage1 = computeBomStockPlan({ bom: premixBom, batchWeightKg: 100, rawMaterials });
  assert.equal(stage1.bomType, "PREMIX");
  assert.equal(stage1.hasMissingOrShort, false);
  assert.equal(stage1.deductions.find((d) => d.materialId === "r_vit").afterKg, 30);
  assert.equal(stage1.deductions.find((d) => d.materialId === "r_corn").afterKg, 1920);
  assert.equal(stage1.output.shouldCreate, true);
  assert.equal(stage1.output.netOutputKg, 98);
  assert.equal(stage1.output.afterKg, 98);

  // Stage 2: Produce 500 kg Basemix using Premix stock -> deducts Corn, Premix & Oil, adds 495 kg Basemix
  const afterStage1Raw = [
    { ...rawMaterials[0], currentStockKg: 1920 },
    rawMaterials[1],
    { ...rawMaterials[2], currentStockKg: 30 },
    { id: "r_premix", name: "Swine Premix 1", category: "Premix & Additives", currentStockKg: 98, supplierName: "Premix Materials" }
  ];
  const stage2 = computeBomStockPlan({ bom: basemixBom, batchWeightKg: 500, rawMaterials: afterStage1Raw });
  assert.equal(stage2.bomType, "BASEMIX");
  assert.equal(stage2.hasMissingOrShort, false);
  assert.equal(stage2.deductions.find((d) => d.materialName === "Swine Premix 1").afterKg, 48);
  assert.equal(stage2.deductions.find((d) => d.materialId === "r_oil").afterKg, 150);
  assert.equal(stage2.output.netOutputKg, 495);

  // Stage 3: Produce 1000 kg Finished Goods -> deducts Corn (raw), Coco Oil (liquid), Grower Basemix 1 (basemix)
  const afterStage2Raw = [
    { ...afterStage1Raw[0], currentStockKg: 1520 },
    { ...afterStage1Raw[1], currentStockKg: 150 },
    afterStage1Raw[2],
    { ...afterStage1Raw[3], currentStockKg: 48 },
    { id: "r_base", name: "Grower Basemix 1", category: "Premix & Additives", currentStockKg: 495, supplierName: "Basemix Materials" }
  ];
  const matchedFg = findMatchingBomForProduct([premixBom, basemixBom, fgBom], "GROWER PELLET", "SAN ROQUE", "FINISHED_GOODS");
  assert.equal(matchedFg?.id, "bom_fg");
  const stage3 = computeBomStockPlan({ bom: matchedFg, batchWeightKg: 1000, rawMaterials: afterStage2Raw });
  assert.equal(stage3.bomType, "FINISHED_GOODS");
  assert.equal(stage3.hasMissingOrShort, false);
  assert.equal(stage3.deductions.find((d) => d.kind === "RAW").afterKg, 770);
  assert.equal(stage3.deductions.find((d) => d.kind === "LIQUID").afterKg, 100);
  assert.equal(stage3.deductions.find((d) => d.kind === "BASEMIX").afterKg, 295);
  assert.equal(stage3.output, null);

  // Shortage detection
  const tooBig = computeBomStockPlan({ bom: matchedFg, batchWeightKg: 5000, rawMaterials: afterStage2Raw });
  assert.equal(tooBig.hasMissingOrShort, true);
  assert.ok(tooBig.shortages.some((s) => s.materialName === "Grower Basemix 1" && s.shortageKg === 505));

  // Snapshot feed_bom includes stage label, Liquid %, and Basemix %
  const snap = buildMultiTabBranchSnapshotPayload({
    branchKey: "SAN ROQUE",
    selectedModules: ["feed_bom"],
    state: {
      skus: [],
      orders: [],
      dispatches: [],
      batches: [],
      schedules: [],
      rawMaterials: afterStage2Raw,
      boms: [basemixBom, fgBom],
      reprocessItems: [],
      customers: [],
      breadcrumbs: [],
      savedDailyLogs: [],
      teamMembers: [],
      workspaceInvites: [],
      plantSections: ["SAN ROQUE"]
    }
  });
  const bomTable = snap.tables[0];
  assert.ok(bomTable.rows.some((r) => r.label.includes("[BASEMIX]") && r.label.includes("Liquid 10%")));
  assert.ok(bomTable.rows.some((r) => r.label.includes("[FINISHED GOODS]") && r.label.includes("Basemix 20%")));
});

test("From Production flag, BOM production history tag, shortage blocking, and Feed BOM production summary report", () => {
  // Supplier flag preserves sector prefix and stays identifiable
  const flaggedBase = markSupplierAsFromProduction("Basemix Materials", "BASEMIX");
  assert.equal(flaggedBase, "Basemix Materials • From Production");
  assert.equal(markSupplierAsFromProduction(flaggedBase, "BASEMIX"), "Basemix Materials • From Production");
  assert.equal(isMaterialFromProduction({ supplierName: flaggedBase }), true);
  assert.equal(isMaterialFromProduction({ supplierName: "Macro Grain Supply" }), false);

  // Persistent BOM production metadata round-trip and clean stripping from user notes
  const encodedNotes = formatBomNotesWithProduction("BASEMIX", "High-energy sow mix", {
    runs: 3,
    totalKg: 1475.5,
    lastKg: 492.5,
    lastDate: "2026-12-21"
  });
  assert.match(encodedNotes, /^\[Basemix BOM\]/);
  assert.match(encodedNotes, /\[Prod: 3 \| Total: 1475\.50 kg \| Last: 492\.50 kg @ 2026-12-21\]/);
  assert.equal(stripBomTypeTag(encodedNotes), "High-energy sow mix");
  assert.deepEqual(extractBomProductionMeta(encodedNotes), {
    runs: 3,
    totalKg: 1475.5,
    lastKg: 492.5,
    lastDate: "2026-12-21"
  });

  // buildBomCreatePayload preserves prodMeta when editing formula
  const updatedBomPayload = buildBomCreatePayload(
    "u1",
    {
      bomType: "BASEMIX",
      productName: "MB Broodsow Mash",
      section: "SAN ROQUE",
      batchBaseKg: 500,
      yieldLossPct: 1.5,
      lines: [{ materialName: "Corn", category: "Grains & Energy", inclusionPct: 100 }],
      notes: "Updated note",
      prodMeta: { runs: 3, totalKg: 1475.5, lastKg: 492.5, lastDate: "2026-12-21" }
    },
    "ts"
  );
  assert.deepEqual(extractBomProductionMeta(updatedBomPayload.notes), {
    runs: 3,
    totalKg: 1475.5,
    lastKg: 492.5,
    lastDate: "2026-12-21"
  });

  // Shortage blocking flags canProduce = false and "No stocks available"
  const rawList = [
    { id: "r1", name: "Corn", category: "Grains & Energy", currentStockKg: 100, supplierName: "Macro Grain Supply" },
    { id: "r2", name: "MB Broodsow Mash", category: "Premix & Additives", currentStockKg: 492.5, supplierName: flaggedBase }
  ];
  const shortPlan = computeBomStockPlan({
    bom: {
      id: "b_short",
      productName: "Sow Feed",
      section: "SAN ROQUE",
      batchBaseKg: 500,
      lines: [{ materialId: "r1", materialName: "Corn", category: "Grains & Energy", inclusionPct: 100 }]
    },
    batchWeightKg: 500,
    rawMaterials: rawList
  });
  assert.equal(shortPlan.hasMissingOrShort, true);
  assert.equal(shortPlan.canProduce, false);
  assert.equal(shortPlan.outOfStockStatus, "No stocks available");

  // Summary report aggregates BOMs, breadcrumbs, batches, and outputs CSV + text
  const summary = buildBomProductionSummary({
    boms: [
      { id: "bm1", productName: "MB Broodsow Mash", section: "SAN ROQUE", batchBaseKg: 500, lines: [{ materialName: "Corn", inclusionPct: 100 }], notes: encodedNotes },
      { id: "fg1", productName: "Sow Feed", section: "SAN ROQUE", batchBaseKg: 1000, lines: [{ materialName: "Corn", inclusionPct: 100 }], notes: "" }
    ],
    rawMaterials: rawList,
    breadcrumbs: [
      {
        id: "bc1",
        action: "Produced Basemix BOM",
        entityRef: "bm1",
        details: "MB Broodsow Mash | Output: 492.50 kg | Batch: 500.00 kg | Deducted: 500.00 kg | Date: 2026-12-21",
        dateStr: "2026-12-21",
        timestampMillis: 100
      }
    ],
    batches: [
      { id: "bat1", productName: "Sow Feed", section: "SAN ROQUE", date: "2026-12-20", expectedWeightKg: 1000, actualRecoveredKg: 985 }
    ],
    sectionFilter: "SAN ROQUE"
  });
  assert.equal(summary.totalBoms, 2);
  assert.equal(summary.byStage.BASEMIX.totalRuns, 3);
  assert.equal(summary.byStage.BASEMIX.totalOutputKg, 1475.5);
  assert.equal(summary.byStage.BASEMIX.currentStockKg, 492.5);
  assert.equal(summary.bomRows[0].fromProduction, true);
  assert.equal(summary.bomRows[0].lastDate, "2026-12-21");
  assert.equal(summary.recentRuns.length, 2);
  const text = buildBomProductionSummaryText(summary);
  assert.match(text, /FEED BOM PRODUCTION SUMMARY/);
  assert.match(text, /MB Broodsow Mash/);
  assert.match(text, /From Production/);
  const csvRows = buildBomProductionCsvRows(summary);
  assert.equal(csvRows.length, 3); // header + 2 BOM rows
  assert.equal(csvRows[1][10], "From Production");
});

test("restock flag helpers and computeBomDeltaPlan handle schedule shortage blocking and batch recovery edits", () => {
  // Flagging & clearing RESTOCK NEEDED tag idempotently within 120 chars
  assert.equal(isMaterialFlaggedForRestock("Macro Grain Supply"), false);
  const flagged = markSupplierNeedsRestock("Macro Grain Supply");
  assert.equal(flagged, "Macro Grain Supply • RESTOCK NEEDED");
  assert.equal(isMaterialFlaggedForRestock(flagged), true);
  assert.equal(isMaterialFlaggedForRestock({ supplierName: flagged }), true);

  // Idempotent when flagged again
  assert.equal(markSupplierNeedsRestock(flagged), flagged);

  // Clears cleanly
  assert.equal(markSupplierNeedsRestock(flagged, true), "Macro Grain Supply");
  assert.equal(isMaterialFlaggedForRestock(markSupplierNeedsRestock(flagged, true)), false);

  // Empty supplier defaults gracefully
  assert.equal(markSupplierNeedsRestock(""), "Raw Materials • RESTOCK NEEDED");
  assert.equal(markSupplierNeedsRestock("", true), "Raw Materials");

  // Enforces 120-char Firestore limit
  const longFlagged = markSupplierNeedsRestock("S".repeat(140));
  assert.ok(longFlagged.length <= 120);
  assert.equal(isMaterialFlaggedForRestock(longFlagged), true);

  const bom = {
    id: "bom_fg_1",
    productName: "Starter Feed",
    section: "SAN ROQUE",
    batchBaseKg: 1000,
    lines: [
      { materialId: "m_corn", materialName: "Corn", category: "Grains & Energy", inclusionPct: 60 },
      { materialId: "m_soya", materialName: "Soya", category: "Protein", inclusionPct: 40 }
    ]
  };
  const rawMaterials = [
    { id: "m_corn", name: "Corn", category: "Grains & Energy", currentStockKg: 100 },
    { id: "m_soya", name: "Soya", category: "Protein", currentStockKg: 30 }
  ];

  // Zero change is a no-op
  const noop = computeBomDeltaPlan({ bom, oldWeightKg: 500, newWeightKg: 500, rawMaterials });
  assert.equal(noop.hasChange, false);
  assert.equal(noop.direction, "none");
  assert.equal(noop.adjustments.length, 0);
  assert.equal(noop.canApply, true);

  // Small increase deducts extra stock cleanly
  const incOk = computeBomDeltaPlan({ bom, oldWeightKg: 500, newWeightKg: 550, rawMaterials });
  assert.equal(incOk.hasChange, true);
  assert.equal(incOk.direction, "deduct");
  assert.equal(incOk.deltaKg, 50);
  assert.equal(incOk.hasMissingOrShort, false);
  assert.equal(incOk.canApply, true);
  assert.equal(incOk.adjustments[0].deductDeltaKg, 30);
  assert.equal(incOk.adjustments[0].afterKg, 70);
  assert.equal(incOk.adjustments[1].deductDeltaKg, 20);
  assert.equal(incOk.adjustments[1].afterKg, 10);

  // Large increase exceeding Soya stock blocks with "No stocks available"
  const incShort = computeBomDeltaPlan({ bom, oldWeightKg: 500, newWeightKg: 600, rawMaterials });
  assert.equal(incShort.direction, "deduct");
  assert.equal(incShort.hasMissingOrShort, true);
  assert.equal(incShort.canApply, false);
  assert.equal(incShort.outOfStockStatus, "No stocks available");
  assert.equal(incShort.shortages.length, 1);
  assert.equal(incShort.shortages[0].materialName, "Soya");
  assert.equal(incShort.shortages[0].shortageKg, 10);

  // Decrease returns unused materials back to stock
  const dec = computeBomDeltaPlan({ bom, oldWeightKg: 500, newWeightKg: 400, rawMaterials });
  assert.equal(dec.hasChange, true);
  assert.equal(dec.direction, "return");
  assert.equal(dec.deltaKg, -100);
  assert.equal(dec.hasMissingOrShort, false);
  assert.equal(dec.canApply, true);
  assert.equal(dec.adjustments[0].deductDeltaKg, -60);
  assert.equal(dec.adjustments[0].afterKg, 160);
  assert.equal(dec.adjustments[1].deductDeltaKg, -40);
  assert.equal(dec.adjustments[1].afterKg, 70);
});

test("editable batch material helpers match cross-stage BOMs, reverse deletes, and normalize custom edits", () => {
  const basemixBom = {
    id: "bm_sow",
    productName: "MB BROODSOW MASH",
    section: "SAN ROQUE",
    batchBaseKg: 500,
    notes: "[Basemix BOM]",
    lines: [
      { materialId: "m_corn", materialName: "Corn", category: "Grains & Energy", inclusionPct: 70 },
      { materialId: "m_limestone", materialName: "Limestone", category: "Minerals & Salt", inclusionPct: 30 }
    ]
  };
  const rawMaterials = [
    { id: "m_corn", name: "Corn", category: "Grains & Energy", currentStockKg: 500 },
    { id: "m_limestone", name: "Limestone", category: "Minerals & Salt", currentStockKg: 200 },
    { id: "m_oil", name: "Coco Oil", category: "Liquids & Oils", currentStockKg: 40 }
  ];

  // Strict type lookup returns null; fallback matches Basemix BOM for Production Batches
  assert.equal(findMatchingBomForProduct([basemixBom], "MB BROODSOW MASH", "SAN ROQUE", "FINISHED_GOODS"), null);
  assert.equal(findMatchingBomForProduct([basemixBom], "MB BROODSOW MASH", "SAN ROQUE", "FINISHED_GOODS", true)?.id, "bm_sow");

  // Delete plan returns all formula materials back to stock
  const delPlan = buildBatchDeleteMaterialPlan({ bom: basemixBom, batchWeightKg: 500, rawMaterials });
  assert.equal(delPlan.direction, "return");
  assert.equal(delPlan.items.length, 2);
  assert.equal(delPlan.items[0].direction, "return");
  assert.equal(delPlan.items[0].qtyKg, 350);
  assert.equal(delPlan.items[1].direction, "return");
  assert.equal(delPlan.items[1].qtyKg, 150);

  // Custom editable adjustments aggregate duplicates, skip zeros, handle mixed directions
  const norm = normalizeCustomMaterialAdjustments(
    [
      { materialId: "m_corn", materialName: "Corn", direction: "deduct", qtyKg: 200 },
      { materialId: "m_corn", materialName: "Corn", direction: "deduct", qtyKg: 50 },
      { materialId: "m_limestone", materialName: "Limestone", direction: "return", qtyKg: 25 },
      { materialId: "m_oil", materialName: "Coco Oil", direction: "deduct", qtyKg: 0 }
    ],
    rawMaterials
  );
  assert.equal(norm.hasChange, true);
  assert.equal(norm.hasMissingOrShort, false);
  assert.equal(norm.adjustments.length, 2);
  assert.equal(norm.deductedCount, 1);
  assert.equal(norm.returnedCount, 1);
  assert.equal(norm.totalDeltaDeductedKg, 250);
  assert.equal(norm.totalDeltaReturnedKg, 25);
  assert.equal(norm.adjustments.find((a) => a.materialId === "m_corn").afterKg, 250);
  assert.equal(norm.adjustments.find((a) => a.materialId === "m_limestone").afterKg, 225);

  // Shortage blocks confirmation when edited qty exceeds available stock
  const shortNorm = normalizeCustomMaterialAdjustments(
    [{ materialId: "m_oil", materialName: "Coco Oil", direction: "deduct", qtyKg: 60 }],
    rawMaterials
  );
  assert.equal(shortNorm.hasMissingOrShort, true);
  assert.equal(shortNorm.canApply, false);
  assert.equal(shortNorm.outOfStockStatus, "No stocks available");
  assert.equal(shortNorm.shortages[0].shortageKg, 20);
});

test("getMaterialSectorBadgeMeta maps every material sector to a color-coded badge and clean supplier tags", () => {
  const ctc = { name: "CTC 15% (Chlortetracycline Hydrochloride)", category: "Premix & Additives", supplierName: "Micro • Slow Moving" };
  assert.deepEqual(getMaterialSectorBadgeMeta(ctc), {
    id: "MICRO_SLOW",
    label: "Micro • Slow Moving",
    shortLabel: "MICRO SLOW",
    pillClass: "pill-micro-slow"
  });
  assert.equal(getMaterialSectorBadgeMeta({ name: "Corn", category: "Grains & Energy", supplierName: "Macro Grain Supply" }).pillClass, "pill-macro");
  assert.equal(getMaterialSectorBadgeMeta({ name: "Limestone", category: "Minerals & Salt", supplierName: "Micro • Fast Moving" }).pillClass, "pill-micro-fast");
  assert.equal(getMaterialSectorBadgeMeta({ name: "Trial Herb", category: "Premix & Additives", supplierName: "Micro • Non-Moving" }).pillClass, "pill-micro-nonmoving");
  assert.equal(getMaterialSectorBadgeMeta({ name: "Coco Oil", category: "Liquids & Oils", supplierName: "Macro Grain Supply" }).pillClass, "pill-liquid");
  assert.equal(getMaterialSectorBadgeMeta({ name: "Vit Mix", category: "Premix & Additives", supplierName: "Premix Materials" }).pillClass, "pill-premix");
  assert.equal(getMaterialSectorBadgeMeta({ name: "MB Broodsow", category: "Premix & Additives", supplierName: "Basemix Materials" }).pillClass, "pill-basemix");

  // Cleanly switches sector without double bullets even when restock-flagged
  assert.equal(formatSupplierTagForSector("PREMIX", "Micro • Slow Moving • RESTOCK NEEDED"), "Premix • RESTOCK NEEDED");
  assert.equal(formatSupplierTagForSector("MACRO", "Micro • Slow Moving"), "Macro Grain Supply");
  assert.equal(formatSupplierTagForSector("MICRO_FAST", "Micro • Slow Moving"), "Micro • Fast Moving");
});

test("unlimited backtracking helpers preserve long timelines and Google Sheets helpers validate URLs safely", () => {
  const earliest = getEarliestRecordDate({
    batches: [{ date: "2024-03-15" }],
    dispatches: [{ date: "2023-11-02" }],
    orders: [{ orderDate: "2025-01-10" }],
    savedDailyLogs: [{ date: "2022-07-01" }],
    breadcrumbs: [{ dateStr: "2021-05-20" }],
    todayIso: "2026-12-28"
  });
  assert.equal(earliest, "2021-05-20");

  // History returns all >100 entries with no truncation and filters by From/To dates
  const manyBreadcrumbs = Array.from({ length: 240 }, (_, i) => {
    const year = i < 120 ? "2024" : "2026";
    const day = String((i % 28) + 1).padStart(2, "0");
    return {
      id: `bc_${i}`,
      category: i % 2 === 0 ? "Orders" : "Inventory",
      action: `Action ${i}`,
      details: `Detail ${year}-${day}`,
      dateStr: `${year}-06-${day}`,
      timestampMillis: i
    };
  });
  assert.equal(filterHistoryBreadcrumbs(manyBreadcrumbs).length, 240);
  const only2024 = filterHistoryBreadcrumbs(manyBreadcrumbs, { dateFrom: "2024-01-01", dateTo: "2024-12-31" });
  assert.equal(only2024.length, 120);
  assert.ok(only2024.every((b) => b.dateStr.startsWith("2024-")));
  assert.equal(filterHistoryBreadcrumbs(manyBreadcrumbs, { categoryFilter: "Orders", searchText: "2026-11" }).length > 0, true);

  // Archived daily logs return all >120 entries with no truncation and filter cleanly
  const manyLogs = Array.from({ length: 185 }, (_, i) => {
    const d = new Date(Date.UTC(2025, 0, 1 + i));
    const date = d.toISOString().slice(0, 10);
    return { date, saveMode: i % 3 === 0 ? "Manual" : "Auto", savedByEmail: "ops@example.com" };
  });
  assert.equal(filterArchivedDailyLogs(manyLogs).length, 185);
  assert.equal(filterArchivedDailyLogs(manyLogs, { dateFrom: "2025-01-01", dateTo: "2025-01-31" }).length, 31);
  assert.equal(filterArchivedDailyLogs(manyLogs, { searchText: "Manual" }).length, Math.ceil(185 / 3));

  // Google Sheets URL/ID validation & safe URL construction
  const validId = "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms";
  assert.equal(parseGoogleSpreadsheetId(`https://docs.google.com/spreadsheets/d/${validId}/edit#gid=0`), validId);
  assert.equal(parseGoogleSpreadsheetId(validId), validId);
  assert.equal(parseGoogleSpreadsheetId("javascript:alert(1)"), "");
  assert.equal(parseGoogleSpreadsheetId("https://evil.example.com/spreadsheets/d/" + validId), "");
  assert.equal(parseGoogleSpreadsheetId("short"), "");
  assert.equal(buildGoogleSpreadsheetUrl(validId), `https://docs.google.com/spreadsheets/d/${validId}/edit`);
  assert.equal(buildGoogleSpreadsheetUrl("javascript:alert(1)"), "");

  // Cell sanitization
  assert.equal(sanitizeSpreadsheetCell(null), "");
  assert.equal(sanitizeSpreadsheetCell(true), "Yes");
  assert.equal(sanitizeSpreadsheetCell(false), "No");
  assert.equal(sanitizeSpreadsheetCell(123.45678), 123.4568);
  assert.equal(GOOGLE_SHEETS_MODULES.length, 12);
});

test("sidebar tab customization normalizes prefs, prevents hiding all tabs, and reorders cleanly", () => {
  const sampleTabs = [
    { id: "summary", label: "Summary" },
    { id: "orders", label: "Orders" },
    { id: "sheets", label: "Google Sheets" },
    { id: "history", label: "History" }
  ];
  const defaultIds = sampleTabs.map((t) => t.id);

  // Unknown IDs dropped, newly added IDs appended, duplicate IDs deduped
  const norm = normalizeSidebarTabPrefs(
    { order: ["sheets", "summary", "unknown_tab", "sheets"], hidden: ["history", "bogus"] },
    defaultIds
  );
  assert.deepEqual(norm.order, ["sheets", "summary", "orders", "history"]);
  assert.deepEqual(norm.hidden, ["history"]);

  // Never allow hiding every tab — keeps first ordered tab visible
  const allHidden = normalizeSidebarTabPrefs({ order: ["orders", "summary"], hidden: ["summary", "orders", "sheets", "history"] }, defaultIds);
  assert.equal(allHidden.hidden.includes("orders"), false);
  assert.equal(allHidden.hidden.length, 3);

  // Resolve visible vs hidden in custom order
  const resolved = resolveVisibleOrderedTabs(sampleTabs, { order: ["sheets", "orders"], hidden: ["history"] });
  assert.deepEqual(resolved.visibleTabs.map((t) => t.id), ["sheets", "orders", "summary"]);
  assert.deepEqual(resolved.hiddenTabs.map((t) => t.id), ["history"]);

  // Drag reorder and arrow offset helpers
  assert.deepEqual(reorderSidebarTabIds(defaultIds, "history", "summary"), ["history", "summary", "orders", "sheets"]);
  assert.deepEqual(moveSidebarTabByOffset(defaultIds, "summary", -1), defaultIds);
  assert.deepEqual(moveSidebarTabByOffset(defaultIds, "orders", 1), ["summary", "sheets", "orders", "history"]);
  assert.deepEqual(moveSidebarTabByOffset(defaultIds, "sheets", -2), ["sheets", "summary", "orders", "history"]);
});

test("raw materials bulk CSV/TSV/XLS templates round-trip cleanly with duplicate detection", () => {
  const csvTpl = buildRawMaterialImportCsvTemplate();
  const parsedCsv = parseBulkRawMaterialCsv(csvTpl, {
    existingMaterials: [{ id: "raw_1", name: "Yellow Corn (Sample)" }]
  });
  assert.equal(parsedCsv.errors.length, 0);
  assert.equal(parsedCsv.rows.length, 3);
  assert.equal(parsedCsv.rows[0].existingMatch?.id, "raw_1");
  assert.equal(parsedCsv.rows[1].sectorId, "MICRO_FAST");
  assert.equal(parsedCsv.rows[2].sectorId, "BASEMIX");
  assert.equal(parsedCsv.duplicateCount, 1);

  const parsedTsv = parseBulkRawMaterialCsv(buildRawMaterialImportTemplateTsv());
  assert.equal(parsedTsv.rows.length, 3);

  const parsedXls = parseBulkRawMaterialCsv(buildRawMaterialImportTemplateXls());
  assert.equal(parsedXls.rows.length, 3);

  const liveTsv = buildRawMaterialsInventoryTsv([
    { name: "Fish Meal", category: "Protein Meals", currentStockKg: 400, reorderThresholdKg: 100, usageSharePct: 5, leadTimeDays: 4, safetyDays: 2, supplierName: "Macro Grain Supply", lastRestockedDate: "2026-12-20", alertsEnabled: true }
  ]);
  assert.match(liveTsv, /Fish Meal/);

  const xlsExport = buildRawMaterialsXlsHtml([
    { material: { name: "<script>alert(1)</script>", category: "Protein Meals", currentStockKg: 10, reorderThresholdKg: 5, supplierName: "Macro", lastRestockedDate: "2026-12-20" }, sector: { label: "Macro" }, movementTag: "FAST", simulatedAvgDailyKg: 2, projectedRunOutLabel: "5d", recommendedRestockKg: 20, status: "Healthy" }
  ], "2026-12-28");
  assert.doesNotMatch(xlsExport, /<script>/);
  assert.match(xlsExport, /&lt;script&gt;/);
});

test("feed BOM bulk CSV/TSV/XLS templates group lines into formulas and flag missing materials", () => {
  const parsedCsv = parseBulkBomCsv(buildBomImportCsvTemplate(), {
    existingMaterials: [{ id: "mat_corn", name: "Yellow Corn (Sample)", category: "Grains & Energy", supplierName: "Macro Grain Supply" }],
    existingBoms: [{ id: "bom_1", productName: "Swine Vitamin Premix (Sample)", section: "SAN ROQUE", notes: "[Premix BOM]" }]
  });
  assert.equal(parsedCsv.errors.length, 0);
  assert.equal(parsedCsv.lineRows.length, 4);
  assert.equal(parsedCsv.boms.length, 2);

  const premix = parsedCsv.boms.find((b) => b.bomType === "PREMIX");
  assert.ok(premix);
  assert.equal(premix.existingMatch?.id, "bom_1");
  assert.equal(premix.lines.length, 2);
  assert.equal(premix.totalPct, 100);
  assert.equal(premix.missingMaterials.length, 2);

  const fg = parsedCsv.boms.find((b) => b.bomType === "FINISHED_GOODS");
  assert.ok(fg);
  assert.equal(fg.lines.length, 2);
  assert.equal(fg.totalPct, 100);
  assert.equal(fg.missingMaterials.length, 1); // Yellow Corn matched, Soybean Meal missing

  assert.equal(parseBulkBomCsv(buildBomImportTemplateTsv()).boms.length, 2);
  assert.equal(parseBulkBomCsv(buildBomImportTemplateXls()).boms.length, 2);

  const exportTsv = buildBomExportTsv(parsedCsv.boms);
  assert.match(exportTsv, /Swine Vitamin Premix/);

  const exportXls = buildBomExportXlsHtml(parsedCsv.boms, 500, "2026-12-28");
  assert.match(exportXls, /FEED BILL OF MATERIALS/);
  assert.match(exportXls, /500\.00/);
});

test("buildBomCreatePayload and buildRawMaterialCreatePayload guard NaN, preserve zero yield loss, and clamp notes", () => {
  const bom = buildBomCreatePayload(
    "uid_1",
    {
      bomType: "BASEMIX",
      productName: "Swine Basemix",
      section: "SAN ROQUE",
      batchBaseKg: NaN,
      yieldLossPct: "0",
      notes: "x".repeat(400),
      lines: [
        { materialName: "Corn", inclusionPct: NaN },
        { materialName: "Soybean", inclusionPct: 424.45 }
      ]
    },
    "TS"
  );
  assert.equal(bom.batchBaseKg, 1000);
  assert.equal(bom.yieldLossPct, 0);
  assert.equal(bom.lines[0].inclusionPct, 0);
  assert.equal(bom.lines[1].inclusionPct, 100);
  assert.ok(bom.notes.length <= 300);
  assert.match(bom.notes, /^\[Basemix BOM\]/);

  const raw = buildRawMaterialCreatePayload(
    "uid_1",
    {
      name: "Basemix Test",
      currentStockKg: NaN,
      reorderThresholdKg: Infinity,
      usageSharePct: NaN,
      leadTimeDays: NaN,
      safetyDays: -5
    },
    "TS"
  );
  assert.equal(raw.currentStockKg, 0);
  assert.equal(raw.reorderThresholdKg, 0);
  assert.equal(raw.usageSharePct, 10);
  assert.equal(raw.leadTimeDays, 3);
  assert.equal(raw.safetyDays, 0);
});

test("same-name finished goods across plants allow distinct plant records, avoid double counting, and sum in All Plants summary", () => {
  const skus = [
    { id: "sku_sr", productName: "Hog Starter Crumble", section: "SAN ROQUE", standardBagWeightKg: 25, openingStockKg: 500, safetyBufferPct: 0, targetRecoveryPct: 99 },
    { id: "sku_pd", productName: "Hog Starter Crumble", section: "PANDACAQUI", standardBagWeightKg: 25, openingStockKg: 300, safetyBufferPct: 0, targetRecoveryPct: 99 },
    { id: "sku_uni", productName: "Layer Mash", section: "SAN ROQUE", standardBagWeightKg: 50, openingStockKg: 1000, safetyBufferPct: 0, targetRecoveryPct: 99 }
  ];

  // Matching checks both product name and plant when plant is provided
  assert.equal(findMatchingExistingSku(skus, "Hog Starter Crumble", "SAN ROQUE")?.id, "sku_sr");
  assert.equal(findMatchingExistingSku(skus, "Hog Starter Crumble", "PANDACAQUI")?.id, "sku_pd");
  assert.equal(findMatchingExistingSku(skus, "Hog Starter Crumble", "SELECTA"), null);
  assert.equal(findMatchingExistingSku(skus, "Hog Starter Crumble", "")?.id, "sku_sr");

  const batches = [
    { date: "2026-12-20", productName: "Hog Starter Crumble", section: "SAN ROQUE", expectedWeightKg: 1000, actualRecoveredKg: 1000 },
    { date: "2026-12-20", productName: "Hog Starter Crumble", section: "PANDACAQUI", expectedWeightKg: 200, actualRecoveredKg: 200 }
  ];
  const dispatches = [
    { date: "2026-12-21", productName: "Hog Starter Crumble", sourcePlant: "SAN ROQUE", bagsDispatched: 4, totalWeightKg: 100 }
  ];
  const orders = [
    { id: "o_sr", productName: "Hog Starter Crumble", section: "SAN ROQUE", totalWeightKg: 400, dispatchedWeightKg: 0, status: "Open" },
    { id: "o_legacy", productName: "Hog Starter Crumble", section: "", totalWeightKg: 50, dispatchedWeightKg: 0, status: "Open" }
  ];

  const summaries = computeSkuSummaries({ skus, batches, dispatches, orders });
  const sr = summaries.find((s) => s.sku.id === "sku_sr");
  const pd = summaries.find((s) => s.sku.id === "sku_pd");
  assert.equal(sr.availableStockKg, 1400); // 500 + 1000 - 100
  assert.equal(pd.availableStockKg, 500);  // 300 + 200 (not double-counted!)
  assert.equal(sr.openOrdersKg, 450);      // 400 (SR) + 50 (legacy assigned once)
  assert.equal(pd.openOrdersKg, 0);

  const grouped = groupSkuSummariesByProduct(summaries);
  assert.equal(grouped.length, 2);
  const hog = grouped.find((g) => g.sku.productName === "Hog Starter Crumble");
  const layer = grouped.find((g) => g.sku.productName === "Layer Mash");
  assert.equal(hog.isAggregated, true);
  assert.equal(hog.plantCount, 2);
  assert.equal(hog.availableStockKg, 1900);
  assert.equal(hog.availableBags, 76);
  assert.equal(hog.openOrdersKg, 450);
  assert.equal(layer.isAggregated, false);

  const snapAll = buildFinishedGoodsSnapshotPayload(summaries, "ALL", "2026-12-28");
  const combinedTable = snapAll.tables.find((t) => t.leftHeader === "ALL PLANTS COMBINED");
  assert.ok(combinedTable);
  const hogRow = combinedTable.rows.find((r) => r.label.includes("Hog Starter Crumble"));
  assert.equal(hogRow.value, "76");
});






