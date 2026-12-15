(function () {
  // Patch upstream OpenBuilds-CAM global typo so fresh sessions do not throw ReferenceError
  window.lastused = window.lastused || {};

  const STORAGE_KEY = 'ob_cam_tool_library_v2';
  const LEGACY_STORAGE_KEY = 'ob_cam_tool_library_v1';
  const ACTIVE_MAT_KEY = 'ob_cam_active_material_v1';

  
function resetMaterialFilter() {
  activeMaterialName = '';
  localStorage.setItem(ACTIVE_MAT_KEY, '');

  refreshMaterialSectionUI();
  refreshAllQuickBars();
}

window.resetMaterialFilter = resetMaterialFilter;

  function slugifyMaterial(name) {
    const slug = String(name || 'material')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return 'mat-' + (slug || Date.now());
  }

  function convertLegacyBitArrayToNormalized(legacyBits) {
    const bitCatalog = {};
    const materialsMap = new Map();

    (legacyBits || []).forEach((b, idx) => {
      const bitId = b.id || 'bit-' + (idx + 1);
      bitCatalog[bitId] = {
        id: bitId,
        name: b.name || 'Unnamed Bit',
        type: b.type || 'Flat Endmill',
        diameter: parseFloat(b.diameter) || 3.175,
        flutes: parseInt(b.flutes, 10) || 1
      };

      if (b.materials && typeof b.materials === 'object') {
        Object.entries(b.materials).forEach(([matName, preset]) => {
          const cleanName = String(matName).trim();
          if (!cleanName) return;

          if (!materialsMap.has(cleanName)) {
            materialsMap.set(cleanName, {
              id: slugifyMaterial(cleanName),
              name: cleanName,
              bits: []
            });
          }

          const matObj = materialsMap.get(cleanName);
          if (!matObj.bits.some(item => item.bitId === bitId)) {
            matObj.bits.push({
              bitId,
              feedrate: parseFloat(preset.feedrate) || 1000,
              plungerate: parseFloat(preset.plungerate) || 300,
              cutdepth: parseFloat(preset.cutdepth) || 1.0,
              rpm: parseFloat(preset.rpm) || 16000,
              stepover: parseFloat(preset.stepover) || 40
            });
          }
        });
      }
    });

    return {
      bitCatalog,
      materials: Array.from(materialsMap.values())
    };
  }

  function normalizeLibraryData(raw) {
    if (!raw) return null;

    if (raw.bitCatalog && typeof raw.bitCatalog === 'object' && Array.isArray(raw.materials)) {
      const bitCatalog = {};
      Object.entries(raw.bitCatalog).forEach(([id, bit]) => {
        const cleanId = bit?.id || id;
        bitCatalog[cleanId] = {
          id: cleanId,
          name: bit?.name || 'Unnamed Bit',
          type: bit?.type || 'Flat Endmill',
          diameter: parseFloat(bit?.diameter) || 3.175,
          flutes: parseInt(bit?.flutes, 10) || 1
        };
      });

      const materials = raw.materials.map((m, idx) => ({
        id: m.id || slugifyMaterial(m.name || 'material-' + idx),
        name: m.name || 'Unnamed Material',
        bits: Array.isArray(m.bits)
          ? m.bits
              .filter(p => p && (p.bitId || p.id) && bitCatalog[p.bitId || p.id])
              .map(p => ({
                bitId: p.bitId || p.id,
                feedrate: parseFloat(p.feedrate) || 0,
                plungerate: parseFloat(p.plungerate) || 0,
                cutdepth: parseFloat(p.cutdepth) || 0,
                rpm: parseFloat(p.rpm) || 0,
                stepover: parseFloat(p.stepover) || 40
              }))
          : []
      }));

      return { bitCatalog, materials };
    }

    if (Array.isArray(raw) && raw.length > 0 && raw[0].materials) {
      return convertLegacyBitArrayToNormalized(raw);
    }

    return null;
  }

  let store = null;

  function saveStore(nextStore) {
    store = nextStore;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }

  function loadStore() {
    const safeDefaultCatalog =
      typeof BIT_CATALOG !== 'undefined' && BIT_CATALOG
        ? BIT_CATALOG
        : {};

    const safeDefaultMaterials =
      typeof DEFAULT_MATERIALS !== 'undefined' && Array.isArray(DEFAULT_MATERIALS)
        ? DEFAULT_MATERIALS
        : [];

    try {
      const savedV2 = localStorage.getItem(STORAGE_KEY);
      if (savedV2) {
        const parsed = normalizeLibraryData(JSON.parse(savedV2));
        if (parsed) return parsed;
      }

      const savedV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (savedV1) {
        const migrated = normalizeLibraryData(JSON.parse(savedV1));
        if (migrated) {
          saveStore(migrated);
          return migrated;
        }
      }
    } catch (e) {
      console.warn('Tool Library: Failed to parse saved library, loading defaults.', e);
    }

    const fallback = {
      bitCatalog: JSON.parse(JSON.stringify(safeDefaultCatalog)),
      materials: JSON.parse(JSON.stringify(safeDefaultMaterials))
    };
    saveStore(fallback);
    return fallback;
  }

  store = loadStore();

  let activeMaterialName = localStorage.getItem(ACTIVE_MAT_KEY) || '';
  if (activeMaterialName && !store.materials.some(m => m.name === activeMaterialName)) {
    activeMaterialName = '';
  }

  let selectedMaterialId =
    store.materials.find(m => m.name === activeMaterialName)?.id ||
    store.materials[0]?.id ||
    '';
  let selectedBitId = Object.keys(store.bitCatalog)[0] || '';
  let activeModalTab = 'materials'; // 'materials' | 'bits'

  function getSortedMaterials() {
    return [...store.materials].sort((a, b) => a.name.localeCompare(b.name));
  }

  function getCatalogBits() {
    return Object.values(store.bitCatalog);
  }

  function hydrateBitPreset(preset) {
    const spec = store.bitCatalog[preset.bitId] || {
      id: preset.bitId,
      name: preset.bitId,
      type: 'Flat Endmill',
      diameter: 3.175,
      flutes: 2
    };
    return {
      ...spec,
      ...preset,
      id: preset.bitId
    };
  }

  function getBitsForMaterial(materialName) {
    if (!materialName) {
      return getCatalogBits().map(spec => ({
        ...spec,
        feedrate: 1200,
        plungerate: 400,
        cutdepth: 1.5,
        rpm: 16000,
        stepover: 40,
        _isDefaultFallback: true
      }));
    }

    const mat = store.materials.find(m => m.name === materialName);
    if (!mat) return [];
    return (mat.bits || [])
      .filter(p => store.bitCatalog[p.bitId])
      .map(hydrateBitPreset);
  }

  function injectStyles() {
    if (document.getElementById('ob-tl-styles')) return;
    const style = document.createElement('style');
    style.id = 'ob-tl-styles';
    style.textContent = `
      /* Quick-Apply Bar inside Toolpath Operation Settings */
      .ob-tl-bar {
        background: #2b2b2b;
        border: 1px solid #455a64;
        border-left: 4px solid #1ba1e2;
        padding: 8px 10px;
        margin: 8px 0 10px 0;
        border-radius: 3px;
        font-size: 12px;
        color: #eceff1;
        width: 100%;
        box-sizing: border-box;
      }
      .ob-tl-bar-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
        font-weight: 600;
        color: #ffffff;
      }
      .ob-tl-row {
        display: flex;
        gap: 6px;
        margin-bottom: 6px;
      }
      .ob-tl-row select {
        flex: 1;
        height: 28px;
        font-size: 12px;
        padding: 2px 4px;
        border: 1px solid #607d8b;
        background: #1d1d1d;
        color: #fff;
        min-width: 0;
      }
      .ob-tl-btn {
        cursor: pointer;
        border: none;
        padding: 4px 8px;
        font-size: 11px;
        border-radius: 2px;
        font-weight: 600;
      }
      .ob-tl-btn-primary { background: #1ba1e2; color: #fff; }
      .ob-tl-btn-primary:hover { background: #1589c2; }
      .ob-tl-btn-success { background: #60a917; color: #fff; width: 100%; padding: 6px; }
      .ob-tl-btn-success:hover { background: #4e8c12; }
      .ob-tl-btn-danger { background: #ce352c; color: #fff; }
      .ob-tl-btn-secondary { background: #607d8b; color: #fff; }

      /* Floating Fallback Launcher Button */
      #ob-tl-floating-launcher {
        position: fixed;
        bottom: 16px;
        right: 16px;
        z-index: 99990;
        background: #1ba1e2;
        color: #fff;
        border: 1px solid #0d47a1;
        padding: 8px 14px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0,0,0,0.35);
      }
      #ob-tl-floating-launcher:hover {
        background: #1589c2;
      }

      /* Modal Overlay */
      #ob-tl-modal-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.65);
        z-index: 99999;
        align-items: center;
        justify-content: center;
      }
      #ob-tl-modal {
        background: #fff;
        color: #212121;
        width: 860px;
        max-width: 95vw;
        max-height: 90vh;
        border-radius: 4px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.4);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .ob-tl-modal-header {
        background: #1d1d1d;
        color: #fff;
        padding: 12px 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .ob-tl-tabs {
        display: flex;
        gap: 6px;
        margin-left: 16px;
      }
      .ob-tl-tab-btn {
        background: #37474f;
        color: #eceff1;
        border: 1px solid #546e7a;
        padding: 4px 10px;
        font-size: 11px;
        font-weight: 600;
        border-radius: 2px;
        cursor: pointer;
      }
      .ob-tl-tab-btn.active {
        background: #1ba1e2;
        border-color: #1ba1e2;
        color: #fff;
      }
      .ob-tl-modal-body {
        display: grid;
        grid-template-columns: 270px 1fr;
        flex: 1;
        overflow: hidden;
        min-height: 430px;
      }
      .ob-tl-sidebar {
        border-right: 1px solid #ddd;
        background: #f8f9fa;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
      }
      .ob-tl-list-item {
        padding: 10px 12px;
        border-bottom: 1px solid #e0e0e0;
        cursor: pointer;
        color: #212121;
      }
      .ob-tl-list-item:hover { background: #eceff1; }
      .ob-tl-list-item.active { background: #e1f5fe; border-left: 4px solid #1ba1e2; }
      .ob-tl-editor {
        padding: 16px;
        overflow-y: auto;
      }
      .ob-tl-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-bottom: 12px;
      }
      .ob-tl-field label {
        display: block;
        font-size: 11px;
        font-weight: 600;
        color: #455a64;
        margin-bottom: 3px;
      }
      .ob-tl-field input, .ob-tl-field select {
        width: 100%;
        padding: 5px 8px;
        border: 1px solid #cfd8dc;
        border-radius: 2px;
        box-sizing: border-box;
      }
      .ob-tl-mat-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
        margin-top: 8px;
      }
      .ob-tl-mat-table th, .ob-tl-mat-table td {
        border: 1px solid #cfd8dc;
        padding: 5px 6px;
        text-align: left;
      }
      .ob-tl-mat-table th { background: #eceff1; }
      .ob-tl-mat-table input, .ob-tl-mat-table select {
        width: 100%;
        border: 1px solid #cfd8dc;
        padding: 3px 4px;
        box-sizing: border-box;
      }
      .ob-tl-modal-footer {
        padding: 10px 16px;
        background: #f1f3f4;
        border-top: 1px solid #ddd;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    `;
    document.head.appendChild(style);
  }

  function isVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
  }

  function initMaterialSection() {
    const matSelect = document.getElementById('ob-tl-global-mat-select');
    const addMatBtn = document.getElementById('ob-tl-add-mat-quick-btn');
    const manageBtn = document.getElementById('ob-tl-mat-manage-btn');

    if (!matSelect || matSelect.dataset.bound === 'true') return;
    matSelect.dataset.bound = 'true';

    matSelect.addEventListener('change', () => {
      activeMaterialName = matSelect.value;
      localStorage.setItem(ACTIVE_MAT_KEY, activeMaterialName);
      if (activeMaterialName) {
        const matched = store.materials.find(m => m.name === activeMaterialName);
        if (matched) selectedMaterialId = matched.id;
      }
      refreshMaterialSectionUI();
      refreshAllQuickBars();
    });

    if (addMatBtn) {
      addMatBtn.addEventListener('click', () => {
        const rawName = prompt('Enter new material name (e.g., "Baltic Birch Plywood"):');
        if (!rawName || !rawName.trim()) return;
        const cleanName = rawName.trim();

        const existing = store.materials.find(m => m.name.toLowerCase() === cleanName.toLowerCase());
        if (existing) {
          activeMaterialName = existing.name;
          selectedMaterialId = existing.id;
          localStorage.setItem(ACTIVE_MAT_KEY, activeMaterialName);
          refreshMaterialSectionUI();
          refreshAllQuickBars();
          return;
        }

        const defaultBitId =
          (store.bitCatalog[selectedBitId] && selectedBitId) ||
          Object.keys(store.bitCatalog)[0] ||
          '';

        const newMat = {
          id: slugifyMaterial(cleanName),
          name: cleanName,
          bits: defaultBitId
            ? [
                {
                  bitId: defaultBitId,
                  feedrate: 1200,
                  plungerate: 400,
                  cutdepth: 1.5,
                  rpm: 16000,
                  stepover: 40
                }
              ]
            : []
        };

        store.materials.push(newMat);
        saveStore(store);

        activeMaterialName = newMat.name;
        selectedMaterialId = newMat.id;
        localStorage.setItem(ACTIVE_MAT_KEY, activeMaterialName);

        refreshMaterialSectionUI();
        refreshAllQuickBars();

        activeModalTab = 'materials';
        openModal(() => {
          refreshMaterialSectionUI();
          refreshAllQuickBars();
        });
      });
    }

    if (manageBtn) {
      manageBtn.addEventListener('click', () => {
        openModal(() => {
          refreshMaterialSectionUI();
          refreshAllQuickBars();
        });
      });
    }

    refreshMaterialSectionUI();
  }

  function refreshMaterialSectionUI() {
    const matSelect = document.getElementById('ob-tl-global-mat-select');
    const countLabel = document.getElementById('ob-tl-mat-filter-count');
    if (!matSelect) return;

    const materials = getSortedMaterials();
    matSelect.innerHTML = '';

    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = '-- All Materials (No Filter) --';
    matSelect.appendChild(allOpt);

    materials.forEach(mat => {
      const opt = document.createElement('option');
      opt.value = mat.name;
      opt.textContent = mat.name;
      if (mat.name === activeMaterialName) opt.selected = true;
      matSelect.appendChild(opt);
    });

    if (countLabel) {
      if (activeMaterialName) {
        const compatible = getBitsForMaterial(activeMaterialName);
        countLabel.textContent = `${compatible.length} bit preset${compatible.length === 1 ? '' : 's'} for "${activeMaterialName}"`;
      } else {
        const totalBits = getCatalogBits().length;
        countLabel.textContent = `${materials.length} materials • ${totalBits} bits in catalog`;
      }
    }
  }

  function applyPresetToForm(container, bitPreset) {
    if (!bitPreset) return;

    const scope = container || document;

    const fieldRules = [
      {
        val: bitPreset.diameter,
        selectors: ['#tooldia', 'input[id*="tooldia" i]', 'input[name*="tooldia" i]', 'input[id*="tool_dia" i]', 'input[id*="bitdia" i]'],
        labelWords: ['tool diameter', 'bit diameter', 'endmill diameter', 'diameter', 'kerf']
      },
      {
        val: bitPreset.feedrate,
        selectors: ['#feedrate', 'input[id*="feedrate" i]', 'input[name*="feedrate" i]', 'input[id*="cutfeed" i]'],
        labelWords: ['feedrate', 'feed rate', 'cut rate', 'xy feed']
      },
      {
        val: bitPreset.plungerate,
        selectors: ['#plungerate', 'input[id*="plungerate" i]', 'input[name*="plungerate" i]', 'input[id*="zfeed" i]'],
        labelWords: ['plungerate', 'plunge rate', 'z feed']
      },
      {
        val: bitPreset.cutdepth,
        selectors: ['#cutdepth', '#stepdown', 'input[id*="cutdepth" i]', 'input[id*="stepdown" i]', 'input[id*="passdepth" i]'],
        labelWords: ['cut depth', 'pass depth', 'stepdown', 'depth per pass', 'z step']
      },
      {
        val: bitPreset.rpm,
        selectors: ['#spindlespeed', '#rpm', 'input[id*="spindle" i]', 'input[id*="laserpower" i]', 'input[id*="power" i]'],
        labelWords: ['spindle', 'rpm', 'laser power', 'power']
      },
      {
        val: bitPreset.stepover,
        selectors: ['#stepover', 'input[id*="stepover" i]', 'input[name*="stepover" i]'],
        labelWords: ['stepover', 'step over']
      }
    ];

    let updatedCount = 0;

    fieldRules.forEach(rule => {
      if (rule.val === undefined || rule.val === null || Number.isNaN(Number(rule.val))) return;
      let targetInput = null;

      for (const sel of rule.selectors) {
        const candidates = Array.from(scope.querySelectorAll(sel));
        const visibleMatch = candidates.find(el => isVisible(el) && !el.closest('#ob-tl-modal'));
        if (visibleMatch) {
          targetInput = visibleMatch;
          break;
        }
      }

      if (!targetInput) {
        const rows = Array.from(scope.querySelectorAll('tr, .form-group, .row, div'));
        for (const row of rows) {
          if (row.closest('#ob-tl-modal') || row.closest('.ob-tl-bar')) continue;
          const text = (row.textContent || '').toLowerCase();
          if (text.length > 120) continue;
          if (rule.labelWords.some(w => text.includes(w))) {
            const inp = Array.from(row.querySelectorAll('input[type="number"], input[type="text"], input:not([type])')).find(isVisible);
            if (inp) {
              targetInput = inp;
              break;
            }
          }
        }
      }

      if (targetInput) {
        targetInput.value = rule.val;
        targetInput.dispatchEvent(new Event('input', { bubbles: true }));
        targetInput.dispatchEvent(new Event('change', { bubbles: true }));
        targetInput.dispatchEvent(new Event('keyup', { bubbles: true }));
        if (window.jQuery) {
          window.jQuery(targetInput).trigger('change').trigger('keyup');
        }
        updatedCount++;
      }
    });

    if (updatedCount === 0) {
      alert('No active toolpath input fields were found. Click an operation (e.g., CNC: Vector / Pocket) first.');
    }
  }

  function createQuickBar(targetContainer) {
    if (!targetContainer || targetContainer.querySelector('.ob-tl-bar')) return;

    const bar = document.createElement('div');
    bar.className = 'ob-tl-bar';

    bar.innerHTML = `
      <div class="ob-tl-bar-headedr">
        <span id="ob-tl-bar-title">Tool Library Preset</span>
        <button type="button" class="ob-tl-btn ob-tl-btn-primary" id="ob-tl-open-modal-btn">Manage Library</button>
      </div>
      <div class="ob-tl-row">
        <select id="ob-tl-mat-select" title="Select Material"></select>
        <select id="ob-tl-bit-select" title="Select Bit"></select>
      </div>
      <button type="button" class="ob-tl-btn ob-tl-btn-success" id="ob-tl-apply-btn">Apply Bit &amp; Speeds to Operation</button>
    `;

    targetContainer.prepend(bar);

    const matSel = bar.querySelector('#ob-tl-mat-select');
    const bitSel = bar.querySelector('#ob-tl-bit-select');
    const titleEl = bar.querySelector('#ob-tl-bar-title');

    function populateDropdowns() {
      const materials = getSortedMaterials();
      const chosenMatName = activeMaterialName || matSel.value || '';

      matSel.innerHTML = '';
      const allMatOpt = document.createElement('option');
      allMatOpt.value = '';
      allMatOpt.textContent = 'All Materials (Bit Specs Only)';
      if (!chosenMatName) allMatOpt.selected = true;
      matSel.appendChild(allMatOpt);

      materials.forEach(mat => {
        const opt = document.createElement('option');
        opt.value = mat.name;
        opt.textContent = mat.name;
        if (mat.name === chosenMatName) opt.selected = true;
        matSel.appendChild(opt);
      });

      const effectiveMatName = matSel.value;
      titleEl.textContent = effectiveMatName ? `Material: ${effectiveMatName}` : 'Tool Library Preset';

      const hydratedBits = getBitsForMaterial(effectiveMatName);
      bitSel.innerHTML = '';

      hydratedBits.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = `${b.name} (${b.diameter}mm)`;
        if (b.id === selectedBitId) opt.selected = true;
        bitSel.appendChild(opt);
      });

      const currentBit = hydratedBits.find(b => b.id === bitSel.value) || hydratedBits[0];
      selectedBitId = currentBit ? currentBit.id : '';
    }

    bar._populateDropdowns = populateDropdowns;
    populateDropdowns();

    matSel.addEventListener('change', () => {
      activeMaterialName = matSel.value;
      localStorage.setItem(ACTIVE_MAT_KEY, activeMaterialName);
      if (activeMaterialName) {
        const matched = store.materials.find(m => m.name === activeMaterialName);
        if (matched) selectedMaterialId = matched.id;
      }
      refreshMaterialSectionUI();
      refreshAllQuickBars();
    });

    bitSel.addEventListener('change', () => {
      selectedBitId = bitSel.value;
    });

    bar.querySelector('#ob-tl-apply-btn').addEventListener('click', () => {
      const effectiveMatName = matSel.value;
      const hydratedBits = getBitsForMaterial(effectiveMatName);
      const chosenPreset = hydratedBits.find(b => b.id === bitSel.value);
      applyPresetToForm(targetContainer, chosenPreset);
    });

    bar.querySelector('#ob-tl-open-modal-btn').addEventListener('click', () => {
      openModal(() => {
        refreshMaterialSectionUI();
        refreshAllQuickBars();
      });
    });
  }

  function refreshAllQuickBars() {
    document.querySelectorAll('.ob-tl-bar').forEach(bar => {
      if (typeof bar._populateDropdowns === 'function') {
        bar._populateDropdowns();
      }
    });
  }

  function buildModal() {
    if (document.getElementById('ob-tl-modal-backdrop')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'ob-tl-modal-backdrop';
    backdrop.innerHTML = `
      <div id="ob-tl-modal">
        <div class="ob-tl-modal-header">
          <div style="display:flex; align-items:center;">
            <strong>CNC / Laser Tool &amp; Material Library</strong>
            <div class="ob-tl-tabs">
              <button type="button" class="ob-tl-tab-btn active" data-tab="materials">Materials &amp; Presets</button>
              <button type="button" class="ob-tl-tab-btn" data-tab="bits">Bit Catalog</button>
            </div>
          </div>
          <button type="button" class="ob-tl-btn ob-tl-btn-danger" id="ob-tl-close-modal">&#10005; Close</button>
        </div>
        <div class="ob-tl-modal-body">
          <div class="ob-tl-sidebar">
            <div style="padding: 8px; border-bottom: 1px solid #ddd;">
              <button type="button" class="ob-tl-btn ob-tl-btn-primary" style="width:100%;" id="ob-tl-sidebar-add-btn">+ Add Item</button>
            </div>
            <div id="ob-tl-sidebar-list"></div>
          </div>
          <div class="ob-tl-editor" id="ob-tl-editor-pane"></div>
        </div>
        <div class="ob-tl-modal-footer">
          <div style="display:flex; gap:6px;">
            <button type="button" class="ob-tl-btn ob-tl-btn-secondary" id="ob-tl-export-json">Export JSON</button>
            <button type="button" class="ob-tl-btn ob-tl-btn-secondary" id="ob-tl-import-json">Import JSON</button>
            <input type="file" id="ob-tl-file-input" accept=".json" style="display:none;" />
          </div>
          <button type="button" class="ob-tl-btn ob-tl-btn-success" style="width:auto; padding: 6px 16px;" id="ob-tl-save-all">Save &amp; Apply Changes</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.querySelectorAll('.ob-tl-tab-btn').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        activeModalTab = tabBtn.getAttribute('data-tab');
        renderModalContent();
      });
    });

    document.getElementById('ob-tl-close-modal').onclick = () => {
      backdrop.style.display = 'none';
    };

    document.getElementById('ob-tl-export-json').onclick = () => {
      const payload = {
        bitCatalog: store.bitCatalog,
        materials: store.materials
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'openbuilds-cam-materials-and-bits.json';
      a.click();
    };

    const fileInput = document.getElementById('ob-tl-file-input');
    document.getElementById('ob-tl-import-json').onclick = () => fileInput.click();
    fileInput.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = evt => {
        try {
          const parsed = normalizeLibraryData(JSON.parse(evt.target.result));
          if (parsed) {
            saveStore(parsed);
            selectedMaterialId = store.materials[0]?.id || '';
            selectedBitId = Object.keys(store.bitCatalog)[0] || '';
            renderModalContent();
          } else {
            alert('Invalid JSON format: expected { bitCatalog, materials } or a legacy bit array.');
          }
        } catch (err) {
          alert('Failed to read JSON file: ' + err.message);
        }
      };
      reader.readAsText(file);
    };
  }

  let onModalSaveCallback = null;

  function openModal(onSaveCb) {
    onModalSaveCallback = onSaveCb;
    buildModal();
    renderModalContent();
    document.getElementById('ob-tl-modal-backdrop').style.display = 'flex';
  }

  function escapeAttr(str) {
    return String(str ?? '').replace(/"/g, '&quot;');
  }

  function renderModalContent() {
    const backdrop = document.getElementById('ob-tl-modal-backdrop');
    const listEl = document.getElementById('ob-tl-sidebar-list');
    const editorEl = document.getElementById('ob-tl-editor-pane');
    const addBtn = document.getElementById('ob-tl-sidebar-add-btn');

    backdrop.querySelectorAll('.ob-tl-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === activeModalTab);
    });

    listEl.innerHTML = '';

    if (activeModalTab === 'materials') {
      addBtn.textContent = '+ Add Material';
      if (!store.materials.some(m => m.id === selectedMaterialId)) {
        selectedMaterialId = store.materials[0]?.id || '';
      }

      store.materials.forEach(mat => {
        const item = document.createElement('div');
        item.className = 'ob-tl-list-item' + (mat.id === selectedMaterialId ? ' active' : '');
        const bitCount = (mat.bits || []).length;
        item.innerHTML = `
          <div style="font-weight:600; font-size:12px;">${mat.name}</div>
          <div style="font-size:11px; color:#607d8b;">${bitCount} bit preset${bitCount === 1 ? '' : 's'}</div>
        `;
        item.onclick = () => {
          selectedMaterialId = mat.id;
          renderModalContent();
        };
        listEl.appendChild(item);
      });

      addBtn.onclick = () => {
        const firstBitId = Object.keys(store.bitCatalog)[0] || '';
        const newMat = {
          id: 'mat-' + Date.now(),
          name: 'New Material ' + (store.materials.length + 1),
          bits: firstBitId
            ? [{ bitId: firstBitId, feedrate: 1200, plungerate: 400, cutdepth: 1.5, rpm: 16000, stepover: 40 }]
            : []
        };
        store.materials.push(newMat);
        selectedMaterialId = newMat.id;
        renderModalContent();
      };

      const currentMat = store.materials.find(m => m.id === selectedMaterialId);
      if (!currentMat) {
        editorEl.innerHTML = '<p>Select or add a material from the left panel.</p>';
        return;
      }

      const catalogBits = getCatalogBits();
      const presetRows = (currentMat.bits || [])
        .map((preset, idx) => {
          const bitOptions = catalogBits
            .map(b => `<option value="${escapeAttr(b.id)}" ${b.id === preset.bitId ? 'selected' : ''}>${b.name} (${b.diameter}mm)</option>`)
            .join('');

          return `
            <tr data-row-idx="${idx}">
              <td><select class="preset-bit-id">${bitOptions}</select></td>
              <td><input type="number" step="any" class="preset-feed" value="${preset.feedrate}" /></td>
              <td><input type="number" step="any" class="preset-plunge" value="${preset.plungerate}" /></td>
              <td><input type="number" step="any" class="preset-depth" value="${preset.cutdepth}" /></td>
              <td><input type="number" step="any" class="preset-rpm" value="${preset.rpm}" /></td>
              <td><input type="number" step="any" class="preset-step" value="${preset.stepover}" /></td>
              <td><button type="button" class="ob-tl-btn ob-tl-btn-danger del-preset-btn" data-idx="${idx}">&#10005;</button></td>
            </tr>
          `;
        })
        .join('');

      editorEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h4 style="margin:0;">Material &amp; Bit Cutting Presets</h4>
          <button type="button" class="ob-tl-btn ob-tl-btn-danger" id="ob-tl-delete-mat">Delete Material</button>
        </div>
        <div class="ob-tl-field" style="margin-bottom:14px;">
          <label>Material Name</label>
          <input type="text" id="edit-mat-name" value="${escapeAttr(currentMat.name)}" />
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4 style="margin:0;">Bits Configured for This Material</h4>
          <button type="button" class="ob-tl-btn ob-tl-btn-primary" id="ob-tl-add-preset">+ Add Bit Preset</button>
        </div>
        <table class="ob-tl-mat-table">
          <thead>
            <tr>
              <th>Bit (from Catalog)</th>
              <th>Feed</th>
              <th>Plunge</th>
              <th>Depth</th>
              <th>RPM / Pwr</th>
              <th>Step %</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="ob-tl-preset-tbody">
            ${presetRows || '<tr><td colspan="7" style="text-align:center; color:#607d8b;">No bit presets added for this material yet.</td></tr>'}
          </tbody>
        </table>
      `;

      function syncMaterialEdits() {
        const prevName = currentMat.name;
        const nextName = document.getElementById('edit-mat-name').value.trim() || 'Unnamed Material';
        currentMat.name = nextName;

        if (activeMaterialName === prevName) {
          activeMaterialName = nextName;
          localStorage.setItem(ACTIVE_MAT_KEY, activeMaterialName);
        }

        const updatedPresets = [];
        document.querySelectorAll('#ob-tl-preset-tbody tr[data-row-idx]').forEach(tr => {
          const bitId = tr.querySelector('.preset-bit-id').value;
          if (!bitId) return;
          updatedPresets.push({
            bitId,
            feedrate: parseFloat(tr.querySelector('.preset-feed').value) || 0,
            plungerate: parseFloat(tr.querySelector('.preset-plunge').value) || 0,
            cutdepth: parseFloat(tr.querySelector('.preset-depth').value) || 0,
            rpm: parseFloat(tr.querySelector('.preset-rpm').value) || 0,
            stepover: parseFloat(tr.querySelector('.preset-step').value) || 40
          });
        });
        currentMat.bits = updatedPresets;
      }

      document.getElementById('ob-tl-add-preset').onclick = () => {
        syncMaterialEdits();
        const fallbackBit = catalogBits[0];
        if (!fallbackBit) {
          alert('Add a bit to the Bit Catalog first.');
          return;
        }
        currentMat.bits.push({
          bitId: fallbackBit.id,
          feedrate: 1200,
          plungerate: 400,
          cutdepth: 1.5,
          rpm: 16000,
          stepover: 40
        });
        renderModalContent();
      };

      editorEl.querySelectorAll('.del-preset-btn').forEach(btn => {
        btn.onclick = () => {
          syncMaterialEdits();
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          currentMat.bits.splice(idx, 1);
          renderModalContent();
        };
      });

      document.getElementById('ob-tl-delete-mat').onclick = () => {
        const deletedName = currentMat.name;
        store.materials = store.materials.filter(m => m.id !== currentMat.id);
        if (activeMaterialName === deletedName) {
          activeMaterialName = '';
          localStorage.setItem(ACTIVE_MAT_KEY, '');
        }
        selectedMaterialId = store.materials[0]?.id || '';
        renderModalContent();
      };

      document.getElementById('ob-tl-save-all').onclick = () => {
        syncMaterialEdits();
        saveStore(store);
        backdrop.style.display = 'none';
        if (typeof onModalSaveCallback === 'function') onModalSaveCallback();
      };
    } else {
      // Bit Catalog tab
      addBtn.textContent = '+ Add Bit to Catalog';
      const bits = getCatalogBits();
      if (!store.bitCatalog[selectedBitId]) {
        selectedBitId = bits[0]?.id || '';
      }

      bits.forEach(bit => {
        const item = document.createElement('div');
        item.className = 'ob-tl-list-item' + (bit.id === selectedBitId ? ' active' : '');
        item.innerHTML = `
          <div style="font-weight:600; font-size:12px;">${bit.name}</div>
          <div style="font-size:11px; color:#607d8b;">${bit.type} &bull; &Oslash; ${bit.diameter}mm</div>
        `;
        item.onclick = () => {
          selectedBitId = bit.id;
          renderModalContent();
        };
        listEl.appendChild(item);
      });

      addBtn.onclick = () => {
        const newId = 'bit-' + Date.now();
        store.bitCatalog[newId] = {
          id: newId,
          name: 'New Custom Bit',
          type: 'Flat Endmill',
          diameter: 3.175,
          flutes: 2
        };
        selectedBitId = newId;
        renderModalContent();
      };

      const currentBit = store.bitCatalog[selectedBitId];
      if (!currentBit) {
        editorEl.innerHTML = '<p>Select or add a bit from the left panel.</p>';
        return;
      }

      const bitTypes = ['Flat Endmill', 'Ball Nose', 'V-Bit', 'Compression / Downcut', 'Drill', 'Laser / Plasma', 'Drag Knife'];
      const typeOptions = bitTypes
        .map(t => `<option value="${t}" ${currentBit.type === t ? 'selected' : ''}>${t}</option>`)
        .join('');

      editorEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h4 style="margin:0;">Shared Bit Definition</h4>
          <button type="button" class="ob-tl-btn ob-tl-btn-danger" id="ob-tl-delete-bit">Delete Bit</button>
        </div>
        <div class="ob-tl-grid-2">
          <div class="ob-tl-field">
            <label>Bit ID</label>
            <input type="text" id="edit-bit-id" value="${escapeAttr(currentBit.id)}" />
          </div>
          <div class="ob-tl-field">
            <label>Bit Name / Label</label>
            <input type="text" id="edit-bit-name" value="${escapeAttr(currentBit.name)}" />
          </div>
          <div class="ob-tl-field">
            <label>Bit Type</label>
            <select id="edit-bit-type">${typeOptions}</select>
          </div>
          <div class="ob-tl-field">
            <label>Tip / Cutting Diameter (mm)</label>
            <input type="number" step="any" id="edit-bit-dia" value="${currentBit.diameter}" />
          </div>
          <div class="ob-tl-field">
            <label>Flutes</label>
            <input type="number" id="edit-bit-flutes" value="${currentBit.flutes}" />
          </div>
        </div>
      `;

      function syncBitEdits() {
        const oldId = currentBit.id;
        const nextId = (document.getElementById('edit-bit-id').value.trim() || oldId).replace(/\s+/g, '-');
        const updatedBit = {
          id: nextId,
          name: document.getElementById('edit-bit-name').value.trim() || 'Unnamed Bit',
          type: document.getElementById('edit-bit-type').value,
          diameter: parseFloat(document.getElementById('edit-bit-dia').value) || 3.175,
          flutes: parseInt(document.getElementById('edit-bit-flutes').value, 10) || 1
        };

        delete store.bitCatalog[oldId];
        store.bitCatalog[nextId] = updatedBit;
        selectedBitId = nextId;

        if (nextId !== oldId) {
          store.materials.forEach(mat => {
            (mat.bits || []).forEach(p => {
              if (p.bitId === oldId) p.bitId = nextId;
            });
          });
        }
      }

      document.getElementById('ob-tl-delete-bit').onclick = () => {
        const idToDelete = currentBit.id;
        delete store.bitCatalog[idToDelete];
        store.materials.forEach(mat => {
          mat.bits = (mat.bits || []).filter(p => p.bitId !== idToDelete);
        });
        selectedBitId = Object.keys(store.bitCatalog)[0] || '';
        renderModalContent();
      };

      document.getElementById('ob-tl-save-all').onclick = () => {
        syncBitEdits();
        saveStore(store);
        backdrop.style.display = 'none';
        if (typeof onModalSaveCallback === 'function') onModalSaveCallback();
      };
    }
  }

  function scanAndInject() {
    initMaterialSection();

    const safeRoots = [
      document.getElementById('toolpathsettings'),
      document.getElementById('toolpath-settings'),
      ...Array.from(document.querySelectorAll('.dialog-content, .window-content'))
    ].filter(el => el && isVisible(el) && !el.closest('#ob-tl-modal'));

    for (const root of safeRoots) {
      if (root.querySelector('.ob-tl-bar')) continue;
      const hasParamInput = root.querySelector('input[id*="feed" i], input[id*="dia" i], input[id*="depth" i], input[id*="plunge" i]');
      if (hasParamInput) {
        createQuickBar(root);
        return;
      }
    }
  }

  // function createFloatingLauncher() {
  //   if (document.getElementById('ob-tl-floating-launcher')) return;
  //   const btn = document.createElement('button');
  //   btn.id = 'ob-tl-floating-launcher';
  //   btn.type = 'button';
  //   btn.textContent = 'Tool Library';
  //   btn.title = 'Open CNC / Laser Tool Library';
  //   btn.onclick = () => {
  //     openModal(() => {
  //       refreshMaterialSectionUI();
  //       refreshAllQuickBars();
  //     });
  //   };
  //   document.body.appendChild(btn);
  // }

  function initObserver() {
    injectStyles();
    // createFloatingLauncher();
    scanAndInject();

    let debounceTimer = null;
    const observer = new MutationObserver(mutations => {
      const isInternal = mutations.every(m =>
        m.target && (
          m.target.closest?.('#ob-tl-modal-backdrop') ||
          m.target.closest?.('.ob-tl-bar') ||
          m.target.id === 'ob-tl-floating-launcher'
        )
      );
      if (isInternal) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(scanAndInject, 150);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('click', (e) => {
      if (e.target.closest('#newProject, [data-action="newProject"]')) {
        resetMaterialFilter();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver);
  } else {
    initObserver();
  }
})();
