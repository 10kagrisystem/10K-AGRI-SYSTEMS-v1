import {
  BOM_TYPE_OPTIONS,
  FEED_MATERIAL_CATALOG,
  LINE_REMARKS_OPTIONS,
  MATERIAL_SECTOR_OPTIONS,
  PLANT_SECTIONS,
  RAW_CATEGORIES,
  REPROCESS_STATUSES,
  RETURN_REASONS,
  SCHEDULE_PRIORITIES,
  SELECTIVE_RESET_COLLECTION_OPTIONS,
  buildBomExportTsv,
  buildBomImportCsvTemplate,
  buildBomImportTemplateHeadersTsv,
  buildBomImportTemplateTsv,
  buildBomImportTemplateXls,
  buildBomProductionCsvRows,
  buildBomProductionSummary,
  buildBomProductionSummaryText,
  buildGmailWebComposeUrl,
  buildGroupedScheduleSeedsFromOrders,
  buildMailtoUrl,
  buildOrderBatchDispatchSeedRows,
  buildRawMaterialImportCsvTemplate,
  buildRawMaterialImportTemplateHeadersTsv,
  buildRawMaterialImportTemplateTsv,
  buildRawMaterialImportTemplateXls,
  buildRawMaterialsInventoryTsv,
  buildSkuImportCsvTemplate,
  buildSkuImportTemplateHeadersTsv,
  buildSkuImportTemplateTsv,
  buildSkuImportTemplateXls,
  buildSkuInventoryTsv,
  buildUnifiedBomMaterialList,
  classifyIngredientKind,
  computeBomDeltaPlan,
  computeBomStockPlan,
  computeSkuSummaries,
  countRecordsUsingPlant,
  filterUnifiedBomMaterials,
  findMatchingBomForProduct,
  findMatchingExistingBom,
  findMatchingExistingRawMaterial,
  findMatchingExistingSku,
  formatBags,
  formatKg,
  formatSupplierTagForSector,
  getBomTypeMeta,
  getConfiguredWorkspacePlants,
  getIngredientKindMeta,
  getMaterialSectorBadgeMeta,
  inferBomType,
  inferMaterialSector,
  inferMovementTag,
  isMaterialFlaggedForRestock,
  isMaterialFromProduction,
  moveSidebarTabByOffset,
  normalizeCustomMaterialAdjustments,
  normalizeSidebarTabPrefs,
  parseBulkBomCsv,
  parseBulkRawMaterialCsv,
  parseBulkSkuCsv,
  resolveBomTypeInput,
  resolveMaterialSectorInput,
  resolveRawCategoryInput,
  resolveWorkspacePlants,
  sanitizePlantName,
  stripBomTypeTag,
  todayIsoDate,
  validateSelectiveResetInput
} from "./operations.js?v=20261228g";
import {
  canvasToBlob,
  copySnapshotImageToClipboard,
  downloadSnapshotJpeg,
  renderSnapshotToCanvas
} from "./snapshot.js?v=20261228g";

function getPlantOptions(state, currentValue = "") {
  const base = resolveWorkspacePlants(state || {});
  const cleanCurrent = sanitizePlantName(currentValue);
  if (
    cleanCurrent &&
    cleanCurrent.toUpperCase() !== "ALL" &&
    !base.some((p) => p.toLowerCase() === cleanCurrent.toLowerCase())
  ) {
    return [...base, cleanCurrent];
  }
  return base;
}

function defaultPlantForState(state, fallbackSection = "") {
  const plants = resolveWorkspacePlants(state || {});
  const fb = sanitizePlantName(fallbackSection);
  if (fb) {
    const matchedFb = plants.find((p) => p.toLowerCase() === fb.toLowerCase());
    if (matchedFb) return matchedFb;
  }
  if (state?.sectionFilter && state.sectionFilter !== "ALL") {
    const matchedFilter = plants.find(
      (p) => p.toLowerCase() === String(state.sectionFilter).toLowerCase()
    );
    if (matchedFilter) return matchedFilter;
  }
  return plants[0] || PLANT_SECTIONS[0];
}

export function escapeAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.classList.add("hidden");
  root.innerHTML = "";
}

const HIDE_SEARCH_BTNS_KEY = "10k:hideDropdownSearchBtns";

function getHideSearchBtnsPref() {
  try {
    return window.localStorage?.getItem(HIDE_SEARCH_BTNS_KEY) === "1";
  } catch {
    return false;
  }
}

function setHideSearchBtnsPref(hidden) {
  try {
    window.localStorage?.setItem(HIDE_SEARCH_BTNS_KEY, hidden ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

export function openModal(title, bodyHtml, onMount) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="${escapeAttr(title)}">
      <div class="modal-head">
        <h3>${escapeAttr(title)}</h3>
        <div class="modal-head-actions">
          <button id="modal-toggle-search-btns" type="button" class="btn btn-sm hidden">Hide Search</button>
          <button id="modal-close-btn" type="button" class="btn btn-sm">Close</button>
        </div>
      </div>
      ${bodyHtml}
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("modal-close-btn").onclick = closeModal;
  root.onclick = null;
  if (onMount) onMount(root);

  const modalEl = root.querySelector(".modal");
  const searchToggleBtn = root.querySelector("#modal-toggle-search-btns");
  if (modalEl && searchToggleBtn && root.querySelector(".sku-search-toggle-btn")) {
    const syncSearchPref = (isHidden) => {
      modalEl.classList.toggle("hide-dropdown-search-btns", isHidden);
      searchToggleBtn.textContent = isHidden ? "Show Search" : "Hide Search";
      searchToggleBtn.title = isHidden
        ? "Show hover Search buttons on dropdowns"
        : "Hide hover Search buttons on dropdowns";
      if (isHidden) {
        root.querySelectorAll(".sku-search-panel").forEach((p) => p.classList.add("hidden"));
        root.querySelectorAll(".sku-search-toggle-btn").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-expanded", "false");
        });
        root.dispatchEvent(new CustomEvent("10k:hideDropdownSearchPanels"));
      }
    };
    searchToggleBtn.classList.remove("hidden");
    syncSearchPref(getHideSearchBtnsPref());
    searchToggleBtn.onclick = () => {
      const nextHidden = !modalEl.classList.contains("hide-dropdown-search-btns");
      setHideSearchBtnsPref(nextHidden);
      syncSearchPref(nextHidden);
    };
  }
}

export function openConfirmModal({ title, message, confirmLabel = "Confirm", danger = false, onConfirm, onError = null }) {
  openModal(
    title,
    `
      <div style="font-size:13px; color:var(--ink); line-height:1.5;">${escapeAttr(message)}</div>
      <div id="confirm-error" class="form-error hidden" role="alert"></div>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button id="confirm-cancel-btn" type="button" class="btn btn-sm">Cancel</button>
        <button id="confirm-ok-btn" type="button" class="btn ${danger ? "btn-danger" : "btn-primary"} btn-sm">${escapeAttr(confirmLabel)}</button>
      </div>
    `,
    (root) => {
      const cancelBtn = root.querySelector("#confirm-cancel-btn");
      const okBtn = root.querySelector("#confirm-ok-btn");
      const errEl = root.querySelector("#confirm-error");
      cancelBtn.onclick = closeModal;
      okBtn.onclick = async () => {
        if (errEl) {
          errEl.textContent = "";
          errEl.classList.add("hidden");
        }
        cancelBtn.disabled = true;
        okBtn.disabled = true;
        okBtn.textContent = "Working...";
        try {
          await onConfirm();
          closeModal();
        } catch (err) {
          const msg = err?.message || "Action failed. Please try again.";
          if (errEl) {
            errEl.textContent = msg;
            errEl.classList.remove("hidden");
          }
          cancelBtn.disabled = false;
          okBtn.disabled = false;
          okBtn.textContent = confirmLabel;
          if (typeof onError === "function") onError(err);
        }
      };
    }
  );
}

function skuSelectOptions(skus, selectedProduct) {
  const names = [...new Set([...skus.map((s) => s.productName), selectedProduct].filter(Boolean))];
  if (!names.length) return `<option value="">No SKUs available</option>`;
  return names
    .map((name) => {
      const sku = skus.find((s) => s.productName === name);
      const wt = sku ? ` (${sku.standardBagWeightKg}kg)` : "";
      return `<option value="${escapeAttr(name)}" ${name === selectedProduct ? "selected" : ""}>${escapeAttr(name)}${wt}</option>`;
    })
    .join("");
}

function renderSkuSearchField({ idPrefix, skus, selectedProduct, disabled = false, required = true }) {
  if (disabled) {
    return `<select name="productName" disabled>${skuSelectOptions(skus, selectedProduct)}</select>`;
  }
  return `
    <div class="sku-picker-wrap" data-sku-picker="${escapeAttr(idPrefix)}">
      <div class="sku-dropdown-row">
        <select name="productName" ${required ? "required" : ""}>${skuSelectOptions(skus, selectedProduct)}</select>
        <button type="button" id="${escapeAttr(idPrefix)}-sku-search-btn" class="btn btn-sm sku-search-toggle-btn" title="Search Feed Product (SKU)" aria-label="Search Feed Product (SKU)" aria-expanded="false">
          <span aria-hidden="true">🔍</span> Search
        </button>
      </div>
      <div id="${escapeAttr(idPrefix)}-sku-search-box" class="sku-search-panel hidden">
        <div class="sku-search-input-row">
          <input type="search" id="${escapeAttr(idPrefix)}-sku-search" class="sku-search-input" placeholder="Search feed product or plant..." autocomplete="off" />
          <span id="${escapeAttr(idPrefix)}-sku-match-count" class="sku-match-count">${skus.length} SKUs</span>
          <button type="button" id="${escapeAttr(idPrefix)}-sku-search-clear" class="btn btn-sm sku-search-clear-btn hidden">Clear</button>
          <button type="button" id="${escapeAttr(idPrefix)}-sku-search-hide" class="btn btn-sm sku-search-hide-btn">Hide</button>
        </div>
        <div id="${escapeAttr(idPrefix)}-sku-search-results" class="sku-search-results hidden"></div>
      </div>
    </div>
  `;
}

function wireSkuSearchField(root, idPrefix, skus, form, onSelectSku = null) {
  const toggleBtn = root.querySelector(`#${idPrefix}-sku-search-btn`);
  const searchBox = root.querySelector(`#${idPrefix}-sku-search-box`);
  const searchInput = root.querySelector(`#${idPrefix}-sku-search`);
  const clearBtn = root.querySelector(`#${idPrefix}-sku-search-clear`);
  const hideBtn = root.querySelector(`#${idPrefix}-sku-search-hide`);
  const countBadge = root.querySelector(`#${idPrefix}-sku-match-count`);
  const resultsEl = root.querySelector(`#${idPrefix}-sku-search-results`);
  const selectEl = form?.productName;
  if (!toggleBtn || !searchBox || !searchInput || !selectEl) return;

  const selectSkuValue = (productName) => {
    const matched = skus.find((s) => s.productName === productName);
    if (!matched) return;
    if (![...selectEl.options].some((o) => o.value === matched.productName)) {
      selectEl.innerHTML = skuSelectOptions(skus, matched.productName);
    }
    selectEl.value = matched.productName;
    if (typeof selectEl.onchange === "function") {
      selectEl.onchange();
    }
    if (typeof onSelectSku === "function") {
      onSelectSku(matched);
    }
  };

  const applyFilter = (autoSelectFirst = false) => {
    const q = searchInput.value.trim().toLowerCase();
    const filteredSkus = q
      ? skus.filter(
          (s) =>
            String(s.productName || "").toLowerCase().includes(q) ||
            String(s.section || "").toLowerCase().includes(q)
        )
      : skus;

    if (clearBtn) clearBtn.classList.toggle("hidden", !q);
    if (countBadge) {
      countBadge.textContent = q
        ? `${filteredSkus.length} / ${skus.length}`
        : `${skus.length} SKUs`;
    }

    const currentVal = selectEl.value;
    const keepCurrent = !autoSelectFirst && filteredSkus.some((s) => s.productName === currentVal);
    const nextVal = keepCurrent ? currentVal : filteredSkus[0]?.productName || "";
    selectEl.innerHTML = filteredSkus.length
      ? skuSelectOptions(filteredSkus, nextVal)
      : `<option value="">No SKUs match "${escapeAttr(searchInput.value.trim())}"</option>`;

    if (nextVal && nextVal !== currentVal) {
      selectEl.value = nextVal;
      if (typeof selectEl.onchange === "function") selectEl.onchange();
      if (typeof onSelectSku === "function") {
        const skuObj = skus.find((s) => s.productName === nextVal);
        if (skuObj) onSelectSku(skuObj);
      }
    }

    if (resultsEl) {
      if (!filteredSkus.length) {
        resultsEl.classList.remove("hidden");
        resultsEl.innerHTML = `<div class="sku-search-empty">No feed products match "${escapeAttr(searchInput.value.trim())}".</div>`;
      } else {
        resultsEl.classList.remove("hidden");
        resultsEl.innerHTML = filteredSkus
          .slice(0, 60)
          .map(
            (s) => `
              <button type="button" class="sku-search-result-item ${s.productName === selectEl.value ? "active" : ""}" data-pick-sku="${escapeAttr(s.productName)}">
                <span class="sku-res-name">${escapeAttr(s.productName)}</span>
                <span class="sku-res-meta">${escapeAttr(s.section)} • ${escapeAttr(s.standardBagWeightKg)}kg</span>
              </button>
            `
          )
          .join("");
        resultsEl.querySelectorAll("[data-pick-sku]").forEach((itemBtn) => {
          itemBtn.onclick = () => {
            selectSkuValue(itemBtn.dataset.pickSku);
            searchBox.classList.add("hidden");
            toggleBtn.setAttribute("aria-expanded", "false");
            toggleBtn.classList.remove("active");
          };
        });
      }
    }
  };

  const closeSearchPanel = () => {
    searchBox.classList.add("hidden");
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.classList.remove("active");
    toggleBtn.blur();
  };

  toggleBtn.onclick = () => {
    const willOpen = searchBox.classList.contains("hidden");
    searchBox.classList.toggle("hidden", !willOpen);
    toggleBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    toggleBtn.classList.toggle("active", willOpen);
    if (willOpen) {
      applyFilter(false);
      searchInput.focus();
      searchInput.select();
    } else {
      toggleBtn.blur();
    }
  };

  searchInput.oninput = () => applyFilter(true);
  searchInput.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyFilter(true);
      if (selectEl.value) {
        closeSearchPanel();
      }
    } else if (e.key === "Escape") {
      closeSearchPanel();
    }
  };

  if (clearBtn) {
    clearBtn.onclick = () => {
      searchInput.value = "";
      applyFilter(false);
      searchInput.focus();
    };
  }
  if (hideBtn) {
    hideBtn.onclick = () => {
      closeSearchPanel();
      hideBtn.blur();
    };
  }

  return selectSkuValue;
}

function customerDatalist(state, listId = "customer-datalist") {
  const names = new Set([
    ...state.customers.map((c) => c.name).filter(Boolean),
    ...state.orders.map((o) => o.customer).filter(Boolean)
  ]);
  return `<datalist id="${listId}">${[...names].sort().map((n) => `<option value="${escapeAttr(n)}"></option>`).join("")}</datalist>`;
}

export function openSkuModal(state, existingSku, actions) {
  const isEdit = Boolean(existingSku);
  const s = existingSku || {
    productName: "",
    section: defaultPlantForState(state),
    openingStockKg: 0,
    standardBagWeightKg: 25,
    targetRecoveryPct: 99.5,
    safetyBufferPct: 15,
    defaultRemarks: "MIXING/CONVEYOR"
  };
  const plantOptions = getPlantOptions(state, s.section);

  openModal(
    isEdit ? `Edit SKU • ${s.productName}` : "Add Finished Goods SKU",
    `
      <form id="sku-form" class="form-grid">
        <div class="form-field">
          <label>Product Name</label>
          <input name="productName" value="${escapeAttr(s.productName)}" placeholder="e.g., Hog Starter Crumble" required />
          <div style="font-size:11px; color:var(--muted); margin-top:3px;">Same product name can be added in different plants — All Plants summary automatically sums them up.</div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Plant Section</label>
            <select name="section">
              ${plantOptions.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === s.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>Bag Weight (kg)</label>
            <input name="standardBagWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(s.standardBagWeightKg)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Opening Stock (kg)</label>
            <input name="openingStockKg" type="number" step="any" min="0" value="${escapeAttr(s.openingStockKg)}" required />
          </div>
          <div class="form-field">
            <label>Safety Buffer (%)</label>
            <input name="safetyBufferPct" type="number" step="1" min="0" max="200" value="${escapeAttr(s.safetyBufferPct)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Target Recovery (%)</label>
            <input name="targetRecoveryPct" type="number" step="any" min="1" max="120" value="${escapeAttr(s.targetRecoveryPct)}" required />
          </div>
          <div class="form-field">
            <label>Default Line Remarks</label>
            <input name="defaultRemarks" value="${escapeAttr(s.defaultRemarks)}" list="line-remarks-dl" />
            <datalist id="line-remarks-dl">${LINE_REMARKS_OPTIONS.map((r) => `<option value="${escapeAttr(r)}"></option>`).join("")}</datalist>
          </div>
        </div>
        <div class="modal-action-row">
          ${
            isEdit
              ? `<button id="sku-modal-delete-btn" type="button" class="btn btn-danger ${actions?.canDeleteSkus ? "" : "btn-locked"}" title="${actions?.canDeleteSkus ? "Delete this SKU" : "Admin role required to delete SKUs"}">${actions?.canDeleteSkus ? "Delete SKU" : "Delete SKU (Admin)"}</button>`
              : `<span></span>`
          }
          <button type="submit" class="btn btn-primary">${isEdit ? "Save SKU Changes" : "Create SKU"}</button>
        </div>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#sku-form");
      const deleteBtn = root.querySelector("#sku-modal-delete-btn");
      if (deleteBtn && isEdit) {
        deleteBtn.onclick = () => {
          if (!actions?.canDeleteSkus) {
            actions?.showToast?.("Admin role is required to delete Finished Goods SKUs. Switch to your Admin workspace or ask an Admin.");
            return;
          }
          actions?.deleteSku?.(existingSku);
        };
      }
      form.onsubmit = async (e) => {
        e.preventDefault();
        await actions.saveSku(existingSku, {
          productName: form.productName.value,
          section: form.section.value,
          standardBagWeightKg: form.standardBagWeightKg.value,
          openingStockKg: form.openingStockKg.value,
          safetyBufferPct: form.safetyBufferPct.value,
          targetRecoveryPct: form.targetRecoveryPct.value,
          defaultRemarks: form.defaultRemarks.value
        });
      };
    }
  );
}

export function openMultiSkuModal(state, actions) {
  const plantOptions = getPlantOptions(state);
  const defaultSection = defaultPlantForState(state);

  const makeBlankRow = (overrides = {}) => ({
    productName: "",
    section: overrides.section || defaultSection,
    standardBagWeightKg: overrides.standardBagWeightKg ?? 25,
    openingStockKg: overrides.openingStockKg ?? 0,
    safetyBufferPct: overrides.safetyBufferPct ?? 15,
    targetRecoveryPct: overrides.targetRecoveryPct ?? 99.5,
    defaultRemarks: overrides.defaultRemarks || "MIXING/CONVEYOR"
  });

  const draftRows = [makeBlankRow(), makeBlankRow(), makeBlankRow()];
  let duplicateMode = "skip";

  openModal(
    "Add Multiple Finished Goods SKUs",
    `
      <form id="multi-sku-form" class="form-grid">
        <div class="sku-bulk-toolbar">
          <div class="sim-group">
            <label for="multi-sku-default-section">Default Plant:</label>
            <select id="multi-sku-default-section">
              ${plantOptions.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === defaultSection ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="sim-group">
            <label for="multi-sku-default-bagwt">Default Bag (kg):</label>
            <input id="multi-sku-default-bagwt" type="number" step="any" min="0.1" max="2000" value="25" style="width:74px;" />
          </div>
          <div class="sim-group">
            <label for="multi-sku-dup-mode">Existing SKU:</label>
            <select id="multi-sku-dup-mode">
              <option value="skip" selected>Skip Existing</option>
              <option value="update">Update Existing</option>
            </select>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="multi-sku-apply-defaults-btn" class="btn btn-sm">Apply Defaults to All</button>
            <button type="button" id="multi-sku-add-row-btn" class="btn btn-sm">+ Add Row</button>
            <button type="button" id="multi-sku-add-5-btn" class="btn btn-sm">+ 5 Rows</button>
            <button type="button" id="multi-sku-paste-clip-btn" class="btn btn-sm">Paste Clip</button>
            <button type="button" id="multi-sku-template-btn" class="btn btn-sm">Template</button>
            <button type="button" id="multi-sku-switch-csv-btn" class="btn btn-sm">Import XLS / CSV</button>
          </div>
        </div>

        <div id="multi-sku-paste-box" class="sku-csv-dropzone hidden" style="padding:10px 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="font-size:12px;">Paste Excel / Google Sheets / CSV Rows</strong>
            <div class="bom-toolbar-actions">
              <button type="button" id="multi-sku-paste-apply-btn" class="btn btn-primary btn-sm">Load into Grid</button>
              <button type="button" id="multi-sku-paste-close-btn" class="btn btn-sm">Hide</button>
            </div>
          </div>
          <textarea id="multi-sku-paste-textarea" rows="3" placeholder="Paste rows copied from Excel, Google Sheets, or the SKU Template here..." style="font-family:monospace; font-size:12px; width:100%;"></textarea>
        </div>

        <div id="multi-sku-summary" class="bom-summary-indicator" style="margin-top:0;"></div>

        <div class="table-wrap sku-bulk-table-wrap">
          <table class="sku-bulk-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Product Name *</th>
                <th>Plant Section</th>
                <th>Bag kg</th>
                <th>Opening kg</th>
                <th>Buffer %</th>
                <th>Rec %</th>
                <th>Remarks</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="multi-sku-tbody"></tbody>
          </table>
        </div>
        <datalist id="multi-sku-remarks-dl">${LINE_REMARKS_OPTIONS.map((r) => `<option value="${escapeAttr(r)}"></option>`).join("")}</datalist>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <span style="font-size:12px; color:var(--muted);">Blank product name rows are ignored automatically.</span>
          <div class="action-cell">
            <button type="button" id="multi-sku-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="submit" id="multi-sku-submit-btn" class="btn btn-primary">Save All SKUs (0)</button>
          </div>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#multi-sku-form");
      const tbody = root.querySelector("#multi-sku-tbody");
      const summaryEl = root.querySelector("#multi-sku-summary");
      const submitBtn = root.querySelector("#multi-sku-submit-btn");
      const defSecEl = root.querySelector("#multi-sku-default-section");
      const defBagEl = root.querySelector("#multi-sku-default-bagwt");
      const dupModeEl = root.querySelector("#multi-sku-dup-mode");

      const computeSummary = () => {
        const seenBatch = new Set();
        let readyNew = 0;
        let readyUpdate = 0;
        let skippedExisting = 0;
        let batchDuplicates = 0;
        let invalidRows = 0;
        let totalOpeningKg = 0;
        const actionableRows = [];

        draftRows.forEach((row, idx) => {
          const cleanName = String(row.productName || "").trim();
          const statusEl = tbody.querySelector(`[data-multi-status="${idx}"]`);
          if (!cleanName) {
            if (statusEl) statusEl.innerHTML = "";
            return;
          }
          const bagWt = Number(row.standardBagWeightKg);
          const openingKg = Number(row.openingStockKg);
          const bufferPct = Number(row.safetyBufferPct);
          const recPct = Number(row.targetRecoveryPct);

          const isValidNums =
            Number.isFinite(bagWt) && bagWt > 0 && bagWt <= 2000 &&
            Number.isFinite(openingKg) && openingKg >= 0 && openingKg <= 10000000 &&
            Number.isFinite(bufferPct) && bufferPct >= 0 && bufferPct <= 200 &&
            Number.isFinite(recPct) && recPct > 0 && recPct <= 120;

          if (!isValidNums) {
            invalidRows += 1;
            if (statusEl) statusEl.innerHTML = `<span class="pill pill-critical" style="margin-top:4px;">Check numbers</span>`;
            return;
          }

          const batchKey = `${cleanName.toLowerCase()}__${row.section}`;
          if (seenBatch.has(batchKey)) {
            batchDuplicates += 1;
            if (statusEl) statusEl.innerHTML = `<span class="pill pill-warn" style="margin-top:4px;">Duplicate row</span>`;
            return;
          }
          seenBatch.add(batchKey);

          const existingMatch = findMatchingExistingSku(state.skus, cleanName, row.section);
          if (existingMatch && duplicateMode === "skip") {
            skippedExisting += 1;
            if (statusEl) statusEl.innerHTML = `<span class="pill pill-neutral" style="margin-top:4px;">Exists (will skip)</span>`;
            return;
          }

          if (existingMatch) {
            readyUpdate += 1;
            if (statusEl) statusEl.innerHTML = `<span class="pill pill-warn" style="margin-top:4px;">Will update existing</span>`;
          } else {
            readyNew += 1;
            if (statusEl) statusEl.innerHTML = `<span class="pill pill-healthy" style="margin-top:4px;">Ready (New)</span>`;
          }

          totalOpeningKg += openingKg;
          actionableRows.push({
            productName: cleanName.slice(0, 120),
            section: row.section,
            standardBagWeightKg: bagWt,
            openingStockKg: openingKg,
            safetyBufferPct: bufferPct,
            targetRecoveryPct: recPct,
            defaultRemarks: String(row.defaultRemarks || "MIXING/CONVEYOR").trim().slice(0, 120) || "MIXING/CONVEYOR",
            existingMatch
          });
        });

        const totalActionable = actionableRows.length;
        summaryEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Ready to Save</span>
              <strong>${totalActionable} SKU${totalActionable === 1 ? "" : "s"}</strong>
              <span class="bom-ind-sub">New ${readyNew}${readyUpdate > 0 ? ` • Update ${readyUpdate}` : ""}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Total Opening Stock</span>
              <strong>${escapeAttr(formatKg(totalOpeningKg))} kg</strong>
              <span class="bom-ind-sub">${draftRows.length} draft row${draftRows.length === 1 ? "" : "s"} in table</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Validation</span>
              <strong>${invalidRows === 0 && batchDuplicates === 0 ? "Clean" : `${invalidRows + batchDuplicates} issue(s)`}</strong>
              <span class="bom-ind-sub">${skippedExisting > 0 ? `${skippedExisting} existing skipped` : "No skipped rows"}</span>
            </div>
          </div>
        `;
        submitBtn.textContent = `Save All SKUs (${totalActionable})`;
        submitBtn.disabled = totalActionable === 0 || invalidRows > 0;
        return actionableRows;
      };

      const renderRows = () => {
        tbody.innerHTML = draftRows
          .map(
            (r, idx) => `
              <tr>
                <td style="font-weight:700; color:var(--muted); width:28px;">${idx + 1}</td>
                <td style="min-width:190px;">
                  <input type="text" data-multi-field="productName" data-idx="${idx}" value="${escapeAttr(r.productName)}" placeholder="e.g., 10K Hog Starter Pellet" />
                  <div data-multi-status="${idx}"></div>
                </td>
                <td style="min-width:140px;">
                  <select data-multi-field="section" data-idx="${idx}">
                    ${getPlantOptions(state, r.section).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === r.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
                  </select>
                </td>
                <td style="width:76px;"><input type="number" step="any" min="0.1" max="2000" data-multi-field="standardBagWeightKg" data-idx="${idx}" value="${escapeAttr(r.standardBagWeightKg)}" /></td>
                <td style="width:94px;"><input type="number" step="any" min="0" max="10000000" data-multi-field="openingStockKg" data-idx="${idx}" value="${escapeAttr(r.openingStockKg)}" /></td>
                <td style="width:72px;"><input type="number" step="1" min="0" max="200" data-multi-field="safetyBufferPct" data-idx="${idx}" value="${escapeAttr(r.safetyBufferPct)}" /></td>
                <td style="width:72px;"><input type="number" step="any" min="1" max="120" data-multi-field="targetRecoveryPct" data-idx="${idx}" value="${escapeAttr(r.targetRecoveryPct)}" /></td>
                <td style="min-width:128px;"><input type="text" list="multi-sku-remarks-dl" data-multi-field="defaultRemarks" data-idx="${idx}" value="${escapeAttr(r.defaultRemarks)}" /></td>
                <td style="width:42px;">
                  <button type="button" class="btn btn-danger btn-sm" data-multi-del="${idx}" ${draftRows.length <= 1 ? "disabled" : ""} title="Remove row">×</button>
                </td>
              </tr>
            `
          )
          .join("");

        tbody.querySelectorAll("[data-multi-field]").forEach((el) => {
          const handler = () => {
            const idx = Number(el.dataset.idx);
            const field = el.dataset.multiField;
            if (!draftRows[idx]) return;
            draftRows[idx][field] = el.value;
            computeSummary();
          };
          el.oninput = handler;
          el.onchange = handler;
        });

        tbody.querySelectorAll("[data-multi-del]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.multiDel);
            if (draftRows.length > 1) {
              draftRows.splice(idx, 1);
              renderRows();
            }
          };
        });

        computeSummary();
      };

      renderRows();

      dupModeEl.onchange = () => {
        duplicateMode = dupModeEl.value;
        computeSummary();
      };

      root.querySelector("#multi-sku-apply-defaults-btn").onclick = () => {
        const sec = defSecEl.value;
        const bagWt = Math.max(0.1, Number(defBagEl.value || 25) || 25);
        draftRows.forEach((r) => {
          r.section = sec;
          r.standardBagWeightKg = bagWt;
        });
        renderRows();
      };

      root.querySelector("#multi-sku-add-row-btn").onclick = () => {
        const bagWt = Math.max(0.1, Number(defBagEl.value || 25) || 25);
        draftRows.push(makeBlankRow({ section: defSecEl.value, standardBagWeightKg: bagWt }));
        renderRows();
      };

      root.querySelector("#multi-sku-add-5-btn").onclick = () => {
        const bagWt = Math.max(0.1, Number(defBagEl.value || 25) || 25);
        for (let k = 0; k < 5; k += 1) {
          draftRows.push(makeBlankRow({ section: defSecEl.value, standardBagWeightKg: bagWt }));
        }
        renderRows();
      };

      const pasteBox = root.querySelector("#multi-sku-paste-box");
      const pasteArea = root.querySelector("#multi-sku-paste-textarea");
      const applyClipTextToGrid = (rawClip) => {
        const parsed = parseBulkSkuCsv(rawClip, {
          plantSections: plantOptions,
          defaultSection: defSecEl.value,
          defaultBagWeightKg: Math.max(0.1, Number(defBagEl.value || 25) || 25),
          existingSkus: state.skus || []
        });
        if (!parsed.rows.length) {
          actions.showToast?.("No valid SKU rows found in pasted clip.");
          return false;
        }
        // Drop trailing untouched blank rows before appending pasted rows
        while (
          draftRows.length > 0 &&
          !String(draftRows[draftRows.length - 1].productName || "").trim()
        ) {
          draftRows.pop();
        }
        parsed.rows.forEach((r) => {
          draftRows.push({
            productName: r.productName,
            section: r.section,
            standardBagWeightKg: r.standardBagWeightKg,
            openingStockKg: r.openingStockKg,
            safetyBufferPct: r.safetyBufferPct,
            targetRecoveryPct: r.targetRecoveryPct,
            defaultRemarks: r.defaultRemarks
          });
        });
        renderRows();
        pasteBox.classList.add("hidden");
        pasteArea.value = "";
        actions.showToast?.(`Loaded ${parsed.rows.length} SKU row(s) into grid.`);
        return true;
      };

      root.querySelector("#multi-sku-paste-clip-btn").onclick = async () => {
        if (navigator.clipboard?.readText) {
          try {
            const clip = await navigator.clipboard.readText();
            if (clip && clip.trim()) {
              pasteArea.value = clip;
              if (applyClipTextToGrid(clip)) return;
            }
          } catch (_) {
            // Fall back to inline paste textarea
          }
        }
        pasteBox.classList.toggle("hidden");
        if (!pasteBox.classList.contains("hidden")) pasteArea.focus();
      };

      root.querySelector("#multi-sku-paste-apply-btn").onclick = () => {
        applyClipTextToGrid(pasteArea.value);
      };

      root.querySelector("#multi-sku-paste-close-btn").onclick = () => {
        pasteBox.classList.add("hidden");
      };

      root.querySelector("#multi-sku-template-btn").onclick = () => {
        openSkuTemplateModal(state, actions);
      };

      root.querySelector("#multi-sku-switch-csv-btn").onclick = () => {
        openImportSkuCsvModal(state, actions, "xls");
      };

      root.querySelector("#multi-sku-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        const ready = computeSummary();
        if (!ready.length) return;
        await actions.saveBulkSkus(ready, { duplicateMode, sourceLabel: "Bulk Added SKUs" });
      };
    }
  );
}

let cachedSheetJsModule = null;
async function loadSheetJsModule() {
  if (cachedSheetJsModule) return cachedSheetJsModule;
  const cdnUrls = [
    "https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs",
    "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm"
  ];
  for (const url of cdnUrls) {
    try {
      const mod = await import(url);
      if (mod?.read && mod?.utils?.sheet_to_csv) {
        cachedSheetJsModule = mod;
        return mod;
      }
    } catch (_) {
      // Try next CDN fallback
    }
  }
  return null;
}

async function readSpreadsheetFileAsText(file) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const isOle2BinaryXls =
    bytes.length >= 4 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0;
  const isZipXlsx =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07);

  if (isOle2BinaryXls || isZipXlsx) {
    const XLSX = await loadSheetJsModule();
    if (!XLSX) {
      throw new Error(
        "Binary .xls/.xlsx parser could not load offline. Please copy cells in Excel and paste them into the text box below, or save as CSV / XML Spreadsheet."
      );
    }
    const workbook = XLSX.read(buf, { type: "array" });
    const firstSheetName = workbook.SheetNames?.[0];
    if (!firstSheetName) {
      throw new Error("The selected Excel workbook has no worksheets.");
    }
    return XLSX.utils.sheet_to_csv(workbook.Sheets[firstSheetName]);
  }

  // Handle UTF-16 LE / BE text exports from older Excel versions
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export function openSkuTemplateModal(state, actions) {
  const fullClip = buildSkuImportTemplateTsv();
  const headersOnlyClip = buildSkuImportTemplateHeadersTsv();
  const liveSummaries = computeSkuSummaries(state);
  const liveClip = buildSkuInventoryTsv(liveSummaries);

  openModal(
    "SKU Template & Copy-Paste Clips",
    `
      <div class="form-grid">
        <div class="sku-csv-dropzone">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Download Template File</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Download an Excel-ready <code>.xls</code> or <code>.csv</code> template, edit your feed SKUs, then upload via <strong>Import XLS</strong> or <strong>Import CSV</strong>.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="tpl-dl-xls-btn" class="btn btn-primary btn-sm">Download XLS Template</button>
            <button type="button" id="tpl-dl-csv-btn" class="btn btn-sm">Download CSV Template</button>
          </div>
        </div>

        <div class="sku-csv-dropzone" style="background:#f8fafc; border-color:var(--border);">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Easy Copy &amp; Paste Clips (Excel / Google Sheets / Grid)</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              One click copies tab-separated columns ready to paste into Excel, Google Sheets, <strong>Import XLS / CSV</strong>, or <strong>+ Add Multiple SKUs</strong>.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="tpl-copy-full-btn" class="btn btn-sm">Copy Template Clip (Headers + 3 Rows)</button>
            <button type="button" id="tpl-copy-headers-btn" class="btn btn-sm">Copy Headers Only</button>
            <button type="button" id="tpl-copy-live-btn" class="btn btn-sm" ${liveSummaries.length ? "" : "disabled"}>Copy Live Stock (${liveSummaries.length} SKUs)</button>
          </div>
          <div class="form-field" style="margin-top:4px;">
            <label for="tpl-clip-preview">Tab-Separated Clip Preview</label>
            <textarea id="tpl-clip-preview" rows="5" readonly style="font-family:monospace; font-size:12px; background:#ffffff;">${escapeAttr(fullClip)}</textarea>
          </div>
          <div style="font-size:11px; color:var(--muted);">
            Workspace Plants: ${resolveWorkspacePlants(state).map((p) => `<code>${escapeAttr(p)}</code>`).join(", ")}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div class="bom-toolbar-actions">
            <button type="button" id="tpl-goto-import-xls-btn" class="btn btn-sm">Open Import XLS</button>
            <button type="button" id="tpl-goto-import-csv-btn" class="btn btn-sm">Open Import CSV</button>
            <button type="button" id="tpl-goto-multi-btn" class="btn btn-sm">Open Multiple SKUs Grid</button>
          </div>
          <button type="button" id="tpl-close-btn" class="btn btn-sm">Close</button>
        </div>
      </div>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const previewEl = root.querySelector("#tpl-clip-preview");

      root.querySelector("#tpl-dl-xls-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_sku_import_template_${todayIsoDate()}.xls`,
          buildSkuImportTemplateXls(),
          "application/vnd.ms-excel"
        );
      };
      root.querySelector("#tpl-dl-csv-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_sku_import_template_${todayIsoDate()}.csv`,
          buildSkuImportCsvTemplate(),
          "text/csv;charset=utf-8;"
        );
      };
      root.querySelector("#tpl-copy-full-btn").onclick = () => {
        previewEl.value = fullClip;
        actions.copyTextToClipboard?.(fullClip, "Copied SKU template rows to clipboard.");
      };
      root.querySelector("#tpl-copy-headers-btn").onclick = () => {
        previewEl.value = headersOnlyClip;
        actions.copyTextToClipboard?.(headersOnlyClip, "Copied SKU template headers to clipboard.");
      };
      root.querySelector("#tpl-copy-live-btn").onclick = () => {
        previewEl.value = liveClip;
        actions.copyTextToClipboard?.(liveClip, `Copied ${liveSummaries.length} live SKUs to clipboard.`);
      };

      root.querySelector("#tpl-goto-import-xls-btn").onclick = () => openImportSkuCsvModal(state, actions, "xls");
      root.querySelector("#tpl-goto-import-csv-btn").onclick = () => openImportSkuCsvModal(state, actions, "csv");
      root.querySelector("#tpl-goto-multi-btn").onclick = () => openMultiSkuModal(state, actions);
      root.querySelector("#tpl-close-btn").onclick = closeModal;
    }
  );
}

export function openImportSkuCsvModal(state, actions, initialMode = "csv") {
  const plantOptions = getPlantOptions(state);
  const defaultSection = defaultPlantForState(state);
  const isXlsMode = initialMode === "xls";
  const modalTitle = isXlsMode
    ? "Import Finished Goods SKUs from XLS / Excel"
    : "Import Finished Goods SKUs from CSV";

  openModal(
    modalTitle,
    `
      <form id="import-sku-csv-form" class="form-grid">
        <div class="sku-csv-dropzone">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Upload XLS / XLSX / CSV File or Paste Excel / Sheets Clip</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Supported columns: <code>Product Name, Section, Bag Weight (kg), Opening Stock (kg), Safety Buffer (%), Target Recovery (%), Default Remarks</code><br/>
              Works with <code>.xls</code>, <code>.xlsx</code>, <code>.csv</code>, <code>.tsv</code>, exported inventory files, or copy-pasted Excel/Google Sheets clips.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <label class="btn btn-primary btn-sm" style="cursor:pointer;">
              ${isXlsMode ? "Choose XLS / Excel File" : "Choose CSV / XLS File"}
              <input id="sku-csv-file-input" type="file" accept=".xls,.xlsx,.csv,.tsv,.txt,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/tab-separated-values" style="display:none;" />
            </label>
            <button type="button" id="sku-xls-download-tpl-btn" class="btn btn-sm">Download XLS Template</button>
            <button type="button" id="sku-csv-download-tpl-btn" class="btn btn-sm">Download CSV Template</button>
            <button type="button" id="sku-csv-copy-clip-btn" class="btn btn-sm">Copy Template Clip</button>
            <button type="button" id="sku-csv-paste-clip-btn" class="btn btn-sm">Paste Clipboard</button>
          </div>
          <div id="sku-csv-file-badge" style="font-size:12px; color:var(--emerald-dark); font-weight:600;"></div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label for="sku-csv-default-section">Default Plant Section (when omitted)</label>
            <select id="sku-csv-default-section">
              ${plantOptions.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === defaultSection ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label for="sku-csv-dup-mode">If SKU Already Exists</label>
            <select id="sku-csv-dup-mode">
              <option value="skip" selected>Skip Existing SKUs (Recommended)</option>
              <option value="update">Update Existing SKUs</option>
            </select>
          </div>
        </div>

        <div class="form-field">
          <label for="sku-csv-textarea">Spreadsheet / CSV / Paste Clip Content</label>
          <textarea id="sku-csv-textarea" rows="6" placeholder="Paste rows from Excel, Google Sheets, or CSV here...&#10;Product Name&#9;Section&#9;Bag Weight (kg)&#9;Opening Stock (kg)&#9;Safety Buffer (%)&#9;Target Recovery (%)&#9;Default Remarks&#10;10K HOG STARTER PELLET&#9;SAN ROQUE&#9;25&#9;1500&#9;15&#9;99.5&#9;PELLETING" style="font-family:monospace; font-size:12px;"></textarea>
        </div>

        <div id="sku-csv-summary" class="bom-summary-indicator" style="margin-top:0;"></div>
        <div id="sku-csv-errors" class="banner banner-warn hidden" style="display:grid; gap:4px; margin:0; padding:10px 12px; font-size:12px;"></div>
        <div id="sku-csv-preview" class="sku-csv-preview-box hidden"></div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <button type="button" id="sku-csv-switch-multi-btn" class="btn btn-sm">Switch to Manual Multi-SKU Grid</button>
          <div class="action-cell">
            <button type="button" id="sku-csv-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="submit" id="sku-csv-submit-btn" class="btn btn-primary" disabled>Import SKUs (0)</button>
          </div>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#import-sku-csv-form");
      const fileInput = root.querySelector("#sku-csv-file-input");
      const fileBadge = root.querySelector("#sku-csv-file-badge");
      const defSecEl = root.querySelector("#sku-csv-default-section");
      const dupModeEl = root.querySelector("#sku-csv-dup-mode");
      const textarea = root.querySelector("#sku-csv-textarea");
      const summaryEl = root.querySelector("#sku-csv-summary");
      const errorsEl = root.querySelector("#sku-csv-errors");
      const previewEl = root.querySelector("#sku-csv-preview");
      const submitBtn = root.querySelector("#sku-csv-submit-btn");

      let currentActionable = [];

      const refreshPreview = () => {
        const dupMode = dupModeEl.value;
        const parsed = parseBulkSkuCsv(textarea.value, {
          plantSections: plantOptions,
          defaultSection: defSecEl.value,
          existingSkus: state.skus || []
        });

        const newRows = parsed.rows.filter((r) => !r.existingMatch);
        const existingRows = parsed.rows.filter((r) => Boolean(r.existingMatch));
        currentActionable = dupMode === "update" ? parsed.rows : newRows;

        const totalOpeningKg = currentActionable.reduce((s, r) => s + Number(r.openingStockKg || 0), 0);
        summaryEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Ready to Import</span>
              <strong>${currentActionable.length} SKU${currentActionable.length === 1 ? "" : "s"}</strong>
              <span class="bom-ind-sub">New ${newRows.length}${dupMode === "update" ? ` • Update ${existingRows.length}` : ` • Skipped ${existingRows.length}`}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Opening Stock Total</span>
              <strong>${escapeAttr(formatKg(totalOpeningKg))} kg</strong>
              <span class="bom-ind-sub">${parsed.rows.length} valid row(s) parsed</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Parse Issues</span>
              <strong>${parsed.errors.length}</strong>
              <span class="bom-ind-sub">${parsed.errors.length ? "Check warnings below" : "All rows valid"}</span>
            </div>
          </div>
        `;

        if (parsed.errors.length) {
          errorsEl.classList.remove("hidden");
          errorsEl.style.display = "grid";
          errorsEl.innerHTML = `
            <strong>Skipped / Warnings (${parsed.errors.length})</strong>
            <div style="max-height:90px; overflow-y:auto;">
              ${parsed.errors.slice(0, 15).map((e) => `<div>• ${escapeAttr(e)}</div>`).join("")}
              ${parsed.errors.length > 15 ? `<div>…and ${parsed.errors.length - 15} more.</div>` : ""}
            </div>
          `;
        } else {
          errorsEl.classList.add("hidden");
          errorsEl.style.display = "none";
          errorsEl.innerHTML = "";
        }

        if (parsed.rows.length) {
          previewEl.classList.remove("hidden");
          previewEl.innerHTML = `
            <div class="table-wrap" style="max-height:220px; overflow-y:auto;">
              <table>
                <thead>
                  <tr><th>#</th><th>Product</th><th>Section</th><th>Bag Wt</th><th>Opening kg</th><th>Buf %</th><th>Rec %</th><th>Action</th></tr>
                </thead>
                <tbody>
                  ${parsed.rows
                    .slice(0, 100)
                    .map((r) => {
                      const actionBadge = !r.existingMatch
                        ? `<span class="pill pill-healthy">New</span>`
                        : dupMode === "update"
                        ? `<span class="pill pill-warn">Update</span>`
                        : `<span class="pill pill-neutral">Skip</span>`;
                      return `
                        <tr>
                          <td>${r.lineNumber}</td>
                          <td><strong>${escapeAttr(r.productName)}</strong><div style="font-size:11px; color:var(--muted);">${escapeAttr(r.defaultRemarks)}</div></td>
                          <td>${escapeAttr(r.section)}</td>
                          <td>${r.standardBagWeightKg} kg</td>
                          <td>${escapeAttr(formatKg(r.openingStockKg))}</td>
                          <td>${r.safetyBufferPct}%</td>
                          <td>${r.targetRecoveryPct}%</td>
                          <td>${actionBadge}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
            ${parsed.rows.length > 100 ? `<div style="font-size:11px; color:var(--muted); padding-top:4px;">Showing first 100 of ${parsed.rows.length} rows.</div>` : ""}
          `;
        } else {
          previewEl.classList.add("hidden");
          previewEl.innerHTML = "";
        }

        submitBtn.textContent = `Import SKUs (${currentActionable.length})`;
        submitBtn.disabled = currentActionable.length === 0;
      };

      fileInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        fileBadge.textContent = `Reading ${file.name}...`;
        try {
          const text = await readSpreadsheetFileAsText(file);
          textarea.value = text;
          fileBadge.textContent = `Loaded file: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
          refreshPreview();
        } catch (err) {
          fileBadge.textContent = "";
          actions.showToast?.(err?.message || "Failed to read spreadsheet file.");
        }
      };

      root.querySelector("#sku-xls-download-tpl-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_sku_import_template_${todayIsoDate()}.xls`,
          buildSkuImportTemplateXls(),
          "application/vnd.ms-excel"
        );
      };

      root.querySelector("#sku-csv-download-tpl-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_sku_import_template_${todayIsoDate()}.csv`,
          buildSkuImportCsvTemplate(),
          "text/csv;charset=utf-8;"
        );
      };

      root.querySelector("#sku-csv-copy-clip-btn").onclick = () => {
        actions.copyTextToClipboard?.(
          buildSkuImportTemplateTsv(),
          "Copied SKU template clip to clipboard."
        );
      };

      root.querySelector("#sku-csv-paste-clip-btn").onclick = async () => {
        if (!navigator.clipboard?.readText) {
          textarea.focus();
          actions.showToast?.("Press Ctrl+V (or Cmd+V) inside the box to paste your clip.");
          return;
        }
        try {
          const clip = await navigator.clipboard.readText();
          if (!clip || !clip.trim()) {
            actions.showToast?.("Clipboard is empty.");
            return;
          }
          textarea.value = clip;
          fileBadge.textContent = "Loaded from clipboard";
          refreshPreview();
        } catch (_) {
          textarea.focus();
          actions.showToast?.("Click inside the box and press Ctrl+V / Cmd+V to paste.");
        }
      };

      textarea.oninput = refreshPreview;
      defSecEl.onchange = refreshPreview;
      dupModeEl.onchange = refreshPreview;
      root.querySelector("#sku-csv-switch-multi-btn").onclick = () => openMultiSkuModal(state, actions);
      root.querySelector("#sku-csv-cancel-btn").onclick = closeModal;

      refreshPreview();

      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!currentActionable.length) return;
        await actions.saveBulkSkus(currentActionable, {
          duplicateMode: dupModeEl.value,
          sourceLabel: isXlsMode ? "Imported SKUs from XLS" : "Imported SKUs from CSV"
        });
      };
    }
  );
}

export function openOrderModal(state, existingOrder, actions) {
  const isEdit = Boolean(existingOrder);
  const o = existingOrder || {
    orderCode: `ORD-${Date.now().toString().slice(-5)}`,
    customer: "",
    productName: state.skus[0]?.productName || "",
    orderedBags: 40,
    bagWeightKg: state.skus[0]?.standardBagWeightKg || 25,
    orderDate: todayIsoDate(),
    dueDate: todayIsoDate(),
    priority: false,
    rushOrder: false
  };

  if (isEdit) {
    openModal(
      `Edit Order • ${o.orderCode}`,
      `
        <form id="order-form" class="form-grid">
          <div class="form-row-2">
            <div class="form-field">
              <label>Order Code</label>
              <input name="orderCode" value="${escapeAttr(o.orderCode)}" disabled />
            </div>
            <div class="form-field">
              <label>Customer</label>
              <input name="customer" value="${escapeAttr(o.customer)}" list="order-customer-dl" placeholder="e.g., Bulacan Farm Supply" required />
              ${customerDatalist(state, "order-customer-dl")}
            </div>
          </div>
          <div class="form-field">
            <label>Feed Product (SKU)</label>
            ${renderSkuSearchField({ idPrefix: "order", skus: state.skus, selectedProduct: o.productName, disabled: true })}
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Ordered Bags</label>
              <input name="orderedBags" type="number" min="1" value="${escapeAttr(o.orderedBags)}" required />
            </div>
            <div class="form-field">
              <label>Bag Weight (kg)</label>
              <input name="bagWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(o.bagWeightKg)}" required />
            </div>
          </div>
          <div id="edit-order-total-bar" class="order-multi-total-bar"></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Order Date</label>
              <input name="orderDate" type="date" value="${escapeAttr(o.orderDate)}" disabled />
            </div>
            <div class="form-field">
              <label>Due Date</label>
              <input name="dueDate" type="date" value="${escapeAttr(o.dueDate)}" required />
            </div>
          </div>
          <div style="display:flex; gap:14px; font-size:13px;">
            <label><input type="checkbox" name="priority" ${o.priority ? "checked" : ""} /> Priority</label>
            <label><input type="checkbox" name="rushOrder" ${o.rushOrder ? "checked" : ""} /> Rush Order</label>
          </div>
          <button type="submit" class="btn btn-primary">Save Order Changes</button>
        </form>
      `,
      (root) => {
        const form = root.querySelector("#order-form");
        const totalBar = root.querySelector("#edit-order-total-bar");
        const updateEditOrderTotal = () => {
          const bags = Math.max(0, Math.round(Number(form.orderedBags.value || 0)));
          const bagWt = Math.max(0.1, Number(form.bagWeightKg.value || 25));
          const totalKg = bags * bagWt;
          if (totalBar) {
            totalBar.textContent = `Order Total: ${formatBags(bags)} total bags (${formatBags(bagWt)} kg/bag) • ${formatKg(totalKg)} kg`;
          }
        };
        form.orderedBags.oninput = updateEditOrderTotal;
        form.bagWeightKg.oninput = updateEditOrderTotal;
        updateEditOrderTotal();
        form.onsubmit = async (e) => {
          e.preventDefault();
          await actions.saveOrder(existingOrder, {
            orderCode: form.orderCode.value,
            customer: form.customer.value,
            productName: form.productName.value,
            orderedBags: form.orderedBags.value,
            bagWeightKg: form.bagWeightKg.value,
            orderDate: form.orderDate.value,
            dueDate: form.dueDate.value,
            priority: form.priority.checked,
            rushOrder: form.rushOrder.checked
          });
        };
      }
    );
    return;
  }

  const summaries = computeSkuSummaries({
    skus: state.skus,
    orders: state.orders,
    batches: state.batches,
    dispatches: state.dispatches,
    reprocessItems: state.reprocessItems
  });
  const availByProduct = new Map(
    summaries.map((s) => [String(s.sku?.productName || "").toLowerCase(), Number(s.availableStockKg || 0)])
  );
  const sortedSkus = [...state.skus].sort((a, b) =>
    String(a.productName || "").localeCompare(String(b.productName || ""))
  );
  const selectedItems = o.productName
    ? [
        {
          productName: o.productName,
          section: state.skus.find((s) => s.productName === o.productName)?.section || "",
          orderedBags: Number(o.orderedBags || 40),
          bagWeightKg: Number(o.bagWeightKg || state.skus.find((s) => s.productName === o.productName)?.standardBagWeightKg || 25)
        }
      ]
    : [];

  openModal(
    "New Customer Order",
    `
      <form id="order-form" class="form-grid">
        <div class="form-row-2">
          <div class="form-field">
            <label>Order Code</label>
            <input name="orderCode" value="${escapeAttr(o.orderCode)}" maxlength="40" required />
          </div>
          <div class="form-field">
            <label>Customer</label>
            <input name="customer" value="${escapeAttr(o.customer)}" list="order-customer-dl" placeholder="e.g., Bulacan Farm Supply" required />
            ${customerDatalist(state, "order-customer-dl")}
          </div>
        </div>

        <div class="form-field">
          <div class="order-sku-header">
            <label>Feed Product (SKU) — Select 1 or Multiple</label>
            <span id="order-multi-count-badge" class="sku-match-count">${selectedItems.length} selected</span>
          </div>
          <div class="order-multi-picker-box">
            <div class="order-multi-toolbar">
              <input type="search" id="order-sku-filter-input" placeholder="Search feed product or plant..." autocomplete="off" />
              <select id="order-sku-plant-filter" aria-label="Filter SKUs by plant">
                <option value="ALL">All Plants</option>
                ${resolveWorkspacePlants(state).map((sec) => `<option value="${escapeAttr(sec)}">${escapeAttr(sec)}</option>`).join("")}
              </select>
              <button type="button" id="order-sku-select-visible-btn" class="btn btn-sm">Select Visible</button>
              <button type="button" id="order-sku-clear-btn" class="btn btn-sm">Clear</button>
            </div>
            <div id="order-sku-checklist" class="bom-picker-list order-sku-checklist"></div>
          </div>
        </div>

        <div class="form-field">
          <div class="order-sku-header">
            <label>Selected Products in This Order</label>
            <span id="order-multi-code-preview" class="sku-res-meta"></span>
          </div>
          <div id="order-selected-items-wrap" class="orders-bulk-table-wrap order-selected-items-wrap"></div>
          <div id="order-multi-total-bar" class="order-multi-total-bar"></div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label>Order Date</label>
            <input name="orderDate" type="date" value="${escapeAttr(o.orderDate)}" required />
          </div>
          <div class="form-field">
            <label>Due Date</label>
            <input name="dueDate" type="date" value="${escapeAttr(o.dueDate)}" required />
          </div>
        </div>
        <div style="display:flex; gap:14px; font-size:13px;">
          <label><input type="checkbox" name="priority" ${o.priority ? "checked" : ""} /> Priority</label>
          <label><input type="checkbox" name="rushOrder" ${o.rushOrder ? "checked" : ""} /> Rush Order</label>
        </div>
        <button type="submit" id="order-submit-btn" class="btn btn-primary">Save Order</button>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-messenger");
      const form = root.querySelector("#order-form");
      const filterInput = root.querySelector("#order-sku-filter-input");
      const plantFilterEl = root.querySelector("#order-sku-plant-filter");
      const selectVisibleBtn = root.querySelector("#order-sku-select-visible-btn");
      const clearBtn = root.querySelector("#order-sku-clear-btn");
      const checklistEl = root.querySelector("#order-sku-checklist");
      const selectedWrap = root.querySelector("#order-selected-items-wrap");
      const countBadge = root.querySelector("#order-multi-count-badge");
      const codePreviewEl = root.querySelector("#order-multi-code-preview");
      const totalBarEl = root.querySelector("#order-multi-total-bar");
      const submitBtn = root.querySelector("#order-submit-btn");

      const getFilteredSkus = () => {
        const q = String(filterInput?.value || "").trim().toLowerCase();
        const plant = plantFilterEl?.value || "ALL";
        return sortedSkus.filter((sku) => {
          const matchesPlant = plant === "ALL" || sku.section === plant;
          const matchesQuery =
            !q ||
            String(sku.productName || "").toLowerCase().includes(q) ||
            String(sku.section || "").toLowerCase().includes(q);
          return matchesPlant && matchesQuery;
        });
      };

      const isSelected = (productName) =>
        selectedItems.some((item) => item.productName === productName);

      const toggleProduct = (sku, forceState = null) => {
        const idx = selectedItems.findIndex((item) => item.productName === sku.productName);
        const shouldAdd = forceState === null ? idx < 0 : Boolean(forceState);
        if (shouldAdd && idx < 0) {
          selectedItems.push({
            productName: sku.productName,
            section: sku.section || "",
            orderedBags: 40,
            bagWeightKg: Number(sku.standardBagWeightKg || 25)
          });
        } else if (!shouldAdd && idx >= 0) {
          selectedItems.splice(idx, 1);
        }
      };

      const updateTotalsBanner = () => {
        const count = selectedItems.length;
        const totalBags = selectedItems.reduce(
          (acc, item) => acc + Math.max(0, Math.round(Number(item.orderedBags || 0))),
          0
        );
        const totalKg = selectedItems.reduce((acc, item) => {
          const b = Math.max(0, Math.round(Number(item.orderedBags || 0)));
          const w = Math.max(0, Number(item.bagWeightKg || 0));
          return acc + b * w;
        }, 0);

        if (countBadge) countBadge.textContent = `${count} selected`;

        const baseCode = String(form.orderCode.value || "ORD").trim().slice(0, 40) || "ORD";
        if (codePreviewEl) {
          if (count <= 1) {
            codePreviewEl.textContent = count === 1 ? `Code: ${baseCode}` : "";
          } else {
            const firstSuffix = "-1";
            const lastSuffix = `-${count}`;
            const p1 = `${baseCode.slice(0, Math.max(1, 40 - firstSuffix.length))}${firstSuffix}`;
            const pN = `${baseCode.slice(0, Math.max(1, 40 - lastSuffix.length))}${lastSuffix}`;
            codePreviewEl.textContent = `Codes: ${p1} … ${pN}`;
          }
        }

        if (totalBarEl) {
          if (count === 0) {
            totalBarEl.textContent = "Select at least 1 feed product above.";
          } else {
            totalBarEl.textContent = `${count} feed product${count === 1 ? "" : "s"} • ${totalBags.toLocaleString()} total bags • ${formatKg(totalKg)} kg`;
          }
        }

        if (submitBtn) {
          submitBtn.disabled = count === 0;
          submitBtn.textContent =
            count === 0
              ? "Select at least 1 product"
              : count === 1
              ? "Save Order"
              : `Save ${count} Orders`;
        }
      };

      const renderChecklist = () => {
        const filtered = getFilteredSkus();
        if (!filtered.length) {
          checklistEl.innerHTML = `<div class="sku-search-empty">No matching feed products found.</div>`;
          return;
        }
        checklistEl.innerHTML = filtered
          .map((sku) => {
            const checked = isSelected(sku.productName);
            const availKg = availByProduct.get(String(sku.productName || "").toLowerCase()) || 0;
            return `
              <label class="bom-picker-item order-sku-check-row ${checked ? "is-checked" : ""}">
                <span class="order-sku-check-main">
                  <input type="checkbox" class="order-select-chk" data-sku-toggle="${escapeAttr(sku.productName)}" ${checked ? "checked" : ""} />
                  <span>
                    <strong class="sku-res-name">${escapeAttr(sku.productName)}</strong>
                    <span class="sku-res-meta">${escapeAttr(sku.section || "No Plant")} • ${Number(sku.standardBagWeightKg || 25)} kg/bag • Avail ${formatKg(availKg)} kg</span>
                  </span>
                </span>
              </label>
            `;
          })
          .join("");

        checklistEl.querySelectorAll("[data-sku-toggle]").forEach((chk) => {
          chk.onchange = () => {
            const name = chk.dataset.skuToggle;
            const sku = sortedSkus.find((s) => s.productName === name);
            if (!sku) return;
            toggleProduct(sku, chk.checked);
            renderChecklist();
            renderSelectedItems();
            updateTotalsBanner();
          };
        });
      };

      const renderSelectedItems = () => {
        if (!selectedItems.length) {
          selectedWrap.innerHTML = `<div class="sku-search-empty" style="padding:10px 12px;">No feed products selected yet. Check one or more products above.</div>`;
          updateTotalsBanner();
          return;
        }
        selectedWrap.innerHTML = `
          <table class="orders-bulk-table">
            <thead>
              <tr>
                <th>Feed Product (SKU)</th>
                <th style="width:96px;">Bags *</th>
                <th style="width:98px;">Bag Wt (kg) *</th>
                <th style="width:92px;">Total (kg)</th>
                <th style="width:42px;"></th>
              </tr>
            </thead>
            <tbody>
              ${selectedItems
                .map((item, idx) => {
                  const rowKg = Math.max(0, Math.round(Number(item.orderedBags || 0))) * Math.max(0, Number(item.bagWeightKg || 0));
                  return `
                    <tr data-order-item-idx="${idx}">
                      <td>
                        <strong>${escapeAttr(item.productName)}</strong>
                        <div class="orders-bulk-sub">${escapeAttr(item.section || "")}</div>
                      </td>
                      <td>
                        <input type="number" min="1" step="1" data-item-bags="${idx}" value="${escapeAttr(item.orderedBags)}" required />
                      </td>
                      <td>
                        <input type="number" min="0.1" step="any" data-item-bagwt="${idx}" value="${escapeAttr(item.bagWeightKg)}" required />
                      </td>
                      <td data-item-totalkg="${idx}"><strong>${formatKg(rowKg)}</strong></td>
                      <td style="text-align:center;">
                        <button type="button" class="btn btn-danger btn-sm" data-item-remove="${idx}" title="Remove ${escapeAttr(item.productName)}" aria-label="Remove ${escapeAttr(item.productName)}">×</button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        `;

        selectedWrap.querySelectorAll("[data-item-bags]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.itemBags);
            const item = selectedItems[idx];
            if (!item) return;
            item.orderedBags = Number(inp.value || 0);
            const cell = selectedWrap.querySelector(`[data-item-totalkg="${idx}"]`);
            if (cell) {
              const kg = Math.max(0, Math.round(item.orderedBags || 0)) * Math.max(0, Number(item.bagWeightKg || 0));
              cell.innerHTML = `<strong>${formatKg(kg)}</strong>`;
            }
            updateTotalsBanner();
          };
        });

        selectedWrap.querySelectorAll("[data-item-bagwt]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.itemBagwt);
            const item = selectedItems[idx];
            if (!item) return;
            item.bagWeightKg = Number(inp.value || 0);
            const cell = selectedWrap.querySelector(`[data-item-totalkg="${idx}"]`);
            if (cell) {
              const kg = Math.max(0, Math.round(item.orderedBags || 0)) * Math.max(0, Number(item.bagWeightKg || 0));
              cell.innerHTML = `<strong>${formatKg(kg)}</strong>`;
            }
            updateTotalsBanner();
          };
        });

        selectedWrap.querySelectorAll("[data-item-remove]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.itemRemove);
            if (idx >= 0 && idx < selectedItems.length) {
              selectedItems.splice(idx, 1);
              renderChecklist();
              renderSelectedItems();
              updateTotalsBanner();
            }
          };
        });

        updateTotalsBanner();
      };

      filterInput.oninput = renderChecklist;
      plantFilterEl.onchange = renderChecklist;
      form.orderCode.oninput = updateTotalsBanner;

      selectVisibleBtn.onclick = () => {
        getFilteredSkus().forEach((sku) => toggleProduct(sku, true));
        renderChecklist();
        renderSelectedItems();
        updateTotalsBanner();
      };

      clearBtn.onclick = () => {
        selectedItems.length = 0;
        renderChecklist();
        renderSelectedItems();
        updateTotalsBanner();
      };

      form.customer.onchange = () => {
        const custLower = String(form.customer.value || "").trim().toLowerCase();
        const matchedCustomer = state.customers.find(
          (c) => String(c.name || "").trim().toLowerCase() === custLower
        );
        if (matchedCustomer && matchedCustomer.priority) {
          form.priority.checked = true;
        }
      };

      renderChecklist();
      renderSelectedItems();

      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!selectedItems.length) {
          actions?.showToast?.("Select at least one feed product (SKU).");
          return;
        }
        const invalidItem = selectedItems.find(
          (item) => Math.round(Number(item.orderedBags || 0)) < 1 || Number(item.bagWeightKg || 0) < 0.1
        );
        if (invalidItem) {
          actions?.showToast?.(`Enter valid bags and bag weight for ${invalidItem.productName}.`);
          return;
        }
        await actions.saveOrder(null, {
          orderCode: form.orderCode.value,
          customer: form.customer.value,
          orderDate: form.orderDate.value,
          dueDate: form.dueDate.value,
          priority: form.priority.checked,
          rushOrder: form.rushOrder.checked,
          items: selectedItems.map((item) => ({
            productName: item.productName,
            orderedBags: Math.round(Number(item.orderedBags || 1)),
            bagWeightKg: Number(item.bagWeightKg || 25)
          }))
        });
      };
    }
  );
}

export function openDispatchModal(state, { dispatch = null, prefillOrder = null } = {}, actions) {
  const isEdit = Boolean(dispatch);
  const openOrders = state.orders.filter(
    (o) =>
      o.status === "Open" ||
      o.status === "Partially Dispatched" ||
      (dispatch && dispatch.linkedOrderId === o.id)
  );
  const linkedOrder = prefillOrder || (dispatch?.linkedOrderId ? state.orders.find((o) => o.id === dispatch.linkedOrderId) : null);
  const defaultProduct = dispatch?.productName || linkedOrder?.productName || state.skus[0]?.productName || "";
  const defaultBagWt = dispatch?.bagWeightKg || linkedOrder?.bagWeightKg || state.skus.find((s) => s.productName === defaultProduct)?.standardBagWeightKg || 25;
  const defaultBags = dispatch
    ? dispatch.bagsDispatched
    : linkedOrder
    ? Math.max(1, Math.round((Number(linkedOrder.totalWeightKg || 0) - Number(linkedOrder.dispatchedWeightKg || 0)) / defaultBagWt))
    : 20;

  const d = dispatch || {
    date: todayIsoDate(),
    drReference: `DR-${Date.now().toString().slice(-5)}`,
    productName: defaultProduct,
    customer: linkedOrder?.customer || "",
    bagsDispatched: defaultBags,
    bagWeightKg: defaultBagWt,
    linkedOrderId: linkedOrder?.id || "",
    sourcePlant: state.skus.find((s) => s.productName === defaultProduct)?.section || "",
    driverName: "",
    truckNumber: "",
    helperName: "",
    remarks: "",
    isHeld: false,
    heldRemarks: "",
    returnConfirmed: false,
    returnedBags: 1,
    returnedWeightKg: defaultBagWt,
    returnReason: RETURN_REASONS[0]
  };

  openModal(
    isEdit ? `Edit Dispatch • ${d.drReference}` : "Log Delivery Dispatch",
    `
      <form id="dispatch-form" class="form-grid">
        <div class="form-field">
          <label>Link to Customer Order</label>
          <select name="linkedOrderId">
            <option value="">Unlinked / Direct Dispatch</option>
            ${openOrders
              .map((o) => {
                const bagWt = Math.max(0.1, Number(o.bagWeightKg || 25));
                const remKg = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
                const remBags = remKg > 0.01 ? Math.max(1, Math.ceil(remKg / bagWt)) : 0;
                return `<option value="${escapeAttr(o.id)}" ${o.id === d.linkedOrderId ? "selected" : ""}>${escapeAttr(o.orderCode)} • ${escapeAttr(o.customer)} • ${escapeAttr(o.productName)} (${formatBags(remBags)} bags • ${Math.round(remKg).toLocaleString()} kg left)</option>`;
              })
              .join("")}
          </select>
        </div>
        ${
          !isEdit
            ? `<label style="font-size:12px;"><input type="checkbox" name="createRushOrder" ${!d.linkedOrderId ? "" : ""} /> Create linked Fulfilled Rush Order automatically (when unlinked)</label>`
            : ""
        }
        <div class="form-row-2">
          <div class="form-field">
            <label>Dispatch Date</label>
            <input name="date" type="date" value="${escapeAttr(d.date)}" required />
          </div>
          <div class="form-field">
            <label>DR Reference</label>
            <input name="drReference" value="${escapeAttr(d.drReference)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Feed Product (SKU)</label>
            ${renderSkuSearchField({ idPrefix: "dispatch", skus: state.skus, selectedProduct: d.productName })}
          </div>
          <div class="form-field">
            <label>Customer</label>
            <input name="customer" value="${escapeAttr(d.customer)}" list="disp-cust-dl" placeholder="Customer name" required />
            ${customerDatalist(state, "disp-cust-dl")}
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Bags Dispatched</label>
            <input name="bagsDispatched" type="number" min="1" value="${escapeAttr(d.bagsDispatched)}" required />
          </div>
          <div class="form-field">
            <label>Bag Weight (kg)</label>
            <input name="bagWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(d.bagWeightKg)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Source Plant</label>
            <select name="sourcePlant">
              <option value="">Unspecified</option>
              ${getPlantOptions(state, d.sourcePlant).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === d.sourcePlant ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>Driver Name</label>
            <input name="driverName" value="${escapeAttr(d.driverName || "")}" placeholder="Driver" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Truck Plate / No.</label>
            <input name="truckNumber" value="${escapeAttr(d.truckNumber || "")}" placeholder="e.g., ABC-1234" />
          </div>
          <div class="form-field">
            <label>Helper Name</label>
            <input name="helperName" value="${escapeAttr(d.helperName || "")}" placeholder="Optional helper" />
          </div>
        </div>
        <div class="form-field">
          <label>Dispatch Remarks</label>
          <input name="remarks" value="${escapeAttr(d.remarks || "")}" placeholder="Optional delivery notes" />
        </div>

        <div class="sim-bar" style="display:grid; gap:8px;">
          <label style="font-weight:700;"><input type="checkbox" name="isHeld" ${d.isHeld ? "checked" : ""} /> Hold Shipment at Gate / QC</label>
          <div id="held-box" class="${d.isHeld ? "" : "hidden"} form-field">
            <label>Hold Remarks (required if held)</label>
            <input name="heldRemarks" value="${escapeAttr(d.heldRemarks || "")}" placeholder="Reason shipment is held" />
          </div>
          <label style="font-weight:700;"><input type="checkbox" name="returnConfirmed" ${d.returnConfirmed ? "checked" : ""} /> Record Customer Return</label>
          <div id="return-box" class="${d.returnConfirmed ? "form-grid" : "hidden"}">
            <div class="form-row-2">
              <div class="form-field">
                <label>Returned Bags</label>
                <input name="returnedBags" type="number" min="1" value="${escapeAttr(d.returnedBags || 1)}" />
              </div>
              <div class="form-field">
                <label>Returned Weight (kg)</label>
                <input name="returnedWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(d.returnedWeightKg || d.bagWeightKg)}" />
              </div>
            </div>
            <div class="form-field">
              <label>Return Reason</label>
              <select name="returnReason">
                ${RETURN_REASONS.map((r) => `<option value="${escapeAttr(r)}" ${r === d.returnReason ? "selected" : ""}>${escapeAttr(r)}</option>`).join("")}
              </select>
            </div>
            ${
              !isEdit || !d.returnConfirmed
                ? `<label style="font-size:12px;"><input type="checkbox" name="autoQueueReprocess" checked /> Automatically queue return into Reprocess Quarantine</label>`
                : ""
            }
          </div>
        </div>

        <button type="submit" class="btn btn-primary">${isEdit ? "Save Dispatch Changes" : "Record Dispatch"}</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#dispatch-form");
      const heldBox = root.querySelector("#held-box");
      const returnBox = root.querySelector("#return-box");
      form.isHeld.onchange = () => heldBox.classList.toggle("hidden", !form.isHeld.checked);
      form.returnConfirmed.onchange = () => returnBox.classList.toggle("hidden", !form.returnConfirmed.checked);
      form.returnedBags.oninput = () => {
        form.returnedWeightKg.value = Number(form.returnedBags.value || 1) * Number(form.bagWeightKg.value || 25);
      };
      const selectDispatchSku = wireSkuSearchField(root, "dispatch", state.skus, form);
      form.linkedOrderId.onchange = () => {
        const ord = openOrders.find((o) => o.id === form.linkedOrderId.value);
        if (ord) {
          if (typeof selectDispatchSku === "function") {
            selectDispatchSku(ord.productName);
          } else {
            form.productName.value = ord.productName;
          }
          form.customer.value = ord.customer;
          form.bagWeightKg.value = ord.bagWeightKg;
          const remBags = Math.max(1, Math.round((ord.totalWeightKg - ord.dispatchedWeightKg) / (ord.bagWeightKg || 25)));
          form.bagsDispatched.value = remBags;
          const sku = state.skus.find((s) => s.productName === ord.productName);
          if (sku) form.sourcePlant.value = sku.section;
        }
      };
      form.productName.onchange = () => {
        const sku = state.skus.find((s) => s.productName === form.productName.value);
        if (sku) {
          form.bagWeightKg.value = sku.standardBagWeightKg;
          if (!form.sourcePlant.value) form.sourcePlant.value = sku.section;
        }
      };
      form.onsubmit = async (e) => {
        e.preventDefault();
        await actions.saveDispatch(dispatch, {
          date: form.date.value,
          drReference: form.drReference.value,
          productName: form.productName.value,
          customer: form.customer.value,
          bagsDispatched: form.bagsDispatched.value,
          bagWeightKg: form.bagWeightKg.value,
          linkedOrderId: form.linkedOrderId.value,
          createRushOrder: form.createRushOrder ? form.createRushOrder.checked : false,
          sourcePlant: form.sourcePlant.value,
          driverName: form.driverName.value,
          truckNumber: form.truckNumber.value,
          helperName: form.helperName.value,
          remarks: form.remarks.value,
          isHeld: form.isHeld.checked,
          heldRemarks: form.heldRemarks.value,
          returnConfirmed: form.returnConfirmed.checked,
          returnedBags: form.returnedBags.value,
          returnedWeightKg: form.returnedWeightKg.value,
          returnReason: form.returnReason.value,
          autoQueueReprocess: form.autoQueueReprocess ? form.autoQueueReprocess.checked : false
        });
      };
    }
  );
}

export function openScheduleModal(state, { schedule = null, prefillSku = null, prefillOrder = null } = {}, actions) {
  const isEdit = Boolean(schedule);
  const openOrders = state.orders.filter((o) => o.status === "Open" || o.status === "Partially Dispatched");
  const skuObj = prefillSku || (prefillOrder ? state.skus.find((s) => s.productName === prefillOrder.productName) : state.skus[0]);
  const s = schedule || {
    scheduledDate: todayIsoDate(),
    section: defaultPlantForState(state, skuObj?.section),
    productName: prefillOrder?.productName || skuObj?.productName || "",
    targetBags: prefillOrder ? Math.max(1, Math.round((prefillOrder.totalWeightKg - prefillOrder.dispatchedWeightKg) / (prefillOrder.bagWeightKg || 25))) : 80,
    bagWeightKg: prefillOrder?.bagWeightKg || skuObj?.standardBagWeightKg || 25,
    lineRemarks: skuObj?.defaultRemarks || LINE_REMARKS_OPTIONS[0],
    priority: prefillOrder?.rushOrder ? "Urgent" : prefillOrder ? "Order-Driven" : "Order-Driven",
    status: "Scheduled",
    linkedOrderId: prefillOrder?.id || "",
    linkedOrderCode: prefillOrder?.orderCode || ""
  };

  if (isEdit) {
    openModal(
      `Edit Schedule • ${s.productName}`,
      `
        <form id="schedule-form" class="form-grid">
          <div class="form-row-2">
            <div class="form-field">
              <label>Scheduled Date</label>
              <input name="scheduledDate" type="date" value="${escapeAttr(s.scheduledDate)}" required />
            </div>
            <div class="form-field">
              <label>Plant Section</label>
              <select name="section" disabled>
                ${getPlantOptions(state, s.section).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === s.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>Feed Product (SKU)</label>
            ${renderSkuSearchField({ idPrefix: "schedule", skus: state.skus, selectedProduct: s.productName, disabled: true })}
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Target Bags</label>
              <input name="targetBags" type="number" min="1" value="${escapeAttr(s.targetBags)}" required />
            </div>
            <div class="form-field">
              <label>Bag Weight (kg)</label>
              <input name="bagWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(s.bagWeightKg)}" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Priority</label>
              <select name="priority">
                ${SCHEDULE_PRIORITIES.map((p) => `<option value="${escapeAttr(p)}" ${p === s.priority ? "selected" : ""}>${escapeAttr(p)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label>Line Remarks</label>
              <input name="lineRemarks" value="${escapeAttr(s.lineRemarks)}" list="sched-remarks-dl" required />
              <datalist id="sched-remarks-dl">${LINE_REMARKS_OPTIONS.map((r) => `<option value="${escapeAttr(r)}"></option>`).join("")}</datalist>
            </div>
          </div>
          <div class="form-field">
            <label>Link Open Order (optional)</label>
            <select name="linkedOrderId">
              <option value="">None / Stock Build</option>
              ${openOrders
                .map((o) => {
                  const bagWt = Math.max(0.1, Number(o.bagWeightKg || 25));
                  const remKg = Math.max(0, Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0));
                  const remBags = remKg > 0.01 ? Math.max(1, Math.ceil(remKg / bagWt)) : 0;
                  return `<option value="${escapeAttr(o.id)}" ${o.id === s.linkedOrderId ? "selected" : ""}>${escapeAttr(o.orderCode)} • ${escapeAttr(o.customer)} • ${escapeAttr(o.productName)} (${formatBags(remBags)} bags • ${Math.round(remKg).toLocaleString()} kg left)</option>`;
                })
                .join("")}
            </select>
          </div>
          <button type="submit" class="btn btn-primary">Save Schedule Changes</button>
        </form>
      `,
      (root) => {
        const form = root.querySelector("#schedule-form");
        form.onsubmit = async (e) => {
          e.preventDefault();
          const linked = openOrders.find((o) => o.id === form.linkedOrderId.value);
          await actions.saveSchedule(schedule, {
            scheduledDate: form.scheduledDate.value,
            section: form.section.value,
            productName: form.productName.value,
            targetBags: form.targetBags.value,
            bagWeightKg: form.bagWeightKg.value,
            priority: form.priority.value,
            lineRemarks: form.lineRemarks.value,
            status: schedule?.status || "Scheduled",
            linkedOrderId: linked?.id || "",
            linkedOrderCode: linked?.orderCode || "",
            linkedOrderIds: linked ? [linked.id] : [],
            linkedOrderCodes: linked ? [linked.orderCode] : []
          });
        };
      }
    );
    return;
  }

  const summaries = computeSkuSummaries({
    skus: state.skus,
    orders: state.orders,
    batches: state.batches,
    dispatches: state.dispatches,
    reprocessItems: state.reprocessItems
  });
  const summaryByProduct = new Map(
    summaries.map((item) => [String(item.sku?.productName || "").toLowerCase(), item])
  );
  const sortedSkus = [...state.skus].sort((a, b) =>
    String(a.productName || "").localeCompare(String(b.productName || ""))
  );
  const schedPlants = resolveWorkspacePlants(state);
  const initialPlantFilter = prefillSku?.section || (prefillOrder && skuObj?.section) || "ALL";
  const selectedRuns = s.productName
    ? [
        {
          productName: s.productName,
          section: defaultPlantForState(state, s.section),
          targetBags: Number(s.targetBags || 80),
          bagWeightKg: Number(s.bagWeightKg || 25),
          lineRemarks: s.lineRemarks || LINE_REMARKS_OPTIONS[0],
          linkedOrderId: s.linkedOrderId || ""
        }
      ]
    : [];

  openModal(
    "Schedule Milling Run",
    `
      <form id="schedule-form" class="form-grid">
        <div class="form-row-2">
          <div class="form-field">
            <label>Scheduled Date</label>
            <input name="scheduledDate" type="date" value="${escapeAttr(s.scheduledDate)}" required />
          </div>
          <div class="form-field">
            <label>Priority</label>
            <select name="priority">
              ${SCHEDULE_PRIORITIES.map((p) => `<option value="${escapeAttr(p)}" ${p === s.priority ? "selected" : ""}>${escapeAttr(p)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="form-field">
          <div class="order-sku-header">
            <label>Feed Product (SKU) — Select 1 or Multiple</label>
            <span id="sched-multi-count-badge" class="sku-match-count">${selectedRuns.length} selected</span>
          </div>
          <div class="order-multi-picker-box">
            <div class="order-multi-toolbar">
              <input type="search" id="sched-sku-filter-input" placeholder="Search feed product or plant..." autocomplete="off" />
              <select id="sched-sku-plant-filter" aria-label="Filter SKUs by plant section">
                <option value="ALL">All Plants</option>
                ${schedPlants.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === initialPlantFilter ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
              </select>
              <button type="button" id="sched-sku-select-visible-btn" class="btn btn-sm">Select Visible</button>
              <button type="button" id="sched-sku-clear-btn" class="btn btn-sm">Clear</button>
            </div>
            <div id="sched-sku-checklist" class="bom-picker-list order-sku-checklist"></div>
          </div>
        </div>

        <div class="form-field">
          <div class="order-sku-header">
            <label>Selected Products to Schedule</label>
            <span id="sched-multi-runs-hint" class="sku-res-meta">Each checked product queues a milling run</span>
          </div>
          <div id="sched-selected-items-wrap" class="orders-bulk-table-wrap order-selected-items-wrap"></div>
          <div id="sched-multi-total-bar" class="order-multi-total-bar"></div>
        </div>

        <datalist id="sched-remarks-dl">${LINE_REMARKS_OPTIONS.map((r) => `<option value="${escapeAttr(r)}"></option>`).join("")}</datalist>
        <button type="submit" id="sched-submit-btn" class="btn btn-primary">Queue Milling Run</button>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#schedule-form");
      const filterInput = root.querySelector("#sched-sku-filter-input");
      const plantFilterEl = root.querySelector("#sched-sku-plant-filter");
      const selectVisibleBtn = root.querySelector("#sched-sku-select-visible-btn");
      const clearBtn = root.querySelector("#sched-sku-clear-btn");
      const checklistEl = root.querySelector("#sched-sku-checklist");
      const selectedWrap = root.querySelector("#sched-selected-items-wrap");
      const countBadge = root.querySelector("#sched-multi-count-badge");
      const totalBarEl = root.querySelector("#sched-multi-total-bar");
      const submitBtn = root.querySelector("#sched-submit-btn");

      const getFilteredSkus = () => {
        const q = String(filterInput?.value || "").trim().toLowerCase();
        const plant = plantFilterEl?.value || "ALL";
        return sortedSkus.filter((sku) => {
          const matchesPlant = plant === "ALL" || sku.section === plant;
          const matchesQuery =
            !q ||
            String(sku.productName || "").toLowerCase().includes(q) ||
            String(sku.section || "").toLowerCase().includes(q);
          return matchesPlant && matchesQuery;
        });
      };

      const isSelected = (productName) =>
        selectedRuns.some((item) => item.productName === productName);

      const defaultBagsForSku = (sku) => {
        if (prefillOrder && prefillOrder.productName === sku.productName) {
          return Math.max(1, Math.round((prefillOrder.totalWeightKg - prefillOrder.dispatchedWeightKg) / (prefillOrder.bagWeightKg || sku.standardBagWeightKg || 25)));
        }
        const sum = summaryByProduct.get(String(sku.productName || "").toLowerCase());
        const suggested = Math.round(Number(sum?.suggestedBags || 0));
        return suggested > 0 ? suggested : 80;
      };

      const defaultLinkedOrderForSku = (sku) => {
        if (prefillOrder && prefillOrder.productName === sku.productName) return prefillOrder.id;
        return "";
      };

      const toggleProduct = (sku, forceState = null) => {
        const idx = selectedRuns.findIndex((item) => item.productName === sku.productName);
        const shouldAdd = forceState === null ? idx < 0 : Boolean(forceState);
        if (shouldAdd && idx < 0) {
          selectedRuns.push({
            productName: sku.productName,
            section: defaultPlantForState(state, sku.section),
            targetBags: defaultBagsForSku(sku),
            bagWeightKg: Number(sku.standardBagWeightKg || 25),
            lineRemarks: sku.defaultRemarks || LINE_REMARKS_OPTIONS[0],
            linkedOrderId: defaultLinkedOrderForSku(sku)
          });
        } else if (!shouldAdd && idx >= 0) {
          selectedRuns.splice(idx, 1);
        }
      };

      const updateTotalsBanner = () => {
        const count = selectedRuns.length;
        const totalBags = selectedRuns.reduce(
          (acc, item) => acc + Math.max(0, Math.round(Number(item.targetBags || 0))),
          0
        );
        const totalKg = selectedRuns.reduce((acc, item) => {
          const b = Math.max(0, Math.round(Number(item.targetBags || 0)));
          const w = Math.max(0, Number(item.bagWeightKg || 0));
          return acc + b * w;
        }, 0);

        if (countBadge) countBadge.textContent = `${count} selected`;

        if (totalBarEl) {
          totalBarEl.textContent =
            count === 0
              ? "Select at least 1 feed product above."
              : `${count} feed product${count === 1 ? "" : "s"} • ${totalBags.toLocaleString()} total bags • ${formatKg(totalKg)} kg expected`;
        }

        if (submitBtn) {
          submitBtn.disabled = count === 0;
          submitBtn.textContent =
            count === 0
              ? "Select at least 1 product"
              : count === 1
              ? "Queue Milling Run"
              : `Queue ${count} Milling Runs`;
        }
      };

      const renderChecklist = () => {
        const filtered = getFilteredSkus();
        if (!filtered.length) {
          checklistEl.innerHTML = `<div class="sku-search-empty">No matching feed products found.</div>`;
          return;
        }
        checklistEl.innerHTML = filtered
          .map((sku) => {
            const checked = isSelected(sku.productName);
            const sum = summaryByProduct.get(String(sku.productName || "").toLowerCase());
            const availKg = Number(sum?.availableStockKg || 0);
            const needBags = Math.round(Number(sum?.suggestedBags || 0));
            const needHint = needBags > 0 ? ` • Need ${needBags} b` : "";
            return `
              <label class="bom-picker-item order-sku-check-row ${checked ? "is-checked" : ""}">
                <span class="order-sku-check-main">
                  <input type="checkbox" class="order-select-chk" data-sched-sku-toggle="${escapeAttr(sku.productName)}" ${checked ? "checked" : ""} />
                  <span>
                    <strong class="sku-res-name">${escapeAttr(sku.productName)}</strong>
                    <span class="sku-res-meta">${escapeAttr(sku.section || "No Plant")} • ${Number(sku.standardBagWeightKg || 25)} kg/bag • Avail ${formatKg(availKg)} kg${escapeAttr(needHint)}</span>
                  </span>
                </span>
              </label>
            `;
          })
          .join("");

        checklistEl.querySelectorAll("[data-sched-sku-toggle]").forEach((chk) => {
          chk.onchange = () => {
            const name = chk.dataset.schedSkuToggle;
            const sku = sortedSkus.find((x) => x.productName === name);
            if (!sku) return;
            toggleProduct(sku, chk.checked);
            renderChecklist();
            renderSelectedRuns();
            updateTotalsBanner();
          };
        });
      };

      const renderSelectedRuns = () => {
        if (!selectedRuns.length) {
          selectedWrap.innerHTML = `<div class="sku-search-empty" style="padding:10px 12px;">No feed products selected yet. Check one or more products above.</div>`;
          updateTotalsBanner();
          return;
        }
        selectedWrap.innerHTML = `
          <table class="orders-bulk-table">
            <thead>
              <tr>
                <th style="min-width:155px;">Feed Product (SKU)</th>
                <th style="min-width:120px;">Plant Section</th>
                <th style="width:86px;">Bags *</th>
                <th style="width:86px;">Bag Wt *</th>
                <th style="min-width:130px;">Line Remarks *</th>
                <th style="min-width:165px;">Link Open Order</th>
                <th style="width:40px;"></th>
              </tr>
            </thead>
            <tbody>
              ${selectedRuns
                .map((run, idx) => {
                  const matchingOrders = openOrders.filter(
                    (o) => String(o.productName || "").toLowerCase() === String(run.productName || "").toLowerCase()
                  );
                  const otherOrders = openOrders.filter(
                    (o) => String(o.productName || "").toLowerCase() !== String(run.productName || "").toLowerCase()
                  );
                  const orderedList = [...matchingOrders, ...otherOrders];
                  return `
                    <tr data-sched-run-idx="${idx}">
                      <td>
                        <strong>${escapeAttr(run.productName)}</strong>
                        <div class="orders-bulk-sub" data-sched-totalkg="${idx}">${formatKg(Math.max(0, Math.round(Number(run.targetBags || 0))) * Math.max(0, Number(run.bagWeightKg || 0)))} kg</div>
                      </td>
                      <td>
                        <select data-sched-section="${idx}">
                          ${getPlantOptions(state, run.section).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === run.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
                        </select>
                      </td>
                      <td>
                        <input type="number" min="1" step="1" data-sched-bags="${idx}" value="${escapeAttr(run.targetBags)}" required />
                      </td>
                      <td>
                        <input type="number" min="0.1" step="any" data-sched-bagwt="${idx}" value="${escapeAttr(run.bagWeightKg)}" required />
                      </td>
                      <td>
                        <input type="text" list="sched-remarks-dl" data-sched-remarks="${idx}" value="${escapeAttr(run.lineRemarks)}" required />
                      </td>
                      <td>
                        <select data-sched-order="${idx}">
                          <option value="">None / Stock Build</option>
                          ${orderedList
                            .map((o) => {
                              const bagWt = Math.max(0.1, Number(o.bagWeightKg || 25));
                              const remKg = Math.max(0, Math.round(Number(o.totalWeightKg || 0) - Number(o.dispatchedWeightKg || 0)));
                              const remBags = remKg > 0.01 ? Math.max(1, Math.ceil(remKg / bagWt)) : 0;
                              return `<option value="${escapeAttr(o.id)}" ${o.id === run.linkedOrderId ? "selected" : ""}>${escapeAttr(o.orderCode)} • ${escapeAttr(o.customer)} (${formatBags(remBags)} bags • ${remKg.toLocaleString()} kg left)</option>`;
                            })
                            .join("")}
                        </select>
                      </td>
                      <td style="text-align:center;">
                        <button type="button" class="btn btn-danger btn-sm" data-sched-remove="${idx}" title="Remove ${escapeAttr(run.productName)}" aria-label="Remove ${escapeAttr(run.productName)}">×</button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        `;

        selectedWrap.querySelectorAll("[data-sched-section]").forEach((sel) => {
          sel.onchange = () => {
            const idx = Number(sel.dataset.schedSection);
            if (selectedRuns[idx]) selectedRuns[idx].section = sel.value;
          };
        });

        selectedWrap.querySelectorAll("[data-sched-bags]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.schedBags);
            const run = selectedRuns[idx];
            if (!run) return;
            run.targetBags = Number(inp.value || 0);
            const cell = selectedWrap.querySelector(`[data-sched-totalkg="${idx}"]`);
            if (cell) {
              const kg = Math.max(0, Math.round(run.targetBags || 0)) * Math.max(0, Number(run.bagWeightKg || 0));
              cell.textContent = `${formatKg(kg)} kg`;
            }
            updateTotalsBanner();
          };
        });

        selectedWrap.querySelectorAll("[data-sched-bagwt]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.schedBagwt);
            const run = selectedRuns[idx];
            if (!run) return;
            run.bagWeightKg = Number(inp.value || 0);
            const cell = selectedWrap.querySelector(`[data-sched-totalkg="${idx}"]`);
            if (cell) {
              const kg = Math.max(0, Math.round(run.targetBags || 0)) * Math.max(0, Number(run.bagWeightKg || 0));
              cell.textContent = `${formatKg(kg)} kg`;
            }
            updateTotalsBanner();
          };
        });

        selectedWrap.querySelectorAll("[data-sched-remarks]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.schedRemarks);
            if (selectedRuns[idx]) selectedRuns[idx].lineRemarks = inp.value;
          };
        });

        selectedWrap.querySelectorAll("[data-sched-order]").forEach((sel) => {
          sel.onchange = () => {
            const idx = Number(sel.dataset.schedOrder);
            if (selectedRuns[idx]) selectedRuns[idx].linkedOrderId = sel.value;
          };
        });

        selectedWrap.querySelectorAll("[data-sched-remove]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.schedRemove);
            if (idx >= 0 && idx < selectedRuns.length) {
              selectedRuns.splice(idx, 1);
              renderChecklist();
              renderSelectedRuns();
              updateTotalsBanner();
            }
          };
        });

        updateTotalsBanner();
      };

      filterInput.oninput = renderChecklist;
      plantFilterEl.onchange = renderChecklist;

      selectVisibleBtn.onclick = () => {
        getFilteredSkus().forEach((sku) => toggleProduct(sku, true));
        renderChecklist();
        renderSelectedRuns();
        updateTotalsBanner();
      };

      clearBtn.onclick = () => {
        selectedRuns.length = 0;
        renderChecklist();
        renderSelectedRuns();
        updateTotalsBanner();
      };

      renderChecklist();
      renderSelectedRuns();

      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!selectedRuns.length) {
          actions?.showToast?.("Select at least one feed product (SKU).");
          return;
        }
        const invalidRun = selectedRuns.find(
          (run) => Math.round(Number(run.targetBags || 0)) < 1 || Number(run.bagWeightKg || 0) < 0.1
        );
        if (invalidRun) {
          actions?.showToast?.(`Enter valid target bags and bag weight for ${invalidRun.productName}.`);
          return;
        }
        await actions.saveSchedule(null, {
          scheduledDate: form.scheduledDate.value,
          priority: form.priority.value,
          status: "Scheduled",
          items: selectedRuns.map((run) => {
            const linked = openOrders.find((o) => o.id === run.linkedOrderId);
            return {
              section: run.section,
              productName: run.productName,
              targetBags: Math.round(Number(run.targetBags || 1)),
              bagWeightKg: Number(run.bagWeightKg || 25),
              lineRemarks: String(run.lineRemarks || "").trim() || LINE_REMARKS_OPTIONS[0],
              linkedOrderId: linked?.id || "",
              linkedOrderCode: linked?.orderCode || "",
              linkedOrderIds: linked ? [linked.id] : [],
              linkedOrderCodes: linked ? [linked.orderCode] : []
            };
          })
        });
      };
    }
  );
}

function renderBomDeductionPreviewHtml(bom, batchKg, rawMaterials, checkboxName = "deductFromBom", checked = true, { showFlagButton = true } = {}) {
  if (!bom) {
    return `<div style="font-size:11.5px; color:var(--muted); padding:6px 10px; border:1px dashed var(--border); border-radius:8px;">No matching BOM formula saved for this product yet. You can still review or manually add materials in the next popup.</div>`;
  }
  const plan = computeBomStockPlan({ bom, batchWeightKg: Math.max(0.1, Number(batchKg || 1)), rawMaterials });
  const rowsHtml = plan.deductions
    .map((d) => {
      const km = getIngredientKindMeta(d.kind);
      const isShort = d.missingInInventory || d.shortageKg > 0.005;
      const alreadyFlagged = d.material && isMaterialFlaggedForRestock(d.material);
      const statusHtml = d.missingInInventory
        ? `<span class="pill pill-critical" style="font-size:10px;">No stocks available</span>`
        : d.shortageKg > 0.005
          ? `<span class="pill pill-critical" style="font-size:10px;">No stocks available (short ${formatKg(d.shortageKg)} kg)</span>`
          : `<span class="pill pill-healthy" style="font-size:10px;">OK</span>`;
      return `<tr style="${isShort ? "background:#fef2f2;" : ""}">
        <td>
          <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
            <span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(km.shortLabel)}</span>
            <strong>${escapeAttr(d.materialName)}</strong>
            ${alreadyFlagged ? `<span class="pill pill-critical" style="padding:1px 5px; font-size:9px;">RESTOCK NEEDED</span>` : ""}
          </div>
        </td>
        <td><strong>${d.missingInInventory ? "0.00 kg" : `${formatKg(d.beforeKg)} kg`}</strong></td>
        <td><strong>-${formatKg(d.requiredKg)} kg</strong></td>
        <td>${d.missingInInventory ? "0.00 kg" : `${formatKg(d.afterKg)} kg`}</td>
        <td>${statusHtml}</td>
      </tr>`;
    })
    .join("");

  const blockedBanner = plan.hasMissingOrShort
    ? `<div style="padding:8px 10px; border-radius:8px; background:#fef2f2; border:1px solid #fca5a5; color:#991b1b; font-size:12px; display:grid; gap:6px;">
        <div><strong>No stocks available — Production blocked.</strong> Restock these unavailable/short item(s) before continuing:</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${plan.shortages
            .map(
              (s) =>
                `<span class="pill pill-critical" style="font-size:10px;">${escapeAttr(s.materialName)}: ${s.missingInInventory ? "0 kg on hand" : `${formatKg(s.beforeKg)} / ${formatKg(s.requiredKg)} kg`}</span>`
            )
            .join("")}
        </div>
        ${
          showFlagButton
            ? `<div><button type="button" class="btn btn-danger btn-sm" data-flag-restock-btn="1">Flag Out-of-Stock Items for Restock</button></div>`
            : ""
        }
      </div>`
    : "";

  return `
    <div class="bom-deduct-box ${plan.hasMissingOrShort ? "has-warning" : ""}" style="display:grid; gap:8px;">
      <label style="display:flex; align-items:center; gap:8px; margin:0; font-size:12.5px; font-weight:700; cursor:pointer;">
        <input type="checkbox" name="${escapeAttr(checkboxName)}" ${checked ? "checked" : ""} />
        <span>Deduct ${plan.matchedCount} matched <span class="pill ${plan.bomMeta.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(plan.bomMeta.label)}</span> ingredient(s) from Materials stock (${formatKg(plan.totalRequiredKg)} kg total)</span>
      </label>
      ${blockedBanner}
      <div class="table-wrap" style="max-height:200px; overflow-y:auto;">
        <table>
          <thead><tr><th>Ingredient</th><th>Existing Stock</th><th>Required</th><th>After</th><th>Status</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderBomDeltaPreviewHtml(bom, oldWeightKg, newWeightKg, rawMaterials, checked = true) {
  if (!bom) {
    return `<div style="font-size:11.5px; color:var(--muted); padding:6px 10px; border:1px dashed var(--border); border-radius:8px;">No matching BOM formula saved for this product. You can still review or manually add materials in the next popup.</div>`;
  }
  const bomMeta = getBomTypeMeta(inferBomType(bom));
  const deltaPlan = computeBomDeltaPlan({ bom, oldWeightKg, newWeightKg, rawMaterials });
  if (!deltaPlan.hasChange) {
    return `
      <div class="bom-deduct-box" style="display:grid; gap:4px;">
        <label style="display:flex; align-items:center; gap:8px; margin:0; font-size:12.5px; font-weight:700; cursor:pointer;">
          <input type="checkbox" name="syncMaterialsDelta" ${checked ? "checked" : ""} />
          <span>Automatically adjust <span class="pill ${bomMeta.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(bomMeta.label)}</span> materials if Recovered kg changes</span>
        </label>
        <div style="font-size:11.5px; color:var(--muted);">Currently unchanged (${formatKg(oldWeightKg)} kg). Edit Recovered kg or adjust materials directly in the confirmation popup.</div>
      </div>
    `;
  }
  const isDeduct = deltaPlan.deltaKg > 0;
  const rowsHtml = deltaPlan.adjustments
    .map((a) => {
      const km = getIngredientKindMeta(a.kind);
      const isShort = a.missingInInventory || a.shortageKg > 0.005;
      const adjText = a.deductDeltaKg > 0 ? `-${formatKg(a.deductDeltaKg)} kg` : `+${formatKg(Math.abs(a.deductDeltaKg))} kg`;
      const statusHtml = isShort
        ? `<span class="pill pill-critical" style="font-size:10px;">No stocks available</span>`
        : a.deductDeltaKg > 0
          ? `<span class="pill pill-warn" style="font-size:10px;">Deduct extra</span>`
          : `<span class="pill pill-healthy" style="font-size:10px;">Return to stock</span>`;
      return `<tr style="${isShort ? "background:#fef2f2;" : ""}">
        <td>
          <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
            <span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(km.shortLabel)}</span>
            <strong>${escapeAttr(a.materialName)}</strong>
          </div>
        </td>
        <td><strong>${a.material ? `${formatKg(a.beforeKg)} kg` : "0.00 kg"}</strong></td>
        <td><strong>${adjText}</strong></td>
        <td>${a.material ? `${formatKg(a.afterKg)} kg` : "—"}</td>
        <td>${statusHtml}</td>
      </tr>`;
    })
    .join("");

  const blockedBanner = deltaPlan.hasMissingOrShort
    ? `<div style="padding:8px 10px; border-radius:8px; background:#fef2f2; border:1px solid #fca5a5; color:#991b1b; font-size:12px; display:grid; gap:6px;">
        <div><strong>No stocks available for extra ${formatKg(deltaPlan.deltaKg)} kg.</strong> Restock these material(s) before increasing recovered finished goods:</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${deltaPlan.shortages
            .map(
              (s) =>
                `<span class="pill pill-critical" style="font-size:10px;">${escapeAttr(s.materialName)}: ${s.missingInInventory ? "0 kg on hand" : `${formatKg(s.beforeKg)} / ${formatKg(s.deductDeltaKg)} kg`}</span>`
            )
            .join("")}
        </div>
        <div><button type="button" class="btn btn-danger btn-sm" data-flag-restock-btn="1">Flag Out-of-Stock Items for Restock</button></div>
      </div>`
    : "";

  return `
    <div class="bom-deduct-box ${deltaPlan.hasMissingOrShort ? "has-warning" : ""}" style="display:grid; gap:8px;">
      <label style="display:flex; align-items:center; gap:8px; margin:0; font-size:12.5px; font-weight:700; cursor:pointer;">
        <input type="checkbox" name="syncMaterialsDelta" ${checked ? "checked" : ""} />
        <span>${isDeduct ? `Deduct extra materials for +${formatKg(deltaPlan.deltaKg)} kg recovered` : `Return unused materials for ${formatKg(deltaPlan.deltaKg)} kg recovered`} (${deltaPlan.matchedCount} matched)</span>
      </label>
      <div style="font-size:11.5px; color:var(--muted);">Previous: <strong>${formatKg(oldWeightKg)} kg</strong> → New: <strong>${formatKg(newWeightKg)} kg</strong> • Formula: <span class="pill ${bomMeta.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(bomMeta.label)}</span></div>
      ${blockedBanner}
      <div class="table-wrap" style="max-height:200px; overflow-y:auto;">
        <table>
          <thead><tr><th>Ingredient</th><th>Existing Stock</th><th>Adjustment</th><th>After</th><th>Status</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function buildEditableMaterialRowsFromSource(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      const direction =
        item?.direction === "deduct" || item?.direction === "return"
          ? item.direction
          : Number(item?.deductDeltaKg || 0) < 0
            ? "return"
            : "deduct";
      const qtyKg =
        item?.qtyKg !== undefined
          ? Math.max(0, Number(item.qtyKg || 0))
          : Math.max(0, Math.abs(Number(item?.deductDeltaKg ?? item?.requiredKg ?? 0)));
      return {
        materialId: String(item?.materialId || item?.material?.id || "").trim(),
        materialName: String(item?.materialName || item?.material?.name || "").trim(),
        category: String(item?.category || item?.material?.category || "").trim(),
        direction,
        qtyKg: Number(qtyKg.toFixed(2))
      };
    })
    .filter((r) => (r.materialId || r.materialName) && r.qtyKg >= 0);
}

export function openBatchMaterialConfirmModal({
  mode = "add", // "add" | "edit" | "delete"
  batchSummary = {},
  matchedBom = null,
  initialItems = [],
  defaultApplyChecked = true,
  state = null,
  actions = {},
  onConfirm,
  onBack = null
} = {}) {
  const rawMaterials = [...(state?.rawMaterials || [])].sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""))
  );
  const formulaSeed = buildEditableMaterialRowsFromSource(initialItems);
  let rows = formulaSeed.map((r) => ({ ...r }));
  let applyChanges = Boolean(defaultApplyChecked && (rows.length > 0 || mode !== "delete" || matchedBom));
  if (mode === "delete" && !rows.length && !matchedBom) applyChanges = false;

  const isDelete = mode === "delete";
  const isEdit = mode === "edit";
  const titleText = isDelete
    ? `Confirm Delete & Material Return • ${batchSummary.productName || "Batch"}`
    : isEdit
      ? `Confirm Batch Edit & Material Changes • ${batchSummary.productName || "Batch"}`
      : `Confirm New Batch & Material Deduction • ${batchSummary.productName || "Batch"}`;

  const actionVerb = isDelete
    ? "deleting this production batch"
    : isEdit
      ? "saving changes to this production batch"
      : "adding this new production batch";

  const bomMeta = matchedBom ? getBomTypeMeta(inferBomType(matchedBom)) : null;

  const renderMaterialSelectOptions = (selectedId, selectedName) => {
    const matchedExisting = rawMaterials.some(
      (m) =>
        (selectedId && m.id === selectedId) ||
        (selectedName && String(m.name || "").trim().toLowerCase() === selectedName.toLowerCase())
    );
    const missingOpt =
      !matchedExisting && selectedName
        ? `<option value="__missing__:${escapeAttr(selectedName)}" selected>[Missing] ${escapeAttr(selectedName)} (0.00 kg)</option>`
        : "";
    return `${missingOpt}${rawMaterials
      .map((m) => {
        const isSel =
          (selectedId && m.id === selectedId) ||
          (!selectedId &&
            selectedName &&
            String(m.name || "").trim().toLowerCase() === selectedName.toLowerCase());
        const km = getIngredientKindMeta(m);
        return `<option value="${escapeAttr(m.id)}" ${isSel ? "selected" : ""}>[${escapeAttr(km.shortLabel)}] ${escapeAttr(m.name)} (${formatKg(m.currentStockKg)} kg)</option>`;
      })
      .join("")}`;
  };

  openModal(
    titleText,
    `
      <div id="bmc-root" style="display:grid; gap:12px;">
        <div style="padding:10px 12px; border-radius:10px; background:${isDelete ? "#fef2f2" : "#fffbeb"}; border:1px solid ${isDelete ? "#fca5a5" : "#fcd34d"}; color:${isDelete ? "#991b1b" : "#92400e"}; font-size:12.5px; display:grid; gap:4px;">
          <strong>Are you sure you want to change these materials?</strong>
          <div>Review the materials affected by ${actionVerb}. You can edit the material, switch <em>Reduce (-)</em> / <em>Add Back (+)</em>, change the kg amount, remove items, or add extra materials before confirming.</div>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; font-size:12px; padding:8px 12px; border:1px solid var(--border); border-radius:10px; background:#f8fafc;">
          <span><strong>Product:</strong> ${escapeAttr(batchSummary.productName || "—")}</span>
          <span>• <strong>Plant:</strong> ${escapeAttr(batchSummary.section || "—")}</span>
          <span>• <strong>Date:</strong> ${escapeAttr(batchSummary.date || todayIsoDate())}</span>
          <span>• <strong>Bags:</strong> ${escapeAttr(batchSummary.bagsProduced || 0)}</span>
          <span>• <strong>Recovered:</strong> ${formatKg(batchSummary.actualRecoveredKg || 0)} kg</span>
          ${
            bomMeta
              ? `<span class="pill ${bomMeta.pillClass}" style="font-size:10px;">Formula: ${escapeAttr(bomMeta.label)}</span>`
              : `<span class="pill pill-neutral" style="font-size:10px;">No Formula Matched</span>`
          }
        </div>

        <label style="display:flex; align-items:center; gap:8px; margin:0; font-size:13px; font-weight:700; cursor:pointer;">
          <input type="checkbox" id="bmc-apply-toggle" ${applyChanges ? "checked" : ""} />
          <span>Apply these material stock changes to Raw Materials</span>
        </label>

        <div id="bmc-body" style="display:grid; gap:10px;"></div>

        <div style="display:flex; gap:8px; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-top:4px;">
          <div>
            ${onBack ? `<button type="button" id="bmc-back-btn" class="btn btn-sm">← Back to Edit Batch</button>` : ""}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" id="bmc-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="button" id="bmc-confirm-btn" class="btn ${isDelete ? "btn-danger" : "btn-primary"}"></button>
          </div>
        </div>
      </div>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const applyToggle = root.querySelector("#bmc-apply-toggle");
      const bodyEl = root.querySelector("#bmc-body");
      const confirmBtn = root.querySelector("#bmc-confirm-btn");
      const cancelBtn = root.querySelector("#bmc-cancel-btn");
      const backBtn = root.querySelector("#bmc-back-btn");

      const updateSummaryAndButtons = () => {
        const currentNorm = normalizeCustomMaterialAdjustments(
          applyChanges ? rows : [],
          rawMaterials
        );
        const isBlocked = applyChanges && currentNorm.hasMissingOrShort;

        const summaryEl = bodyEl.querySelector("#bmc-summary-strip");
        if (summaryEl) {
          summaryEl.innerHTML = applyChanges
            ? `
              <span class="pill ${currentNorm.deductedCount ? "pill-warn" : "pill-neutral"}" style="font-size:11px;">
                Reduce: ${currentNorm.deductedCount} item(s) (-${formatKg(currentNorm.totalDeltaDeductedKg)} kg)
              </span>
              <span class="pill ${currentNorm.returnedCount ? "pill-healthy" : "pill-neutral"}" style="font-size:11px;">
                Add Back: ${currentNorm.returnedCount} item(s) (+${formatKg(currentNorm.totalDeltaReturnedKg)} kg)
              </span>
              ${
                currentNorm.hasMissingOrShort
                  ? `<span class="pill pill-critical" style="font-size:11px;">No stocks available (${currentNorm.shortages.length} short)</span>`
                  : ""
              }
            `
            : `<span style="font-size:12px; color:var(--muted);">Material stock changes are turned off. Only the production batch record will be ${isDelete ? "deleted" : isEdit ? "updated" : "added"}.</span>`;
        }

        const bannerEl = bodyEl.querySelector("#bmc-blocked-banner");
        if (bannerEl) {
          if (isBlocked) {
            bannerEl.innerHTML = `
              <div style="padding:8px 10px; border-radius:8px; background:#fef2f2; border:1px solid #fca5a5; color:#991b1b; font-size:12px; display:grid; gap:6px;">
                <div><strong>No stocks available — Cannot push through.</strong> Reduce the qty below stock on hand, remove the short row, or flag these item(s) for restock:</div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${currentNorm.shortages
                    .map(
                      (s) =>
                        `<span class="pill pill-critical" style="font-size:10px;">${escapeAttr(s.materialName)}: ${s.missingInInventory ? "0 kg on hand" : `${formatKg(s.beforeKg)} / ${formatKg(s.deductDeltaKg)} kg`}</span>`
                    )
                    .join("")}
                </div>
                <div><button type="button" class="btn btn-danger btn-sm" id="bmc-flag-restock-btn">Flag Out-of-Stock Items for Restock</button></div>
              </div>
            `;
            bannerEl.querySelector("#bmc-flag-restock-btn")?.addEventListener("click", async () => {
              if (!actions.flagMaterialsForRestock) return;
              await actions.flagMaterialsForRestock(
                currentNorm.shortages,
                `Batch ${mode} ${batchSummary.productName || ""}`,
                batchSummary.id || ""
              );
              renderBody();
            });
          } else {
            bannerEl.innerHTML = "";
          }
        }

        bodyEl.querySelectorAll("tr[data-bmc-row]").forEach((tr) => {
          const idx = Number(tr.dataset.bmcRow);
          const r = rows[idx];
          if (!r) return;
          const rowNorm = normalizeCustomMaterialAdjustments([r], rawMaterials);
          const mat =
            (r.materialId && rawMaterials.find((m) => m.id === r.materialId)) ||
            (r.materialName &&
              rawMaterials.find(
                (m) => String(m.name || "").trim().toLowerCase() === r.materialName.toLowerCase()
              )) ||
            null;
          const beforeKg = mat ? Number(mat.currentStockKg || 0) : 0;
          const qty = Math.max(0, Number(r.qtyKg || 0));
          const signedDelta = r.direction === "return" ? -qty : qty;
          const afterKg = mat ? Number(Math.max(0, beforeKg - signedDelta).toFixed(2)) : 0;
          const isShort = rowNorm.hasMissingOrShort;

          tr.style.background = isShort ? "#fef2f2" : "";
          const stockCell = tr.querySelector("[data-bmc-stock]");
          if (stockCell) {
            stockCell.innerHTML = mat
              ? `<strong>${formatKg(beforeKg)}</strong> → <strong style="color:${isShort ? "#b42318" : r.direction === "return" ? "#047857" : "#111827"};">${formatKg(afterKg)} kg</strong>`
              : `<span style="color:#b42318; font-weight:600;">Not in inventory</span>`;
          }
          const statusCell = tr.querySelector("[data-bmc-status]");
          if (statusCell) {
            statusCell.innerHTML =
              qty <= 0.005
                ? `<span class="pill pill-neutral" style="font-size:10px;">Skip (0)</span>`
                : isShort
                  ? `<span class="pill pill-critical" style="font-size:10px;">No stocks available</span>`
                  : r.direction === "return"
                    ? `<span class="pill pill-healthy" style="font-size:10px;">Add Back +${formatKg(qty)}</span>`
                    : `<span class="pill pill-warn" style="font-size:10px;">Reduce -${formatKg(qty)}</span>`;
          }
        });

        if (confirmBtn) {
          confirmBtn.disabled = isBlocked;
          if (isBlocked) {
            confirmBtn.textContent = "No Stocks Available — Cannot Confirm";
          } else if (!applyChanges || !currentNorm.hasChange) {
            confirmBtn.textContent = isDelete
              ? "Confirm Delete (No Material Changes)"
              : isEdit
                ? "Confirm Save (No Material Changes)"
                : "Confirm Add (No Material Changes)";
          } else {
            const parts = [];
            if (currentNorm.deductedCount) parts.push(`-${formatKg(currentNorm.totalDeltaDeductedKg)} kg`);
            if (currentNorm.returnedCount) parts.push(`+${formatKg(currentNorm.totalDeltaReturnedKg)} kg`);
            confirmBtn.textContent = isDelete
              ? `Yes, Delete & Update Materials (${parts.join(", ")})`
              : isEdit
                ? `Yes, Save & Update Materials (${parts.join(", ")})`
                : `Yes, Add & Update Materials (${parts.join(", ")})`;
          }
        }
      };

      const renderBody = () => {
        if (!applyChanges) {
          bodyEl.innerHTML = `<div id="bmc-summary-strip"></div>`;
          updateSummaryAndButtons();
          return;
        }
        const rowsHtml = rows.length
          ? rows
              .map(
                (r, idx) => `
                  <tr data-bmc-row="${idx}">
                    <td style="min-width:210px;">
                      <select data-bmc-mat="${idx}" style="width:100%; padding:6px 8px; border:1px solid var(--border); border-radius:8px; font-size:12px;">
                        ${renderMaterialSelectOptions(r.materialId, r.materialName)}
                      </select>
                    </td>
                    <td style="min-width:135px;">
                      <select data-bmc-dir="${idx}" style="width:100%; padding:6px 8px; border:1px solid var(--border); border-radius:8px; font-size:12px;">
                        <option value="deduct" ${r.direction === "deduct" ? "selected" : ""}>Reduce Stock (-)</option>
                        <option value="return" ${r.direction === "return" ? "selected" : ""}>Add Back (+)</option>
                      </select>
                    </td>
                    <td style="min-width:100px;">
                      <input type="number" step="any" min="0" data-bmc-qty="${idx}" value="${escapeAttr(r.qtyKg)}" style="width:92px; padding:6px 8px; border:1px solid var(--border); border-radius:8px; font-size:12px;" />
                    </td>
                    <td data-bmc-stock style="white-space:nowrap; font-size:12px;"></td>
                    <td data-bmc-status style="white-space:nowrap;"></td>
                    <td>
                      <button type="button" class="btn btn-danger btn-sm" data-bmc-remove="${idx}" title="Remove material row" style="padding:4px 8px;">×</button>
                    </td>
                  </tr>
                `
              )
              .join("")
          : `<tr><td colspan="6" class="empty-state" style="padding:14px;">No material changes queued. Click <strong>+ Add Material</strong> to add one, or confirm to ${isDelete ? "delete" : "save"} without stock adjustments.</td></tr>`;

        bodyEl.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <div id="bmc-summary-strip" style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;"></div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" id="bmc-add-row-btn" class="btn btn-sm">+ Add Material</button>
              ${formulaSeed.length ? `<button type="button" id="bmc-reset-btn" class="btn btn-sm">Reset to Formula</button>` : ""}
            </div>
          </div>
          <div id="bmc-blocked-banner"></div>
          <div class="table-wrap" style="max-height:280px; overflow-y:auto;">
            <table>
              <thead><tr><th>Material</th><th>Action</th><th>Qty (kg)</th><th>Stock (Before → After)</th><th>Status</th><th></th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        `;

        bodyEl.querySelectorAll("[data-bmc-mat]").forEach((sel) => {
          sel.onchange = () => {
            const idx = Number(sel.dataset.bmcMat);
            const val = sel.value;
            if (val.startsWith("__missing__:")) {
              rows[idx].materialId = "";
              rows[idx].materialName = val.slice("__missing__:".length);
            } else {
              const mat = rawMaterials.find((m) => m.id === val);
              rows[idx].materialId = mat?.id || "";
              rows[idx].materialName = mat?.name || "";
              rows[idx].category = mat?.category || "";
            }
            updateSummaryAndButtons();
          };
        });
        bodyEl.querySelectorAll("[data-bmc-dir]").forEach((sel) => {
          sel.onchange = () => {
            const idx = Number(sel.dataset.bmcDir);
            rows[idx].direction = sel.value === "return" ? "return" : "deduct";
            updateSummaryAndButtons();
          };
        });
        bodyEl.querySelectorAll("[data-bmc-qty]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.bmcQty);
            rows[idx].qtyKg = Math.max(0, Number(inp.value || 0));
            updateSummaryAndButtons();
          };
        });
        bodyEl.querySelectorAll("[data-bmc-remove]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.bmcRemove);
            rows.splice(idx, 1);
            renderBody();
          };
        });
        bodyEl.querySelector("#bmc-add-row-btn")?.addEventListener("click", () => {
          if (!rawMaterials.length) {
            actions.showToast?.("Add a raw material in Raw Materials first.");
            return;
          }
          const usedIds = new Set(rows.map((r) => r.materialId));
          const pick = rawMaterials.find((m) => !usedIds.has(m.id)) || rawMaterials[0];
          rows.push({
            materialId: pick.id,
            materialName: pick.name,
            category: pick.category || "",
            direction: isDelete ? "return" : "deduct",
            qtyKg: 0
          });
          renderBody();
        });
        bodyEl.querySelector("#bmc-reset-btn")?.addEventListener("click", () => {
          rows = formulaSeed.map((r) => ({ ...r }));
          renderBody();
        });

        updateSummaryAndButtons();
      };

      applyToggle.onchange = () => {
        applyChanges = Boolean(applyToggle.checked);
        renderBody();
      };
      cancelBtn.onclick = () => closeModal();
      if (backBtn && onBack) backBtn.onclick = () => onBack();
      confirmBtn.onclick = async () => {
        if (applyChanges) {
          const finalNorm = normalizeCustomMaterialAdjustments(rows, rawMaterials);
          if (finalNorm.hasMissingOrShort) {
            if (actions.flagMaterialsForRestock) {
              await actions.flagMaterialsForRestock(
                finalNorm.shortages,
                `Batch ${mode} ${batchSummary.productName || ""}`,
                batchSummary.id || ""
              );
            }
            renderBody();
            return;
          }
        }
        confirmBtn.disabled = true;
        await onConfirm?.({
          applyMaterialChanges: applyChanges,
          customMaterialAdjustments: applyChanges ? rows.map((r) => ({ ...r })) : []
        });
      };

      renderBody();
    }
  );
}

export function openCompleteScheduleModal(schedule, actions, state = null) {
  const matchedBom = state
    ? findMatchingBomForProduct(state.boms || [], schedule.productName, schedule.section, "FINISHED_GOODS")
    : null;
  openModal(
    `Complete Run & Log Batch • ${schedule.productName}`,
    `
      <form id="complete-sched-form" class="form-grid">
        <div style="font-size:13px; color:var(--muted);">
          Marks this scheduled run as <strong>Completed</strong> and posts the recovered bags directly to Production Batches &amp; Finished Stock.
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Completion Date</label>
            <input name="date" type="date" value="${escapeAttr(todayIsoDate())}" required />
          </div>
          <div class="form-field">
            <label>Bags Produced</label>
            <input name="bagsProduced" type="number" min="1" value="${escapeAttr(schedule.targetBags)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Actual Recovered (kg)</label>
            <input name="actualRecoveredKg" type="number" step="any" min="0.1" value="${escapeAttr(schedule.expectedWeightKg)}" required />
          </div>
          <div class="form-field">
            <label>Remarks</label>
            <input name="remarks" value="${escapeAttr(schedule.lineRemarks)}" />
          </div>
        </div>
        <div id="complete-sched-bom-preview">
          ${state ? renderBomDeductionPreviewHtml(matchedBom, schedule.expectedWeightKg, state.rawMaterials || [], "deductFromBom", Boolean(matchedBom)) : ""}
        </div>
        <button id="complete-sched-submit-btn" type="submit" class="btn btn-primary">Complete &amp; Post Batch</button>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#complete-sched-form");
      const previewEl = root.querySelector("#complete-sched-bom-preview");
      const submitBtn = root.querySelector("#complete-sched-submit-btn");

      const refreshPreview = () => {
        if (!state || !previewEl) return;
        const wasChecked = form.deductFromBom ? form.deductFromBom.checked : Boolean(matchedBom);
        const batchKg = Math.max(0.1, Number(form.actualRecoveredKg.value || schedule.expectedWeightKg || 1));
        previewEl.innerHTML = renderBomDeductionPreviewHtml(matchedBom, batchKg, state.rawMaterials || [], "deductFromBom", wasChecked);

        const plan = matchedBom && wasChecked
          ? computeBomStockPlan({ bom: matchedBom, batchWeightKg: batchKg, rawMaterials: state.rawMaterials || [] })
          : null;
        const isBlocked = Boolean(plan && plan.hasMissingOrShort);
        if (submitBtn) {
          submitBtn.disabled = isBlocked;
          submitBtn.textContent = isBlocked
            ? "No Stocks Available — Cannot Complete"
            : "Complete & Post Batch";
        }
        if (form.deductFromBom) {
          form.deductFromBom.onchange = refreshPreview;
        }
        previewEl.querySelector("[data-flag-restock-btn]")?.addEventListener("click", async () => {
          if (!plan || !plan.shortages.length || !actions.flagMaterialsForRestock) return;
          await actions.flagMaterialsForRestock(
            plan.shortages,
            `Schedule ${schedule.productName} (${formatKg(batchKg)} kg)`,
            schedule.id
          );
          refreshPreview();
        });
      };

      form.bagsProduced.oninput = () => {
        form.actualRecoveredKg.value = Number(form.bagsProduced.value || 1) * Number(schedule.bagWeightKg || 25);
        refreshPreview();
      };
      form.actualRecoveredKg.oninput = refreshPreview;
      refreshPreview();

      form.onsubmit = async (e) => {
        e.preventDefault();
        const batchKg = Math.max(0.1, Number(form.actualRecoveredKg.value || schedule.expectedWeightKg || 1));
        if (matchedBom && form.deductFromBom?.checked && state) {
          const checkPlan = computeBomStockPlan({
            bom: matchedBom,
            batchWeightKg: batchKg,
            rawMaterials: state.rawMaterials || []
          });
          if (checkPlan.hasMissingOrShort) {
            if (actions.flagMaterialsForRestock) {
              await actions.flagMaterialsForRestock(
                checkPlan.shortages,
                `Schedule ${schedule.productName} (${formatKg(batchKg)} kg)`,
                schedule.id
              );
            } else {
              actions.showToast?.("No stocks available. Production blocked.");
            }
            refreshPreview();
            return;
          }
        }
        await actions.completeScheduleRun(schedule, {
          date: form.date.value,
          bagsProduced: form.bagsProduced.value,
          actualRecoveredKg: form.actualRecoveredKg.value,
          remarks: form.remarks.value,
          deductFromBom: Boolean(matchedBom && form.deductFromBom?.checked)
        });
      };
    }
  );
}

export function openBatchModal(state, existingBatch, actions, draftOverride = null) {
  const isEdit = Boolean(existingBatch);
  const b = draftOverride || existingBatch || {
    date: todayIsoDate(),
    section: defaultPlantForState(state, state.skus[0]?.section),
    productName: state.skus[0]?.productName || "",
    bagsProduced: 60,
    bagWeightKg: state.skus[0]?.standardBagWeightKg || 25,
    actualRecoveredKg: 60 * (state.skus[0]?.standardBagWeightKg || 25),
    remarks: state.skus[0]?.defaultRemarks || LINE_REMARKS_OPTIONS[0]
  };
  const initialBom = findMatchingBomForProduct(
    state.boms || [],
    b.productName,
    b.section,
    "FINISHED_GOODS",
    true
  );

  openModal(
    isEdit ? `Edit Batch • ${existingBatch.productName}` : "Log Production Batch",
    `
      <form id="batch-form" class="form-grid">
        <div class="form-row-2">
          <div class="form-field">
            <label>Date</label>
            <input name="date" type="date" value="${escapeAttr(b.date)}" required />
          </div>
          <div class="form-field">
            <label>Plant Section</label>
            <select name="section">
              ${getPlantOptions(state, b.section).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === b.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-field">
          <label>Feed Product (SKU)</label>
          ${renderSkuSearchField({ idPrefix: "batch", skus: state.skus, selectedProduct: b.productName })}
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Bags Produced</label>
            <input name="bagsProduced" type="number" min="1" value="${escapeAttr(b.bagsProduced)}" required />
          </div>
          <div class="form-field">
            <label>Bag Weight (kg)</label>
            <input name="bagWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(b.bagWeightKg)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Actual Recovered (kg)</label>
            <input name="actualRecoveredKg" type="number" step="any" min="0.1" value="${escapeAttr(b.actualRecoveredKg)}" required />
          </div>
          <div class="form-field">
            <label>Line Remarks</label>
            <input name="remarks" value="${escapeAttr(b.remarks || "")}" list="batch-rem-dl" />
            <datalist id="batch-rem-dl">${LINE_REMARKS_OPTIONS.map((r) => `<option value="${escapeAttr(r)}"></option>`).join("")}</datalist>
          </div>
        </div>
        ${
          isEdit
            ? `<div id="batch-edit-delta-preview">${renderBomDeltaPreviewHtml(initialBom, existingBatch.actualRecoveredKg, b.actualRecoveredKg, state.rawMaterials || [], Boolean(initialBom))}</div>`
            : `<div id="batch-bom-preview">${renderBomDeductionPreviewHtml(initialBom, b.actualRecoveredKg, state.rawMaterials || [], "deductFromBom", Boolean(initialBom))}</div>`
        }
        <button id="batch-submit-btn" type="submit" class="btn btn-primary">${isEdit ? "Review Materials & Save Changes" : "Review Materials & Save Batch"}</button>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#batch-form");
      const bomPreviewEl = root.querySelector("#batch-bom-preview");
      const deltaPreviewEl = root.querySelector("#batch-edit-delta-preview");
      const submitBtn = root.querySelector("#batch-submit-btn");

      const refreshBomPreview = () => {
        const matched = findMatchingBomForProduct(
          state.boms || [],
          form.productName.value,
          form.section.value,
          "FINISHED_GOODS",
          true
        );
        const batchKg = Math.max(0.1, Number(form.actualRecoveredKg.value || 1));

        if (isEdit && deltaPreviewEl) {
          const wasChecked = form.syncMaterialsDelta ? form.syncMaterialsDelta.checked : Boolean(matched);
          deltaPreviewEl.innerHTML = renderBomDeltaPreviewHtml(
            matched,
            existingBatch.actualRecoveredKg,
            batchKg,
            state.rawMaterials || [],
            wasChecked
          );
          const deltaPlan = matched && wasChecked
            ? computeBomDeltaPlan({
                bom: matched,
                oldWeightKg: existingBatch.actualRecoveredKg,
                newWeightKg: batchKg,
                rawMaterials: state.rawMaterials || []
              })
            : null;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent =
              deltaPlan && deltaPlan.hasChange && deltaPlan.hasMissingOrShort
                ? "Review & Edit Short Materials"
                : "Review Materials & Save Changes";
          }
          if (form.syncMaterialsDelta) {
            form.syncMaterialsDelta.onchange = refreshBomPreview;
          }
          deltaPreviewEl.querySelector("[data-flag-restock-btn]")?.addEventListener("click", async () => {
            if (!deltaPlan || !deltaPlan.shortages.length || !actions.flagMaterialsForRestock) return;
            await actions.flagMaterialsForRestock(
              deltaPlan.shortages,
              `Batch edit ${form.productName.value} (+${formatKg(deltaPlan.deltaKg)} kg)`,
              existingBatch.id
            );
            refreshBomPreview();
          });
          return;
        }

        if (!bomPreviewEl) return;
        const wasChecked = form.deductFromBom ? form.deductFromBom.checked : Boolean(matched);
        bomPreviewEl.innerHTML = renderBomDeductionPreviewHtml(matched, batchKg, state.rawMaterials || [], "deductFromBom", wasChecked);
        const plan = matched && wasChecked
          ? computeBomStockPlan({ bom: matched, batchWeightKg: batchKg, rawMaterials: state.rawMaterials || [] })
          : null;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent =
            plan && plan.hasMissingOrShort
              ? "Review & Edit Short Materials"
              : "Review Materials & Save Batch";
        }
        if (form.deductFromBom) {
          form.deductFromBom.onchange = refreshBomPreview;
        }
        bomPreviewEl.querySelector("[data-flag-restock-btn]")?.addEventListener("click", async () => {
          if (!plan || !plan.shortages.length || !actions.flagMaterialsForRestock) return;
          await actions.flagMaterialsForRestock(
            plan.shortages,
            `Batch ${form.productName.value} (${formatKg(batchKg)} kg)`,
            ""
          );
          refreshBomPreview();
        });
      };

      const recalc = () => {
        form.actualRecoveredKg.value = Number(form.bagsProduced.value || 0) * Number(form.bagWeightKg.value || 25);
        refreshBomPreview();
      };
      form.productName.onchange = () => {
        const sku = state.skus.find((s) => s.productName === form.productName.value);
        if (sku) {
          form.section.value = sku.section;
          form.bagWeightKg.value = sku.standardBagWeightKg;
          if (!isEdit) form.remarks.value = sku.defaultRemarks || LINE_REMARKS_OPTIONS[0];
          recalc();
        } else {
          refreshBomPreview();
        }
      };
      form.section.onchange = refreshBomPreview;
      wireSkuSearchField(root, "batch", state.skus, form);
      form.bagsProduced.oninput = recalc;
      form.bagWeightKg.oninput = recalc;
      form.actualRecoveredKg.oninput = refreshBomPreview;
      refreshBomPreview();

      form.onsubmit = async (e) => {
        e.preventDefault();
        const batchDraft = {
          date: form.date.value,
          section: form.section.value,
          productName: form.productName.value,
          bagsProduced: form.bagsProduced.value,
          bagWeightKg: form.bagWeightKg.value,
          actualRecoveredKg: form.actualRecoveredKg.value,
          remarks: form.remarks.value,
          scheduleRunId: existingBatch?.scheduleRunId || "",
          linkedOrderIds: existingBatch?.linkedOrderIds || [],
          linkedOrderCodes: existingBatch?.linkedOrderCodes || [],
          scheduledForCustomers: existingBatch?.scheduledForCustomers || []
        };
        const batchKg = Math.max(0.1, Number(batchDraft.actualRecoveredKg || 1));
        const matched = findMatchingBomForProduct(
          state.boms || [],
          batchDraft.productName,
          batchDraft.section,
          "FINISHED_GOODS",
          true
        );

        let initialItems = [];
        let defaultApplyChecked = false;
        if (isEdit) {
          const sameProduct =
            String(existingBatch.productName || "").trim().toLowerCase() ===
            String(batchDraft.productName || "").trim().toLowerCase();
          defaultApplyChecked = Boolean(form.syncMaterialsDelta ? form.syncMaterialsDelta.checked : matched);
          if (sameProduct && matched) {
            const dPlan = computeBomDeltaPlan({
              bom: matched,
              oldWeightKg: existingBatch.actualRecoveredKg,
              newWeightKg: batchKg,
              rawMaterials: state.rawMaterials || []
            });
            initialItems = dPlan.adjustments;
          } else if (!sameProduct) {
            const oldBom = findMatchingBomForProduct(
              state.boms || [],
              existingBatch.productName,
              existingBatch.section,
              "FINISHED_GOODS",
              true
            );
            const oldReturnItems = oldBom
              ? computeBomStockPlan({
                  bom: oldBom,
                  batchWeightKg: existingBatch.actualRecoveredKg,
                  rawMaterials: state.rawMaterials || [],
                  addOutputToStock: false
                }).deductions.map((d) => ({
                  ...d,
                  direction: "return",
                  qtyKg: d.requiredKg,
                  deductDeltaKg: -d.requiredKg
                }))
              : [];
            const newDeductItems = matched
              ? computeBomStockPlan({
                  bom: matched,
                  batchWeightKg: batchKg,
                  rawMaterials: state.rawMaterials || [],
                  addOutputToStock: false
                }).deductions.map((d) => ({
                  ...d,
                  direction: "deduct",
                  qtyKg: d.requiredKg,
                  deductDeltaKg: d.requiredKg
                }))
              : [];
            initialItems = [...oldReturnItems, ...newDeductItems];
          }
        } else {
          defaultApplyChecked = Boolean(form.deductFromBom ? form.deductFromBom.checked : matched);
          if (matched) {
            const plan = computeBomStockPlan({
              bom: matched,
              batchWeightKg: batchKg,
              rawMaterials: state.rawMaterials || [],
              addOutputToStock: false
            });
            initialItems = plan.deductions.map((d) => ({
              ...d,
              direction: "deduct",
              qtyKg: d.requiredKg,
              deductDeltaKg: d.requiredKg
            }));
          }
        }

        openBatchMaterialConfirmModal({
          mode: isEdit ? "edit" : "add",
          batchSummary: {
            id: existingBatch?.id || "",
            ...batchDraft
          },
          matchedBom: matched,
          initialItems,
          defaultApplyChecked,
          state,
          actions,
          onBack: () => openBatchModal(state, existingBatch, actions, batchDraft),
          onConfirm: async ({ applyMaterialChanges, customMaterialAdjustments }) => {
            await actions.saveBatch(existingBatch, {
              ...batchDraft,
              deductFromBom: !isEdit && applyMaterialChanges,
              syncMaterialsDelta: isEdit && applyMaterialChanges,
              applyMaterialChanges,
              customMaterialAdjustments
            });
          }
        });
      };
    }
  );
}

export function openBulkBatchModal(actions, state = null) {
  const bulkPlants = resolveWorkspacePlants(state || {});
  const defaultSec = defaultPlantForState(state || {});
  openModal(
    "Bulk Paste Import Batches",
    `
      <form id="bulk-batch-form" class="form-grid">
        <div style="font-size:12px; color:var(--muted); line-height:1.45;">
          Paste rows from Excel/Sheets (Tab or Comma separated). Format:<br/>
          <code>Date (YYYY-MM-DD), Section, Product Name, Bags, BagKg, ActualKg, Remarks</code>
        </div>
        <div class="form-field">
          <label>Default Section (when omitted)</label>
          <select name="defaultSection">
            ${bulkPlants.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === defaultSec ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>Batch Rows</label>
          <textarea name="rawText" rows="7" placeholder="${todayIsoDate()}, ${escapeAttr(defaultSec)}, Hog Starter Crumble, 60, 25, 1495, MIXING/CONVEYOR" required style="font-family:monospace; font-size:12px; padding:10px; border:1px solid var(--border); border-radius:10px;"></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Import Validated Batches</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#bulk-batch-form");
      form.onsubmit = async (e) => {
        e.preventDefault();
        await actions.bulkImportBatches(form.rawText.value, form.defaultSection.value);
      };
    }
  );
}

export function openRawMaterialModal(existingMat, actions, opts = {}) {
  const isEdit = Boolean(existingMat);
  const requestedSector = opts?.defaultSector || "MACRO";
  const isLiquidPreset = !isEdit && requestedSector === "LIQUID";
  const initialSector = existingMat
    ? inferMaterialSector(existingMat).id
    : MATERIAL_SECTOR_OPTIONS.some((s) => s.id === requestedSector)
      ? requestedSector
      : "MACRO";
  const defaultCategoryForSector = isLiquidPreset
    ? "Liquids & Oils"
    : initialSector === "PREMIX" || initialSector === "BASEMIX" || initialSector.startsWith("MICRO_")
      ? "Premix & Additives"
      : RAW_CATEGORIES[0];
  const m = existingMat || {
    name: "",
    category: defaultCategoryForSector,
    currentStockKg: initialSector === "PREMIX" ? 200 : initialSector === "BASEMIX" ? 500 : 1000,
    reorderThresholdKg: initialSector === "PREMIX" ? 50 : initialSector === "BASEMIX" ? 150 : 300,
    usageSharePct: initialSector === "PREMIX" ? 1 : initialSector === "BASEMIX" ? 10 : 10,
    leadTimeDays: 3,
    safetyDays: 2,
    supplierName: formatSupplierTagForSector(initialSector, ""),
    alertsEnabled: true,
    lastRestockedDate: todayIsoDate()
  };

  const modalTitle = isEdit
    ? `Edit Material • ${m.name}`
    : initialSector === "BASEMIX"
      ? "Add Basemix Material"
      : initialSector === "PREMIX"
        ? "Add Premix Material"
        : isLiquidPreset
          ? "Add Liquid / Oil Material"
          : "Add Raw Material";
  const namePlaceholder =
    initialSector === "BASEMIX"
      ? "e.g., Swine Grower Basemix"
      : initialSector === "PREMIX"
        ? "e.g., Swine Vitamin Premix"
        : isLiquidPreset
          ? "e.g., Coco Oil or Cane Molasses"
          : "e.g., Whole Yellow Corn";
  const submitLabel = isEdit
    ? "Save Material Changes"
    : initialSector === "BASEMIX"
      ? "Add Basemix Material"
      : initialSector === "PREMIX"
        ? "Add Premix Material"
        : isLiquidPreset
          ? "Add Liquid Material"
          : "Add Raw Material";

  openModal(
    modalTitle,
    `
      <form id="raw-form" class="form-grid">
        <div class="form-row-2">
          <div class="form-field">
            <label>Material Name</label>
            <input name="name" value="${escapeAttr(m.name)}" placeholder="${escapeAttr(namePlaceholder)}" required />
          </div>
          <div class="form-field">
            <label style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <span>Material Group / Sector</span>
              <span id="raw-sector-badge-preview"></span>
            </label>
            <select name="materialSector" id="raw-sector-select">
              ${MATERIAL_SECTOR_OPTIONS.map(
                (s) => `<option value="${escapeAttr(s.id)}" ${s.id === initialSector ? "selected" : ""}>${escapeAttr(s.label)}</option>`
              ).join("")}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Category</label>
            <select name="category">
              ${RAW_CATEGORIES.map((c) => `<option value="${escapeAttr(c)}" ${c === m.category ? "selected" : ""}>${escapeAttr(c)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>Sector / Supplier Tag</label>
            <input name="supplierName" value="${escapeAttr(m.supplierName || "")}" placeholder="e.g., Basemix Materials, Premix Materials, Micro • Fast Moving" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Current Stock (kg)</label>
            <input name="currentStockKg" type="number" step="any" min="0" value="${escapeAttr(m.currentStockKg)}" required />
          </div>
          <div class="form-field">
            <label>Reorder Threshold (kg)</label>
            <input name="reorderThresholdKg" type="number" step="any" min="0" value="${escapeAttr(m.reorderThresholdKg)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Fallback Usage Share (%)</label>
            <input name="usageSharePct" type="number" step="any" min="0.1" max="100" value="${escapeAttr(m.usageSharePct)}" required />
          </div>
          <div class="form-field">
            <label>Lead Time (days)</label>
            <input name="leadTimeDays" type="number" min="1" max="60" value="${escapeAttr(m.leadTimeDays)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Safety Days</label>
            <input name="safetyDays" type="number" min="0" max="30" value="${escapeAttr(m.safetyDays)}" required />
          </div>
          <div class="form-field">
            <label>Last Restocked Date</label>
            <input name="lastRestockedDate" type="date" value="${escapeAttr(m.lastRestockedDate || todayIsoDate())}" />
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <label style="font-size:13px;"><input type="checkbox" name="alertsEnabled" ${m.alertsEnabled !== false ? "checked" : ""} /> Alerts Enabled</label>
        </div>
        <button type="submit" class="btn btn-primary">${submitLabel}</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#raw-form");
      const sectorSel = form.materialSector;
      const badgePreview = root.querySelector("#raw-sector-badge-preview");

      const refreshBadgePreview = () => {
        if (!badgePreview) return;
        const previewMeta = getMaterialSectorBadgeMeta({
          sector: sectorSel?.value || initialSector,
          category: form.category?.value || m.category,
          supplierName: form.supplierName?.value || "",
          name: form.name?.value || ""
        });
        badgePreview.innerHTML = `<span class="pill ${previewMeta.pillClass}" style="padding:1px 7px; font-size:10px;">${escapeAttr(previewMeta.shortLabel)}</span>`;
      };

      if (sectorSel) {
        sectorSel.onchange = () => {
          const nextSec = sectorSel.value;
          if (!isEdit && (nextSec === "PREMIX" || nextSec === "BASEMIX")) {
            form.category.value = "Premix & Additives";
          } else if (!isEdit && nextSec === "MACRO" && form.category.value === "Premix & Additives") {
            form.category.value = RAW_CATEGORIES[0];
          }
          form.supplierName.value = formatSupplierTagForSector(nextSec, form.supplierName.value);
          refreshBadgePreview();
        };
      }
      if (form.category) {
        form.category.onchange = refreshBadgePreview;
      }
      refreshBadgePreview();

      form.onsubmit = async (e) => {
        e.preventDefault();
        const selectedSector = form.materialSector?.value || initialSector;
        const supplierTag = formatSupplierTagForSector(selectedSector, form.supplierName.value);
        await actions.saveRawMaterial(existingMat, {
          name: form.name.value,
          category: form.category.value,
          currentStockKg: form.currentStockKg.value,
          reorderThresholdKg: form.reorderThresholdKg.value,
          usageSharePct: form.usageSharePct.value,
          leadTimeDays: form.leadTimeDays.value,
          safetyDays: form.safetyDays.value,
          supplierName: supplierTag,
          alertsEnabled: form.alertsEnabled.checked,
          lastRestockedDate: form.lastRestockedDate.value
        });
      };
    }
  );
}

export function openQuickSectorModal(mat, actions) {
  const currentMeta = getMaterialSectorBadgeMeta(mat);
  const currentSector = inferMaterialSector(mat).id;
  const choices = [
    { id: "MACRO", sectorId: "MACRO", label: "Macro Materials", shortLabel: "MACRO", pillClass: "pill-macro" },
    { id: "MICRO_FAST", sectorId: "MICRO_FAST", label: "Micro • Fast Moving", shortLabel: "MICRO FAST", pillClass: "pill-micro-fast" },
    { id: "MICRO_SLOW", sectorId: "MICRO_SLOW", label: "Micro • Slow Moving", shortLabel: "MICRO SLOW", pillClass: "pill-micro-slow" },
    { id: "MICRO_NON_MOVING", sectorId: "MICRO_NON_MOVING", label: "Micro • Non-Moving / Trial", shortLabel: "NON-MOVING", pillClass: "pill-micro-nonmoving" },
    { id: "LIQUID", sectorId: currentSector === "PREMIX" || currentSector === "BASEMIX" ? "MACRO" : currentSector, category: "Liquids & Oils", label: "Liquid / Oil", shortLabel: "LIQUID", pillClass: "pill-liquid" },
    { id: "PREMIX", sectorId: "PREMIX", category: "Premix & Additives", label: "Premix Materials", shortLabel: "PREMIX", pillClass: "pill-premix" },
    { id: "BASEMIX", sectorId: "BASEMIX", category: "Premix & Additives", label: "Basemix Materials", shortLabel: "BASEMIX", pillClass: "pill-basemix" }
  ];

  openModal(
    `Change Sector • ${mat.name}`,
    `
      <div style="display:grid; gap:12px;">
        <div style="font-size:12.5px; color:var(--muted); display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
          <span>Current badge:</span>
          <span class="pill ${currentMeta.pillClass}" style="padding:1px 8px; font-size:10.5px;">${escapeAttr(currentMeta.shortLabel)}</span>
          <span>(${escapeAttr(currentMeta.label)})</span>
        </div>
        <div style="display:grid; gap:8px;">
          ${choices
            .map((c) => {
              const isCurrent = currentMeta.id === c.id;
              return `<button type="button" class="btn" data-pick-sector="${escapeAttr(c.id)}" style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; ${isCurrent ? "border-color:var(--emerald); background:#f0fdf4;" : ""}">
                <span style="display:flex; align-items:center; gap:10px;">
                  <span class="pill ${c.pillClass}" style="padding:2px 9px; font-size:10.5px; min-width:92px; text-align:center;">${escapeAttr(c.shortLabel)}</span>
                  <strong>${escapeAttr(c.label)}</strong>
                </span>
                <span style="font-size:11px; color:var(--muted);">${isCurrent ? "Current" : "Select"}</span>
              </button>`;
            })
            .join("")}
        </div>
      </div>
    `,
    (root) => {
      root.querySelectorAll("[data-pick-sector]").forEach((btn) => {
        btn.onclick = async () => {
          const picked = choices.find((c) => c.id === btn.dataset.pickSector);
          if (!picked) return;
          const nextSupplier = formatSupplierTagForSector(picked.sectorId, mat.supplierName);
          const nextCategory =
            picked.category ||
            (picked.id !== "LIQUID" && mat.category === "Liquids & Oils"
              ? picked.sectorId === "MACRO"
                ? RAW_CATEGORIES[0]
                : "Premix & Additives"
              : mat.category);
          btn.disabled = true;
          await actions.saveRawMaterial(mat, {
            ...mat,
            category: nextCategory,
            supplierName: nextSupplier,
            lastRestockedDate: mat.lastRestockedDate || todayIsoDate()
          });
        };
      });
    }
  );
}

export function openAdjustRawModal(mat, actions) {
  openModal(
    `Adjust Stock • ${mat.name}`,
    `
      <form id="adjust-raw-form" class="form-grid">
        <div style="font-size:13px; color:var(--muted);">Current on-hand stock: <strong>${Number(mat.currentStockKg || 0).toLocaleString()} kg</strong></div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Adjustment Mode</label>
            <select name="mode">
              <option value="add">+ Restock Received (kg)</option>
              <option value="sub">- Manual Consume / Issue (kg)</option>
            </select>
          </div>
          <div class="form-field">
            <label>Amount (kg)</label>
            <input name="amountKg" type="number" step="any" min="0.1" value="100" required />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Apply Stock Update</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#adjust-raw-form");
      form.onsubmit = async (e) => {
        e.preventDefault();
        const amt = Number(form.amountKg.value || 0);
        const delta = form.mode.value === "sub" ? -amt : amt;
        await actions.adjustRawMaterialStock(mat, delta);
      };
    }
  );
}

export function openBomModal(state, existingBom, actions, opts = {}) {
  const isEdit = Boolean(existingBom?.id);
  const stagedNewMaterials = [];
  let selectedBomType = existingBom
    ? inferBomType(existingBom)
    : opts?.defaultBomType && ["PREMIX", "BASEMIX", "FINISHED_GOODS"].includes(opts.defaultBomType)
      ? opts.defaultBomType
      : "FINISHED_GOODS";

  const initialPool = buildUnifiedBomMaterialList({
    rawMaterials: state.rawMaterials || [],
    boms: state.boms || [],
    existingBom,
    draftLines: []
  });

  const existingPremixNames = Array.from(
    new Set([
      ...(state.rawMaterials || []).filter((m) => inferMaterialSector(m).isPremix).map((m) => m.name),
      ...(state.boms || []).filter((x) => inferBomType(x) === "PREMIX").map((x) => x.productName)
    ])
  ).filter(Boolean).sort((a, b) => a.localeCompare(b));

  const existingBasemixNames = Array.from(
    new Set([
      ...(state.rawMaterials || []).filter((m) => inferMaterialSector(m).isBasemix).map((m) => m.name),
      ...(state.boms || []).filter((x) => inferBomType(x) === "BASEMIX").map((x) => x.productName)
    ])
  ).filter(Boolean).sort((a, b) => a.localeCompare(b));

  const defaultBatchBase =
    selectedBomType === "PREMIX" ? 100 : selectedBomType === "BASEMIX" ? 500 : 1000;

  const b = existingBom
    ? {
        ...existingBom,
        notes: stripBomTypeTag(existingBom.notes)
      }
    : {
        productName: selectedBomType === "FINISHED_GOODS" ? state.skus[0]?.productName || "" : "",
        section: defaultPlantForState(state, state.skus[0]?.section),
        batchBaseKg: defaultBatchBase,
        yieldLossPct: 1.5,
        notes: "",
        lines: initialPool.slice(0, 2).map((m) => ({
          materialId: m.id,
          materialName: m.name,
          category: m.category,
          inclusionPct: 25
        }))
      };
  let entryMode = "PCT"; // "PCT" | "KG"
  let draftLines = (
    b.lines && b.lines.length
      ? b.lines
      : [
          {
            materialId: initialPool[0]?.id || "",
            materialName: initialPool[0]?.name || "",
            category: initialPool[0]?.category || RAW_CATEGORIES[0],
            inclusionPct: 50
          }
        ]
  ).map((l) => ({
    ...l,
    amountKg: Number(((Math.max(0, Number(l.inclusionPct || 0)) / 100) * Math.max(1, Number(b.batchBaseKg || defaultBatchBase))).toFixed(2))
  }));

  const getCurrentOutputName = (form) => {
    if (!form) return String(b.productName || "").trim();
    if (selectedBomType === "FINISHED_GOODS") {
      return String(form.productName?.value || "").trim();
    }
    return String(form.mixName?.value || "").trim();
  };

  const getUnifiedMaterials = (formRef = null) => {
    const base = buildUnifiedBomMaterialList({
      rawMaterials: state.rawMaterials || [],
      boms: state.boms || [],
      existingBom,
      draftLines,
      extraMaterials: stagedNewMaterials
    });
    if (selectedBomType === "PREMIX" || selectedBomType === "BASEMIX") {
      const selfLower = getCurrentOutputName(formRef).toLowerCase();
      if (selfLower) {
        return base.filter((m) => m.name.toLowerCase() !== selfLower);
      }
    }
    return base;
  };

  const matOptions = (selectedName, unifiedMaterials) => {
    const selectedClean = String(selectedName || "").trim();
    const byLower = new Map(unifiedMaterials.map((m) => [m.name.toLowerCase(), m]));
    const list = [...unifiedMaterials];
    if (selectedClean && !byLower.has(selectedClean.toLowerCase())) {
      const kindMeta = getIngredientKindMeta({ name: selectedClean });
      list.unshift({
        id: "",
        name: selectedClean,
        category: RAW_CATEGORIES[0],
        sector: inferMaterialSector({ name: selectedClean }),
        ingredientKind: kindMeta.id,
        movementTag: "CUSTOM",
        defaultInclusionPct: 1,
        currentStockKg: 0,
        inInventory: false,
        sourceLabel: "Custom"
      });
    }
    return list
      .map((m) => {
        const km = getIngredientKindMeta(m.ingredientKind || m);
        const tag = m.inInventory ? `Added • ${formatKg(m.currentStockKg)} kg` : m.sourceLabel;
        return `<option value="${escapeAttr(m.name)}" ${m.name.toLowerCase() === selectedClean.toLowerCase() ? "selected" : ""}>[${km.shortLabel}] ${escapeAttr(m.name)} (${escapeAttr(tag)})</option>`;
      })
      .join("");
  };

  const initialMeta = getBomTypeMeta(selectedBomType);
  openModal(
    isEdit ? `Edit ${initialMeta.label} • ${b.productName}` : `Create ${initialMeta.label}`,
    `
      <form id="bom-form" class="form-grid" novalidate>
        <div class="form-field">
          <label>Production Stage / BOM Type</label>
          <div id="bom-type-selector" class="bom-type-selector">
            <button type="button" class="bom-type-option ${selectedBomType === "PREMIX" ? "active-premix" : ""}" data-bom-type-opt="PREMIX">
              <strong><span class="pill pill-premix" style="padding:1px 6px; font-size:9.5px;">STAGE 1</span> Premix BOM</strong>
              <span>Raw &amp; micro → Premix stock</span>
            </button>
            <button type="button" class="bom-type-option ${selectedBomType === "BASEMIX" ? "active-basemix" : ""}" data-bom-type-opt="BASEMIX">
              <strong><span class="pill pill-basemix" style="padding:1px 6px; font-size:9.5px;">STAGE 2</span> Basemix BOM</strong>
              <span>Raw, liquids &amp; premix → Basemix stock</span>
            </button>
            <button type="button" class="bom-type-option ${selectedBomType === "FINISHED_GOODS" ? "active-fg" : ""}" data-bom-type-opt="FINISHED_GOODS">
              <strong><span class="pill pill-fg" style="padding:1px 6px; font-size:9.5px;">STAGE 3</span> Finished Goods</strong>
              <span>Raw, liquids &amp; basemix → Finished SKU</span>
            </button>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <div id="bom-fg-target-wrap" class="${selectedBomType === "FINISHED_GOODS" ? "" : "hidden"}">
              <label>Feed Product (SKU)</label>
              ${renderSkuSearchField({ idPrefix: "bom", skus: state.skus, selectedProduct: b.productName, required: selectedBomType === "FINISHED_GOODS" })}
            </div>
            <div id="bom-mix-target-wrap" class="${selectedBomType === "FINISHED_GOODS" ? "hidden" : ""}">
              <label id="bom-mix-name-label">${selectedBomType === "BASEMIX" ? "Basemix Output Name *" : "Premix Output Name *"}</label>
              <input name="mixName" id="bom-mix-name-input" value="${selectedBomType === "FINISHED_GOODS" ? "" : escapeAttr(b.productName)}" list="bom-mix-name-dl" placeholder="${selectedBomType === "BASEMIX" ? "e.g., Swine Grower Basemix" : "e.g., Swine Vitamin Premix"}" autocomplete="off" />
              <datalist id="bom-mix-name-dl">
                ${(selectedBomType === "BASEMIX" ? existingBasemixNames : existingPremixNames)
                  .map((nm) => `<option value="${escapeAttr(nm)}"></option>`)
                  .join("")}
              </datalist>
              <div id="bom-mix-sync-hint" style="font-size:11px; color:var(--muted); margin-top:3px;">
                Saving auto-syncs this ${selectedBomType === "BASEMIX" ? "Basemix" : "Premix"} into Materials so it is immediately selectable in ${selectedBomType === "BASEMIX" ? "Finished Goods" : "Basemix & Finished Goods"} BOMs.
              </div>
            </div>
          </div>
          <div class="form-field">
            <label>Plant Section</label>
            <select name="section">
              ${getPlantOptions(state, b.section).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === b.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Batch Base Size (kg)</label>
            <input name="batchBaseKg" type="number" step="any" min="0.1" value="${escapeAttr(b.batchBaseKg)}" required />
          </div>
          <div class="form-field">
            <label>Yield Loss (%)</label>
            <input name="yieldLossPct" type="number" step="any" min="0" max="50" value="${escapeAttr(b.yieldLossPct)}" required />
          </div>
        </div>
        <div class="form-field">
          <div class="bom-toolbar">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <label style="margin:0;">Ingredient Lines (<span id="bom-total-pct">0</span>)</label>
              <div class="bom-mode-toggle" role="group" aria-label="Ingredient input unit">
                <button id="bom-mode-pct-btn" type="button" class="bom-mode-btn active" title="Enter inclusion percentage (%)">% Percent</button>
                <button id="bom-mode-kg-btn" type="button" class="bom-mode-btn" title="Enter exact weight in kg per batch">kg Weight</button>
              </div>
            </div>
            <div class="bom-toolbar-actions">
              <button id="bom-pick-materials-btn" type="button" class="btn btn-sm">Pick Materials (${initialPool.length})</button>
              <button id="bom-new-mat-btn" type="button" class="btn btn-sm">+ New Raw</button>
              <button id="bom-new-premix-btn" type="button" class="btn btn-sm">+ New Premix</button>
              <button id="bom-new-basemix-btn" type="button" class="btn btn-sm">+ New Basemix</button>
              <button id="bom-add-all-btn" type="button" class="btn btn-sm">+ Add All (${initialPool.length})</button>
              <button id="bom-add-line-btn" type="button" class="btn btn-sm">+ Add Row</button>
              <button id="bom-balance-btn" type="button" class="btn btn-sm hidden">Scale to 100%</button>
            </div>
          </div>
          <div id="bom-mode-hint" style="font-size:11px; color:var(--muted); margin-top:4px;"></div>

          <div id="bom-new-mat-drawer" class="sku-csv-dropzone hidden" style="margin-top:8px; padding:10px 12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:12px;">Add New Raw / Liquid / Premix / Basemix (Saves to Inventory &amp; Future BOMs)</strong>
              <button id="bom-new-mat-close-btn" type="button" class="btn btn-sm">Hide</button>
            </div>
            <div class="form-row-2">
              <div class="form-field">
                <label for="bom-nm-name">Material Name *</label>
                <input id="bom-nm-name" type="text" placeholder="e.g., Grower Basemix, Swine Premix, or Coco Oil" />
              </div>
              <div class="form-field">
                <label for="bom-nm-sector">Material Group / Sector</label>
                <select id="bom-nm-sector">
                  ${MATERIAL_SECTOR_OPTIONS.map((s) => `<option value="${escapeAttr(s.id)}">${escapeAttr(s.label)}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-field">
                <label for="bom-nm-cat">Category</label>
                <select id="bom-nm-cat">
                  ${RAW_CATEGORIES.map((c) => `<option value="${escapeAttr(c)}">${escapeAttr(c)}</option>`).join("")}
                </select>
              </div>
              <div class="form-field">
                <label for="bom-nm-supplier">Supplier / Sector Note</label>
                <input id="bom-nm-supplier" type="text" placeholder="e.g., Basemix Materials or Premix Materials" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-field">
                <label for="bom-nm-stock">Current Stock (kg)</label>
                <input id="bom-nm-stock" type="number" step="any" min="0" value="500" />
              </div>
              <div class="form-field">
                <label for="bom-nm-pct">Inclusion in This BOM (%)</label>
                <input id="bom-nm-pct" type="number" step="any" min="0.01" max="100" value="5" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-field">
                <label for="bom-nm-reorder">Reorder Threshold (kg)</label>
                <input id="bom-nm-reorder" type="number" step="any" min="0" value="200" />
              </div>
              <div style="display:flex; align-items:end; justify-content:flex-end;">
                <button id="bom-new-mat-save-btn" type="button" class="btn btn-primary btn-sm">Save Material &amp; Add to BOM</button>
              </div>
            </div>
          </div>

          <div id="bom-picker-drawer" class="sku-search-panel hidden" style="margin-top:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:12px;">Pick Ingredients (Raw, Liquids, Premix, Basemix &amp; Catalog)</strong>
              <button id="bom-picker-close-btn" type="button" class="btn btn-sm">Done</button>
            </div>
            <div id="bom-picker-chips" class="chip-row" style="margin:0;"></div>
            <div class="form-row-2">
              <input id="bom-picker-search" type="search" placeholder="Search raw, liquid, premix, basemix..." />
              <input id="bom-picker-pct" type="number" step="any" min="0.01" max="100" placeholder="Optional % override (blank = default)" />
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <span id="bom-picker-count" style="font-size:11px; color:var(--muted);"></span>
              <div class="bom-toolbar-actions">
                <button id="bom-picker-add-selected-btn" type="button" class="btn btn-primary btn-sm" disabled>Add Selected (0)</button>
                <button id="bom-picker-add-visible-btn" type="button" class="btn btn-sm">Add All Matching</button>
              </div>
            </div>
            <div id="bom-picker-list" class="bom-picker-list"></div>
          </div>

          <div id="bom-quick-mix-bar" class="bom-quick-mix-bar">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:12px;">Quick Apply Premix / Basemix</strong>
              <span id="bom-quick-mix-count" style="font-size:11px; color:var(--muted);"></span>
            </div>
            <div class="bom-quick-mix-row">
              <select id="bom-quick-mix-select" aria-label="Select Premix or Basemix to apply">
                <option value="">Select a Premix or Basemix...</option>
              </select>
              <button id="bom-quick-mix-search-btn" type="button" class="btn btn-sm">🔍 Search</button>
              <button id="bom-quick-mix-apply-btn" type="button" class="btn btn-primary btn-sm">+ Apply</button>
            </div>
            <div id="bom-quick-mix-search-box" class="sku-search-panel hidden" style="margin-top:0;">
              <div class="chip-row" id="bom-quick-mix-chips" style="margin:0;"></div>
              <div class="sku-search-input-row">
                <input id="bom-quick-mix-search-input" type="search" class="sku-search-input" placeholder="Search Premix or Basemix name, stock, or From Production..." autocomplete="off" />
                <button id="bom-quick-mix-search-hide" type="button" class="btn btn-sm">Hide</button>
              </div>
              <div id="bom-quick-mix-search-results" class="sku-search-results"></div>
            </div>
          </div>

          <div id="bom-total-indicator" class="bom-summary-indicator"></div>
          <div id="bom-lines-box" style="display:grid; gap:8px; margin-top:6px; max-height:340px; overflow-y:auto; padding-right:2px;"></div>
        </div>
        <div class="form-field">
          <label>Formula Notes</label>
          <input name="notes" value="${escapeAttr(b.notes || "")}" placeholder="Optional formulation notes" />
        </div>
        <button id="bom-submit-btn" type="submit" class="btn btn-primary">Save ${escapeAttr(initialMeta.label)}</button>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#bom-form");
      const fgTargetWrap = root.querySelector("#bom-fg-target-wrap");
      const mixTargetWrap = root.querySelector("#bom-mix-target-wrap");
      const mixNameLabel = root.querySelector("#bom-mix-name-label");
      const mixNameInp = root.querySelector("#bom-mix-name-input");
      const mixNameDl = root.querySelector("#bom-mix-name-dl");
      const mixSyncHint = root.querySelector("#bom-mix-sync-hint");
      const submitBtn = root.querySelector("#bom-submit-btn");
      const modalTitleEl = root.querySelector(".modal-head h3");

      const linesBox = root.querySelector("#bom-lines-box");
      const totalLabel = root.querySelector("#bom-total-pct");
      const indicatorEl = root.querySelector("#bom-total-indicator");
      const pickBtn = root.querySelector("#bom-pick-materials-btn");
      const newMatBtn = root.querySelector("#bom-new-mat-btn");
      const newPremixBtn = root.querySelector("#bom-new-premix-btn");
      const newBasemixBtn = root.querySelector("#bom-new-basemix-btn");
      const addAllBtn = root.querySelector("#bom-add-all-btn");
      const balanceBtn = root.querySelector("#bom-balance-btn");
      const modePctBtn = root.querySelector("#bom-mode-pct-btn");
      const modeKgBtn = root.querySelector("#bom-mode-kg-btn");
      const modeHintEl = root.querySelector("#bom-mode-hint");

      const quickMixSelect = root.querySelector("#bom-quick-mix-select");
      const quickMixCountEl = root.querySelector("#bom-quick-mix-count");
      const quickMixSearchBtn = root.querySelector("#bom-quick-mix-search-btn");
      const quickMixApplyBtn = root.querySelector("#bom-quick-mix-apply-btn");
      const quickMixSearchBox = root.querySelector("#bom-quick-mix-search-box");
      const quickMixChipsEl = root.querySelector("#bom-quick-mix-chips");
      const quickMixSearchInp = root.querySelector("#bom-quick-mix-search-input");
      const quickMixSearchHide = root.querySelector("#bom-quick-mix-search-hide");
      const quickMixResultsEl = root.querySelector("#bom-quick-mix-search-results");
      let quickMixFilter = "all"; // all | premix | basemix | from_prod
      let quickMixQuery = "";

      const newMatDrawer = root.querySelector("#bom-new-mat-drawer");
      const nmNameInp = root.querySelector("#bom-nm-name");
      const nmSectorSel = root.querySelector("#bom-nm-sector");
      const nmCatSel = root.querySelector("#bom-nm-cat");
      const nmStockInp = root.querySelector("#bom-nm-stock");
      const nmPctInp = root.querySelector("#bom-nm-pct");
      const nmReorderInp = root.querySelector("#bom-nm-reorder");
      const nmSupplierInp = root.querySelector("#bom-nm-supplier");
      const nmSaveBtn = root.querySelector("#bom-new-mat-save-btn");

      const syncBomTypeUi = () => {
        const meta = getBomTypeMeta(selectedBomType);
        root.querySelectorAll("[data-bom-type-opt]").forEach((btn) => {
          const t = btn.dataset.bomTypeOpt;
          btn.classList.remove("active-premix", "active-basemix", "active-fg");
          if (t === selectedBomType) {
            btn.classList.add(t === "PREMIX" ? "active-premix" : t === "BASEMIX" ? "active-basemix" : "active-fg");
          }
        });
        const isFg = selectedBomType === "FINISHED_GOODS";
        fgTargetWrap.classList.toggle("hidden", !isFg);
        mixTargetWrap.classList.toggle("hidden", isFg);
        if (form.productName) form.productName.required = isFg;
        if (!isFg) {
          mixNameLabel.textContent = selectedBomType === "BASEMIX" ? "Basemix Output Name *" : "Premix Output Name *";
          mixNameInp.placeholder = selectedBomType === "BASEMIX" ? "e.g., Swine Grower Basemix" : "e.g., Swine Vitamin Premix";
          const optsList = selectedBomType === "BASEMIX" ? existingBasemixNames : existingPremixNames;
          mixNameDl.innerHTML = optsList.map((nm) => `<option value="${escapeAttr(nm)}"></option>`).join("");
          mixSyncHint.textContent =
            selectedBomType === "BASEMIX"
              ? "Saving auto-syncs this Basemix into Materials so it is immediately selectable in Finished Goods BOMs."
              : "Saving auto-syncs this Premix into Materials so it is immediately selectable in Basemix & Finished Goods BOMs.";
          if (!isEdit && [100, 500, 1000].includes(Number(form.batchBaseKg.value))) {
            form.batchBaseKg.value = selectedBomType === "PREMIX" ? 100 : 500;
          }
        } else if (!isEdit && [100, 500].includes(Number(form.batchBaseKg.value))) {
          form.batchBaseKg.value = 1000;
        }
        submitBtn.textContent = `Save ${meta.label}`;
        if (modalTitleEl && !isEdit) modalTitleEl.textContent = `Create ${meta.label}`;
        renderLines();
      };

      const openNewMaterialDrawer = (presetSector = null) => {
        if (presetSector && nmSectorSel) {
          nmSectorSel.value = presetSector;
          if (presetSector === "BASEMIX") {
            nmCatSel.value = "Premix & Additives";
            nmSupplierInp.value = "Basemix Materials";
            if (!nmPctInp.value || Number(nmPctInp.value) === 5) nmPctInp.value = "10";
          } else if (presetSector === "PREMIX") {
            nmCatSel.value = "Premix & Additives";
            nmSupplierInp.value = "Premix Materials";
            if (!nmPctInp.value || Number(nmPctInp.value) === 5) nmPctInp.value = "1";
          } else if (presetSector === "MACRO" && nmCatSel.value === "Premix & Additives") {
            nmCatSel.value = RAW_CATEGORIES[0];
          }
        }
        newMatDrawer.classList.remove("hidden");
        pickerDrawer.classList.add("hidden");
        nmNameInp.focus();
      };

      if (nmSectorSel) {
        nmSectorSel.onchange = () => {
          const sec = nmSectorSel.value;
          if (sec === "PREMIX" || sec === "BASEMIX") {
            nmCatSel.value = "Premix & Additives";
          } else if (sec === "MACRO" && nmCatSel.value === "Premix & Additives") {
            nmCatSel.value = RAW_CATEGORIES[0];
          }
          nmSupplierInp.value = formatSupplierTagForSector(sec, nmSupplierInp.value);
        };
      }

      const pickerDrawer = root.querySelector("#bom-picker-drawer");
      const pickerChipsEl = root.querySelector("#bom-picker-chips");
      const pickerSearchInp = root.querySelector("#bom-picker-search");
      const pickerPctInp = root.querySelector("#bom-picker-pct");
      const pickerCountEl = root.querySelector("#bom-picker-count");
      const pickerListEl = root.querySelector("#bom-picker-list");
      const pickerAddSelBtn = root.querySelector("#bom-picker-add-selected-btn");
      const pickerAddVisBtn = root.querySelector("#bom-picker-add-visible-btn");

      let pickerSource = "all"; // all | added | catalog | macro | micro | liquid | premix | basemix
      let pickerQuery = "";
      const pickerSelectedLower = new Set();
      let activeMatSearchIdx = null;
      let activeMatSearchQuery = "";

      const matchesPickerSource = (m, src) => {
        if (src === "added") return m.inInventory;
        if (src === "catalog") return !m.inInventory;
        if (src === "macro") return !m.sector.isMicro && !m.sector.isPremix && !m.sector.isBasemix;
        if (src === "micro") return m.sector.isMicro;
        if (src === "liquid") return (m.ingredientKind || classifyIngredientKind(m)) === "LIQUID";
        if (src === "premix") return m.sector.isPremix;
        if (src === "basemix") return m.sector.isBasemix;
        return true;
      };

      const appendUnifiedMaterial = (mat, pctOverride = null) => {
        if (!mat) return;
        const batchBaseKg = Math.max(1, Number(form.batchBaseKg.value || 1000));
        if (entryMode === "KG") {
          const kgVal =
            pctOverride !== null && Number.isFinite(pctOverride) && pctOverride > 0
              ? Number(pctOverride)
              : Number((((Math.min(100, Math.max(0.1, Number(mat.defaultInclusionPct || 1)))) / 100) * batchBaseKg).toFixed(2));
          draftLines.push({
            materialId: mat.id || "",
            materialName: mat.name,
            category: mat.category || RAW_CATEGORIES[0],
            inclusionPct: batchBaseKg > 0 ? Number(((kgVal / batchBaseKg) * 100).toFixed(4)) : 0,
            amountKg: kgVal,
            notes: mat.sector?.isBasemix ? "Basemix Materials" : mat.sector?.isPremix ? "Premix Materials" : mat.movementTag || ""
          });
          return;
        }
        const pct = pctOverride !== null && Number.isFinite(pctOverride) && pctOverride > 0
          ? Math.min(100, Number(pctOverride))
          : Math.min(100, Math.max(0.1, Number(mat.defaultInclusionPct || 1)));
        draftLines.push({
          materialId: mat.id || "",
          materialName: mat.name,
          category: mat.category || RAW_CATEGORIES[0],
          inclusionPct: pct,
          amountKg: Number(((pct / 100) * batchBaseKg).toFixed(2)),
          notes: mat.sector?.isBasemix ? "Basemix Materials" : mat.sector?.isPremix ? "Premix Materials" : mat.movementTag || ""
        });
      };

      const renderPicker = () => {
        if (pickerDrawer.classList.contains("hidden")) return;
        const unifiedMaterials = getUnifiedMaterials(form);
        const usedLower = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));

        const counts = {
          all: unifiedMaterials.length,
          added: unifiedMaterials.filter((m) => matchesPickerSource(m, "added")).length,
          catalog: unifiedMaterials.filter((m) => matchesPickerSource(m, "catalog")).length,
          macro: unifiedMaterials.filter((m) => matchesPickerSource(m, "macro")).length,
          micro: unifiedMaterials.filter((m) => matchesPickerSource(m, "micro")).length,
          liquid: unifiedMaterials.filter((m) => matchesPickerSource(m, "liquid")).length,
          premix: unifiedMaterials.filter((m) => matchesPickerSource(m, "premix")).length,
          basemix: unifiedMaterials.filter((m) => matchesPickerSource(m, "basemix")).length
        };

        pickerChipsEl.innerHTML = [
          ["all", `All (${counts.all})`],
          ["added", `In Stock (${counts.added})`],
          ["macro", `Raw / Macro (${counts.macro})`],
          ["micro", `Micro (${counts.micro})`],
          ["liquid", `Liquids (${counts.liquid})`],
          ["premix", `Premix (${counts.premix})`],
          ["basemix", `Basemix (${counts.basemix})`],
          ["catalog", `Catalog (${counts.catalog})`]
        ]
          .map(
            ([id, label]) =>
              `<button type="button" class="chip ${pickerSource === id ? "active" : ""}" data-picker-src="${id}">${label}</button>`
          )
          .join("");

        pickerChipsEl.querySelectorAll("[data-picker-src]").forEach((btn) => {
          btn.onclick = () => {
            pickerSource = btn.dataset.pickerSrc;
            renderPicker();
          };
        });

        const ql = pickerQuery.trim().toLowerCase();
        const filtered = unifiedMaterials.filter((m) => {
          if (!matchesPickerSource(m, pickerSource)) return false;
          if (!ql) return true;
          return (
            m.name.toLowerCase().includes(ql) ||
            m.category.toLowerCase().includes(ql) ||
            m.movementTag.toLowerCase().includes(ql) ||
            m.sourceLabel.toLowerCase().includes(ql) ||
            String(m.ingredientKind || "").toLowerCase().includes(ql)
          );
        });

        const addableFiltered = filtered.filter((m) => !usedLower.has(m.name.toLowerCase()));
        const selectedReady = unifiedMaterials.filter(
          (m) => pickerSelectedLower.has(m.name.toLowerCase()) && !usedLower.has(m.name.toLowerCase())
        );

        pickerCountEl.textContent = `${filtered.length} shown • ${addableFiltered.length} not yet in BOM`;
        pickerAddSelBtn.textContent = `Add Selected (${selectedReady.length})`;
        pickerAddSelBtn.disabled = selectedReady.length === 0;
        pickerAddVisBtn.textContent = `Add All Matching (${addableFiltered.length})`;
        pickerAddVisBtn.disabled = addableFiltered.length === 0;

        pickerListEl.innerHTML = filtered.length
          ? filtered
              .map((m) => {
                const key = m.name.toLowerCase();
                const inBom = usedLower.has(key);
                const checked = inBom || pickerSelectedLower.has(key);
                const km = getIngredientKindMeta(m.ingredientKind || m);
                return `
                  <div class="bom-picker-item ${inBom ? "is-added" : checked ? "is-checked" : ""}">
                    <label style="display:flex; align-items:center; gap:8px; flex:1; cursor:${inBom ? "default" : "pointer"}; margin:0;">
                      <input type="checkbox" data-picker-chk="${escapeAttr(key)}" ${checked ? "checked" : ""} ${inBom ? "disabled" : ""} />
                      <div style="display:grid; gap:2px;">
                        <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                          <span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(km.shortLabel)}</span>
                          <span style="font-weight:700; font-size:12px;">${escapeAttr(m.name)}</span>
                        </div>
                        <span style="font-size:11px; color:var(--muted);">${escapeAttr(m.movementTag)} • ${escapeAttr(m.category)} • ${escapeAttr(m.sourceLabel)}</span>
                      </div>
                    </label>
                    ${
                      inBom
                        ? `<span class="pill pill-neutral">In BOM</span>`
                        : `<button type="button" class="btn btn-sm" data-picker-quick="${escapeAttr(key)}">+ Add</button>`
                    }
                  </div>
                `;
              })
              .join("")
          : `<div class="sku-search-empty">
              ${
                pickerSource === "basemix" && !pickerQuery.trim()
                  ? `No Basemix Materials added yet. Create a Basemix BOM first or add one below.`
                  : pickerSource === "premix" && !pickerQuery.trim()
                    ? `No Premix Materials added yet.`
                    : `No materials match "${escapeAttr(pickerQuery)}".`
              }
              <div style="margin-top:8px;">
                <button type="button" class="btn btn-primary btn-sm" data-picker-new-item="1">+ Add New ${
                  pickerSource === "basemix" ? "Basemix " : pickerSource === "premix" ? "Premix " : ""
                }Material</button>
              </div>
            </div>`;

        pickerListEl.querySelectorAll("[data-picker-new-item]").forEach((btn) => {
          btn.onclick = () =>
            openNewMaterialDrawer(pickerSource === "basemix" ? "BASEMIX" : pickerSource === "premix" ? "PREMIX" : null);
        });

        pickerListEl.querySelectorAll("[data-picker-chk]").forEach((chk) => {
          chk.onchange = () => {
            const k = chk.dataset.pickerChk;
            if (chk.checked) pickerSelectedLower.add(k);
            else pickerSelectedLower.delete(k);
            renderPicker();
          };
        });

        pickerListEl.querySelectorAll("[data-picker-quick]").forEach((btn) => {
          btn.onclick = () => {
            const k = btn.dataset.pickerQuick;
            const mat = getUnifiedMaterials(form).find((m) => m.name.toLowerCase() === k);
            if (!mat) return;
            const rawPct = Number(pickerPctInp.value);
            const pctOverride = pickerPctInp.value.trim() && Number.isFinite(rawPct) && rawPct > 0 ? rawPct : null;
            appendUnifiedMaterial(mat, pctOverride);
            pickerSelectedLower.delete(k);
            renderLines();
          };
        });
      };

      const renderQuickMixBar = () => {
        if (!quickMixSelect) return;
        const unifiedMaterials = getUnifiedMaterials(form);
        const mixes = unifiedMaterials.filter((m) => m.sector?.isPremix || m.sector?.isBasemix);
        const usedLower = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
        const prevVal = quickMixSelect.value;

        const premixCnt = mixes.filter((m) => m.sector?.isPremix).length;
        const basemixCnt = mixes.filter((m) => m.sector?.isBasemix).length;
        const prodCnt = mixes.filter((m) => m.fromProduction || isMaterialFromProduction(m)).length;
        if (quickMixCountEl) {
          quickMixCountEl.textContent = `${premixCnt} Premix • ${basemixCnt} Basemix${prodCnt > 0 ? ` • ${prodCnt} From Production` : ""}`;
        }

        quickMixSelect.innerHTML =
          `<option value="">${mixes.length ? "Select Premix or Basemix to apply..." : "No Premix/Basemix yet (create one first)"}</option>` +
          mixes
            .map((m) => {
              const tag = m.sector?.isBasemix ? "BASEMIX" : "PREMIX";
              const prodFlag = m.fromProduction || isMaterialFromProduction(m) ? " • ★ From Prod" : "";
              const inBom = usedLower.has(m.name.toLowerCase()) ? " (In BOM)" : "";
              return `<option value="${escapeAttr(m.name)}">[${tag}] ${escapeAttr(m.name)} — ${formatKg(m.currentStockKg)} kg${prodFlag}${inBom}</option>`;
            })
            .join("");
        if (prevVal && mixes.some((m) => m.name === prevVal)) {
          quickMixSelect.value = prevVal;
        }
        if (quickMixApplyBtn) {
          quickMixApplyBtn.disabled = !mixes.length;
        }

        if (quickMixSearchBox && !quickMixSearchBox.classList.contains("hidden")) {
          if (quickMixChipsEl) {
            quickMixChipsEl.innerHTML = [
              ["all", `All (${mixes.length})`],
              ["premix", `Premix (${premixCnt})`],
              ["basemix", `Basemix (${basemixCnt})`],
              ["from_prod", `From Production (${prodCnt})`]
            ]
              .map(
                ([id, label]) =>
                  `<button type="button" class="chip ${quickMixFilter === id ? "active" : ""}" data-qmix-filter="${id}">${escapeAttr(label)}</button>`
              )
              .join("");
            quickMixChipsEl.querySelectorAll("[data-qmix-filter]").forEach((btn) => {
              btn.onclick = () => {
                quickMixFilter = btn.dataset.qmixFilter || "all";
                renderQuickMixBar();
              };
            });
          }

          const ql = quickMixQuery.trim().toLowerCase();
          const filtered = mixes.filter((m) => {
            const isProd = m.fromProduction || isMaterialFromProduction(m);
            if (quickMixFilter === "premix" && !m.sector?.isPremix) return false;
            if (quickMixFilter === "basemix" && !m.sector?.isBasemix) return false;
            if (quickMixFilter === "from_prod" && !isProd) return false;
            if (!ql) return true;
            return (
              m.name.toLowerCase().includes(ql) ||
              m.movementTag.toLowerCase().includes(ql) ||
              String(m.supplierName || "").toLowerCase().includes(ql) ||
              (isProd && "from production".includes(ql))
            );
          });

          if (quickMixResultsEl) {
            quickMixResultsEl.innerHTML = filtered.length
              ? filtered
                  .map((m) => {
                    const km = getIngredientKindMeta(m.ingredientKind || m);
                    const isProd = m.fromProduction || isMaterialFromProduction(m);
                    const inBom = usedLower.has(m.name.toLowerCase());
                    return `
                      <div class="bom-picker-item ${inBom ? "is-added" : ""}" style="padding:6px 8px;">
                        <div style="display:grid; gap:2px; min-width:0;">
                          <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                            <span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(km.shortLabel)}</span>
                            ${isProd ? `<span class="pill pill-prod" style="padding:1px 6px; font-size:9.5px;">From Production</span>` : ""}
                            <strong style="font-size:12px;">${escapeAttr(m.name)}</strong>
                          </div>
                          <span style="font-size:11px; color:var(--muted);">On hand: ${formatKg(m.currentStockKg)} kg${m.fromBomOutput ? " • Saved BOM output" : ""}</span>
                        </div>
                        ${
                          inBom
                            ? `<span class="pill pill-neutral">In BOM</span>`
                            : `<button type="button" class="btn btn-primary btn-sm" data-qmix-apply="${escapeAttr(m.name)}">+ Apply</button>`
                        }
                      </div>
                    `;
                  })
                  .join("")
              : `<div class="sku-search-empty">No Premix or Basemix matches "${escapeAttr(quickMixQuery)}".</div>`;

            quickMixResultsEl.querySelectorAll("[data-qmix-apply]").forEach((btn) => {
              btn.onclick = () => {
                const nm = btn.dataset.qmixApply;
                const mat = getUnifiedMaterials(form).find((m) => m.name === nm);
                if (!mat) return;
                const used = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
                if (!used.has(mat.name.toLowerCase())) {
                  appendUnifiedMaterial(mat);
                  actions.showToast?.(`Applied ${mat.name} to BOM.`);
                  renderLines();
                }
              };
            });
          }
        }
      };

      const updateTotal = () => {
        const unifiedMaterials = getUnifiedMaterials(form);
        const unifiedByLower = new Map(unifiedMaterials.map((m) => [m.name.toLowerCase(), m]));
        const batchBaseKg = Math.max(1, Number(form.batchBaseKg.value || 1000));
        const totalKgEntered = draftLines.reduce((s, l) => s + Math.max(0, Number(l.amountKg || 0)), 0);
        const totalPct =
          entryMode === "KG"
            ? totalKgEntered > 0
              ? 100
              : 0
            : draftLines.reduce((s, l) => s + Number(l.inclusionPct || 0), 0);
        const totalBatchReqKg = entryMode === "KG" ? totalKgEntered : (totalPct / 100) * batchBaseKg;

        const seenNames = new Set();
        let rawCount = 0;
        let microCount = 0;
        let liquidCount = 0;
        let premixCount = 0;
        let basemixCount = 0;
        let inventoryMatchedCount = 0;
        let catalogNewCount = 0;
        let totalInventoryStockKg = 0;
        let totalCatalogStockKg = 0;

        for (const l of draftLines) {
          const clean = String(l.materialName || "").trim();
          const key = clean.toLowerCase();
          const meta = unifiedByLower.get(key);
          const proxy = meta || { name: clean, category: l.category, supplierName: l.notes };
          const kind = meta?.ingredientKind || classifyIngredientKind(proxy);
          const sector = meta?.sector || inferMaterialSector(proxy);
          if (kind === "BASEMIX") basemixCount += 1;
          else if (kind === "PREMIX") premixCount += 1;
          else if (kind === "LIQUID") liquidCount += 1;
          else if (sector.isMicro) microCount += 1;
          else rawCount += 1;

          if (key && !seenNames.has(key)) {
            seenNames.add(key);
            if (meta?.inInventory) {
              inventoryMatchedCount += 1;
              totalInventoryStockKg += meta.currentStockKg;
            } else {
              catalogNewCount += 1;
              totalCatalogStockKg += meta?.currentStockKg || 0;
            }
          }
        }

        const totalAllMaterialStockKg = totalInventoryStockKg + totalCatalogStockKg;
        const missingFromBomCount = unifiedMaterials.filter((m) => !seenNames.has(m.name.toLowerCase())).length;

        totalLabel.textContent = entryMode === "KG" ? `${formatKg(totalKgEntered)} kg` : `${totalPct.toFixed(2)}%`;
        modePctBtn?.classList.toggle("active", entryMode === "PCT");
        modeKgBtn?.classList.toggle("active", entryMode === "KG");
        if (pickerPctInp) {
          pickerPctInp.placeholder =
            entryMode === "KG" ? "Optional kg override (blank = default)" : "Optional % override (blank = default)";
        }
        if (modeHintEl) {
          if (entryMode === "KG") {
            modeHintEl.innerHTML = `Entering exact weights in <strong>kg</strong> (no 100 limit). Saving sets Batch Base Size to <strong>${escapeAttr(formatKg(totalKgEntered))} kg</strong> and auto-calculates % per ingredient.`;
          } else if (draftLines.some((l) => Number(l.inclusionPct || 0) > 100) || totalPct > 100.15) {
            modeHintEl.innerHTML = `Tip: Entering weights in kg (e.g., 424.45 kg)? <button type="button" id="bom-convert-to-kg-btn" class="btn btn-sm" style="padding:1px 8px; font-size:11px; margin-left:4px;">Use these numbers as kg</button>`;
            modeHintEl.querySelector("#bom-convert-to-kg-btn")?.addEventListener("click", () => {
              draftLines.forEach((l) => {
                l.amountKg = Math.max(0, Number(l.inclusionPct || 0));
              });
              entryMode = "KG";
              renderLines();
            });
          } else {
            modeHintEl.textContent = "Entering inclusion % (0–100%). Switch to kg Weight if entering actual kg per batch.";
          }
        }

        if (pickBtn) {
          pickBtn.textContent = `Pick Materials (${unifiedMaterials.length})`;
        }
        if (addAllBtn) {
          addAllBtn.textContent =
            missingFromBomCount > 0 ? `+ Add All (+${missingFromBomCount})` : `All Added (${unifiedMaterials.length})`;
          addAllBtn.disabled = missingFromBomCount === 0;
        }
        if (balanceBtn) {
          const diff = Math.abs(totalPct - 100);
          balanceBtn.classList.toggle("hidden", entryMode === "KG" || !(draftLines.length > 0 && totalPct > 0 && diff > 0.15));
        }

        const pctTone =
          entryMode === "KG"
            ? totalKgEntered > 0
              ? "healthy"
              : "warn"
            : Math.abs(totalPct - 100) <= 0.15
              ? "healthy"
              : totalPct > 100.15
                ? "critical"
                : "warn";
        const countBits = [`Raw ${rawCount}`, `Micro ${microCount}`];
        if (liquidCount > 0) countBits.push(`Liquid ${liquidCount}`);
        if (premixCount > 0) countBits.push(`Premix ${premixCount}`);
        if (basemixCount > 0) countBits.push(`Basemix ${basemixCount}`);
        indicatorEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Added Ingredients</span>
              <strong>${draftLines.length} / ${unifiedMaterials.length}</strong>
              <span class="bom-ind-sub">${countBits.join(" • ")}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Total Stock Value</span>
              <strong>${escapeAttr(formatKg(totalAllMaterialStockKg))} kg</strong>
              <span class="bom-ind-sub">${inventoryMatchedCount} in stock (${escapeAttr(formatKg(totalInventoryStockKg))} kg)${catalogNewCount > 0 ? ` • ${catalogNewCount} catalog/new` : ""}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Batch Req. Amount</span>
              <strong>${escapeAttr(formatKg(totalBatchReqKg))} kg</strong>
              <span class="bom-ind-sub"><span class="pill pill-${pctTone}" style="padding:1px 7px;">${
                entryMode === "KG" ? "kg mode • auto 100%" : `${totalPct.toFixed(1)}% formula`
              }</span></span>
            </div>
          </div>
        `;
      };

      const updateRowSearchPanel = (idx, autoSelectFirst = false) => {
        const unifiedMaterials = getUnifiedMaterials(form);
        const sel = linesBox.querySelector(`[data-bom-mat="${idx}"]`);
        const searchInp = linesBox.querySelector(`[data-bom-mat-search-input="${idx}"]`);
        const clearBtn = linesBox.querySelector(`[data-bom-mat-search-clear="${idx}"]`);
        const countEl = linesBox.querySelector(`[data-bom-mat-match-count="${idx}"]`);
        const resultsEl = linesBox.querySelector(`[data-bom-mat-search-results="${idx}"]`);
        const metaEl = linesBox.querySelector(`[data-bom-meta="${idx}"]`);
        if (!sel || !searchInp) return;

        activeMatSearchQuery = searchInp.value || "";
        const q = activeMatSearchQuery.trim();
        const filtered = filterUnifiedBomMaterials(unifiedMaterials, q);

        if (clearBtn) clearBtn.classList.toggle("hidden", !q);
        if (countEl) {
          countEl.textContent = q ? `${filtered.length} / ${unifiedMaterials.length}` : `${unifiedMaterials.length} items`;
        }

        const currentVal = String(sel.value || "").trim();
        const keepCurrent =
          !autoSelectFirst && filtered.some((m) => m.name.toLowerCase() === currentVal.toLowerCase());
        const nextMat = keepCurrent
          ? filtered.find((m) => m.name.toLowerCase() === currentVal.toLowerCase())
          : filtered[0] || null;
        const nextVal = nextMat?.name || "";

        sel.innerHTML = filtered.length
          ? matOptions(nextVal, filtered)
          : `<option value="">No materials match "${escapeAttr(q)}"</option>`;

        if (nextMat && nextVal.toLowerCase() !== currentVal.toLowerCase() && draftLines[idx]) {
          sel.value = nextMat.name;
          draftLines[idx].materialName = nextMat.name;
          draftLines[idx].materialId = nextMat.id || "";
          draftLines[idx].category = nextMat.category || RAW_CATEGORIES[0];
          draftLines[idx].notes = nextMat.sector?.isBasemix ? "Basemix Materials" : nextMat.sector?.isPremix ? "Premix Materials" : nextMat.movementTag || "";
          if (metaEl) {
            const bKg = Math.max(1, Number(form.batchBaseKg.value || 1000));
            const reqKg = (Math.max(0, Number(draftLines[idx].inclusionPct || 0)) / 100) * bKg;
            metaEl.textContent = `${nextMat.inInventory ? "On hand" : "Catalog/BOM"} ${formatKg(nextMat.currentStockKg)} kg • ${formatKg(reqKg)} kg/run`;
          }
          updateTotal();
        }

        if (resultsEl) {
          if (!filtered.length) {
            resultsEl.innerHTML = `<div class="sku-search-empty">No materials match "${escapeAttr(q)}". Try "+ New Raw / Premix / Basemix" above.</div>`;
          } else {
            resultsEl.innerHTML = filtered
              .slice(0, 60)
              .map((m) => {
                const isCur = m.name.toLowerCase() === String(sel.value || "").trim().toLowerCase();
                const km = getIngredientKindMeta(m.ingredientKind || m);
                const rightMeta = m.inInventory ? `On hand ${formatKg(m.currentStockKg)} kg` : m.sourceLabel;
                return `
                  <button type="button" class="sku-search-result-item ${isCur ? "active" : ""}" data-pick-bom-mat="${idx}" data-pick-mat-name="${escapeAttr(m.name)}">
                    <span class="sku-res-name"><span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9px; margin-right:5px;">${escapeAttr(km.shortLabel)}</span>${escapeAttr(m.name)}</span>
                    <span class="sku-res-meta">${escapeAttr(m.movementTag)} • ${escapeAttr(rightMeta)}</span>
                  </button>
                `;
              })
              .join("");

            resultsEl.querySelectorAll(`[data-pick-bom-mat="${idx}"]`).forEach((itemBtn) => {
              itemBtn.onclick = () => {
                const pickedName = itemBtn.dataset.pickMatName;
                const mat = getUnifiedMaterials(form).find(
                  (m) => m.name.toLowerCase() === String(pickedName || "").toLowerCase()
                );
                if (!mat || !draftLines[idx]) return;
                draftLines[idx].materialName = mat.name;
                draftLines[idx].materialId = mat.id || "";
                draftLines[idx].category = mat.category || RAW_CATEGORIES[0];
                draftLines[idx].notes = mat.sector?.isBasemix ? "Basemix Materials" : mat.sector?.isPremix ? "Premix Materials" : mat.movementTag || "";
                activeMatSearchIdx = null;
                activeMatSearchQuery = "";
                renderLines();
              };
            });
          }
        }
      };

      const renderLines = () => {
        const unifiedMaterials = getUnifiedMaterials(form);
        const unifiedByLower = new Map(unifiedMaterials.map((m) => [m.name.toLowerCase(), m]));
        const batchBaseKg = Math.max(1, Number(form.batchBaseKg.value || 1000));
        if (activeMatSearchIdx !== null && activeMatSearchIdx >= draftLines.length) {
          activeMatSearchIdx = null;
          activeMatSearchQuery = "";
        }

        const totalKgEntered = draftLines.reduce((s, r) => s + Math.max(0, Number(r.amountKg || 0)), 0);
        linesBox.innerHTML = draftLines
          .map((l, idx) => {
            const pctVal = Math.max(0, Number(l.inclusionPct || 0));
            const kgVal = Math.max(0, Number(l.amountKg || 0));
            const reqKg = entryMode === "KG" ? kgVal : (pctVal / 100) * batchBaseKg;
            const sharePct = entryMode === "KG" ? (totalKgEntered > 0 ? (kgVal / totalKgEntered) * 100 : 0) : pctVal;
            const meta = unifiedByLower.get(String(l.materialName || "").trim().toLowerCase());
            const km = getIngredientKindMeta(meta?.ingredientKind || { name: l.materialName, category: l.category, supplierName: l.notes });
            const rightText = entryMode === "KG" ? `${sharePct.toFixed(2)}% share` : `${formatKg(reqKg)} kg/run`;
            const stockTag = meta
              ? `${meta.inInventory ? "On hand" : "Pending stock"} ${formatKg(meta.currentStockKg)} kg • ${rightText}`
              : rightText;
            const isSearchOpen = activeMatSearchIdx === idx;
            const inputVal = entryMode === "KG" ? l.amountKg : l.inclusionPct;
            return `
              <div class="bom-line-wrap ${km.rowClass}" data-bom-row="${idx}">
                <div class="bom-line-row">
                  <div class="bom-line-select-col">
                    <div class="sku-dropdown-row">
                      <select data-bom-mat="${idx}">${matOptions(l.materialName, unifiedMaterials)}</select>
                      <button
                        type="button"
                        class="btn btn-sm sku-search-toggle-btn ${isSearchOpen ? "active" : ""}"
                        data-bom-mat-search-btn="${idx}"
                        title="Search material"
                        aria-label="Search material for row ${idx + 1}"
                        aria-expanded="${isSearchOpen ? "true" : "false"}"
                      >
                        <span aria-hidden="true">🔍</span> Search
                      </button>
                    </div>
                  </div>
                  <div class="bom-qty-wrap">
                    <input data-bom-pct="${idx}" type="number" step="any" min="0" value="${escapeAttr(inputVal)}" aria-label="${entryMode === "KG" ? "Weight in kg" : "Inclusion percent"}" />
                    <span class="bom-qty-unit">${entryMode === "KG" ? "kg" : "%"}</span>
                  </div>
                  <button type="button" class="btn btn-danger btn-sm" data-bom-del="${idx}" ${draftLines.length <= 1 ? "disabled" : ""}>×</button>
                </div>
                <div id="bom-mat-search-box-${idx}" class="sku-search-panel ${isSearchOpen ? "" : "hidden"}" data-bom-mat-search-box="${idx}">
                  <div class="sku-search-input-row">
                    <input
                      type="search"
                      id="bom-mat-search-input-${idx}"
                      data-bom-mat-search-input="${idx}"
                      class="sku-search-input"
                      placeholder="Search raw, liquid, premix, basemix..."
                      value="${isSearchOpen ? escapeAttr(activeMatSearchQuery) : ""}"
                      autocomplete="off"
                    />
                    <span data-bom-mat-match-count="${idx}" class="sku-match-count">${unifiedMaterials.length} items</span>
                    <button type="button" data-bom-mat-search-clear="${idx}" class="btn btn-sm sku-search-clear-btn ${isSearchOpen && activeMatSearchQuery ? "" : "hidden"}">Clear</button>
                    <button type="button" data-bom-mat-search-hide="${idx}" class="btn btn-sm sku-search-hide-btn">Hide</button>
                  </div>
                  <div data-bom-mat-search-results="${idx}" class="sku-search-results"></div>
                </div>
                <div class="bom-line-meta" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(km.shortLabel)}</span>
                  <span data-bom-meta="${idx}">${escapeAttr(stockTag)}</span>
                </div>
              </div>
            `;
          })
          .join("");

        linesBox.querySelectorAll("[data-bom-mat]").forEach((sel) => {
          sel.onchange = () => {
            const i = Number(sel.dataset.bomMat);
            const liveMap = new Map(getUnifiedMaterials(form).map((m) => [m.name.toLowerCase(), m]));
            const meta = liveMap.get(String(sel.value || "").trim().toLowerCase());
            draftLines[i].materialName = sel.value;
            draftLines[i].materialId = meta?.id || "";
            draftLines[i].category = meta?.category || RAW_CATEGORIES[0];
            draftLines[i].notes = meta?.sector?.isBasemix ? "Basemix Materials" : meta?.sector?.isPremix ? "Premix Materials" : meta?.movementTag || "";
            if (activeMatSearchIdx === i) {
              activeMatSearchIdx = null;
              activeMatSearchQuery = "";
            }
            renderLines();
          };
        });

        linesBox.querySelectorAll("[data-bom-mat-search-btn]").forEach((btn) => {
          btn.onclick = () => {
            const i = Number(btn.dataset.bomMatSearchBtn);
            if (activeMatSearchIdx === i) {
              activeMatSearchIdx = null;
              activeMatSearchQuery = "";
              renderLines();
            } else {
              activeMatSearchIdx = i;
              activeMatSearchQuery = "";
              renderLines();
              const rowEl = linesBox.querySelector(`[data-bom-row="${i}"]`);
              rowEl?.scrollIntoView({ block: "nearest" });
              const inp = linesBox.querySelector(`[data-bom-mat-search-input="${i}"]`);
              inp?.focus();
              inp?.select();
            }
          };
        });

        linesBox.querySelectorAll("[data-bom-mat-search-input]").forEach((inp) => {
          const i = Number(inp.dataset.bomMatSearchInput);
          inp.oninput = () => updateRowSearchPanel(i, true);
          inp.onkeydown = (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              updateRowSearchPanel(i, true);
              const sel = linesBox.querySelector(`[data-bom-mat="${i}"]`);
              if (sel?.value) {
                activeMatSearchIdx = null;
                activeMatSearchQuery = "";
                renderLines();
              }
            } else if (e.key === "Escape") {
              e.preventDefault();
              activeMatSearchIdx = null;
              activeMatSearchQuery = "";
              renderLines();
            }
          };
        });

        linesBox.querySelectorAll("[data-bom-mat-search-clear]").forEach((btn) => {
          btn.onclick = () => {
            const i = Number(btn.dataset.bomMatSearchClear);
            const inp = linesBox.querySelector(`[data-bom-mat-search-input="${i}"]`);
            if (inp) {
              inp.value = "";
              activeMatSearchQuery = "";
              updateRowSearchPanel(i, false);
              inp.focus();
            }
          };
        });

        linesBox.querySelectorAll("[data-bom-mat-search-hide]").forEach((btn) => {
          btn.onclick = () => {
            activeMatSearchIdx = null;
            activeMatSearchQuery = "";
            renderLines();
          };
        });

        linesBox.querySelectorAll("[data-bom-pct]").forEach((inp) => {
          inp.oninput = () => {
            const i = Number(inp.dataset.bomPct);
            const rawVal = Math.max(0, Number(inp.value || 0));
            const liveMap = new Map(getUnifiedMaterials(form).map((m) => [m.name.toLowerCase(), m]));
            if (entryMode === "KG") {
              draftLines[i].amountKg = rawVal;
              const sumKg = draftLines.reduce((s, r) => s + Math.max(0, Number(r.amountKg || 0)), 0);
              draftLines.forEach((row, idx2) => {
                const rowKg = Math.max(0, Number(row.amountKg || 0));
                row.inclusionPct = sumKg > 0 ? Number(((rowKg / sumKg) * 100).toFixed(4)) : 0;
                const el2 = linesBox.querySelector(`[data-bom-meta="${idx2}"]`);
                if (el2) {
                  const m2 = liveMap.get(String(row.materialName || "").trim().toLowerCase());
                  const shareStr = `${(sumKg > 0 ? (rowKg / sumKg) * 100 : 0).toFixed(2)}% share`;
                  el2.textContent = m2
                    ? `${m2.inInventory ? "On hand" : "Pending stock"} ${formatKg(m2.currentStockKg)} kg • ${shareStr}`
                    : shareStr;
                }
              });
            } else {
              draftLines[i].inclusionPct = rawVal;
              const bKg = Math.max(1, Number(form.batchBaseKg.value || 1000));
              draftLines[i].amountKg = Number(((rawVal / 100) * bKg).toFixed(2));
              const metaEl = linesBox.querySelector(`[data-bom-meta="${i}"]`);
              if (metaEl) {
                const reqKg = (rawVal / 100) * bKg;
                const meta = liveMap.get(String(draftLines[i].materialName || "").trim().toLowerCase());
                metaEl.textContent = meta
                  ? `${meta.inInventory ? "On hand" : "Pending stock"} ${formatKg(meta.currentStockKg)} kg • ${formatKg(reqKg)} kg/run`
                  : `${formatKg(reqKg)} kg/run`;
              }
            }
            updateTotal();
          };
        });

        linesBox.querySelectorAll("[data-bom-del]").forEach((btn) => {
          btn.onclick = () => {
            if (draftLines.length > 1) {
              const delIdx = Number(btn.dataset.bomDel);
              draftLines.splice(delIdx, 1);
              if (activeMatSearchIdx === delIdx) {
                activeMatSearchIdx = null;
                activeMatSearchQuery = "";
              } else if (activeMatSearchIdx !== null && activeMatSearchIdx > delIdx) {
                activeMatSearchIdx -= 1;
              }
              renderLines();
            }
          };
        });

        if (activeMatSearchIdx !== null) {
          updateRowSearchPanel(activeMatSearchIdx, false);
        }
        renderQuickMixBar();
        updateTotal();
        renderPicker();
      };

      if (quickMixSearchBtn) {
        quickMixSearchBtn.onclick = () => {
          quickMixSearchBox?.classList.toggle("hidden");
          if (quickMixSearchBox && !quickMixSearchBox.classList.contains("hidden")) {
            renderQuickMixBar();
            quickMixSearchInp?.focus();
          }
        };
      }
      if (quickMixSearchHide) {
        quickMixSearchHide.onclick = () => quickMixSearchBox?.classList.add("hidden");
      }
      if (quickMixSearchInp) {
        quickMixSearchInp.oninput = () => {
          quickMixQuery = quickMixSearchInp.value || "";
          renderQuickMixBar();
        };
      }
      if (quickMixApplyBtn) {
        quickMixApplyBtn.onclick = () => {
          const picked = String(quickMixSelect?.value || "").trim();
          if (!picked) {
            actions.showToast?.("Select a Premix or Basemix from the dropdown first.");
            return;
          }
          const mat = getUnifiedMaterials(form).find((m) => m.name === picked);
          if (!mat) return;
          const used = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
          if (used.has(mat.name.toLowerCase())) {
            actions.showToast?.(`${mat.name} is already in this BOM.`);
            return;
          }
          appendUnifiedMaterial(mat);
          actions.showToast?.(`Applied ${mat.name} to BOM.`);
          renderLines();
        };
      }

      root.querySelectorAll("[data-bom-type-opt]").forEach((btn) => {
        btn.onclick = () => {
          selectedBomType = btn.dataset.bomTypeOpt;
          syncBomTypeUi();
        };
      });

      if (modePctBtn) {
        modePctBtn.onclick = () => {
          if (entryMode === "PCT") return;
          const totalKg = draftLines.reduce((s, l) => s + Math.max(0, Number(l.amountKg || 0)), 0);
          if (totalKg > 0) {
            form.batchBaseKg.value = Number(Math.max(1, totalKg).toFixed(2));
            draftLines.forEach((l) => {
              l.inclusionPct = Number(((Math.max(0, Number(l.amountKg || 0)) / totalKg) * 100).toFixed(2));
            });
          }
          entryMode = "PCT";
          renderLines();
        };
      }
      if (modeKgBtn) {
        modeKgBtn.onclick = () => {
          if (entryMode === "KG") return;
          const bKg = Math.max(1, Number(form.batchBaseKg.value || 1000));
          const anyOver100 = draftLines.some((l) => Number(l.inclusionPct || 0) > 100);
          draftLines.forEach((l) => {
            l.amountKg = anyOver100
              ? Math.max(0, Number(l.inclusionPct || 0))
              : Number(((Math.max(0, Number(l.inclusionPct || 0)) / 100) * bKg).toFixed(2));
          });
          entryMode = "KG";
          renderLines();
        };
      }

      renderLines();

      const onHideAllPanels = () => {
        activeMatSearchIdx = null;
        activeMatSearchQuery = "";
      };
      root.addEventListener("10k:hideDropdownSearchPanels", onHideAllPanels);

      const onLiveMaterialsChanged = () => {
        if (!document.body.contains(form)) {
          window.removeEventListener("10k:rawMaterialsUpdated", onLiveMaterialsChanged);
          return;
        }
        renderLines();
      };
      window.addEventListener("10k:rawMaterialsUpdated", onLiveMaterialsChanged);

      form.batchBaseKg.oninput = () => renderLines();

      pickBtn.onclick = () => {
        pickerDrawer.classList.toggle("hidden");
        if (!pickerDrawer.classList.contains("hidden")) {
          newMatDrawer.classList.add("hidden");
          renderPicker();
          pickerSearchInp.focus();
        }
      };
      root.querySelector("#bom-picker-close-btn").onclick = () => pickerDrawer.classList.add("hidden");
      pickerSearchInp.oninput = () => {
        pickerQuery = pickerSearchInp.value;
        renderPicker();
      };
      pickerAddSelBtn.onclick = () => {
        const unifiedMaterials = getUnifiedMaterials(form);
        const usedLower = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
        const rawPct = Number(pickerPctInp.value);
        const pctOverride = pickerPctInp.value.trim() && Number.isFinite(rawPct) && rawPct > 0 ? rawPct : null;
        unifiedMaterials.forEach((m) => {
          const k = m.name.toLowerCase();
          if (pickerSelectedLower.has(k) && !usedLower.has(k)) {
            appendUnifiedMaterial(m, pctOverride);
            usedLower.add(k);
          }
        });
        pickerSelectedLower.clear();
        renderLines();
      };
      pickerAddVisBtn.onclick = () => {
        const unifiedMaterials = getUnifiedMaterials(form);
        const usedLower = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
        const ql = pickerQuery.trim().toLowerCase();
        const rawPct = Number(pickerPctInp.value);
        const pctOverride = pickerPctInp.value.trim() && Number.isFinite(rawPct) && rawPct > 0 ? rawPct : null;
        unifiedMaterials.forEach((m) => {
          if (!matchesPickerSource(m, pickerSource)) return;
          if (
            ql &&
            !m.name.toLowerCase().includes(ql) &&
            !m.category.toLowerCase().includes(ql) &&
            !m.movementTag.toLowerCase().includes(ql) &&
            !m.sourceLabel.toLowerCase().includes(ql) &&
            !String(m.ingredientKind || "").toLowerCase().includes(ql)
          ) {
            return;
          }
          if (!usedLower.has(m.name.toLowerCase())) {
            appendUnifiedMaterial(m, pctOverride);
            usedLower.add(m.name.toLowerCase());
          }
        });
        pickerSelectedLower.clear();
        renderLines();
      };

      newMatBtn.onclick = () => {
        if (!newMatDrawer.classList.contains("hidden") && nmSectorSel?.value === "MACRO") {
          newMatDrawer.classList.add("hidden");
        } else {
          openNewMaterialDrawer("MACRO");
        }
      };
      if (newPremixBtn) {
        newPremixBtn.onclick = () => {
          if (!newMatDrawer.classList.contains("hidden") && nmSectorSel?.value === "PREMIX") {
            newMatDrawer.classList.add("hidden");
          } else {
            openNewMaterialDrawer("PREMIX");
          }
        };
      }
      if (newBasemixBtn) {
        newBasemixBtn.onclick = () => {
          if (!newMatDrawer.classList.contains("hidden") && nmSectorSel?.value === "BASEMIX") {
            newMatDrawer.classList.add("hidden");
          } else {
            openNewMaterialDrawer("BASEMIX");
          }
        };
      }
      root.querySelector("#bom-new-mat-close-btn").onclick = () => newMatDrawer.classList.add("hidden");
      nmSaveBtn.onclick = async () => {
        const name = String(nmNameInp.value || "").trim();
        if (!name) {
          actions.showToast?.("Enter a material name.");
          nmNameInp.focus();
          return;
        }
        const selectedSector = nmSectorSel?.value || "MACRO";
        const category =
          nmCatSel.value || (selectedSector === "PREMIX" || selectedSector === "BASEMIX" ? "Premix & Additives" : RAW_CATEGORIES[0]);
        const currentStockKg = Math.max(0, Number(nmStockInp.value || 0));
        const inclusionPct = Math.min(100, Math.max(0.01, Number(nmPctInp.value || 1)));
        const reorderThresholdKg = Math.max(0, Number(nmReorderInp.value || 0));
        const supplierName = formatSupplierTagForSector(selectedSector, nmSupplierInp.value);

        const existingMatch = (state.rawMaterials || []).find(
          (m) => String(m.name || "").trim().toLowerCase() === name.toLowerCase()
        );
        let savedRecord = existingMatch || null;
        if (!savedRecord && actions.createInlineRawMaterial) {
          nmSaveBtn.disabled = true;
          savedRecord = await actions.createInlineRawMaterial({
            name,
            category,
            currentStockKg,
            reorderThresholdKg,
            usageSharePct: inclusionPct,
            leadTimeDays: 4,
            safetyDays: 2,
            supplierName,
            alertsEnabled: true
          });
          nmSaveBtn.disabled = false;
        }
        const stagedObj = savedRecord || {
          id: "",
          name,
          category,
          currentStockKg,
          reorderThresholdKg,
          usageSharePct: inclusionPct,
          leadTimeDays: 4,
          safetyDays: 2,
          supplierName: supplierName || "Added via BOM",
          alertsEnabled: true,
          inInventory: true
        };
        stagedNewMaterials.push(stagedObj);

        const existingDraftIdx = draftLines.findIndex(
          (l) => String(l.materialName || "").trim().toLowerCase() === name.toLowerCase()
        );
        if (existingDraftIdx >= 0) {
          draftLines[existingDraftIdx].materialId = stagedObj.id || draftLines[existingDraftIdx].materialId;
          draftLines[existingDraftIdx].category = stagedObj.category || category;
          draftLines[existingDraftIdx].inclusionPct = inclusionPct;
          draftLines[existingDraftIdx].amountKg = Number(((inclusionPct / 100) * Math.max(1, Number(form.batchBaseKg.value || 1000))).toFixed(2));
        } else {
          draftLines.push({
            materialId: stagedObj.id || "",
            materialName: stagedObj.name || name,
            category: stagedObj.category || category,
            inclusionPct,
            amountKg: Number(((inclusionPct / 100) * Math.max(1, Number(form.batchBaseKg.value || 1000))).toFixed(2)),
            notes: stagedObj.supplierName || supplierName || ""
          });
        }

        nmNameInp.value = "";
        nmSupplierInp.value = "";
        newMatDrawer.classList.add("hidden");
        renderLines();
      };

      root.querySelector("#bom-add-line-btn").onclick = () => {
        const unifiedMaterials = getUnifiedMaterials(form);
        const used = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
        const nextMat = unifiedMaterials.find((m) => !used.has(m.name.toLowerCase())) || unifiedMaterials[0];
        if (!nextMat) return;
        appendUnifiedMaterial(nextMat);
        renderLines();
      };

      if (addAllBtn) {
        addAllBtn.onclick = () => {
          const unifiedMaterials = getUnifiedMaterials(form);
          const used = new Set(draftLines.map((l) => String(l.materialName || "").trim().toLowerCase()));
          const remaining = unifiedMaterials.filter((m) => !used.has(m.name.toLowerCase()));
          if (!remaining.length) return;
          for (const mat of remaining) appendUnifiedMaterial(mat);
          renderLines();
        };
      }

      if (balanceBtn) {
        balanceBtn.onclick = () => {
          const currentSum = draftLines.reduce((s, l) => s + Math.max(0, Number(l.inclusionPct || 0)), 0);
          if (currentSum <= 0 || !draftLines.length) return;
          let running = 0;
          draftLines.forEach((l, idx) => {
            if (idx === draftLines.length - 1) {
              l.inclusionPct = Number(Math.max(0.01, 100 - running).toFixed(2));
            } else {
              const scaled = Number(Math.max(0.01, (Math.max(0, Number(l.inclusionPct || 0)) / currentSum) * 100).toFixed(2));
              l.inclusionPct = scaled;
              running += scaled;
            }
          });
          renderLines();
        };
      }

      if (form.productName) {
        form.productName.onchange = () => {
          const sku = state.skus.find((x) => x.productName === form.productName.value);
          if (sku) form.section.value = sku.section;
        };
      }
      wireSkuSearchField(root, "bom", state.skus, form);

      form.onsubmit = async (e) => {
        e.preventDefault();
        const targetProductName = getCurrentOutputName(form);
        if (!targetProductName) {
          actions.showToast?.(
            selectedBomType === "FINISHED_GOODS"
              ? "Select a finished goods SKU."
              : `Enter a name for this ${selectedBomType === "BASEMIX" ? "Basemix" : "Premix"}.`
          );
          if (selectedBomType !== "FINISHED_GOODS") mixNameInp?.focus();
          return;
        }
        if (selectedBomType === "PREMIX" || selectedBomType === "BASEMIX") {
          const selfLower = targetProductName.toLowerCase();
          if (draftLines.some((l) => String(l.materialName || "").trim().toLowerCase() === selfLower)) {
            actions.showToast?.(`"${targetProductName}" cannot contain itself as an ingredient.`);
            return;
          }
        }

        const validDraftLines = draftLines.filter((l) => String(l.materialName || "").trim());
        if (!validDraftLines.length) {
          actions.showToast?.("Add at least 1 ingredient line.");
          return;
        }

        const rawYieldVal = String(form.yieldLossPct?.value ?? "").trim();
        const yieldLossNum = rawYieldVal === "" ? 0 : Number(rawYieldVal);
        if (!Number.isFinite(yieldLossNum) || yieldLossNum < 0 || yieldLossNum > 50) {
          actions.showToast?.("Yield Loss (%) must be between 0 and 50.");
          form.yieldLossPct?.focus();
          return;
        }

        let effectiveMode = entryMode;
        const hasValueOver100 =
          effectiveMode === "PCT" &&
          validDraftLines.some((l) => Number(l.inclusionPct || 0) > 100);
        if (hasValueOver100) {
          effectiveMode = "KG";
          validDraftLines.forEach((l) => {
            l.amountKg = Math.max(0, Number(l.inclusionPct || 0));
          });
        }

        const unifiedMaterials = getUnifiedMaterials(form);
        const unifiedByLower = new Map(unifiedMaterials.map((m) => [m.name.toLowerCase(), m]));
        const invByLower = new Map(
          (state.rawMaterials || []).map((m) => [String(m.name || "").trim().toLowerCase(), m])
        );
        const missingInventoryToCreate = [];
        const seenMissing = new Set();

        const totalKgEntered = validDraftLines.reduce((s, l) => s + Math.max(0, Number(l.amountKg || 0)), 0);
        if (effectiveMode === "KG") {
          if (totalKgEntered <= 0) {
            actions.showToast?.("Enter at least one ingredient weight above 0 kg.");
            return;
          }
          if (totalKgEntered > 100000) {
            actions.showToast?.("Total batch weight must be 100,000 kg or less.");
            return;
          }
        }
        const rawBatchBase = Number(form.batchBaseKg?.value);
        if (effectiveMode !== "KG" && (!Number.isFinite(rawBatchBase) || rawBatchBase <= 0 || rawBatchBase > 100000)) {
          actions.showToast?.("Batch Base Size (kg) must be between 1 and 100,000.");
          form.batchBaseKg?.focus();
          return;
        }
        const finalBatchBaseKg =
          effectiveMode === "KG"
            ? Number(Math.max(1, totalKgEntered).toFixed(2))
            : Math.max(1, Math.min(100000, rawBatchBase));

        const syncedLines = validDraftLines.map((l) => {
          const cleanName = String(l.materialName || "").trim();
          const key = cleanName.toLowerCase();
          const mat = invByLower.get(key);
          const meta = unifiedByLower.get(key);
          const computedPct =
            effectiveMode === "KG"
              ? Number(((Math.max(0, Number(l.amountKg || 0)) / totalKgEntered) * 100).toFixed(4))
              : Math.min(100, Math.max(0, Number(l.inclusionPct || 0)));
          if (cleanName && !mat && !seenMissing.has(key)) {
            seenMissing.add(key);
            missingInventoryToCreate.push({
              name: cleanName,
              category: meta?.category || l.category || RAW_CATEGORIES[0],
              currentStockKg: meta?.fromBomOutput ? 0 : Number(meta?.currentStockKg || 0),
              reorderThresholdKg: Number(meta?.reorderThresholdKg || 100),
              usageSharePct: Math.min(100, Math.max(0.1, Number(computedPct || meta?.defaultInclusionPct || 5))),
              leadTimeDays: Number(meta?.leadTimeDays || 4),
              safetyDays: Number(meta?.safetyDays || 2),
              supplierName: meta?.supplierName || l.notes || "Added via BOM",
              alertsEnabled: meta?.alertsEnabled !== false
            });
          }
          return {
            materialId: mat?.id || meta?.id || l.materialId || "",
            materialName: mat?.name || cleanName || meta?.name || "",
            category: mat?.category || meta?.category || l.category || RAW_CATEGORIES[0],
            inclusionPct: computedPct,
            notes: l.notes || ""
          };
        });
        if (hasValueOver100) {
          actions.showToast?.(`Converted ingredient weights (${formatKg(totalKgEntered)} kg total) to % formula and saving...`);
        }
        await actions.saveBom(
          existingBom,
          {
            bomType: selectedBomType,
            productName: targetProductName,
            section: form.section.value,
            batchBaseKg: finalBatchBaseKg,
            yieldLossPct: yieldLossNum,
            lines: syncedLines,
            notes: form.notes.value
          },
          missingInventoryToCreate
        );
      };
    }
  );
}

export function openProduceBomBatchModal(state, bom, actions) {
  const bomType = inferBomType(bom);
  const bomMeta = getBomTypeMeta(bomType);
  const isIntermediate = bomType === "PREMIX" || bomType === "BASEMIX";
  const matchedSku = !isIntermediate
    ? (state.skus || []).find(
        (s) => String(s.productName || "").trim().toLowerCase() === String(bom.productName || "").trim().toLowerCase()
      )
    : null;
  const defaultBagWt = Number(matchedSku?.standardBagWeightKg || 25);
  const defaultBatchKg = Number(bom.batchBaseKg || (bomType === "PREMIX" ? 100 : bomType === "BASEMIX" ? 500 : 1000));
  const defaultBags = Math.max(1, Math.round(defaultBatchKg / Math.max(0.1, defaultBagWt)));

  openModal(
    `Produce ${bomMeta.shortLabel} • ${bom.productName}`,
    `
      <form id="produce-bom-form" class="form-grid">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="pill ${bomMeta.pillClass}">Stage ${bomMeta.stageNumber} • ${escapeAttr(bomMeta.label)}</span>
          <span style="font-size:12px; color:var(--muted);">${escapeAttr(bom.section || "—")} • ${escapeAttr(bomMeta.description)}</span>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Batch Date</label>
            <input name="date" type="date" value="${escapeAttr(todayIsoDate())}" required />
          </div>
          <div class="form-field">
            <label>Batch Weight (kg)</label>
            <input name="batchWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(defaultBatchKg)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Yield Loss (%)</label>
            <input name="yieldLossPct" type="number" step="any" min="0" max="50" value="${escapeAttr(bom.yieldLossPct ?? 1.5)}" required />
          </div>
          ${
            !isIntermediate
              ? `<div class="form-field">
                  <label>Finished Goods Bags (${formatKg(defaultBagWt)} kg/bag)</label>
                  <input name="bagsProduced" type="number" min="1" value="${escapeAttr(defaultBags)}" />
                </div>`
              : `<div class="form-field">
                  <label>Net ${escapeAttr(bomMeta.shortLabel)} Output (kg)</label>
                  <input id="produce-net-output" type="text" readonly style="background:#f4f7f5; font-weight:700;" />
                </div>`
          }
        </div>
        ${
          isIntermediate
            ? `<label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600;">
                <input type="checkbox" name="addOutputToStock" checked />
                Add produced net output to ${escapeAttr(bomMeta.shortLabel)} Materials stock (flagged as <strong>From Production</strong>)
              </label>`
            : `<label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600;">
                <input type="checkbox" name="logFinishedBatch" checked />
                Also log this run in Production Batches &amp; Finished Goods stock
              </label>`
        }
        <div id="produce-bom-plan-box" class="card" style="padding:10px; display:grid; gap:8px;"></div>
        <button id="produce-bom-submit-btn" type="submit" class="btn btn-primary">Confirm &amp; Deduct Materials Stock</button>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#produce-bom-form");
      const planBox = root.querySelector("#produce-bom-plan-box");
      const netOutputInp = root.querySelector("#produce-net-output");
      const submitBtn = root.querySelector("#produce-bom-submit-btn");

      const renderPlan = () => {
        const plan = computeBomStockPlan({
          bom,
          batchWeightKg: Math.max(0.1, Number(form.batchWeightKg.value || defaultBatchKg)),
          rawMaterials: state.rawMaterials || [],
          addOutputToStock: isIntermediate ? Boolean(form.addOutputToStock?.checked) : false,
          yieldLossPctOverride: Math.min(50, Math.max(0, Number(form.yieldLossPct.value || 0)))
        });
        if (netOutputInp && plan.output) {
          netOutputInp.value = `${formatKg(plan.output.netOutputKg)} kg`;
        }
        const rowsHtml = plan.deductions
          .map((d) => {
            const km = getIngredientKindMeta(d.kind);
            const isShort = d.missingInInventory || d.shortageKg > 0.005;
            const statusHtml = d.missingInInventory
              ? `<span class="pill pill-critical">No stocks available</span>`
              : d.shortageKg > 0.005
                ? `<span class="pill pill-critical">No stocks available (short ${formatKg(d.shortageKg)} kg)</span>`
                : `<span class="pill pill-healthy">OK</span>`;
            return `<tr style="${isShort ? "background:#fef2f2;" : ""}">
              <td>
                <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                  <span class="pill ${km.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(km.shortLabel)}</span>
                  <strong>${escapeAttr(d.materialName)}</strong>
                </div>
              </td>
              <td><strong>${d.missingInInventory ? "0.00 kg" : `${formatKg(d.beforeKg)} kg`}</strong></td>
              <td>${Number(d.inclusionPct || 0).toFixed(2)}%</td>
              <td><strong>-${formatKg(d.requiredKg)} kg</strong></td>
              <td>${d.missingInInventory ? "0.00 kg" : `${formatKg(d.afterKg)} kg`}</td>
              <td>${statusHtml}</td>
            </tr>`;
          })
          .join("");

        const shortListBanner = plan.hasMissingOrShort
          ? `<div style="padding:9px 11px; border-radius:8px; background:#fef2f2; border:1px solid #fca5a5; color:#991b1b; font-size:12px;">
              <strong>No stocks available — Production blocked.</strong>
              The following material(s) are missing or below the required amount for this ${formatKg(plan.batchWeightKg)} kg batch:
              <div style="margin-top:4px; display:flex; gap:6px; flex-wrap:wrap;">
                ${plan.shortages
                  .map(
                    (s) =>
                      `<span class="pill pill-critical" style="font-size:10px;">${escapeAttr(s.materialName)}: ${s.missingInInventory ? "0 kg on hand" : `${formatKg(s.beforeKg)} / ${formatKg(s.requiredKg)} kg`}</span>`
                  )
                  .join("")}
              </div>
            </div>`
          : "";

        const outputSummary =
          plan.output && plan.output.shouldAdd
            ? `<div style="padding:8px 10px; border-radius:8px; background:${bomType === "BASEMIX" ? "#fef6dd" : "#f5ecff"}; border:1px solid ${bomType === "BASEMIX" ? "#fcd34d" : "#d8b4fe"}; font-size:12px;">
                Output added to stock (flagged <strong>From Production</strong>): <strong>+${formatKg(plan.output.netOutputKg)} kg</strong> of <strong>${escapeAttr(plan.output.materialName)}</strong>
                (${formatKg(plan.output.beforeKg)} → <strong>${formatKg(plan.output.afterKg)} kg</strong>${plan.output.shouldCreate ? " • new material record will be created" : ""})
              </div>`
            : "";

        if (submitBtn) {
          submitBtn.disabled = plan.hasMissingOrShort;
          submitBtn.textContent = plan.hasMissingOrShort
            ? "No Stocks Available — Cannot Produce"
            : "Confirm & Deduct Materials Stock";
        }

        planBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; font-size:12px;">
            <strong>Existing Stocks &amp; Deduction Preview (${formatKg(plan.totalRequiredKg)} kg total required)</strong>
            ${
              plan.hasMissingOrShort
                ? `<span class="pill pill-critical">No stocks available (${plan.shortages.length} short)</span>`
                : `<span class="pill pill-healthy">All stock sufficient</span>`
            }
          </div>
          ${shortListBanner}
          ${outputSummary}
          <div class="table-wrap" style="max-height:260px; overflow-y:auto;">
            <table>
              <thead><tr><th>Ingredient</th><th>Existing Stock</th><th>%</th><th>Required</th><th>After</th><th>Status</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        `;
      };

      form.batchWeightKg.oninput = () => {
        if (!isIntermediate && form.bagsProduced) {
          form.bagsProduced.value = Math.max(1, Math.round(Number(form.batchWeightKg.value || 0) / Math.max(0.1, defaultBagWt)));
        }
        renderPlan();
      };
      form.yieldLossPct.oninput = renderPlan;
      if (form.addOutputToStock) form.addOutputToStock.onchange = renderPlan;
      renderPlan();

      form.onsubmit = async (e) => {
        e.preventDefault();
        const checkPlan = computeBomStockPlan({
          bom,
          batchWeightKg: Math.max(0.1, Number(form.batchWeightKg.value || defaultBatchKg)),
          rawMaterials: state.rawMaterials || [],
          addOutputToStock: isIntermediate ? Boolean(form.addOutputToStock?.checked) : false,
          yieldLossPctOverride: Math.min(50, Math.max(0, Number(form.yieldLossPct.value || 0)))
        });
        if (checkPlan.hasMissingOrShort) {
          actions.showToast?.(
            `No stocks available for ${checkPlan.shortages.map((s) => s.materialName).slice(0, 3).join(", ")}. Production blocked.`
          );
          renderPlan();
          return;
        }
        await actions.produceBomBatch(bom, {
          date: form.date.value,
          batchWeightKg: Number(form.batchWeightKg.value || defaultBatchKg),
          yieldLossPct: Number(form.yieldLossPct.value || 0),
          addOutputToStock: isIntermediate ? Boolean(form.addOutputToStock?.checked) : false,
          logFinishedBatch: !isIntermediate ? Boolean(form.logFinishedBatch?.checked) : false,
          bagsProduced: !isIntermediate ? Math.max(1, Number(form.bagsProduced?.value || defaultBags)) : 0,
          bagWeightKg: defaultBagWt,
          remarks: matchedSku?.defaultRemarks || LINE_REMARKS_OPTIONS[0]
        });
      };
    }
  );
}

export function openBomProductionReportModal(state, actions) {
  const secFilter = state.sectionFilter || "ALL";
  const summary = buildBomProductionSummary({
    boms: state.boms || [],
    rawMaterials: state.rawMaterials || [],
    breadcrumbs: state.breadcrumbs || [],
    batches: state.batches || [],
    sectionFilter: secFilter
  });

  const stageRowsHtml = [
    ["PREMIX", "1. Premix BOM", "pill-premix", summary.byStage.PREMIX],
    ["BASEMIX", "2. Basemix BOM", "pill-basemix", summary.byStage.BASEMIX],
    ["FINISHED_GOODS", "3. Finished Goods BOM", "pill-fg", summary.byStage.FINISHED_GOODS]
  ]
    .map(
      ([id, label, pillCls, st]) => `
        <tr>
          <td><span class="pill ${pillCls}">${escapeAttr(label)}</span></td>
          <td>${st.bomCount} (${st.producedBomCount} produced)</td>
          <td><strong>${st.totalRuns}</strong></td>
          <td><strong>${formatKg(st.totalOutputKg)} kg</strong></td>
          <td>${id === "FINISHED_GOODS" ? "See Inventory" : `${formatKg(st.currentStockKg)} kg`}</td>
        </tr>`
    )
    .join("");

  const bomRowsHtml = summary.bomRows.length
    ? summary.bomRows
        .map(
          (r) => `
            <tr>
              <td>
                <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                  <span class="pill ${r.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(r.stageShort)}</span>
                  <strong>${escapeAttr(r.productName)}</strong>
                  ${r.fromProduction ? `<span class="pill pill-prod" style="padding:1px 6px; font-size:9.5px;">From Production</span>` : ""}
                </div>
                <div style="font-size:10.5px; color:var(--muted);">${escapeAttr(r.section)} • Base ${formatKg(r.batchBaseKg)} kg • ${r.ingredientCount} ingr</div>
              </td>
              <td><strong>${r.runs}</strong></td>
              <td><strong>${formatKg(r.totalKg)} kg</strong></td>
              <td>${r.runs > 0 ? `${formatKg(r.lastKg)} kg` : "—"}</td>
              <td>${r.lastDate ? escapeAttr(r.lastDate) : '<span style="color:var(--muted);">Not yet</span>'}</td>
              <td>${r.inInventory ? `${formatKg(r.currentStockKg)} kg` : "—"}</td>
            </tr>`
        )
        .join("")
    : `<tr><td colspan="6" class="empty-state">No Feed BOM formulas found for this plant filter.</td></tr>`;

  const recentRunsHtml = summary.recentRuns.length
    ? summary.recentRuns
        .slice(0, 40)
        .map(
          (run) => `
            <tr>
              <td>${escapeAttr(run.date || "—")}</td>
              <td><span class="pill ${run.pillClass}" style="padding:1px 6px; font-size:9.5px;">${escapeAttr(run.stageLabel)}</span></td>
              <td><strong>${escapeAttr(run.productName || "—")}</strong></td>
              <td>${formatKg(run.outputKg)} kg</td>
              <td>${run.deductedKg > 0 ? `-${formatKg(run.deductedKg)} kg` : "—"}</td>
              <td style="font-size:11px; color:var(--muted);">${escapeAttr(run.source)}</td>
            </tr>`
        )
        .join("")
    : `<tr><td colspan="6" class="empty-state">No Feed BOM production runs logged yet.</td></tr>`;

  openModal(
    `Feed BOM Production Summary Report`,
    `
      <div style="display:grid; gap:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:12px; color:var(--muted);">Plant Scope: <strong>${escapeAttr(secFilter)}</strong> • All 3 stages (Premix → Basemix → Finished Goods)</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button id="bom-rep-copy-btn" type="button" class="btn btn-sm">Copy Summary</button>
            <button id="bom-rep-csv-btn" type="button" class="btn btn-sm">Export CSV</button>
            <button id="bom-rep-print-btn" type="button" class="btn btn-primary btn-sm">Print</button>
          </div>
        </div>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Total Formulas</div>
            <div class="kpi-value">${summary.totalBoms}</div>
            <div class="kpi-sub">${summary.producedBomCount} produced at least once</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Production Runs</div>
            <div class="kpi-value">${summary.totalRuns}</div>
            <div class="kpi-sub">All BOM stages combined</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Output Produced</div>
            <div class="kpi-value">${formatKg(summary.totalProducedKg)} kg</div>
            <div class="kpi-sub">Cumulative recorded output</div>
          </div>
        </div>
        <div>
          <h4 style="margin:0 0 6px; font-size:13px;">Stage Summary</h4>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Stage</th><th>Formulas</th><th>Runs</th><th>Total Produced</th><th>Current Stock</th></tr></thead>
              <tbody>${stageRowsHtml}</tbody>
            </table>
          </div>
        </div>
        <div>
          <h4 style="margin:0 0 6px; font-size:13px;">Per-BOM Production History (${summary.bomRows.length})</h4>
          <div class="table-wrap" style="max-height:280px; overflow-y:auto;">
            <table>
              <thead><tr><th>Formula</th><th>Runs</th><th>Total Produced</th><th>Last Batch</th><th>Last Date</th><th>Stock</th></tr></thead>
              <tbody>${bomRowsHtml}</tbody>
            </table>
          </div>
        </div>
        <div>
          <h4 style="margin:0 0 6px; font-size:13px;">Recent Production Runs (${Math.min(40, summary.recentRuns.length)})</h4>
          <div class="table-wrap" style="max-height:220px; overflow-y:auto;">
            <table>
              <thead><tr><th>Date</th><th>Stage</th><th>Formula</th><th>Output</th><th>Stock Deducted</th><th>Source</th></tr></thead>
              <tbody>${recentRunsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      root.querySelector("#bom-rep-copy-btn")?.addEventListener("click", async () => {
        const text = buildBomProductionSummaryText(summary);
        try {
          await navigator.clipboard.writeText(text);
          actions.showToast?.("Copied Feed BOM production summary.");
        } catch {
          actions.showToast?.("Could not copy automatically. Please use Export CSV.");
        }
      });
      root.querySelector("#bom-rep-csv-btn")?.addEventListener("click", () => {
        actions.downloadCsv?.(
          `Feed_BOM_Production_Summary_${todayIsoDate()}.csv`,
          buildBomProductionCsvRows(summary)
        );
      });
      root.querySelector("#bom-rep-print-btn")?.addEventListener("click", () => {
        window.print();
      });
    }
  );
}

export function openReprocessModal(state, { item = null, prefillDispatch = null } = {}, actions) {
  const isEdit = Boolean(item);
  const d = prefillDispatch;
  const r = item || {
    sourceDispatchId: d?.id || "",
    drReference: d?.drReference || "",
    customer: d?.customer || "",
    productName: d?.productName || state.skus[0]?.productName || "",
    section: defaultPlantForState(
      state,
      d?.sourcePlant || state.skus.find((s) => s.productName === d?.productName)?.section || state.skus[0]?.section
    ),
    returnedDate: d?.date || todayIsoDate(),
    returnedBags: d?.returnedBags || 1,
    bagWeightKg: d?.bagWeightKg || state.skus[0]?.standardBagWeightKg || 25,
    returnedWeightKg: d?.returnedWeightKg || d?.bagWeightKg || 25,
    returnReason: d?.returnReason || RETURN_REASONS[0],
    status: "Pending Reprocess",
    fastActionNeeded: true,
    flaggedToInventory: false,
    actionNotes: ""
  };

  openModal(
    isEdit ? `Edit Reprocess • ${r.productName}` : d ? `Queue Return ${d.drReference} for Reprocess` : "Log Reprocess / Quarantine Item",
    `
      <form id="reprocess-form" class="form-grid">
        <div class="form-row-2">
          <div class="form-field">
            <label>Feed Product (SKU)</label>
            ${renderSkuSearchField({ idPrefix: "reprocess", skus: state.skus, selectedProduct: r.productName })}
          </div>
          <div class="form-field">
            <label>Plant Section</label>
            <select name="section">
              ${getPlantOptions(state, r.section).map((sec) => `<option value="${escapeAttr(sec)}" ${sec === r.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>DR Reference</label>
            <input name="drReference" value="${escapeAttr(r.drReference || "")}" placeholder="Optional DR #" />
          </div>
          <div class="form-field">
            <label>Customer</label>
            <input name="customer" value="${escapeAttr(r.customer || "")}" placeholder="Optional customer" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Returned Bags</label>
            <input name="returnedBags" type="number" min="1" value="${escapeAttr(r.returnedBags)}" required />
          </div>
          <div class="form-field">
            <label>Bag Weight (kg)</label>
            <input name="bagWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(r.bagWeightKg)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Returned Weight (kg)</label>
            <input name="returnedWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(r.returnedWeightKg)}" required />
          </div>
          <div class="form-field">
            <label>Returned Date</label>
            <input name="returnedDate" type="date" value="${escapeAttr(r.returnedDate)}" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Return Reason</label>
            <select name="returnReason">
              ${RETURN_REASONS.map((rr) => `<option value="${escapeAttr(rr)}" ${rr === r.returnReason ? "selected" : ""}>${escapeAttr(rr)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>Status</label>
            <select name="status">
              ${REPROCESS_STATUSES.map((st) => `<option value="${escapeAttr(st)}" ${st === r.status ? "selected" : ""}>${escapeAttr(st)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-field">
          <label>Action Notes</label>
          <input name="actionNotes" value="${escapeAttr(r.actionNotes || "")}" placeholder="QC / milling notes" />
        </div>
        <label style="font-size:13px;"><input type="checkbox" name="fastActionNeeded" ${r.fastActionNeeded ? "checked" : ""} /> Fast Action Needed (Urgent QC)</label>
        <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Save Reprocess Item"}</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#reprocess-form");
      form.returnedBags.oninput = () => {
        form.returnedWeightKg.value = Number(form.returnedBags.value || 1) * Number(form.bagWeightKg.value || 25);
      };
      form.productName.onchange = () => {
        const sku = state.skus.find((x) => x.productName === form.productName.value);
        if (sku) {
          form.section.value = sku.section;
          form.bagWeightKg.value = sku.standardBagWeightKg;
        }
      };
      wireSkuSearchField(root, "reprocess", state.skus, form);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const st = form.status.value;
        await actions.saveReprocess(item, {
          sourceDispatchId: r.sourceDispatchId || "",
          drReference: form.drReference.value,
          customer: form.customer.value,
          productName: form.productName.value,
          section: form.section.value,
          returnedDate: form.returnedDate.value,
          returnedBags: form.returnedBags.value,
          bagWeightKg: form.bagWeightKg.value,
          returnedWeightKg: form.returnedWeightKg.value,
          reprocessedBags: item?.reprocessedBags || 0,
          reprocessedWeightKg: item?.reprocessedWeightKg || 0,
          returnReason: form.returnReason.value,
          status: st,
          fastActionNeeded: form.fastActionNeeded.checked,
          flaggedToInventory: st === "Flagged to Inventory",
          reprocessedDate: st === "Flagged to Inventory" ? todayIsoDate() : item?.reprocessedDate || "",
          actionNotes: form.actionNotes.value
        });
      };
    }
  );
}

export function openFlagReprocessModal(item, actions) {
  openModal(
    `Move to Inventory Stock • ${item.productName}`,
    `
      <form id="flag-reprocess-form" class="form-grid">
        <div style="font-size:13px; color:var(--muted);">
          Returned: <strong>${item.returnedBags} bags (${item.returnedWeightKg} kg)</strong>. Enter recovered quantity cleared back to Finished Goods stock.
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Reprocessed Bags</label>
            <input name="reprocessedBags" type="number" min="1" value="${escapeAttr(item.returnedBags)}" required />
          </div>
          <div class="form-field">
            <label>Reprocessed Weight (kg)</label>
            <input name="reprocessedWeightKg" type="number" step="any" min="0.1" value="${escapeAttr(item.returnedWeightKg)}" required />
          </div>
        </div>
        <div class="form-field">
          <label>QC Release Notes</label>
          <input name="actionNotes" value="${escapeAttr(item.actionNotes || "Cleared to finished stock")}" />
        </div>
        <button type="submit" class="btn btn-primary">Flag to Inventory</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#flag-reprocess-form");
      form.reprocessedBags.oninput = () => {
        form.reprocessedWeightKg.value = Number(form.reprocessedBags.value || 1) * Number(item.bagWeightKg || 25);
      };
      form.onsubmit = async (e) => {
        e.preventDefault();
        await actions.saveReprocess(item, {
          ...item,
          reprocessedBags: form.reprocessedBags.value,
          reprocessedWeightKg: form.reprocessedWeightKg.value,
          status: "Flagged to Inventory",
          flaggedToInventory: true,
          fastActionNeeded: false,
          reprocessedDate: todayIsoDate(),
          actionNotes: form.actionNotes.value
        });
      };
    }
  );
}

export function openCustomerModal(existingCustomer, actions) {
  const isEdit = Boolean(existingCustomer);
  const c = existingCustomer || { name: "", notes: "", priority: false };
  openModal(
    isEdit ? `Edit Customer • ${c.name}` : "Add Customer",
    `
      <form id="customer-form" class="form-grid">
        <div class="form-field">
          <label>Customer / Account Name</label>
          <input name="name" value="${escapeAttr(c.name)}" placeholder="e.g., Bulacan Farm Supply" required />
        </div>
        <div class="form-field">
          <label>Notes / Route</label>
          <input name="notes" value="${escapeAttr(c.notes || "")}" placeholder="Delivery contact or route" />
        </div>
        <label style="font-size:13px;"><input type="checkbox" name="priority" ${c.priority ? "checked" : ""} /> Priority Customer</label>
        <button type="submit" class="btn btn-primary">${isEdit ? "Save Customer" : "Add Customer"}</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#customer-form");
      form.onsubmit = async (e) => {
        e.preventDefault();
        await actions.saveCustomer(existingCustomer, {
          name: form.name.value,
          notes: form.notes.value,
          priority: form.priority.checked
        });
      };
    }
  );
}

export function openInviteMemberModal(actions, state = null) {
  const invitePlants = resolveWorkspacePlants(state || {});
  openModal(
    "Invite Team Member",
    `
      <form id="invite-form" class="form-grid">
        <div class="form-field">
          <label>Google Email Address</label>
          <input name="email" type="email" placeholder="teammate@gmail.com" required />
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Plant Workspace Scope</label>
            <select name="plantSection">
              <option value="ALL">All Plants (Bulacan Plant)</option>
              ${invitePlants.map((sec) => `<option value="${escapeAttr(sec)}">${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>Role</label>
            <select name="role">
              <option value="Operator">Operator</option>
              <option value="Viewer">Viewer</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Name / Position (optional)</label>
            <input name="displayName" placeholder="e.g., Shift Supervisor" />
          </div>
          <div class="form-field">
            <label>Personal Note for Gmail (optional)</label>
            <input name="customNote" placeholder="e.g., Join before morning shift" />
          </div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="submit" data-mode="gmail" class="btn btn-primary">Send to Google + Open Gmail</button>
          <button type="submit" data-mode="google" class="btn">Generate Code / Send Only</button>
        </div>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#invite-form");
      let chosenMode = "gmail";
      root.querySelectorAll("button[data-mode]").forEach((btn) => {
        btn.onclick = () => {
          chosenMode = btn.dataset.mode;
        };
      });
      form.onsubmit = async (e) => {
        e.preventDefault();
        await actions.sendInvite({
          email: form.email.value,
          displayName: form.displayName.value,
          plantSection: form.plantSection.value,
          role: form.role.value,
          customNote: form.customNote.value,
          openGmail: chosenMode === "gmail"
        });
      };
    }
  );
}

export function openRestoreJsonModal(actions) {
  openModal(
    "Restore JSON Workspace Backup (Admin)",
    `
      <form id="restore-json-form" class="form-grid">
        <div style="font-size:12px; color:var(--muted); line-height:1.45;">
          Select a JSON backup file exported from FeedMill Ops (Android or Web). Existing matching document IDs will be updated cleanly under Firestore rules.
        </div>
        <div class="form-field">
          <label>Choose Backup JSON File</label>
          <input id="restore-file-input" type="file" accept="application/json,.json" required />
        </div>
        <button type="submit" class="btn btn-primary">Restore Backup into Workspace</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#restore-json-form");
      const fileInp = root.querySelector("#restore-file-input");
      form.onsubmit = async (e) => {
        e.preventDefault();
        const file = fileInp.files?.[0];
        if (!file) return;
        const text = await file.text();
        await actions.restoreJsonBackup(text);
      };
    }
  );
}

export function openSelectiveResetModal(actions, counts = {}) {
  openModal(
    "Reset Filters & Workspace Data (Admin)",
    `
      <form id="reset-form" class="form-grid" novalidate>
        <div class="orders-selection-bar" style="padding:10px 12px;">
          <div>
            <strong>Quick Reset (Safe)</strong>
            <div class="orders-bulk-sub">Reset search text, plant/status filters, lookback days (14d), and simulator controls without deleting data.</div>
          </div>
          <button id="reset-view-filters-only-btn" type="button" class="btn btn-sm">Reset Filters &amp; Simulators</button>
        </div>

        <div style="font-size:12px; color:var(--critical); font-weight:700;">
          Permanent Data Reset (Admin): Checked collections will be permanently deleted from your active workspace!
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <span style="font-size:12px; color:var(--muted); font-weight:600;">Choose collections to clear:</span>
          <div style="display:flex; gap:6px;">
            <button id="reset-select-all-btn" type="button" class="btn btn-sm">Select All</button>
            <button id="reset-clear-all-btn" type="button" class="btn btn-sm">Clear Selection</button>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:13px;">
          ${SELECTIVE_RESET_COLLECTION_OPTIONS.map(({ key, label }) => {
            const countVal = Number(counts?.[key]);
            const countBadge = Number.isFinite(countVal) ? ` <span style="color:var(--muted);font-size:11px;">(${countVal})</span>` : "";
            return `<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" name="collections" value="${escapeAttr(key)}" /> <span>${escapeAttr(label)}${countBadge}</span></label>`;
          }).join("")}
        </div>
        <div class="form-field">
          <label for="reset-confirm-word-input">Type RESET to confirm deletion</label>
          <input id="reset-confirm-word-input" name="confirmWord" placeholder="RESET" autocomplete="off" />
        </div>
        <div id="reset-form-error" class="form-error hidden" role="alert"></div>
        <button id="reset-submit-btn" type="submit" class="btn btn-danger">Permanently Delete Selected Data</button>
      </form>
    `,
    (root) => {
      const form = root.querySelector("#reset-form");
      const errEl = root.querySelector("#reset-form-error");
      const submitBtn = root.querySelector("#reset-submit-btn");
      const viewResetBtn = root.querySelector("#reset-view-filters-only-btn");
      const selectAllBtn = root.querySelector("#reset-select-all-btn");
      const clearAllBtn = root.querySelector("#reset-clear-all-btn");
      const checkboxes = [...form.querySelectorAll('input[name="collections"]')];

      const clearError = () => {
        if (errEl) {
          errEl.textContent = "";
          errEl.classList.add("hidden");
        }
      };

      if (viewResetBtn) {
        viewResetBtn.onclick = () => {
          actions?.resetViewFilters?.();
        };
      }
      if (selectAllBtn) {
        selectAllBtn.onclick = () => {
          checkboxes.forEach((el) => {
            el.checked = true;
          });
          clearError();
        };
      }
      if (clearAllBtn) {
        clearAllBtn.onclick = () => {
          checkboxes.forEach((el) => {
            el.checked = false;
          });
          clearError();
        };
      }

      checkboxes.forEach((el) => {
        el.onchange = clearError;
      });
      if (form.confirmWord) {
        form.confirmWord.oninput = clearError;
      }

      form.onsubmit = async (e) => {
        e.preventDefault();
        clearError();
        const checkedCols = checkboxes.filter((el) => el.checked).map((el) => el.value);
        const check = validateSelectiveResetInput({
          collections: checkedCols,
          confirmWord: form.confirmWord?.value || ""
        });
        if (!check.valid) {
          if (errEl) {
            errEl.textContent = check.error;
            errEl.classList.remove("hidden");
          }
          actions?.showToast?.(check.error);
          if (!check.collections.length) {
            checkboxes[0]?.focus();
          } else {
            form.confirmWord?.focus();
          }
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "Deleting selected data...";
        try {
          await actions.runSelectiveReset(check.collections);
        } finally {
          if (document.body.contains(submitBtn)) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Permanently Delete Selected Data";
          }
        }
      };
    }
  );
}

export function openMessengerShareModal({
  title = "Send Report to Messenger",
  defaultText = "",
  initialMode = "chat",
  initialFormat = "PDF",
  snapshotPlantOptions = [],
  onBuildSnapshotPayload = null,
  onDownloadFile = null,
  onCopySuccess = null,
  onSent = null
}) {
  const canSystemShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const canSendSnapshot = typeof onBuildSnapshotPayload === "function";
  const canAttachFile = typeof onDownloadFile === "function";

  const availableModes = ["chat"];
  if (canSendSnapshot) availableModes.push("snapshot");
  if (canAttachFile) availableModes.push("file");

  let activeMode = availableModes.includes(initialMode) ? initialMode : "chat";
  let selectedSnapshotPlant = null; // null = All Plants
  let selectedFormat = ["CSV", "XLS", "PDF"].includes(initialFormat) ? initialFormat : "PDF";
  let headerNote = "";
  let editableMessage = String(defaultText || "");
  let currentCanvas = null;
  let currentPayload = null;

  openModal(
    title,
    `
      <div id="messenger-share-box" class="form-grid">
        <div class="messenger-status-banner" id="messenger-status-banner">
          <span>Messenger Web Ready — send chat summary, high-res snapshot photo, or report file.</span>
        </div>

        ${
          availableModes.length > 1
            ? `
              <div class="segmented-row" role="tablist" aria-label="Messenger send mode">
                ${availableModes
                  .map((m) => {
                    const label = m === "chat" ? "Chat" : m === "snapshot" ? "Snapshot" : "File";
                    return `<button type="button" class="segmented-btn ${activeMode === m ? "active" : ""}" data-msg-mode="${m}">${label}</button>`;
                  })
                  .join("")}
              </div>
            `
            : ""
        }

        <div class="form-field">
          <label id="messenger-note-label" for="messenger-note-input"></label>
          <input id="messenger-note-input" placeholder="e.g., Morning shift / For Bulacan Plant team" />
        </div>

        <div id="messenger-mode-body" class="form-grid"></div>

        <div class="messenger-modal-footer">
          <button id="msg-cancel-btn" type="button" class="btn btn-sm">Cancel</button>
          <div class="messenger-modal-actions" id="messenger-footer-actions"></div>
        </div>
      </div>
    `,
    (root) => {
      const dialogEl = root.querySelector(".modal");
      if (dialogEl) dialogEl.classList.add("modal-messenger");

      const noteLabelEl = root.querySelector("#messenger-note-label");
      const noteInputEl = root.querySelector("#messenger-note-input");
      const modeBodyEl = root.querySelector("#messenger-mode-body");
      const footerActionsEl = root.querySelector("#messenger-footer-actions");
      const cancelBtn = root.querySelector("#msg-cancel-btn");
      if (cancelBtn) cancelBtn.onclick = closeModal;

      const composedChatMessage = () => {
        const note = headerNote.trim();
        return note ? `${note}\n\n${editableMessage}` : editableMessage;
      };

      const notify = (msg) => {
        if (onCopySuccess) onCopySuccess(msg);
      };

      const renderSnapshotIntoDom = () => {
        if (!canSendSnapshot) return;
        currentPayload = onBuildSnapshotPayload(selectedSnapshotPlant);
        currentCanvas = renderSnapshotToCanvas(currentPayload, headerNote);

        const frame = modeBodyEl.querySelector("#messenger-snapshot-frame");
        const metaEl = modeBodyEl.querySelector("#messenger-snapshot-meta");
        if (frame) {
          frame.innerHTML = "";
          frame.appendChild(currentCanvas);
        }
        if (metaEl && currentCanvas) {
          metaEl.textContent = `High-res snapshot (${currentCanvas.width}×${currentCanvas.height}) — sends as a photo in Messenger.`;
        }
      };

      const updateModeUi = () => {
        root.querySelectorAll("[data-msg-mode]").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.msgMode === activeMode);
        });

        if (noteLabelEl) {
          noteLabelEl.textContent =
            activeMode === "chat"
              ? "Optional Shift / Recipient Note"
              : activeMode === "snapshot"
              ? "Optional Note on Snapshot"
              : "Optional Messenger Caption";
        }

        if (activeMode === "chat") {
          const lineCount = editableMessage ? editableMessage.split("\n").length : 0;
          modeBodyEl.innerHTML = `
            <div class="form-field">
              <label for="messenger-text-area">Messenger Report Message</label>
              <textarea id="messenger-text-area" rows="9" style="font-family:monospace; font-size:12px; padding:10px; border:1px solid var(--border); border-radius:10px; resize:vertical;">${escapeAttr(editableMessage)}</textarea>
            </div>
            <div id="messenger-line-count" style="font-size:11px; color:var(--muted);">
              Full itemized report (${lineCount} lines) — scroll to review or edit before sending.
            </div>
          `;
          const textArea = modeBodyEl.querySelector("#messenger-text-area");
          const lineCountEl = modeBodyEl.querySelector("#messenger-line-count");
          textArea.oninput = () => {
            editableMessage = textArea.value;
            const linesNow = editableMessage ? editableMessage.split("\n").length : 0;
            if (lineCountEl) {
              lineCountEl.textContent = `Full itemized report (${linesNow} lines) — scroll to review or edit before sending.`;
            }
          };

          footerActionsEl.innerHTML = `
            <button id="msg-copy-btn" type="button" class="btn btn-sm">Copy</button>
            ${canSystemShare ? `<button id="msg-native-share-btn" type="button" class="btn btn-sm">Share</button>` : ""}
            <button id="msg-send-open-btn" type="button" class="btn btn-messenger btn-sm">Send to Messenger</button>
          `;

          footerActionsEl.querySelector("#msg-copy-btn").onclick = async () => {
            try {
              await navigator.clipboard.writeText(composedChatMessage());
              notify("Messenger summary copied to clipboard.");
            } catch (err) {
              notify(err?.message || "Clipboard copy failed.");
            }
          };

          const nativeBtn = footerActionsEl.querySelector("#msg-native-share-btn");
          if (nativeBtn) {
            nativeBtn.onclick = async () => {
              try {
                await navigator.share({ title, text: composedChatMessage() });
                if (onSent) onSent("Chat Summary");
                closeModal();
              } catch (_) {}
            };
          }

          footerActionsEl.querySelector("#msg-send-open-btn").onclick = async () => {
            try {
              await navigator.clipboard.writeText(composedChatMessage());
            } catch (_) {}
            window.open("https://www.messenger.com/", "_blank", "noopener");
            if (onSent) onSent("Chat Summary (copied — press Ctrl+V in Messenger)");
            closeModal();
          };
        } else if (activeMode === "snapshot") {
          const scopeChipsHtml =
            snapshotPlantOptions.length > 1
              ? `
                <div class="form-field">
                  <label>Snapshot Scope</label>
                  <div class="chip-row" id="snapshot-scope-chips">
                    <button type="button" class="chip ${selectedSnapshotPlant === null ? "active" : ""}" data-snap-plant="">All Plants</button>
                    ${snapshotPlantOptions
                      .map(
                        (plant) =>
                          `<button type="button" class="chip ${
                            selectedSnapshotPlant && selectedSnapshotPlant.toLowerCase() === plant.toLowerCase() ? "active" : ""
                          }" data-snap-plant="${escapeAttr(plant)}">${escapeAttr(plant)}</button>`
                      )
                      .join("")}
                  </div>
                </div>
              `
              : "";

          modeBodyEl.innerHTML = `
            ${scopeChipsHtml}
            <div class="snapshot-preview-frame" id="messenger-snapshot-frame" aria-label="Snapshot preview"></div>
            <div id="messenger-snapshot-meta" style="font-size:11px; color:var(--muted);"></div>
          `;

          modeBodyEl.querySelectorAll("[data-snap-plant]").forEach((chip) => {
            chip.onclick = () => {
              const val = chip.dataset.snapPlant || "";
              selectedSnapshotPlant = val ? val : null;
              modeBodyEl.querySelectorAll("[data-snap-plant]").forEach((c) => {
                c.classList.toggle("active", (c.dataset.snapPlant || "") === val);
              });
              renderSnapshotIntoDom();
            };
          });

          renderSnapshotIntoDom();

          footerActionsEl.innerHTML = `
            <button id="msg-copy-snap-btn" type="button" class="btn btn-sm">Copy Image</button>
            <button id="msg-save-snap-btn" type="button" class="btn btn-sm">Save Image</button>
            ${canSystemShare ? `<button id="msg-native-snap-btn" type="button" class="btn btn-sm">Share Photo</button>` : ""}
            <button id="msg-send-snap-btn" type="button" class="btn btn-messenger btn-sm">Send to Messenger</button>
          `;

          footerActionsEl.querySelector("#msg-copy-snap-btn").onclick = async () => {
            if (!currentCanvas) return;
            try {
              await copySnapshotImageToClipboard(currentCanvas);
              notify("Snapshot image copied! Press Ctrl+V in Messenger chat to paste it as a photo.");
            } catch (err) {
              notify(err?.message || "Image clipboard copy failed — use Save Image instead.");
            }
          };

          footerActionsEl.querySelector("#msg-save-snap-btn").onclick = async () => {
            if (!currentCanvas || !currentPayload) return;
            try {
              await downloadSnapshotJpeg(currentCanvas, currentPayload.fileName);
              notify(`Saved snapshot image: ${currentPayload.fileName}`);
            } catch (err) {
              notify(err?.message || "Failed to save snapshot image.");
            }
          };

          const nativeSnapBtn = footerActionsEl.querySelector("#msg-native-snap-btn");
          if (nativeSnapBtn) {
            nativeSnapBtn.onclick = async () => {
              if (!currentCanvas || !currentPayload) return;
              try {
                const blob = await canvasToBlob(currentCanvas, "image/jpeg", 0.94);
                const file = new File([blob], currentPayload.fileName, { type: "image/jpeg" });
                if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
                  await navigator.share({ title, files: [file] });
                  const plantTag = selectedSnapshotPlant || "All Plants";
                  if (onSent) onSent(`Snapshot (${plantTag})`);
                  closeModal();
                  return;
                }
                notify("Browser system share does not support image files — use Send to Messenger or Save Image.");
              } catch (err) {
                if (err?.name !== "AbortError") {
                  notify(err?.message || "Unable to share snapshot photo.");
                }
              }
            };
          }

          footerActionsEl.querySelector("#msg-send-snap-btn").onclick = async () => {
            if (!currentCanvas || !currentPayload) return;
            const plantTag = selectedSnapshotPlant || "All Plants";
            let copiedImage = false;
            try {
              await copySnapshotImageToClipboard(currentCanvas);
              copiedImage = true;
            } catch (_) {
              // Fallback: download JPG so user can attach/drag directly into Messenger
              try {
                await downloadSnapshotJpeg(currentCanvas, currentPayload.fileName);
              } catch (_) {}
            }
            window.open("https://www.messenger.com/", "_blank", "noopener");
            if (onSent) {
              onSent(
                copiedImage
                  ? `Snapshot (${plantTag}) copied to clipboard & Messenger opened — press Ctrl+V to paste photo`
                  : `Snapshot (${plantTag}) saved (${currentPayload.fileName}) & Messenger opened — drag or attach photo in chat`
              );
            }
            closeModal();
          };
        } else {
          const formats = [
            { id: "CSV", label: "CSV" },
            { id: "XLS", label: "XLS" },
            { id: "PDF", label: "PDF" }
          ];
          modeBodyEl.innerHTML = `
            <div class="form-field">
              <label>Attachment Format</label>
              <div class="chip-row" id="messenger-file-format-chips">
                ${formats
                  .map(
                    (f) =>
                      `<button type="button" class="chip ${selectedFormat === f.id ? "active" : ""}" data-attach-fmt="${f.id}">${f.label}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div id="messenger-file-hint" style="font-size:12px; color:var(--muted);">
              Generates a fresh ${selectedFormat} file to attach directly into Messenger.
            </div>
          `;
          modeBodyEl.querySelectorAll("[data-attach-fmt]").forEach((chip) => {
            chip.onclick = () => {
              selectedFormat = chip.dataset.attachFmt;
              modeBodyEl.querySelectorAll("[data-attach-fmt]").forEach((c) => {
                c.classList.toggle("active", c.dataset.attachFmt === selectedFormat);
              });
              const hint = modeBodyEl.querySelector("#messenger-file-hint");
              if (hint) {
                hint.textContent = `Generates a fresh ${selectedFormat} file to attach directly into Messenger.`;
              }
              const dlBtn = footerActionsEl.querySelector("#msg-download-file-btn");
              if (dlBtn) {
                dlBtn.textContent = `Download ${selectedFormat}`;
              }
            };
          });

          footerActionsEl.innerHTML = `
            <button id="msg-download-file-btn" type="button" class="btn btn-sm">Download ${selectedFormat}</button>
            <button id="msg-send-file-btn" type="button" class="btn btn-messenger btn-sm">Send to Messenger</button>
          `;

          footerActionsEl.querySelector("#msg-download-file-btn").onclick = () => {
            if (onDownloadFile) onDownloadFile(selectedFormat);
          };

          footerActionsEl.querySelector("#msg-send-file-btn").onclick = async () => {
            if (onDownloadFile) onDownloadFile(selectedFormat);
            const caption = headerNote.trim();
            if (caption) {
              try {
                await navigator.clipboard.writeText(caption);
              } catch (_) {}
            }
            window.open("https://www.messenger.com/", "_blank", "noopener");
            if (onSent) onSent(`Attachment (${selectedFormat}) ready & Messenger opened`);
            closeModal();
          };
        }
      };

      root.querySelectorAll("[data-msg-mode]").forEach((btn) => {
        btn.onclick = () => {
          activeMode = btn.dataset.msgMode;
          updateModeUi();
        };
      });

      noteInputEl.oninput = () => {
        headerNote = noteInputEl.value;
        if (activeMode === "snapshot") {
          renderSnapshotIntoDom();
        }
      };

      updateModeUi();
    }
  );
}

export function openEmailShareModal({
  title = "Send Plant Report via Email",
  defaultTo = "",
  defaultSubject = "",
  defaultBody = "",
  suggestedEmails = [],
  onDownloadCsv = null,
  onDownloadXls = null,
  onToast = null,
  onSent = null
}) {
  const uniqueSuggestions = [...new Set(suggestedEmails.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean))];

  openModal(
    title,
    `
      <form id="email-share-form" class="form-grid">
        ${
          uniqueSuggestions.length
            ? `<div class="form-field">
                <label>Quick-Add Team Recipients</label>
                <div class="chip-row">
                  ${uniqueSuggestions
                    .map((email) => `<button type="button" class="chip" data-toggle-email="${escapeAttr(email)}">+ ${escapeAttr(email)}</button>`)
                    .join("")}
                </div>
              </div>`
            : ""
        }
        <div class="form-field">
          <label>To (comma-separated emails)</label>
          <input id="email-to-input" name="to" value="${escapeAttr(defaultTo)}" placeholder="manager@company.com, supervisor@gmail.com" />
        </div>
        <div class="form-field">
          <label>Subject</label>
          <input id="email-subject-input" name="subject" value="${escapeAttr(defaultSubject)}" required />
        </div>
        <div class="form-field">
          <label>Report Body</label>
          <textarea id="email-body-input" name="body" rows="10" style="font-family:monospace; font-size:12px; padding:10px; border:1px solid var(--border); border-radius:10px; resize:vertical;">${escapeAttr(defaultBody)}</textarea>
        </div>
        ${
          onDownloadCsv || onDownloadXls
            ? `<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; font-size:12px; color:var(--muted);">
                <span>Need an attachment?</span>
                ${onDownloadCsv ? `<button id="email-dl-csv-btn" type="button" class="btn btn-sm">Download CSV</button>` : ""}
                ${onDownloadXls ? `<button id="email-dl-xls-btn" type="button" class="btn btn-sm">Download Excel (.xls)</button>` : ""}
              </div>`
            : ""
        }
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button id="email-open-gmail-btn" type="button" class="btn btn-email">Send via Gmail</button>
          <button id="email-open-mailto-btn" type="button" class="btn btn-primary">Open Default Mail App</button>
          <button id="email-copy-body-btn" type="button" class="btn">Copy Email Text</button>
        </div>
      </form>
    `,
    (root) => {
      const toInp = root.querySelector("#email-to-input");
      const subjInp = root.querySelector("#email-subject-input");
      const bodyInp = root.querySelector("#email-body-input");

      const parseEmails = () =>
        toInp.value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

      const syncChips = () => {
        const current = new Set(parseEmails().map((e) => e.toLowerCase()));
        root.querySelectorAll("[data-toggle-email]").forEach((btn) => {
          const em = btn.dataset.toggleEmail.toLowerCase();
          btn.classList.toggle("active", current.has(em));
        });
      };
      syncChips();

      root.querySelectorAll("[data-toggle-email]").forEach((btn) => {
        btn.onclick = () => {
          const target = btn.dataset.toggleEmail;
          const list = parseEmails();
          const idx = list.findIndex((x) => x.toLowerCase() === target.toLowerCase());
          if (idx >= 0) list.splice(idx, 1);
          else list.push(target);
          toInp.value = list.join(", ");
          syncChips();
        };
      });

      const dlCsvBtn = root.querySelector("#email-dl-csv-btn");
      if (dlCsvBtn && onDownloadCsv) dlCsvBtn.onclick = () => onDownloadCsv();

      const dlXlsBtn = root.querySelector("#email-dl-xls-btn");
      if (dlXlsBtn && onDownloadXls) dlXlsBtn.onclick = () => onDownloadXls();

      root.querySelector("#email-open-gmail-btn").onclick = async () => {
        const to = toInp.value.trim();
        const subject = subjInp.value.trim();
        const fullBody = bodyInp.value;
        try {
          await navigator.clipboard.writeText(fullBody);
        } catch (_) {}
        const safeUrlBody =
          fullBody.length > 1600
            ? `${fullBody.slice(0, 1500)}\n\n... (Full report copied to clipboard — press Ctrl+V if needed)`
            : fullBody;
        const gmailUrl = buildGmailWebComposeUrl({ to, subject, body: safeUrlBody });
        window.open(gmailUrl, "_blank", "noopener");
        if (onSent) onSent("Opened Gmail compose window.");
      };

      root.querySelector("#email-open-mailto-btn").onclick = async () => {
        const to = toInp.value.trim();
        const subject = subjInp.value.trim();
        const fullBody = bodyInp.value;
        try {
          await navigator.clipboard.writeText(fullBody);
        } catch (_) {}
        const safeBody = fullBody.length > 1500 ? fullBody.slice(0, 1500) : fullBody;
        window.location.href = buildMailtoUrl({ to, subject, body: safeBody });
        if (onSent) onSent("Opened default Mail client.");
      };

      root.querySelector("#email-copy-body-btn").onclick = async () => {
        try {
          await navigator.clipboard.writeText(`Subject: ${subjInp.value.trim()}\n\n${bodyInp.value}`);
          if (onToast) onToast("Email subject & report copied to clipboard.");
        } catch (err) {
          if (onToast) onToast(err?.message || "Clipboard copy failed.");
        }
      };
    }
  );
}

export function openMultiOrderDispatchModal(state, selectedOrders = [], actions) {
  const defaultBaseDr = `DR-${Date.now().toString().slice(-5)}`;
  const seedRows = buildOrderBatchDispatchSeedRows({
    selectedOrders,
    skus: state.skus,
    baseDr: defaultBaseDr
  });
  if (!seedRows.length) {
    if (actions?.showToast) actions.showToast("Select at least one Open or Partially Dispatched order.");
    return;
  }

  openModal(
    `Batch Dispatch • ${seedRows.length} Selected Order${seedRows.length === 1 ? "" : "s"}`,
    `
      <form id="multi-order-dispatch-form" class="form-grid">
        <div class="sku-bulk-toolbar">
          <div>
            <strong>Multi-Order Delivery Receipt Batch</strong>
            <div class="orders-bulk-sub">Log one dispatch entry per checked order and auto-recalculate fulfillment.</div>
          </div>
          <span class="sku-res-meta" id="bulk-disp-summary">${seedRows.length} order(s)</span>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label>Dispatch Date</label>
            <input name="date" type="date" value="${escapeAttr(todayIsoDate())}" required />
          </div>
          <div class="form-field">
            <label>Base DR Reference</label>
            <input name="baseDr" value="${escapeAttr(defaultBaseDr)}" placeholder="e.g., DR-261208" required />
          </div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label>Driver Name</label>
            <input name="driverName" placeholder="Optional driver name" />
          </div>
          <div class="form-field">
            <label>Truck Plate / No.</label>
            <input name="truckNumber" placeholder="e.g., ABC-1234" />
          </div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label>Helper Name</label>
            <input name="helperName" placeholder="Optional helper" />
          </div>
          <div class="form-field">
            <label>Shared Remarks</label>
            <input name="remarks" placeholder="Optional shared trip notes" />
          </div>
        </div>

        <div class="orders-bulk-table-wrap">
          <table class="orders-bulk-table">
            <thead>
              <tr>
                <th class="col-select">Use</th>
                <th>Order &amp; Customer</th>
                <th>Product</th>
                <th>Remaining</th>
                <th style="min-width:130px;">DR Ref *</th>
                <th style="width:105px;">Bags *</th>
                <th style="min-width:140px;">Source Plant</th>
              </tr>
            </thead>
            <tbody>
              ${seedRows
                .map(
                  (row, idx) => `
                  <tr data-bulk-disp-idx="${idx}">
                    <td class="col-select">
                      <input type="checkbox" class="order-select-chk" data-disp-include checked />
                    </td>
                    <td>
                      <strong>${escapeAttr(row.orderCode)}</strong>
                      <div class="orders-bulk-sub">${escapeAttr(row.customer)}</div>
                    </td>
                    <td>
                      <strong>${escapeAttr(row.productName)}</strong>
                      <div class="orders-bulk-sub">${formatBags(row.bagWeightKg)} kg/bag</div>
                    </td>
                    <td>
                      <div><strong>${Math.round(row.remainingKg).toLocaleString()} kg</strong> (${formatBags(row.remainingBags ?? row.bagsDispatched)} bags left)</div>
                      <div class="orders-bulk-sub">Ordered: ${formatBags(row.orderedBags)} bags (${Math.round(row.totalKg ?? row.orderedBags * row.bagWeightKg).toLocaleString()} kg)</div>
                    </td>
                    <td>
                      <input type="text" data-disp-dr value="${escapeAttr(row.drReference)}" maxlength="80" required />
                    </td>
                    <td>
                      <input type="number" min="1" step="1" data-disp-bags value="${escapeAttr(row.bagsDispatched)}" required />
                    </td>
                    <td>
                      <select data-disp-plant>
                        <option value="">Unspecified</option>
                        ${getPlantOptions(state, row.sourcePlant).map(
                          (sec) => `<option value="${escapeAttr(sec)}" ${sec === row.sourcePlant ? "selected" : ""}>${escapeAttr(sec)}</option>`
                        ).join("")}
                      </select>
                    </td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" id="bulk-disp-cancel-btn" class="btn btn-sm">Cancel</button>
          <button type="submit" id="bulk-disp-submit-btn" class="btn btn-primary">Record ${seedRows.length} Dispatch(es)</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#multi-order-dispatch-form");
      const summaryEl = root.querySelector("#bulk-disp-summary");
      const submitBtn = root.querySelector("#bulk-disp-submit-btn");
      const rowEls = Array.from(root.querySelectorAll("[data-bulk-disp-idx]"));

      rowEls.forEach((tr) => {
        const drInp = tr.querySelector("[data-disp-dr]");
        drInp.dataset.manual = "false";
        drInp.oninput = () => {
          drInp.dataset.manual = "true";
        };
      });

      const refreshSummary = () => {
        let count = 0;
        let totalBags = 0;
        let totalKg = 0;
        rowEls.forEach((tr, idx) => {
          const inc = tr.querySelector("[data-disp-include]").checked;
          const bagsInp = tr.querySelector("[data-disp-bags]");
          const drInp = tr.querySelector("[data-disp-dr]");
          bagsInp.disabled = !inc;
          drInp.disabled = !inc;
          tr.querySelector("[data-disp-plant]").disabled = !inc;
          if (!inc) return;
          const bags = Math.max(0, Math.round(Number(bagsInp.value || 0)));
          const bagWt = seedRows[idx].bagWeightKg;
          count += 1;
          totalBags += bags;
          totalKg += bags * bagWt;
        });
        summaryEl.textContent = `${count} order(s) • ${totalBags.toLocaleString()} bags • ${Math.round(totalKg).toLocaleString()} kg`;
        submitBtn.disabled = count === 0;
        submitBtn.textContent = count > 0 ? `Record ${count} Dispatch${count === 1 ? "" : "es"}` : "Select at least 1 order";
      };

      form.baseDr.oninput = () => {
        const cleanBase = String(form.baseDr.value || "").trim();
        rowEls.forEach((tr, idx) => {
          const drInp = tr.querySelector("[data-disp-dr]");
          if (drInp.dataset.manual === "true") return;
          drInp.value = cleanBase
            ? (rowEls.length === 1 ? cleanBase : `${cleanBase}-${idx + 1}`).slice(0, 80)
            : "";
        });
      };

      rowEls.forEach((tr) => {
        tr.querySelector("[data-disp-include]").onchange = refreshSummary;
        tr.querySelector("[data-disp-bags]").oninput = refreshSummary;
      });
      refreshSummary();

      root.querySelector("#bulk-disp-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        const items = [];
        for (let i = 0; i < rowEls.length; i += 1) {
          const tr = rowEls[i];
          if (!tr.querySelector("[data-disp-include]").checked) continue;
          const seed = seedRows[i];
          const drReference = String(tr.querySelector("[data-disp-dr]").value || "").trim();
          const bagsDispatched = Math.max(1, Math.round(Number(tr.querySelector("[data-disp-bags]").value || 1)));
          const sourcePlant = tr.querySelector("[data-disp-plant]").value;
          if (!drReference) {
            if (actions?.showToast) actions.showToast(`DR Reference is required for ${seed.orderCode}.`);
            return;
          }
          items.push({
            linkedOrderId: seed.orderId,
            orderCode: seed.orderCode,
            customer: seed.customer,
            productName: seed.productName,
            bagWeightKg: seed.bagWeightKg,
            bagsDispatched,
            drReference,
            sourcePlant
          });
        }
        if (!items.length) return;
        await actions.saveBulkOrderDispatches(
          {
            date: form.date.value,
            driverName: form.driverName.value,
            truckNumber: form.truckNumber.value,
            helperName: form.helperName.value,
            remarks: form.remarks.value
          },
          items
        );
      };
    }
  );
}

export function openMultiOrderScheduleModal(state, selectedOrders = [], actions) {
  const summaries = computeSkuSummaries({
    skus: state.skus,
    orders: state.orders,
    batches: state.batches,
    dispatches: state.dispatches,
    reprocessItems: state.reprocessItems,
    lookbackDays: state.simLookbackDays || 14
  });
  const grouped = buildGroupedScheduleSeedsFromOrders({
    selectedOrders,
    skus: state.skus,
    summaries
  });
  if (!grouped.items.length) {
    if (actions?.showToast) actions.showToast("Select at least one Open or Partially Dispatched order.");
    return;
  }

  const activeOrderCount = selectedOrders.filter(
    (o) => o.status === "Open" || o.status === "Partially Dispatched"
  ).length;

  openModal(
    `Queue Milling Runs • ${grouped.items.length} SKU Run${grouped.items.length === 1 ? "" : "s"}`,
    `
      <form id="multi-order-schedule-form" class="form-grid">
        <div class="sku-bulk-toolbar">
          <div>
            <strong>Grouped Milling Queue (${activeOrderCount} Order${activeOrderCount === 1 ? "" : "s"} → ${grouped.items.length} Run${grouped.items.length === 1 ? "" : "s"})</strong>
            <div class="orders-bulk-sub">Orders sharing the same SKU are combined, factoring in current available finished goods stock.</div>
          </div>
          <span class="sku-res-meta" id="bulk-sched-summary">${grouped.items.length} run(s)</span>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label>Scheduled Date</label>
            <input name="scheduledDate" type="date" value="${escapeAttr(todayIsoDate())}" required />
          </div>
          <div class="form-field">
            <label>Batch Priority</label>
            <select name="priority">
              ${SCHEDULE_PRIORITIES.map(
                (p) => `<option value="${escapeAttr(p)}" ${p === grouped.priority ? "selected" : ""}>${escapeAttr(p)}</option>`
              ).join("")}
            </select>
          </div>
        </div>

        <div class="orders-bulk-table-wrap">
          <table class="orders-bulk-table">
            <thead>
              <tr>
                <th class="col-select">Use</th>
                <th style="min-width:140px;">Plant Section</th>
                <th>Feed Product</th>
                <th>Linked Orders &amp; Customers</th>
                <th>Demand / Stock</th>
                <th style="width:105px;">Target Bags *</th>
                <th style="min-width:155px;">Line Remarks *</th>
              </tr>
            </thead>
            <tbody>
              ${grouped.items
                .map(
                  (item, idx) => `
                  <tr data-bulk-sched-idx="${idx}">
                    <td class="col-select">
                      <input type="checkbox" class="order-select-chk" data-sched-include checked />
                    </td>
                    <td>
                      <select data-sched-section>
                        ${getPlantOptions(state, item.section).map(
                          (sec) => `<option value="${escapeAttr(sec)}" ${sec === item.section ? "selected" : ""}>${escapeAttr(sec)}</option>`
                        ).join("")}
                      </select>
                    </td>
                    <td>
                      <strong>${escapeAttr(item.productName)}</strong>
                      <div class="orders-bulk-sub">${formatBags(item.bagWeightKg)} kg/bag</div>
                    </td>
                    <td>
                      <div>${escapeAttr(item.linkedOrderCodes.join(", "))}</div>
                      <div class="orders-bulk-sub">${escapeAttr(item.customers.join(", ") || "Customer")}</div>
                    </td>
                    <td>
                      <div>Need: ${Math.round(item.totalRemainingKg).toLocaleString()} kg (${formatBags(item.totalRemainingBags ?? Math.ceil(item.totalRemainingKg / item.bagWeightKg))} bags)</div>
                      <div class="orders-bulk-sub">Stock: ${Math.round(item.availableStockKg).toLocaleString()} kg (${formatBags(item.availableStockBags ?? item.availableStockKg / item.bagWeightKg)} bags)${item.shortfallKg > 0 ? ` • Short ${Math.round(item.shortfallKg).toLocaleString()} kg (${formatBags(item.shortfallBags ?? Math.ceil(item.shortfallKg / item.bagWeightKg))} bags)` : ""}</div>
                    </td>
                    <td>
                      <input type="number" min="1" step="1" data-sched-bags value="${escapeAttr(item.targetBags)}" required />
                    </td>
                    <td>
                      <input type="text" data-sched-remarks value="${escapeAttr(item.lineRemarks)}" list="bulk-sched-remarks-dl" maxlength="120" required />
                    </td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
          <datalist id="bulk-sched-remarks-dl">${LINE_REMARKS_OPTIONS.map((r) => `<option value="${escapeAttr(r)}"></option>`).join("")}</datalist>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" id="bulk-sched-cancel-btn" class="btn btn-sm">Cancel</button>
          <button type="submit" id="bulk-sched-submit-btn" class="btn btn-primary">Queue ${grouped.items.length} Milling Run(s)</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#multi-order-schedule-form");
      const summaryEl = root.querySelector("#bulk-sched-summary");
      const submitBtn = root.querySelector("#bulk-sched-submit-btn");
      const rowEls = Array.from(root.querySelectorAll("[data-bulk-sched-idx]"));

      const refreshSummary = () => {
        let count = 0;
        let totalBags = 0;
        let totalKg = 0;
        rowEls.forEach((tr, idx) => {
          const inc = tr.querySelector("[data-sched-include]").checked;
          const bagsInp = tr.querySelector("[data-sched-bags]");
          const remInp = tr.querySelector("[data-sched-remarks]");
          const secSel = tr.querySelector("[data-sched-section]");
          bagsInp.disabled = !inc;
          remInp.disabled = !inc;
          secSel.disabled = !inc;
          if (!inc) return;
          const bags = Math.max(0, Math.round(Number(bagsInp.value || 0)));
          const bagWt = grouped.items[idx].bagWeightKg;
          count += 1;
          totalBags += bags;
          totalKg += bags * bagWt;
        });
        summaryEl.textContent = `${count} run(s) • ${totalBags.toLocaleString()} bags • ${Math.round(totalKg).toLocaleString()} kg`;
        submitBtn.disabled = count === 0;
        submitBtn.textContent = count > 0 ? `Queue ${count} Milling Run${count === 1 ? "" : "s"}` : "Select at least 1 run";
      };

      rowEls.forEach((tr) => {
        tr.querySelector("[data-sched-include]").onchange = refreshSummary;
        tr.querySelector("[data-sched-bags]").oninput = refreshSummary;
      });
      refreshSummary();

      root.querySelector("#bulk-sched-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        const runs = [];
        for (let i = 0; i < rowEls.length; i += 1) {
          const tr = rowEls[i];
          if (!tr.querySelector("[data-sched-include]").checked) continue;
          const seed = grouped.items[i];
          const section = tr.querySelector("[data-sched-section]").value;
          const targetBags = Math.max(1, Math.round(Number(tr.querySelector("[data-sched-bags]").value || 1)));
          const lineRemarks = String(tr.querySelector("[data-sched-remarks]").value || "").trim() || LINE_REMARKS_OPTIONS[0];
          runs.push({
            section,
            productName: seed.productName,
            targetBags,
            bagWeightKg: seed.bagWeightKg,
            lineRemarks,
            linkedOrderId: seed.linkedOrderId,
            linkedOrderCode: seed.linkedOrderCode,
            linkedOrderIds: seed.linkedOrderIds,
            linkedOrderCodes: seed.linkedOrderCodes
          });
        }
        if (!runs.length) return;
        await actions.saveBulkOrderSchedules(
          {
            scheduledDate: form.scheduledDate.value,
            priority: form.priority.value
          },
          runs
        );
      };
    }
  );
}

export function openManagePlantsModal(state, actions) {
  const canEdit = Boolean(actions?.canEditSettings);
  let editingPlant = "";
  let deletingPlant = "";
  let busy = false;

  const formatUsageText = (counts) => {
    const parts = [];
    if (counts.skus) parts.push(`${counts.skus} SKU${counts.skus === 1 ? "" : "s"}`);
    if (counts.batches) parts.push(`${counts.batches} batch${counts.batches === 1 ? "" : "es"}`);
    if (counts.schedules) parts.push(`${counts.schedules} schedule${counts.schedules === 1 ? "" : "s"}`);
    if (counts.dispatches) parts.push(`${counts.dispatches} dispatch${counts.dispatches === 1 ? "" : "es"}`);
    if (counts.boms) parts.push(`${counts.boms} BOM${counts.boms === 1 ? "" : "s"}`);
    if (counts.reprocessItems) parts.push(`${counts.reprocessItems} reprocess`);
    return parts.length ? parts.join(" • ") : "No records assigned";
  };

  openModal(
    "Edit Plants • Workspace Plant List",
    `<div id="manage-plants-root" class="form-grid"></div>`,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const container = root.querySelector("#manage-plants-root");

      const draw = () => {
        const configured = getConfiguredWorkspacePlants(state.plantSettings);
        const allSeen = resolveWorkspacePlants(state);
        const configuredLower = new Set(configured.map((p) => p.toLowerCase()));
        const legacyUnlisted = allSeen.filter((p) => !configuredLower.has(p.toLowerCase()));

        container.innerHTML = `
          ${
            !canEdit
              ? `<div class="banner banner-warn">
                  <div>
                    <strong>Admin Role Required to Edit Workspace Plants</strong>
                    <div style="font-size:12px;">You are currently viewing this workspace with read-only settings access. Switch to your Admin workspace or ask the workspace Admin to add, rename, or delete plants.</div>
                  </div>
                </div>`
              : `<div style="font-size:12.5px; color:var(--muted); line-height:1.45;">
                  Add new plants, rename existing plants across all linked records, or delete unused plants. Changes sync live to Plant View, SKUs, Schedules, Batches, Feed BOM, Dispatches, Snapshot, and Reports.
                </div>`
          }

          ${
            canEdit
              ? `<form id="add-plant-form" class="plant-manager-edit-row">
                  <input id="new-plant-name-input" type="text" maxlength="80" placeholder="Enter new plant name (e.g., MALOLOS PLANT)..." required ${busy ? "disabled" : ""} />
                  <button type="submit" id="add-plant-submit-btn" class="btn btn-primary" ${busy ? "disabled" : ""}>+ Add Plant</button>
                </form>`
              : ""
          }

          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="font-size:13px;">Active Plants (${configured.length})</strong>
            <span class="plant-manager-meta">At least 1 active plant is required</span>
          </div>

          <div class="plant-manager-list">
            ${configured
              .map((plantName) => {
                const counts = countRecordsUsingPlant(plantName, state);
                const isEditing = editingPlant === plantName;
                const isDeleting = deletingPlant === plantName;
                const isCurrentFilter =
                  state.sectionFilter &&
                  state.sectionFilter.toLowerCase() === plantName.toLowerCase();
                const otherPlants = configured.filter(
                  (p) => p.toLowerCase() !== plantName.toLowerCase()
                );

                return `
                  <div class="plant-manager-row" data-plant-row="${escapeAttr(plantName)}">
                    <div class="plant-manager-row-top">
                      <div class="plant-manager-title">
                        <strong>${escapeAttr(plantName)}</strong>
                        ${isCurrentFilter ? `<span class="pill pill-healthy">Active View</span>` : ""}
                        <span class="plant-manager-meta">${escapeAttr(formatUsageText(counts))}</span>
                      </div>
                      ${
                        canEdit
                          ? `<div class="action-cell">
                              <button type="button" class="btn btn-sm" data-plant-select="${escapeAttr(plantName)}" ${busy ? "disabled" : ""}>View</button>
                              <button type="button" class="btn btn-sm" data-plant-edit="${escapeAttr(plantName)}" ${busy ? "disabled" : ""}>Edit</button>
                              <button type="button" class="btn btn-danger btn-sm" data-plant-delete="${escapeAttr(plantName)}" ${busy || configured.length <= 1 ? "disabled" : ""} title="${configured.length <= 1 ? "Cannot delete the last remaining plant" : "Delete plant"}">Delete</button>
                            </div>`
                          : ""
                      }
                    </div>

                    ${
                      isEditing && canEdit
                        ? `<form class="plant-manager-edit-row" data-plant-rename-form="${escapeAttr(plantName)}">
                            <input type="text" data-plant-rename-input value="${escapeAttr(plantName)}" maxlength="80" required ${busy ? "disabled" : ""} />
                            <button type="submit" class="btn btn-primary btn-sm" ${busy ? "disabled" : ""}>Save Name</button>
                            <button type="button" class="btn btn-sm" data-plant-cancel-edit ${busy ? "disabled" : ""}>Cancel</button>
                            ${
                              counts.total > 0
                                ? `<div style="flex-basis:100%; font-size:11.5px; color:var(--muted);">
                                    Renaming will also update ${counts.total} existing record${counts.total === 1 ? "" : "s"} (${escapeAttr(formatUsageText(counts))}).
                                  </div>`
                                : ""
                            }
                          </form>`
                        : ""
                    }

                    ${
                      isDeleting && canEdit
                        ? `<div class="banner banner-warn" style="margin:0; padding:10px; display:grid; gap:8px;">
                            <div style="font-size:12px;">
                              <strong>Delete "${escapeAttr(plantName)}"?</strong>
                              ${
                                counts.total > 0
                                  ? `<div>${counts.total} existing record(s) (${escapeAttr(formatUsageText(counts))}) reference this plant. Choose where to move them before deleting:</div>`
                                  : `<div>No records are currently assigned to this plant.</div>`
                              }
                            </div>
                            ${
                              counts.total > 0 && otherPlants.length > 0
                                ? `<div class="plant-manager-edit-row">
                                    <label style="font-size:11.5px; font-weight:700;">Move records to:</label>
                                    <select data-plant-reassign-select style="flex:1; min-width:160px;">
                                      ${otherPlants.map((p) => `<option value="${escapeAttr(p)}">${escapeAttr(p)}</option>`).join("")}
                                      <option value="">Keep existing tag without moving</option>
                                    </select>
                                  </div>`
                                : ""
                            }
                            <div class="action-cell" style="justify-content:flex-end;">
                              <button type="button" class="btn btn-sm" data-plant-cancel-delete ${busy ? "disabled" : ""}>Cancel</button>
                              <button type="button" class="btn btn-danger btn-sm" data-plant-confirm-delete="${escapeAttr(plantName)}" ${busy ? "disabled" : ""}>Confirm Delete</button>
                            </div>
                          </div>`
                        : ""
                    }
                  </div>
                `;
              })
              .join("")}
          </div>

          ${
            legacyUnlisted.length
              ? `<div class="card" style="padding:10px 12px; display:grid; gap:6px; background:var(--surface-alt);">
                  <strong style="font-size:12.5px;">Plants Referenced by Records Only (${legacyUnlisted.length})</strong>
                  <div style="font-size:11.5px; color:var(--muted);">These plant names appear in older records but are not in your configured plant list.</div>
                  ${legacyUnlisted
                    .map((p) => {
                      const c = countRecordsUsingPlant(p, state);
                      return `
                        <div class="plant-manager-row-top">
                          <span style="font-size:12px;"><strong>${escapeAttr(p)}</strong> <span class="plant-manager-meta">(${escapeAttr(formatUsageText(c))})</span></span>
                          ${
                            canEdit
                              ? `<button type="button" class="btn btn-sm" data-plant-restore-unlisted="${escapeAttr(p)}" ${busy ? "disabled" : ""}>+ Add Back to List</button>`
                              : ""
                          }
                        </div>
                      `;
                    })
                    .join("")}
                </div>`
              : ""
          }

          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-top:4px;">
            ${
              canEdit
                ? `<button type="button" id="restore-default-plants-btn" class="btn btn-sm" ${busy ? "disabled" : ""}>Restore Default 4 Plants</button>`
                : `<span></span>`
            }
            <button type="button" id="manage-plants-close-btn" class="btn btn-primary btn-sm">Done</button>
          </div>
        `;

        container.querySelector("#manage-plants-close-btn").onclick = closeModal;

        const addForm = container.querySelector("#add-plant-form");
        if (addForm) {
          addForm.onsubmit = async (e) => {
            e.preventDefault();
            if (busy) return;
            const inp = addForm.querySelector("#new-plant-name-input");
            const nextName = sanitizePlantName(inp?.value || "");
            if (!nextName) return;
            busy = true;
            draw();
            try {
              await actions.addPlant(nextName);
              editingPlant = "";
              deletingPlant = "";
            } finally {
              busy = false;
              if (document.body.contains(container)) draw();
            }
          };
        }

        container.querySelectorAll("[data-plant-select]").forEach((btn) => {
          btn.onclick = () => {
            actions.selectPlantView?.(btn.dataset.plantSelect);
            closeModal();
          };
        });

        container.querySelectorAll("[data-plant-edit]").forEach((btn) => {
          btn.onclick = () => {
            deletingPlant = "";
            editingPlant = editingPlant === btn.dataset.plantEdit ? "" : btn.dataset.plantEdit;
            draw();
            const inp = container.querySelector("[data-plant-rename-input]");
            if (inp) {
              inp.focus();
              inp.select();
            }
          };
        });

        container.querySelectorAll("[data-plant-cancel-edit]").forEach((btn) => {
          btn.onclick = () => {
            editingPlant = "";
            draw();
          };
        });

        container.querySelectorAll("[data-plant-rename-form]").forEach((form) => {
          form.onsubmit = async (e) => {
            e.preventDefault();
            if (busy) return;
            const oldName = form.dataset.plantRenameForm;
            const newName = sanitizePlantName(form.querySelector("[data-plant-rename-input]")?.value || "");
            if (!newName) return;
            busy = true;
            draw();
            try {
              const ok = await actions.renamePlant(oldName, newName);
              if (ok !== false) editingPlant = "";
            } finally {
              busy = false;
              if (document.body.contains(container)) draw();
            }
          };
        });

        container.querySelectorAll("[data-plant-delete]").forEach((btn) => {
          btn.onclick = async () => {
            const target = btn.dataset.plantDelete;
            const counts = countRecordsUsingPlant(target, state);
            if (counts.total === 0) {
              if (busy) return;
              busy = true;
              draw();
              try {
                await actions.deletePlant(target, "");
                deletingPlant = "";
                editingPlant = "";
              } finally {
                busy = false;
                if (document.body.contains(container)) draw();
              }
              return;
            }
            editingPlant = "";
            deletingPlant = deletingPlant === target ? "" : target;
            draw();
          };
        });

        container.querySelectorAll("[data-plant-cancel-delete]").forEach((btn) => {
          btn.onclick = () => {
            deletingPlant = "";
            draw();
          };
        });

        container.querySelectorAll("[data-plant-confirm-delete]").forEach((btn) => {
          btn.onclick = async () => {
            if (busy) return;
            const target = btn.dataset.plantConfirmDelete;
            const rowEl = btn.closest("[data-plant-row]");
            const reassignTarget = rowEl?.querySelector("[data-plant-reassign-select]")?.value || "";
            busy = true;
            draw();
            try {
              await actions.deletePlant(target, reassignTarget);
              deletingPlant = "";
            } finally {
              busy = false;
              if (document.body.contains(container)) draw();
            }
          };
        });

        container.querySelectorAll("[data-plant-restore-unlisted]").forEach((btn) => {
          btn.onclick = async () => {
            if (busy) return;
            busy = true;
            draw();
            try {
              await actions.addPlant(btn.dataset.plantRestoreUnlisted);
            } finally {
              busy = false;
              if (document.body.contains(container)) draw();
            }
          };
        });

        const restoreBtn = container.querySelector("#restore-default-plants-btn");
        if (restoreBtn) {
          restoreBtn.onclick = async () => {
            if (busy) return;
            busy = true;
            draw();
            try {
              await actions.restoreDefaultPlants();
              editingPlant = "";
              deletingPlant = "";
            } finally {
              busy = false;
              if (document.body.contains(container)) draw();
            }
          };
        }
      };

      draw();
    }
  );
}

const CORE_OPS_TAB_IDS = new Set([
  "summary",
  "daily_log",
  "inventory",
  "orders",
  "dispatched",
  "schedule",
  "recovery",
  "materials",
  "bom"
]);

export function openCustomizeTabsModal(tabs = [], currentPrefs = null, onSave) {
  const tabById = new Map(tabs.map((t) => [t.id, t]));
  const defaultIds = tabs.map((t) => t.id);
  const initial = normalizeSidebarTabPrefs(currentPrefs, defaultIds);
  let draftOrder = [...initial.order];
  let draftHidden = new Set(initial.hidden);
  let dragSourceId = "";

  openModal(
    "Customize Sidebar Tabs",
    `<div id="customize-tabs-root" class="form-grid" style="gap:12px;"></div>`,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const container = root.querySelector("#customize-tabs-root");

      const draw = () => {
        const visibleCount = draftOrder.length - draftHidden.size;
        container.innerHTML = `
          <div style="font-size:12.5px; color:var(--muted);">
            Check the tabs you want to see in the left sidebar. Drag rows using <strong>⋮⋮</strong> or use the <strong>▲ / ▼</strong> arrows to sort them in any order.
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="pill pill-healthy">${visibleCount} of ${draftOrder.length} tabs visible</span>
            <div class="action-cell">
              <button type="button" id="tabs-show-all-btn" class="btn btn-sm">Show All</button>
              <button type="button" id="tabs-core-only-btn" class="btn btn-sm">Core Ops Only</button>
              <button type="button" id="tabs-reset-default-btn" class="btn btn-sm">Reset Default</button>
            </div>
          </div>

          <div class="tab-customizer-list" id="tab-customizer-list">
            ${draftOrder
              .map((id, idx) => {
                const tab = tabById.get(id);
                if (!tab) return "";
                const isHidden = draftHidden.has(id);
                const disableUncheck = !isHidden && visibleCount <= 1;
                return `
                  <div
                    class="tab-customizer-row ${isHidden ? "is-hidden" : ""}"
                    draggable="true"
                    data-tab-row="${escapeAttr(id)}"
                  >
                    <span class="tab-customizer-handle" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
                    <label class="tab-customizer-check">
                      <input
                        type="checkbox"
                        data-tab-toggle="${escapeAttr(id)}"
                        ${!isHidden ? "checked" : ""}
                        ${disableUncheck ? "disabled title='At least one tab must remain visible'" : ""}
                      />
                      <span style="display:grid; min-width:0;">
                        <span>${escapeAttr(tab.label)}</span>
                        <span class="tab-customizer-meta">${escapeAttr(tab.subtitle || "")}</span>
                      </span>
                    </label>
                    <div class="tab-customizer-arrows">
                      <button type="button" data-tab-move="${escapeAttr(id)}" data-move-offset="-1" title="Move up" aria-label="Move ${escapeAttr(tab.label)} up" ${idx === 0 ? "disabled" : ""}>▲</button>
                      <button type="button" data-tab-move="${escapeAttr(id)}" data-move-offset="1" title="Move down" aria-label="Move ${escapeAttr(tab.label)} down" ${idx === draftOrder.length - 1 ? "disabled" : ""}>▼</button>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>

          <div style="display:flex; justify-content:flex-end; align-items:center; gap:8px; flex-wrap:wrap; margin-top:4px;">
            <button type="button" id="tabs-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="button" id="tabs-save-btn" class="btn btn-primary btn-sm">Save Tab Layout</button>
          </div>
        `;

        container.querySelector("#tabs-cancel-btn").onclick = closeModal;
        container.querySelector("#tabs-save-btn").onclick = () => {
          const finalPrefs = normalizeSidebarTabPrefs(
            { order: draftOrder, hidden: Array.from(draftHidden) },
            defaultIds
          );
          onSave?.(finalPrefs);
          closeModal();
        };

        container.querySelector("#tabs-show-all-btn").onclick = () => {
          draftHidden = new Set();
          draw();
        };

        container.querySelector("#tabs-core-only-btn").onclick = () => {
          const nextHidden = new Set(draftOrder.filter((id) => !CORE_OPS_TAB_IDS.has(id)));
          if (nextHidden.size < draftOrder.length) draftHidden = nextHidden;
          draw();
        };

        container.querySelector("#tabs-reset-default-btn").onclick = () => {
          draftOrder = [...defaultIds];
          draftHidden = new Set();
          draw();
        };

        container.querySelectorAll("[data-tab-toggle]").forEach((cb) => {
          cb.onchange = () => {
            const id = cb.dataset.tabToggle;
            if (cb.checked) {
              draftHidden.delete(id);
            } else if (draftOrder.length - draftHidden.size > 1) {
              draftHidden.add(id);
            }
            draw();
          };
        });

        container.querySelectorAll("[data-tab-move]").forEach((btn) => {
          btn.onclick = () => {
            const id = btn.dataset.tabMove;
            const offset = Number(btn.dataset.moveOffset || 0);
            draftOrder = moveSidebarTabByOffset(draftOrder, id, offset);
            draw();
          };
        });

        container.querySelectorAll("[data-tab-row]").forEach((row) => {
          const id = row.dataset.tabRow;
          row.ondragstart = (e) => {
            dragSourceId = id;
            row.classList.add("dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", id);
            }
          };
          row.ondragend = () => {
            dragSourceId = "";
            container.querySelectorAll("[data-tab-row]").forEach((r) => {
              r.classList.remove("dragging", "drag-over-top", "drag-over-bottom");
            });
          };
          row.ondragover = (e) => {
            if (!dragSourceId || dragSourceId === id) return;
            e.preventDefault();
            const rect = row.getBoundingClientRect();
            const after = e.clientY > rect.top + rect.height / 2;
            row.classList.toggle("drag-over-top", !after);
            row.classList.toggle("drag-over-bottom", after);
          };
          row.ondragleave = () => {
            row.classList.remove("drag-over-top", "drag-over-bottom");
          };
          row.ondrop = (e) => {
            e.preventDefault();
            const src = dragSourceId || e.dataTransfer?.getData("text/plain") || "";
            if (!src || src === id) return;
            const rect = row.getBoundingClientRect();
            const dropAfter = e.clientY > rect.top + rect.height / 2;
            const withoutSrc = draftOrder.filter((x) => x !== src);
            let targetIdx = withoutSrc.indexOf(id);
            if (targetIdx === -1) return;
            if (dropAfter) targetIdx += 1;
            withoutSrc.splice(targetIdx, 0, src);
            draftOrder = withoutSrc;
            draw();
          };
        });
      };

      draw();
    }
  );
}

// =========================================================================
// RAW MATERIALS: BULK ADD, TEMPLATE & CSV/XLS IMPORT MODALS
// =========================================================================

export function openMultiRawMaterialsModal(state, actions, opts = {}) {
  const requestedSector = opts?.defaultSector || (
    state?.materialsSubTab === "premix"
      ? "PREMIX"
      : state?.materialsSubTab === "basemix"
      ? "BASEMIX"
      : state?.materialsSubTab === "micro"
      ? "MICRO_FAST"
      : "MACRO"
  );
  const initialSector = MATERIAL_SECTOR_OPTIONS.some((s) => s.id === requestedSector)
    ? requestedSector
    : "MACRO";
  const initialCategory =
    state?.materialsSubTab === "liquid"
      ? "Liquids & Oils"
      : initialSector === "PREMIX" || initialSector === "BASEMIX" || initialSector.startsWith("MICRO_")
      ? "Premix & Additives"
      : RAW_CATEGORIES[0];
  const existingMaterials = state?.rawMaterials || [];

  const makeBlankRow = () => ({
    name: "",
    sectorId: initialSector,
    category: initialCategory,
    currentStockKg: "0",
    reorderThresholdKg: initialSector === "PREMIX" ? "50" : initialSector === "BASEMIX" ? "150" : "100",
    usageSharePct: initialSector === "PREMIX" ? "1" : initialSector === "BASEMIX" ? "10" : "5",
    leadTimeDays: "3",
    safetyDays: "2",
    supplierName: formatSupplierTagForSector(initialSector, ""),
    lastRestockedDate: todayIsoDate(),
    alertsEnabled: true
  });

  const draftRows = [makeBlankRow(), makeBlankRow(), makeBlankRow()];
  let duplicateMode = "skip";

  openModal(
    "Add Multiple Raw Materials",
    `
      <form id="multi-raw-form" class="form-grid">
        <div class="sku-bulk-toolbar">
          <div class="sim-group">
            <label for="multi-raw-default-sector">Default Sector:</label>
            <select id="multi-raw-default-sector">
              ${MATERIAL_SECTOR_OPTIONS.map((s) => `<option value="${escapeAttr(s.id)}" ${s.id === initialSector ? "selected" : ""}>${escapeAttr(s.label)}</option>`).join("")}
            </select>
          </div>
          <div class="sim-group">
            <label for="multi-raw-default-cat">Default Category:</label>
            <select id="multi-raw-default-cat">
              ${RAW_CATEGORIES.map((c) => `<option value="${escapeAttr(c)}" ${c === initialCategory ? "selected" : ""}>${escapeAttr(c)}</option>`).join("")}
            </select>
          </div>
          <div class="sim-group">
            <label for="multi-raw-dup-mode">Existing Item:</label>
            <select id="multi-raw-dup-mode">
              <option value="skip" selected>Skip Existing</option>
              <option value="update">Update Existing</option>
            </select>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="multi-raw-apply-defaults-btn" class="btn btn-sm">Apply Defaults to All</button>
            <button type="button" id="multi-raw-add-row-btn" class="btn btn-sm">+ Add Row</button>
            <button type="button" id="multi-raw-add-5-btn" class="btn btn-sm">+ 5 Rows</button>
            <button type="button" id="multi-raw-paste-clip-btn" class="btn btn-sm">Paste Clip</button>
            <button type="button" id="multi-raw-template-btn" class="btn btn-sm">Template</button>
            <button type="button" id="multi-raw-switch-csv-btn" class="btn btn-sm">Import XLS / CSV</button>
          </div>
        </div>

        <div id="multi-raw-paste-box" class="sku-csv-dropzone hidden" style="padding:10px 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="font-size:12px;">Paste Excel / Google Sheets / CSV Rows</strong>
            <div class="bom-toolbar-actions">
              <button type="button" id="multi-raw-paste-apply-btn" class="btn btn-primary btn-sm">Load into Grid</button>
              <button type="button" id="multi-raw-paste-close-btn" class="btn btn-sm">Hide</button>
            </div>
          </div>
          <textarea id="multi-raw-paste-textarea" rows="3" placeholder="Paste rows copied from Excel, Google Sheets, or the Raw Material Template here..." style="font-family:monospace; font-size:12px; width:100%;"></textarea>
        </div>

        <div id="multi-raw-summary" class="bom-summary-indicator" style="margin-top:0;"></div>

        <div class="table-wrap sku-bulk-table-wrap">
          <table class="sku-bulk-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Material Name *</th>
                <th>Sector</th>
                <th>Category</th>
                <th>Stock kg</th>
                <th>Min kg</th>
                <th>Share %</th>
                <th>Lead d</th>
                <th>Supplier Tag</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="multi-raw-tbody"></tbody>
          </table>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <span style="font-size:12px; color:var(--muted);">Blank material name rows are ignored automatically.</span>
          <div class="action-cell">
            <button type="button" id="multi-raw-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="submit" id="multi-raw-submit-btn" class="btn btn-primary">Save All Materials (0)</button>
          </div>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#multi-raw-form");
      const defSectorEl = root.querySelector("#multi-raw-default-sector");
      const defCatEl = root.querySelector("#multi-raw-default-cat");
      const dupModeEl = root.querySelector("#multi-raw-dup-mode");
      const tbody = root.querySelector("#multi-raw-tbody");
      const summaryEl = root.querySelector("#multi-raw-summary");
      const submitBtn = root.querySelector("#multi-raw-submit-btn");
      const pasteBox = root.querySelector("#multi-raw-paste-box");
      const pasteArea = root.querySelector("#multi-raw-paste-textarea");

      const computeReady = () => {
        const seen = new Set();
        const ready = [];
        for (const r of draftRows) {
          const name = String(r.name || "").trim();
          if (!name) continue;
          const key = name.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          const sectorId = resolveMaterialSectorInput(r.sectorId, defSectorEl.value);
          const existingMatch = findMatchingExistingRawMaterial(existingMaterials, name);
          if (existingMatch && duplicateMode !== "update") continue;
          ready.push({
            name: name.slice(0, 120),
            sectorId,
            category: resolveRawCategoryInput(r.category, sectorId, defCatEl.value),
            currentStockKg: Math.max(0, Number(r.currentStockKg || 0) || 0),
            reorderThresholdKg: Math.max(0, Number(r.reorderThresholdKg || 0) || 0),
            usageSharePct: Math.min(100, Math.max(0.1, Number(r.usageSharePct || 5) || 5)),
            leadTimeDays: Math.min(60, Math.max(1, Math.round(Number(r.leadTimeDays || 3) || 3))),
            safetyDays: Math.min(30, Math.max(0, Math.round(Number(r.safetyDays || 2) || 2))),
            supplierName: formatSupplierTagForSector(sectorId, r.supplierName),
            lastRestockedDate: r.lastRestockedDate || todayIsoDate(),
            alertsEnabled: r.alertsEnabled !== false,
            existingMatch
          });
        }
        return ready;
      };

      const renderSummary = () => {
        const namedCount = draftRows.filter((r) => String(r.name || "").trim().length > 0).length;
        const ready = computeReady();
        const newCount = ready.filter((r) => !r.existingMatch).length;
        const updCount = ready.filter((r) => Boolean(r.existingMatch)).length;
        const totalKg = ready.reduce((s, r) => s + Number(r.currentStockKg || 0), 0);
        summaryEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Ready to Save</span>
              <strong>${ready.length} material${ready.length === 1 ? "" : "s"}</strong>
              <span class="bom-ind-sub">New ${newCount}${duplicateMode === "update" ? ` • Update ${updCount}` : ""} (${namedCount} named)</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Total Stock Value</span>
              <strong>${escapeAttr(formatKg(totalKg))} kg</strong>
              <span class="bom-ind-sub">${draftRows.length} row(s) in grid</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Existing Match Rule</span>
              <strong>${duplicateMode === "update" ? "Update Existing" : "Skip Existing"}</strong>
              <span class="bom-ind-sub">Duplicate names inside grid ignored</span>
            </div>
          </div>
        `;
        submitBtn.textContent = `Save All Materials (${ready.length})`;
        submitBtn.disabled = ready.length === 0;
      };

      const renderRows = () => {
        tbody.innerHTML = draftRows
          .map((r, idx) => {
            const match = r.name.trim() ? findMatchingExistingRawMaterial(existingMaterials, r.name) : null;
            const statusHint = match
              ? duplicateMode === "update"
                ? `<div style="font-size:10px; color:#b45309; font-weight:700;">Will update existing</div>`
                : `<div style="font-size:10px; color:var(--muted);">Exists (will skip)</div>`
              : "";
            return `
              <tr data-raw-row-idx="${idx}">
                <td style="font-size:11px; color:var(--muted);">${idx + 1}</td>
                <td>
                  <input type="text" data-field="name" value="${escapeAttr(r.name)}" placeholder="e.g., Soybean Meal" style="min-width:170px;" />
                  ${statusHint}
                </td>
                <td>
                  <select data-field="sectorId" style="min-width:135px;">
                    ${MATERIAL_SECTOR_OPTIONS.map((s) => `<option value="${escapeAttr(s.id)}" ${s.id === r.sectorId ? "selected" : ""}>${escapeAttr(s.label)}</option>`).join("")}
                  </select>
                </td>
                <td>
                  <select data-field="category" style="min-width:130px;">
                    ${RAW_CATEGORIES.map((c) => `<option value="${escapeAttr(c)}" ${c === r.category ? "selected" : ""}>${escapeAttr(c)}</option>`).join("")}
                  </select>
                </td>
                <td><input type="number" step="any" min="0" data-field="currentStockKg" value="${escapeAttr(r.currentStockKg)}" style="width:82px;" /></td>
                <td><input type="number" step="any" min="0" data-field="reorderThresholdKg" value="${escapeAttr(r.reorderThresholdKg)}" style="width:74px;" /></td>
                <td><input type="number" step="any" min="0.1" max="100" data-field="usageSharePct" value="${escapeAttr(r.usageSharePct)}" style="width:62px;" /></td>
                <td><input type="number" step="1" min="1" max="60" data-field="leadTimeDays" value="${escapeAttr(r.leadTimeDays)}" style="width:54px;" /></td>
                <td><input type="text" data-field="supplierName" value="${escapeAttr(r.supplierName)}" placeholder="Sector / supplier" style="min-width:130px;" /></td>
                <td><button type="button" class="btn btn-danger btn-sm" data-remove-raw-row="${idx}" ${draftRows.length <= 1 ? "disabled" : ""} style="padding:3px 8px;">×</button></td>
              </tr>
            `;
          })
          .join("");

        tbody.querySelectorAll("tr[data-raw-row-idx]").forEach((tr) => {
          const idx = Number(tr.dataset.rawRowIdx);
          tr.querySelectorAll("[data-field]").forEach((el) => {
            const field = el.dataset.field;
            const handle = () => {
              draftRows[idx][field] = el.value;
              if (field === "sectorId") {
                draftRows[idx].supplierName = formatSupplierTagForSector(el.value, draftRows[idx].supplierName);
                const supInput = tr.querySelector('[data-field="supplierName"]');
                if (supInput) supInput.value = draftRows[idx].supplierName;
              }
              renderSummary();
            };
            el.addEventListener("input", handle);
            el.addEventListener("change", () => {
              handle();
              if (field === "name") renderRows();
            });
          });
        });

        tbody.querySelectorAll("[data-remove-raw-row]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.removeRawRow);
            if (draftRows.length > 1) {
              draftRows.splice(idx, 1);
              renderRows();
            }
          };
        });

        renderSummary();
      };

      const applyClipTextToGrid = (rawText) => {
        const parsed = parseBulkRawMaterialCsv(rawText, {
          defaultSector: defSectorEl.value,
          defaultCategory: defCatEl.value,
          existingMaterials
        });
        if (!parsed.rows.length) {
          actions.showToast?.(parsed.errors[0] || "No valid material rows found in clip.");
          return false;
        }
        // Drop trailing blank placeholder rows before appending
        while (draftRows.length && !String(draftRows[draftRows.length - 1].name || "").trim()) {
          draftRows.pop();
        }
        parsed.rows.forEach((r) => {
          draftRows.push({
            name: r.name,
            sectorId: r.sectorId,
            category: r.category,
            currentStockKg: String(r.currentStockKg),
            reorderThresholdKg: String(r.reorderThresholdKg),
            usageSharePct: String(r.usageSharePct),
            leadTimeDays: String(r.leadTimeDays),
            safetyDays: String(r.safetyDays),
            supplierName: r.supplierName,
            lastRestockedDate: r.lastRestockedDate,
            alertsEnabled: r.alertsEnabled
          });
        });
        renderRows();
        pasteBox.classList.add("hidden");
        pasteArea.value = "";
        actions.showToast?.(`Loaded ${parsed.rows.length} material row(s) into grid.`);
        return true;
      };

      dupModeEl.onchange = () => {
        duplicateMode = dupModeEl.value;
        renderRows();
      };
      root.querySelector("#multi-raw-apply-defaults-btn").onclick = () => {
        const sec = defSectorEl.value;
        const cat = defCatEl.value;
        draftRows.forEach((r) => {
          r.sectorId = sec;
          r.category = cat;
          r.supplierName = formatSupplierTagForSector(sec, r.supplierName);
        });
        renderRows();
        actions.showToast?.("Applied default sector & category to all rows.");
      };
      root.querySelector("#multi-raw-add-row-btn").onclick = () => {
        draftRows.push(makeBlankRow());
        renderRows();
      };
      root.querySelector("#multi-raw-add-5-btn").onclick = () => {
        for (let i = 0; i < 5; i += 1) draftRows.push(makeBlankRow());
        renderRows();
      };
      root.querySelector("#multi-raw-paste-clip-btn").onclick = async () => {
        if (navigator.clipboard?.readText) {
          try {
            const clip = await navigator.clipboard.readText();
            if (clip && clip.trim()) {
              pasteArea.value = clip;
              if (applyClipTextToGrid(clip)) return;
            }
          } catch (_) {
            // Fall back to inline paste textarea
          }
        }
        pasteBox.classList.toggle("hidden");
        if (!pasteBox.classList.contains("hidden")) pasteArea.focus();
      };
      root.querySelector("#multi-raw-paste-apply-btn").onclick = () => applyClipTextToGrid(pasteArea.value);
      root.querySelector("#multi-raw-paste-close-btn").onclick = () => pasteBox.classList.add("hidden");
      root.querySelector("#multi-raw-template-btn").onclick = () => openRawMaterialTemplateModal(state, actions);
      root.querySelector("#multi-raw-switch-csv-btn").onclick = () => openImportRawMaterialsModal(state, actions, "xls");
      root.querySelector("#multi-raw-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        const ready = computeReady();
        if (!ready.length) return;
        await actions.saveBulkRawMaterials(ready, { duplicateMode, sourceLabel: "Bulk Added Raw Materials" });
      };

      renderRows();
    }
  );
}

export function openRawMaterialTemplateModal(state, actions) {
  const fullClip = buildRawMaterialImportTemplateTsv();
  const headersOnlyClip = buildRawMaterialImportTemplateHeadersTsv();
  const liveMaterials = state?.rawMaterials || [];
  const liveClip = buildRawMaterialsInventoryTsv(liveMaterials);

  openModal(
    "Raw Materials Template & Copy-Paste Clips",
    `
      <div class="form-grid">
        <div class="sku-csv-dropzone">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Download Template File</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Download an Excel-ready <code>.xls</code> or <code>.csv</code> template, edit your raw materials, premixes, and basemixes, then upload via <strong>Import XLS</strong> or <strong>Import CSV</strong>.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="raw-tpl-dl-xls-btn" class="btn btn-primary btn-sm">Download XLS Template</button>
            <button type="button" id="raw-tpl-dl-csv-btn" class="btn btn-sm">Download CSV Template</button>
          </div>
        </div>

        <div class="sku-csv-dropzone" style="background:#f8fafc; border-color:var(--border);">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Easy Copy &amp; Paste Clips (Excel / Google Sheets / Grid)</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              One click copies tab-separated columns ready to paste into Excel, Google Sheets, <strong>Import XLS / CSV</strong>, or <strong>+ Add Multiple Materials</strong>.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="raw-tpl-copy-full-btn" class="btn btn-sm">Copy Template Clip (Headers + 3 Rows)</button>
            <button type="button" id="raw-tpl-copy-headers-btn" class="btn btn-sm">Copy Headers Only</button>
            <button type="button" id="raw-tpl-copy-live-btn" class="btn btn-sm" ${liveMaterials.length ? "" : "disabled"}>Copy Live Materials (${liveMaterials.length})</button>
          </div>
          <div class="form-field" style="margin-top:4px;">
            <label for="raw-tpl-clip-preview">Tab-Separated Clip Preview</label>
            <textarea id="raw-tpl-clip-preview" rows="5" readonly style="font-family:monospace; font-size:12px; background:#ffffff;">${escapeAttr(fullClip)}</textarea>
          </div>
          <div style="font-size:11px; color:var(--muted);">
            Valid Sectors: <code>MACRO</code>, <code>MICRO_FAST</code>, <code>MICRO_SLOW</code>, <code>MICRO_NON_MOVING</code>, <code>PREMIX</code>, <code>BASEMIX</code>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div class="bom-toolbar-actions">
            <button type="button" id="raw-tpl-goto-import-xls-btn" class="btn btn-sm">Open Import XLS</button>
            <button type="button" id="raw-tpl-goto-import-csv-btn" class="btn btn-sm">Open Import CSV</button>
            <button type="button" id="raw-tpl-goto-multi-btn" class="btn btn-sm">Open Multiple Materials Grid</button>
          </div>
          <button type="button" id="raw-tpl-close-btn" class="btn btn-sm">Close</button>
        </div>
      </div>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const previewEl = root.querySelector("#raw-tpl-clip-preview");
      root.querySelector("#raw-tpl-dl-xls-btn").onclick = () => {
        actions.downloadTextFile?.(
          `raw_materials_import_template_${todayIsoDate()}.xls`,
          buildRawMaterialImportTemplateXls(),
          "application/vnd.ms-excel"
        );
      };
      root.querySelector("#raw-tpl-dl-csv-btn").onclick = () => {
        actions.downloadTextFile?.(
          `raw_materials_import_template_${todayIsoDate()}.csv`,
          buildRawMaterialImportCsvTemplate(),
          "text/csv;charset=utf-8;"
        );
      };
      root.querySelector("#raw-tpl-copy-full-btn").onclick = () => {
        previewEl.value = fullClip;
        actions.copyTextToClipboard?.(fullClip, "Copied Raw Materials template rows to clipboard.");
      };
      root.querySelector("#raw-tpl-copy-headers-btn").onclick = () => {
        previewEl.value = headersOnlyClip;
        actions.copyTextToClipboard?.(headersOnlyClip, "Copied Raw Materials template headers to clipboard.");
      };
      root.querySelector("#raw-tpl-copy-live-btn").onclick = () => {
        previewEl.value = liveClip;
        actions.copyTextToClipboard?.(liveClip, `Copied ${liveMaterials.length} live material(s) to clipboard.`);
      };
      root.querySelector("#raw-tpl-goto-import-xls-btn").onclick = () => openImportRawMaterialsModal(state, actions, "xls");
      root.querySelector("#raw-tpl-goto-import-csv-btn").onclick = () => openImportRawMaterialsModal(state, actions, "csv");
      root.querySelector("#raw-tpl-goto-multi-btn").onclick = () => openMultiRawMaterialsModal(state, actions);
      root.querySelector("#raw-tpl-close-btn").onclick = closeModal;
    }
  );
}

export function openImportRawMaterialsModal(state, actions, initialMode = "csv") {
  const isXlsMode = initialMode === "xls";
  const initialSector =
    state?.materialsSubTab === "premix"
      ? "PREMIX"
      : state?.materialsSubTab === "basemix"
      ? "BASEMIX"
      : state?.materialsSubTab === "micro"
      ? "MICRO_FAST"
      : "MACRO";
  openModal(
    isXlsMode ? "Import Raw Materials from XLS / Excel" : "Import Raw Materials from CSV",
    `
      <form id="import-raw-csv-form" class="form-grid">
        <div class="sku-csv-dropzone">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Upload XLS / XLSX / CSV File or Paste Excel / Sheets Clip</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Supported columns: <code>Material Name, Sector, Category, Current Stock (kg), Reorder Threshold (kg), Usage Share (%), Lead Time (days), Safety Days, Supplier Tag, Last Restocked Date, Alerts Enabled</code>
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <label class="btn btn-primary btn-sm" style="cursor:pointer;">
              ${isXlsMode ? "Choose XLS / Excel File" : "Choose CSV / XLS File"}
              <input id="raw-csv-file-input" type="file" accept=".xls,.xlsx,.csv,.tsv,.txt,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/tab-separated-values" style="display:none;" />
            </label>
            <button type="button" id="raw-xls-dl-tpl-btn" class="btn btn-sm">Download XLS Template</button>
            <button type="button" id="raw-csv-dl-tpl-btn" class="btn btn-sm">Download CSV Template</button>
            <button type="button" id="raw-csv-copy-clip-btn" class="btn btn-sm">Copy Template Clip</button>
            <button type="button" id="raw-csv-paste-clip-btn" class="btn btn-sm">Paste Clipboard</button>
          </div>
          <div id="raw-csv-file-badge" style="font-size:12px; color:var(--emerald-dark); font-weight:600;"></div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label for="raw-csv-default-sector">Default Sector (when omitted)</label>
            <select id="raw-csv-default-sector">
              ${MATERIAL_SECTOR_OPTIONS.map((s) => `<option value="${escapeAttr(s.id)}" ${s.id === initialSector ? "selected" : ""}>${escapeAttr(s.label)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label for="raw-csv-dup-mode">If Material Already Exists</label>
            <select id="raw-csv-dup-mode">
              <option value="skip" selected>Skip Existing Materials (Recommended)</option>
              <option value="update">Update Existing Materials</option>
            </select>
          </div>
        </div>

        <div class="form-field">
          <label for="raw-csv-textarea">Spreadsheet / CSV / Paste Clip Content</label>
          <textarea id="raw-csv-textarea" rows="6" placeholder="Paste rows from Excel, Google Sheets, or CSV here..." style="font-family:monospace; font-size:12px;"></textarea>
        </div>

        <div id="raw-csv-summary" class="bom-summary-indicator" style="margin-top:0;"></div>
        <div id="raw-csv-errors" class="banner banner-warn hidden" style="display:grid; gap:4px; margin:0; padding:10px 12px; font-size:12px;"></div>
        <div id="raw-csv-preview" class="sku-csv-preview-box hidden"></div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <button type="button" id="raw-csv-switch-multi-btn" class="btn btn-sm">Switch to Manual Multi-Material Grid</button>
          <div class="action-cell">
            <button type="button" id="raw-csv-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="submit" id="raw-csv-submit-btn" class="btn btn-primary" disabled>Import Materials (0)</button>
          </div>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#import-raw-csv-form");
      const fileInput = root.querySelector("#raw-csv-file-input");
      const fileBadge = root.querySelector("#raw-csv-file-badge");
      const defSectorEl = root.querySelector("#raw-csv-default-sector");
      const dupModeEl = root.querySelector("#raw-csv-dup-mode");
      const textarea = root.querySelector("#raw-csv-textarea");
      const summaryEl = root.querySelector("#raw-csv-summary");
      const errorsEl = root.querySelector("#raw-csv-errors");
      const previewEl = root.querySelector("#raw-csv-preview");
      const submitBtn = root.querySelector("#raw-csv-submit-btn");
      let currentActionable = [];

      const refreshPreview = () => {
        const dupMode = dupModeEl.value;
        const parsed = parseBulkRawMaterialCsv(textarea.value, {
          defaultSector: defSectorEl.value,
          existingMaterials: state.rawMaterials || []
        });
        const newRows = parsed.rows.filter((r) => !r.existingMatch);
        const existingRows = parsed.rows.filter((r) => Boolean(r.existingMatch));
        currentActionable = dupMode === "update" ? parsed.rows : newRows;
        const totalStock = currentActionable.reduce((s, r) => s + Number(r.currentStockKg || 0), 0);

        summaryEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Ready to Import</span>
              <strong>${currentActionable.length} material${currentActionable.length === 1 ? "" : "s"}</strong>
              <span class="bom-ind-sub">New ${newRows.length}${dupMode === "update" ? ` • Update ${existingRows.length}` : ` • Skipped ${existingRows.length}`}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Stock Total</span>
              <strong>${escapeAttr(formatKg(totalStock))} kg</strong>
              <span class="bom-ind-sub">${parsed.rows.length} valid row(s) parsed</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Parse Issues</span>
              <strong>${parsed.errors.length}</strong>
              <span class="bom-ind-sub">${parsed.errors.length ? "Check warnings below" : "All rows valid"}</span>
            </div>
          </div>
        `;

        if (parsed.errors.length) {
          errorsEl.classList.remove("hidden");
          errorsEl.style.display = "grid";
          errorsEl.innerHTML = `
            <strong>Skipped / Warnings (${parsed.errors.length})</strong>
            <div style="max-height:90px; overflow-y:auto;">
              ${parsed.errors.slice(0, 15).map((e) => `<div>• ${escapeAttr(e)}</div>`).join("")}
              ${parsed.errors.length > 15 ? `<div>…and ${parsed.errors.length - 15} more.</div>` : ""}
            </div>
          `;
        } else {
          errorsEl.classList.add("hidden");
          errorsEl.style.display = "none";
          errorsEl.innerHTML = "";
        }

        if (parsed.rows.length) {
          previewEl.classList.remove("hidden");
          previewEl.innerHTML = `
            <div class="table-wrap" style="max-height:220px; overflow-y:auto;">
              <table>
                <thead>
                  <tr><th>#</th><th>Material</th><th>Sector</th><th>Category</th><th>Stock kg</th><th>Min kg</th><th>Action</th></tr>
                </thead>
                <tbody>
                  ${parsed.rows
                    .slice(0, 100)
                    .map((r) => {
                      const badgeMeta = getMaterialSectorBadgeMeta({ sector: r.sectorId, supplierName: r.supplierName, category: r.category });
                      const actionBadge = !r.existingMatch
                        ? `<span class="pill pill-healthy">New</span>`
                        : dupMode === "update"
                        ? `<span class="pill pill-warn">Update</span>`
                        : `<span class="pill pill-neutral">Skip</span>`;
                      return `
                        <tr>
                          <td>${r.lineNumber}</td>
                          <td><strong>${escapeAttr(r.name)}</strong><div style="font-size:11px; color:var(--muted);">${escapeAttr(r.supplierName)}</div></td>
                          <td><span class="pill ${badgeMeta.pillClass}" style="padding:1px 6px; font-size:10px;">${escapeAttr(badgeMeta.shortLabel)}</span></td>
                          <td>${escapeAttr(r.category)}</td>
                          <td>${escapeAttr(formatKg(r.currentStockKg))}</td>
                          <td>${escapeAttr(formatKg(r.reorderThresholdKg))}</td>
                          <td>${actionBadge}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          `;
        } else {
          previewEl.classList.add("hidden");
          previewEl.innerHTML = "";
        }

        submitBtn.textContent = `Import Materials (${currentActionable.length})`;
        submitBtn.disabled = currentActionable.length === 0;
      };

      fileInput.onchange = async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        fileBadge.textContent = `Reading ${file.name}...`;
        try {
          const text = await readSpreadsheetFileAsText(file);
          textarea.value = text;
          fileBadge.textContent = `Loaded: ${file.name}`;
          refreshPreview();
        } catch (err) {
          fileBadge.textContent = "";
          actions.showToast?.(err?.message || "Could not read selected file.");
        }
      };

      root.querySelector("#raw-xls-dl-tpl-btn").onclick = () => {
        actions.downloadTextFile?.(
          `raw_materials_import_template_${todayIsoDate()}.xls`,
          buildRawMaterialImportTemplateXls(),
          "application/vnd.ms-excel"
        );
      };
      root.querySelector("#raw-csv-dl-tpl-btn").onclick = () => {
        actions.downloadTextFile?.(
          `raw_materials_import_template_${todayIsoDate()}.csv`,
          buildRawMaterialImportCsvTemplate(),
          "text/csv;charset=utf-8;"
        );
      };
      root.querySelector("#raw-csv-copy-clip-btn").onclick = () => {
        actions.copyTextToClipboard?.(buildRawMaterialImportTemplateTsv(), "Copied Raw Materials template clip.");
      };
      root.querySelector("#raw-csv-paste-clip-btn").onclick = async () => {
        if (!navigator.clipboard?.readText) {
          textarea.focus();
          actions.showToast?.("Press Ctrl+V inside the text box to paste.");
          return;
        }
        try {
          const clip = await navigator.clipboard.readText();
          if (clip && clip.trim()) {
            textarea.value = clip;
            fileBadge.textContent = "Pasted from clipboard";
            refreshPreview();
          } else {
            actions.showToast?.("Clipboard is empty.");
          }
        } catch (_) {
          textarea.focus();
          actions.showToast?.("Clipboard blocked. Press Ctrl+V inside the text box.");
        }
      };

      defSectorEl.onchange = refreshPreview;
      dupModeEl.onchange = refreshPreview;
      textarea.oninput = refreshPreview;
      root.querySelector("#raw-csv-switch-multi-btn").onclick = () => openMultiRawMaterialsModal(state, actions);
      root.querySelector("#raw-csv-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!currentActionable.length) return;
        await actions.saveBulkRawMaterials(currentActionable, {
          duplicateMode: dupModeEl.value,
          sourceLabel: isXlsMode ? "Imported Raw Materials (XLS)" : "Imported Raw Materials (CSV)"
        });
      };

      refreshPreview();
    }
  );
}

// =========================================================================
// FEED BOM: BULK ADD, TEMPLATE & CSV/XLS IMPORT MODALS
// =========================================================================

export function openMultiBomModal(state, actions, opts = {}) {
  const plantOptions = getPlantOptions(state);
  const defaultSection = defaultPlantForState(state);
  const defaultBomType =
    opts?.defaultBomType ||
    (state?.bomTypeFilter && state.bomTypeFilter !== "ALL" ? state.bomTypeFilter : "FINISHED_GOODS");
  const existingBoms = state?.boms || [];
  const existingMaterials = state?.rawMaterials || [];

  const makeBlankRow = (prev = null) => ({
    bomType: prev?.bomType || defaultBomType,
    productName: prev?.productName || "",
    section: prev?.section || defaultSection,
    batchBaseKg: prev?.batchBaseKg || (defaultBomType === "PREMIX" ? "100" : defaultBomType === "BASEMIX" ? "500" : "1000"),
    yieldLossPct: prev?.yieldLossPct || "1.5",
    materialName: "",
    category: RAW_CATEGORIES[0],
    inclusionPct: "",
    lineNotes: "",
    formulaNotes: prev?.formulaNotes || ""
  });

  const draftRows = [makeBlankRow(), makeBlankRow(), makeBlankRow()];
  let duplicateMode = "skip";
  let autoCreateMissing = true;

  const matNamesDatalist = existingMaterials
    .map((m) => `<option value="${escapeAttr(m.name)}"></option>`)
    .join("");

  openModal(
    "Add Multiple Feed BOMs & Ingredients",
    `
      <form id="multi-bom-form" class="form-grid" novalidate>
        <div class="sku-bulk-toolbar">
          <div class="sim-group">
            <label for="multi-bom-default-stage">Default Stage:</label>
            <select id="multi-bom-default-stage">
              ${BOM_TYPE_OPTIONS.map((t) => `<option value="${escapeAttr(t.id)}" ${t.id === defaultBomType ? "selected" : ""}>${escapeAttr(t.label)}</option>`).join("")}
            </select>
          </div>
          <div class="sim-group">
            <label for="multi-bom-default-section">Default Plant:</label>
            <select id="multi-bom-default-section">
              ${plantOptions.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === defaultSection ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
          <div class="sim-group">
            <label for="multi-bom-dup-mode">Existing BOM:</label>
            <select id="multi-bom-dup-mode">
              <option value="skip" selected>Skip Existing</option>
              <option value="update">Update Existing</option>
            </select>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="multi-bom-apply-defaults-btn" class="btn btn-sm">Apply Defaults to All</button>
            <button type="button" id="multi-bom-add-row-btn" class="btn btn-sm">+ Add Row</button>
            <button type="button" id="multi-bom-add-5-btn" class="btn btn-sm">+ 5 Rows</button>
            <button type="button" id="multi-bom-paste-clip-btn" class="btn btn-sm">Paste Clip</button>
            <button type="button" id="multi-bom-template-btn" class="btn btn-sm">Template</button>
            <button type="button" id="multi-bom-switch-csv-btn" class="btn btn-sm">Import XLS / CSV</button>
          </div>
        </div>

        <label style="font-size:12px; display:flex; align-items:center; gap:6px; color:var(--muted);">
          <input type="checkbox" id="multi-bom-autocreate-chk" checked />
          Auto-create missing raw materials / premix / basemix items in Raw Materials inventory (with 0 kg stock)
        </label>

        <div id="multi-bom-paste-box" class="sku-csv-dropzone hidden" style="padding:10px 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="font-size:12px;">Paste Excel / Google Sheets / CSV BOM Rows</strong>
            <div class="bom-toolbar-actions">
              <button type="button" id="multi-bom-paste-apply-btn" class="btn btn-primary btn-sm">Load into Grid</button>
              <button type="button" id="multi-bom-paste-close-btn" class="btn btn-sm">Hide</button>
            </div>
          </div>
          <textarea id="multi-bom-paste-textarea" rows="3" placeholder="Paste rows copied from Excel, Google Sheets, or the Feed BOM Template here..." style="font-family:monospace; font-size:12px; width:100%;"></textarea>
        </div>

        <div id="multi-bom-summary" class="bom-summary-indicator" style="margin-top:0;"></div>

        <div class="table-wrap sku-bulk-table-wrap">
          <table class="sku-bulk-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Stage</th>
                <th>Formula Name *</th>
                <th>Plant</th>
                <th>Base kg</th>
                <th>Ingredient Name *</th>
                <th>Category</th>
                <th>Incl. % *</th>
                <th>Formula Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="multi-bom-tbody"></tbody>
          </table>
        </div>
        <datalist id="multi-bom-materials-dl">${matNamesDatalist}</datalist>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <span style="font-size:12px; color:var(--muted);">Repeat the same Formula Name on multiple rows to group ingredients into one BOM.</span>
          <div class="action-cell">
            <button type="button" id="multi-bom-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="submit" id="multi-bom-submit-btn" class="btn btn-primary">Save All BOMs (0)</button>
          </div>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#multi-bom-form");
      const defStageEl = root.querySelector("#multi-bom-default-stage");
      const defSecEl = root.querySelector("#multi-bom-default-section");
      const dupModeEl = root.querySelector("#multi-bom-dup-mode");
      const autoCreateEl = root.querySelector("#multi-bom-autocreate-chk");
      const tbody = root.querySelector("#multi-bom-tbody");
      const summaryEl = root.querySelector("#multi-bom-summary");
      const submitBtn = root.querySelector("#multi-bom-submit-btn");
      const pasteBox = root.querySelector("#multi-bom-paste-box");
      const pasteArea = root.querySelector("#multi-bom-paste-textarea");

      const matByLower = new Map(existingMaterials.map((m) => [String(m.name || "").trim().toLowerCase(), m]));

      const computeGrouped = () => {
        const grouped = new Map();
        let lineCount = 0;
        for (const r of draftRows) {
          const productName = String(r.productName || "").trim().slice(0, 120);
          const materialName = String(r.materialName || "").trim().slice(0, 120);
          const pct = Number(r.inclusionPct);
          if (!productName || !materialName || !Number.isFinite(pct) || pct < 0 || pct > 100 || String(r.inclusionPct).trim() === "") {
            continue;
          }
          const bomType = resolveBomTypeInput(r.bomType, defStageEl.value);
          const section = r.section || defSecEl.value;
          const key = `${bomType}__${productName.toLowerCase()}__${section.toUpperCase()}`;
          if (!grouped.has(key)) {
            const existingMatch = findMatchingExistingBom(existingBoms, productName, bomType, section);
            grouped.set(key, {
              key,
              bomType,
              productName,
              section,
              batchBaseKg: Math.min(100000, Math.max(1, Number(r.batchBaseKg || 1000) || 1000)),
              yieldLossPct: Math.min(50, Math.max(0, Number(r.yieldLossPct ?? 1.5) || 0)),
              notes: String(r.formulaNotes || "").trim().slice(0, 240),
              lines: [],
              missingMaterials: [],
              existingMatch
            });
          }
          const grp = grouped.get(key);
          if (grp.lines.some((l) => l.materialName.toLowerCase() === materialName.toLowerCase())) continue;
          const matchedMat = matByLower.get(materialName.toLowerCase()) || null;
          const category = resolveRawCategoryInput(r.category, matchedMat ? inferMaterialSector(matchedMat).id : "MACRO", matchedMat?.category || "");
          grp.lines.push({
            materialId: matchedMat?.id || "",
            materialName,
            category,
            inclusionPct: Number(pct.toFixed(4)),
            notes: String(r.lineNotes || matchedMat?.supplierName || "").trim().slice(0, 120)
          });
          if (!matchedMat && !grp.missingMaterials.some((m) => m.name.toLowerCase() === materialName.toLowerCase())) {
            grp.missingMaterials.push({
              name: materialName,
              category,
              currentStockKg: 0,
              reorderThresholdKg: 100,
              usageSharePct: Math.min(100, Math.max(0.1, Number(pct || 5))),
              leadTimeDays: 3,
              safetyDays: 2,
              supplierName: "Added via Bulk BOM",
              alertsEnabled: true
            });
          }
          lineCount += 1;
        }
        const allGroups = [...grouped.values()].map((g) => ({
          ...g,
          totalPct: Number(g.lines.reduce((s, l) => s + Number(l.inclusionPct || 0), 0).toFixed(4))
        }));
        const actionable = duplicateMode === "update" ? allGroups : allGroups.filter((g) => !g.existingMatch);
        return { allGroups, actionable, lineCount };
      };

      const renderSummary = () => {
        const { allGroups, actionable, lineCount } = computeGrouped();
        const newCount = actionable.filter((g) => !g.existingMatch).length;
        const updCount = actionable.filter((g) => Boolean(g.existingMatch)).length;
        const missingSet = new Set();
        actionable.forEach((g) => g.missingMaterials.forEach((m) => missingSet.add(m.name.toLowerCase())));
        summaryEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Grouped BOM Formulas</span>
              <strong>${actionable.length} formula${actionable.length === 1 ? "" : "s"}</strong>
              <span class="bom-ind-sub">New ${newCount}${duplicateMode === "update" ? ` • Update ${updCount}` : ` • Skipped ${allGroups.length - actionable.length}`}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Ingredient Lines</span>
              <strong>${lineCount}</strong>
              <span class="bom-ind-sub">${draftRows.length} row(s) in grid</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">New Inventory Items</span>
              <strong>${autoCreateMissing ? missingSet.size : 0}</strong>
              <span class="bom-ind-sub">${missingSet.size ? (autoCreateMissing ? "Will auto-create at 0 kg" : `${missingSet.size} unmatched (won't create)`) : "All matched in inventory"}</span>
            </div>
          </div>
        `;
        submitBtn.textContent = `Save All BOMs (${actionable.length})`;
        submitBtn.disabled = actionable.length === 0;
      };

      const renderRows = () => {
        tbody.innerHTML = draftRows
          .map(
            (r, idx) => `
              <tr data-bom-row-idx="${idx}">
                <td style="font-size:11px; color:var(--muted);">${idx + 1}</td>
                <td>
                  <select data-field="bomType" style="min-width:118px;">
                    ${BOM_TYPE_OPTIONS.map((t) => `<option value="${escapeAttr(t.id)}" ${t.id === r.bomType ? "selected" : ""}>${escapeAttr(t.shortLabel)}</option>`).join("")}
                  </select>
                </td>
                <td><input type="text" data-field="productName" value="${escapeAttr(r.productName)}" placeholder="e.g., Hog Grower Mash" style="min-width:155px;" /></td>
                <td>
                  <select data-field="section" style="min-width:118px;">
                    ${plantOptions.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === r.section ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
                  </select>
                </td>
                <td><input type="number" step="any" min="1" max="100000" data-field="batchBaseKg" value="${escapeAttr(r.batchBaseKg)}" style="width:74px;" /></td>
                <td><input type="text" list="multi-bom-materials-dl" data-field="materialName" value="${escapeAttr(r.materialName)}" placeholder="Pick or type ingredient" style="min-width:160px;" /></td>
                <td>
                  <select data-field="category" style="min-width:120px;">
                    ${RAW_CATEGORIES.map((c) => `<option value="${escapeAttr(c)}" ${c === r.category ? "selected" : ""}>${escapeAttr(c)}</option>`).join("")}
                  </select>
                </td>
                <td><input type="number" step="any" min="0" max="100" data-field="inclusionPct" value="${escapeAttr(r.inclusionPct)}" placeholder="%" style="width:68px;" /></td>
                <td><input type="text" data-field="formulaNotes" value="${escapeAttr(r.formulaNotes)}" placeholder="Optional" style="min-width:110px;" /></td>
                <td><button type="button" class="btn btn-danger btn-sm" data-remove-bom-row="${idx}" ${draftRows.length <= 1 ? "disabled" : ""} style="padding:3px 8px;">×</button></td>
              </tr>
            `
          )
          .join("");

        tbody.querySelectorAll("tr[data-bom-row-idx]").forEach((tr) => {
          const idx = Number(tr.dataset.bomRowIdx);
          tr.querySelectorAll("[data-field]").forEach((el) => {
            const field = el.dataset.field;
            const handle = () => {
              draftRows[idx][field] = el.value;
              if (field === "materialName") {
                const matched = matByLower.get(String(el.value || "").trim().toLowerCase());
                if (matched && RAW_CATEGORIES.includes(matched.category)) {
                  draftRows[idx].category = matched.category;
                  const catSel = tr.querySelector('[data-field="category"]');
                  if (catSel) catSel.value = matched.category;
                }
              }
              renderSummary();
            };
            el.addEventListener("input", handle);
            el.addEventListener("change", handle);
          });
        });

        tbody.querySelectorAll("[data-remove-bom-row]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.removeBomRow);
            if (draftRows.length > 1) {
              draftRows.splice(idx, 1);
              renderRows();
            }
          };
        });

        renderSummary();
      };

      const applyClipTextToGrid = (rawText) => {
        const parsed = parseBulkBomCsv(rawText, {
          plantSections: plantOptions,
          defaultSection: defSecEl.value,
          defaultBomType: defStageEl.value,
          existingBoms,
          existingMaterials
        });
        if (!parsed.lineRows.length) {
          actions.showToast?.(parsed.errors[0] || "No valid BOM ingredient rows found in clip.");
          return false;
        }
        while (draftRows.length && !String(draftRows[draftRows.length - 1].productName || "").trim() && !String(draftRows[draftRows.length - 1].materialName || "").trim()) {
          draftRows.pop();
        }
        parsed.lineRows.forEach((r) => {
          draftRows.push({
            bomType: r.bomType,
            productName: r.productName,
            section: r.section,
            batchBaseKg: String(r.batchBaseKg),
            yieldLossPct: String(r.yieldLossPct),
            materialName: r.materialName,
            category: r.category,
            inclusionPct: String(r.inclusionPct),
            lineNotes: r.lineNotes,
            formulaNotes: r.formulaNotes
          });
        });
        renderRows();
        pasteBox.classList.add("hidden");
        pasteArea.value = "";
        actions.showToast?.(`Loaded ${parsed.lineRows.length} BOM line(s) into grid.`);
        return true;
      };

      dupModeEl.onchange = () => {
        duplicateMode = dupModeEl.value;
        renderSummary();
      };
      autoCreateEl.onchange = () => {
        autoCreateMissing = Boolean(autoCreateEl.checked);
        renderSummary();
      };
      root.querySelector("#multi-bom-apply-defaults-btn").onclick = () => {
        const stage = defStageEl.value;
        const sec = defSecEl.value;
        draftRows.forEach((r) => {
          r.bomType = stage;
          r.section = sec;
        });
        renderRows();
        actions.showToast?.("Applied default stage & plant to all rows.");
      };
      root.querySelector("#multi-bom-add-row-btn").onclick = () => {
        draftRows.push(makeBlankRow(draftRows[draftRows.length - 1]));
        renderRows();
      };
      root.querySelector("#multi-bom-add-5-btn").onclick = () => {
        const prev = draftRows[draftRows.length - 1];
        for (let i = 0; i < 5; i += 1) draftRows.push(makeBlankRow(prev));
        renderRows();
      };
      root.querySelector("#multi-bom-paste-clip-btn").onclick = async () => {
        if (navigator.clipboard?.readText) {
          try {
            const clip = await navigator.clipboard.readText();
            if (clip && clip.trim()) {
              pasteArea.value = clip;
              if (applyClipTextToGrid(clip)) return;
            }
          } catch (_) {
            // Fall back to inline paste textarea
          }
        }
        pasteBox.classList.toggle("hidden");
        if (!pasteBox.classList.contains("hidden")) pasteArea.focus();
      };
      root.querySelector("#multi-bom-paste-apply-btn").onclick = () => applyClipTextToGrid(pasteArea.value);
      root.querySelector("#multi-bom-paste-close-btn").onclick = () => pasteBox.classList.add("hidden");
      root.querySelector("#multi-bom-template-btn").onclick = () => openBomTemplateModal(state, actions);
      root.querySelector("#multi-bom-switch-csv-btn").onclick = () => openImportBomModal(state, actions, "xls");
      root.querySelector("#multi-bom-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        const { actionable } = computeGrouped();
        if (!actionable.length) return;
        await actions.saveBulkBoms(actionable, {
          duplicateMode,
          autoCreateMissingMaterials: autoCreateMissing,
          sourceLabel: "Bulk Added Feed BOMs"
        });
      };

      renderRows();
    }
  );
}

export function openBomTemplateModal(state, actions) {
  const fullClip = buildBomImportTemplateTsv();
  const headersOnlyClip = buildBomImportTemplateHeadersTsv();
  const liveBoms = state?.boms || [];
  const liveClip = buildBomExportTsv(liveBoms);

  openModal(
    "Feed BOM Template & Copy-Paste Clips",
    `
      <div class="form-grid">
        <div class="sku-csv-dropzone">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Download Template File</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Download an Excel-ready <code>.xls</code> or <code>.csv</code> template. Repeat the same <strong>Formula Name</strong> across rows to include multiple ingredients per BOM, then upload via <strong>Import XLS</strong> or <strong>Import CSV</strong>.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="bom-tpl-dl-xls-btn" class="btn btn-primary btn-sm">Download XLS Template</button>
            <button type="button" id="bom-tpl-dl-csv-btn" class="btn btn-sm">Download CSV Template</button>
          </div>
        </div>

        <div class="sku-csv-dropzone" style="background:#f8fafc; border-color:var(--border);">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Easy Copy &amp; Paste Clips (Excel / Google Sheets / Grid)</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              One click copies tab-separated columns ready to paste into Excel, Google Sheets, <strong>Import XLS / CSV</strong>, or <strong>+ Add Multiple BOMs</strong>.
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <button type="button" id="bom-tpl-copy-full-btn" class="btn btn-sm">Copy Template Clip (Headers + 4 Lines)</button>
            <button type="button" id="bom-tpl-copy-headers-btn" class="btn btn-sm">Copy Headers Only</button>
            <button type="button" id="bom-tpl-copy-live-btn" class="btn btn-sm" ${liveBoms.length ? "" : "disabled"}>Copy Live BOMs (${liveBoms.length})</button>
          </div>
          <div class="form-field" style="margin-top:4px;">
            <label for="bom-tpl-clip-preview">Tab-Separated Clip Preview</label>
            <textarea id="bom-tpl-clip-preview" rows="5" readonly style="font-family:monospace; font-size:12px; background:#ffffff;">${escapeAttr(fullClip)}</textarea>
          </div>
          <div style="font-size:11px; color:var(--muted);">
            Valid Stages: <code>PREMIX</code>, <code>BASEMIX</code>, <code>FINISHED_GOODS</code> • Plants: ${resolveWorkspacePlants(state).map((p) => `<code>${escapeAttr(p)}</code>`).join(", ")}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div class="bom-toolbar-actions">
            <button type="button" id="bom-tpl-goto-import-xls-btn" class="btn btn-sm">Open Import XLS</button>
            <button type="button" id="bom-tpl-goto-import-csv-btn" class="btn btn-sm">Open Import CSV</button>
            <button type="button" id="bom-tpl-goto-multi-btn" class="btn btn-sm">Open Multiple BOMs Grid</button>
          </div>
          <button type="button" id="bom-tpl-close-btn" class="btn btn-sm">Close</button>
        </div>
      </div>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const previewEl = root.querySelector("#bom-tpl-clip-preview");
      root.querySelector("#bom-tpl-dl-xls-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_bom_import_template_${todayIsoDate()}.xls`,
          buildBomImportTemplateXls(),
          "application/vnd.ms-excel"
        );
      };
      root.querySelector("#bom-tpl-dl-csv-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_bom_import_template_${todayIsoDate()}.csv`,
          buildBomImportCsvTemplate(),
          "text/csv;charset=utf-8;"
        );
      };
      root.querySelector("#bom-tpl-copy-full-btn").onclick = () => {
        previewEl.value = fullClip;
        actions.copyTextToClipboard?.(fullClip, "Copied Feed BOM template clip to clipboard.");
      };
      root.querySelector("#bom-tpl-copy-headers-btn").onclick = () => {
        previewEl.value = headersOnlyClip;
        actions.copyTextToClipboard?.(headersOnlyClip, "Copied Feed BOM template headers to clipboard.");
      };
      root.querySelector("#bom-tpl-copy-live-btn").onclick = () => {
        previewEl.value = liveClip;
        actions.copyTextToClipboard?.(liveClip, `Copied ${liveBoms.length} live BOM(s) to clipboard.`);
      };
      root.querySelector("#bom-tpl-goto-import-xls-btn").onclick = () => openImportBomModal(state, actions, "xls");
      root.querySelector("#bom-tpl-goto-import-csv-btn").onclick = () => openImportBomModal(state, actions, "csv");
      root.querySelector("#bom-tpl-goto-multi-btn").onclick = () => openMultiBomModal(state, actions);
      root.querySelector("#bom-tpl-close-btn").onclick = closeModal;
    }
  );
}

export function openImportBomModal(state, actions, initialMode = "csv") {
  const isXlsMode = initialMode === "xls";
  const plantOptions = getPlantOptions(state);
  const defaultSection = defaultPlantForState(state);
  const defaultBomType =
    state?.bomTypeFilter && state.bomTypeFilter !== "ALL" ? state.bomTypeFilter : "FINISHED_GOODS";

  openModal(
    isXlsMode ? "Import Feed BOMs from XLS / Excel" : "Import Feed BOMs from CSV",
    `
      <form id="import-bom-csv-form" class="form-grid">
        <div class="sku-csv-dropzone">
          <div style="display:grid; gap:4px;">
            <strong style="font-size:13px;">Upload XLS / XLSX / CSV File or Paste Excel / Sheets Clip</strong>
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Supported columns: <code>BOM Stage, Formula Name, Plant Section, Batch Base (kg), Yield Loss (%), Ingredient Name, Ingredient Category, Inclusion (%), Line Notes, Formula Notes</code>
            </div>
          </div>
          <div class="bom-toolbar-actions">
            <label class="btn btn-primary btn-sm" style="cursor:pointer;">
              ${isXlsMode ? "Choose XLS / Excel File" : "Choose CSV / XLS File"}
              <input id="bom-csv-file-input" type="file" accept=".xls,.xlsx,.csv,.tsv,.txt,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/tab-separated-values" style="display:none;" />
            </label>
            <button type="button" id="bom-xls-dl-tpl-btn" class="btn btn-sm">Download XLS Template</button>
            <button type="button" id="bom-csv-dl-tpl-btn" class="btn btn-sm">Download CSV Template</button>
            <button type="button" id="bom-csv-copy-clip-btn" class="btn btn-sm">Copy Template Clip</button>
            <button type="button" id="bom-csv-paste-clip-btn" class="btn btn-sm">Paste Clipboard</button>
          </div>
          <div id="bom-csv-file-badge" style="font-size:12px; color:var(--emerald-dark); font-weight:600;"></div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label for="bom-csv-default-stage">Default BOM Stage (when omitted)</label>
            <select id="bom-csv-default-stage">
              ${BOM_TYPE_OPTIONS.map((t) => `<option value="${escapeAttr(t.id)}" ${t.id === defaultBomType ? "selected" : ""}>${escapeAttr(t.label)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label for="bom-csv-default-section">Default Plant Section (when omitted)</label>
            <select id="bom-csv-default-section">
              ${plantOptions.map((sec) => `<option value="${escapeAttr(sec)}" ${sec === defaultSection ? "selected" : ""}>${escapeAttr(sec)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="form-row-2" style="align-items:center;">
          <div class="form-field">
            <label for="bom-csv-dup-mode">If Formula Already Exists</label>
            <select id="bom-csv-dup-mode">
              <option value="skip" selected>Skip Existing BOMs (Recommended)</option>
              <option value="update">Update Existing BOMs</option>
            </select>
          </div>
          <label style="font-size:12px; display:flex; align-items:center; gap:6px; color:var(--muted); margin-top:16px;">
            <input type="checkbox" id="bom-csv-autocreate-chk" checked />
            Auto-create missing raw materials in inventory (0 kg stock)
          </label>
        </div>

        <div class="form-field">
          <label for="bom-csv-textarea">Spreadsheet / CSV / Paste Clip Content</label>
          <textarea id="bom-csv-textarea" rows="6" placeholder="Paste rows from Excel, Google Sheets, or CSV here..." style="font-family:monospace; font-size:12px;"></textarea>
        </div>

        <div id="bom-csv-summary" class="bom-summary-indicator" style="margin-top:0;"></div>
        <div id="bom-csv-errors" class="banner banner-warn hidden" style="display:grid; gap:4px; margin:0; padding:10px 12px; font-size:12px;"></div>
        <div id="bom-csv-preview" class="sku-csv-preview-box hidden"></div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <button type="button" id="bom-csv-switch-multi-btn" class="btn btn-sm">Switch to Manual Multi-BOM Grid</button>
          <div class="action-cell">
            <button type="button" id="bom-csv-cancel-btn" class="btn btn-sm">Cancel</button>
            <button type="submit" id="bom-csv-submit-btn" class="btn btn-primary" disabled>Import BOMs (0)</button>
          </div>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector(".modal")?.classList.add("modal-wide");
      const form = root.querySelector("#import-bom-csv-form");
      const fileInput = root.querySelector("#bom-csv-file-input");
      const fileBadge = root.querySelector("#bom-csv-file-badge");
      const defStageEl = root.querySelector("#bom-csv-default-stage");
      const defSecEl = root.querySelector("#bom-csv-default-section");
      const dupModeEl = root.querySelector("#bom-csv-dup-mode");
      const autoCreateEl = root.querySelector("#bom-csv-autocreate-chk");
      const textarea = root.querySelector("#bom-csv-textarea");
      const summaryEl = root.querySelector("#bom-csv-summary");
      const errorsEl = root.querySelector("#bom-csv-errors");
      const previewEl = root.querySelector("#bom-csv-preview");
      const submitBtn = root.querySelector("#bom-csv-submit-btn");
      let currentActionable = [];

      const refreshPreview = () => {
        const dupMode = dupModeEl.value;
        const parsed = parseBulkBomCsv(textarea.value, {
          plantSections: plantOptions,
          defaultSection: defSecEl.value,
          defaultBomType: defStageEl.value,
          existingBoms: state.boms || [],
          existingMaterials: state.rawMaterials || []
        });
        const newBoms = parsed.boms.filter((b) => !b.existingMatch);
        const existingBoms = parsed.boms.filter((b) => Boolean(b.existingMatch));
        currentActionable = dupMode === "update" ? parsed.boms : newBoms;

        const missingSet = new Set();
        currentActionable.forEach((b) => b.missingMaterials.forEach((m) => missingSet.add(m.name.toLowerCase())));

        summaryEl.innerHTML = `
          <div class="bom-ind-grid">
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Ready to Import</span>
              <strong>${currentActionable.length} formula${currentActionable.length === 1 ? "" : "s"}</strong>
              <span class="bom-ind-sub">New ${newBoms.length}${dupMode === "update" ? ` • Update ${existingBoms.length}` : ` • Skipped ${existingBoms.length}`}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Parsed Lines</span>
              <strong>${parsed.lineRows.length}</strong>
              <span class="bom-ind-sub">${autoCreateEl.checked ? `${missingSet.size} new material(s)` : `${missingSet.size} unmatched`}</span>
            </div>
            <div class="bom-ind-cell">
              <span class="bom-ind-label">Parse Issues</span>
              <strong>${parsed.errors.length}</strong>
              <span class="bom-ind-sub">${parsed.errors.length ? "Check warnings below" : "All rows valid"}</span>
            </div>
          </div>
        `;

        if (parsed.errors.length) {
          errorsEl.classList.remove("hidden");
          errorsEl.style.display = "grid";
          errorsEl.innerHTML = `
            <strong>Skipped / Warnings (${parsed.errors.length})</strong>
            <div style="max-height:90px; overflow-y:auto;">
              ${parsed.errors.slice(0, 15).map((e) => `<div>• ${escapeAttr(e)}</div>`).join("")}
              ${parsed.errors.length > 15 ? `<div>…and ${parsed.errors.length - 15} more.</div>` : ""}
            </div>
          `;
        } else {
          errorsEl.classList.add("hidden");
          errorsEl.style.display = "none";
          errorsEl.innerHTML = "";
        }

        if (parsed.boms.length) {
          previewEl.classList.remove("hidden");
          previewEl.innerHTML = `
            <div class="table-wrap" style="max-height:220px; overflow-y:auto;">
              <table>
                <thead>
                  <tr><th>Stage</th><th>Formula Name</th><th>Plant</th><th>Base kg</th><th>Lines</th><th>Total %</th><th>Action</th></tr>
                </thead>
                <tbody>
                  ${parsed.boms
                    .slice(0, 100)
                    .map((b) => {
                      const bMeta = getBomTypeMeta(b.bomType);
                      const actionBadge = !b.existingMatch
                        ? `<span class="pill pill-healthy">New</span>`
                        : dupMode === "update"
                        ? `<span class="pill pill-warn">Update</span>`
                        : `<span class="pill pill-neutral">Skip</span>`;
                      return `
                        <tr>
                          <td><span class="pill ${bMeta.pillClass}" style="padding:1px 6px; font-size:10px;">${escapeAttr(bMeta.shortLabel)}</span></td>
                          <td><strong>${escapeAttr(b.productName)}</strong>${b.missingMaterials.length ? `<div style="font-size:11px; color:var(--muted);">${b.missingMaterials.length} new material(s)</div>` : ""}</td>
                          <td>${escapeAttr(b.section)}</td>
                          <td>${escapeAttr(formatKg(b.batchBaseKg))}</td>
                          <td>${b.lines.length}</td>
                          <td>${Number(b.totalPct).toFixed(2)}%</td>
                          <td>${actionBadge}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          `;
        } else {
          previewEl.classList.add("hidden");
          previewEl.innerHTML = "";
        }

        submitBtn.textContent = `Import BOMs (${currentActionable.length})`;
        submitBtn.disabled = currentActionable.length === 0;
      };

      fileInput.onchange = async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        fileBadge.textContent = `Reading ${file.name}...`;
        try {
          const text = await readSpreadsheetFileAsText(file);
          textarea.value = text;
          fileBadge.textContent = `Loaded: ${file.name}`;
          refreshPreview();
        } catch (err) {
          fileBadge.textContent = "";
          actions.showToast?.(err?.message || "Could not read selected file.");
        }
      };

      root.querySelector("#bom-xls-dl-tpl-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_bom_import_template_${todayIsoDate()}.xls`,
          buildBomImportTemplateXls(),
          "application/vnd.ms-excel"
        );
      };
      root.querySelector("#bom-csv-dl-tpl-btn").onclick = () => {
        actions.downloadTextFile?.(
          `feed_bom_import_template_${todayIsoDate()}.csv`,
          buildBomImportCsvTemplate(),
          "text/csv;charset=utf-8;"
        );
      };
      root.querySelector("#bom-csv-copy-clip-btn").onclick = () => {
        actions.copyTextToClipboard?.(buildBomImportTemplateTsv(), "Copied Feed BOM template clip.");
      };
      root.querySelector("#bom-csv-paste-clip-btn").onclick = async () => {
        if (!navigator.clipboard?.readText) {
          textarea.focus();
          actions.showToast?.("Press Ctrl+V inside the text box to paste.");
          return;
        }
        try {
          const clip = await navigator.clipboard.readText();
          if (clip && clip.trim()) {
            textarea.value = clip;
            fileBadge.textContent = "Pasted from clipboard";
            refreshPreview();
          } else {
            actions.showToast?.("Clipboard is empty.");
          }
        } catch (_) {
          textarea.focus();
          actions.showToast?.("Clipboard blocked. Press Ctrl+V inside the text box.");
        }
      };

      defStageEl.onchange = refreshPreview;
      defSecEl.onchange = refreshPreview;
      dupModeEl.onchange = refreshPreview;
      autoCreateEl.onchange = refreshPreview;
      textarea.oninput = refreshPreview;
      root.querySelector("#bom-csv-switch-multi-btn").onclick = () => openMultiBomModal(state, actions);
      root.querySelector("#bom-csv-cancel-btn").onclick = closeModal;

      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!currentActionable.length) return;
        await actions.saveBulkBoms(currentActionable, {
          duplicateMode: dupModeEl.value,
          autoCreateMissingMaterials: Boolean(autoCreateEl.checked),
          sourceLabel: isXlsMode ? "Imported Feed BOMs (XLS)" : "Imported Feed BOMs (CSV)"
        });
      };

      refreshPreview();
    }
  );
}




