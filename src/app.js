/*!
 * Parzellen-Profi – Eingabe, Ablauf und Verbindung der Module
 * Copyright (c) 2026 Parzellen-Profi Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
(function (root) {
  'use strict';

  var Core = root.SM.Core;
  var Storage = root.SM.Storage;
  var I18n = root.SM.I18n;
  var Render = root.SM.Render;

  var LANG_KEY = 'pp.lang.v1';
  var VERSION = '';
  var store = null;
  var state = null;
  var screen = 'start';
  var modalMode = null;
  var announceTimer = null;
  var tickTimer = null;
  var ui = {
    selected: null,
    view: 0,
    setupView: 0,
    buildCrop: '',
    buildMethod: '',
    buildStructure: '',
    bedMaterial: '',
    lastReport: null,
    setup: { lodgeKind: 'medium', rotated: false, x: 4, y: 2, supply: 'tap', quiet: true }
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function t(key, params) {
    return I18n.t(key, params);
  }

  function getBackend() {
    try {
      return root.localStorage;
    } catch (err) {
      return null;
    }
  }

  function readStoredLanguage() {
    try {
      var value = root.localStorage.getItem(LANG_KEY);
      return I18n.isSupported(value) ? value : '';
    } catch (err) {
      return '';
    }
  }

  function writeStoredLanguage(code) {
    try {
      root.localStorage.setItem(LANG_KEY, code);
    } catch (err) {
      // Language choice is only a convenience; the game still works.
    }
  }

  function detectLanguage() {
    var candidates = [];
    try {
      if (root.navigator && Array.isArray(root.navigator.languages)) {
        candidates = candidates.concat(root.navigator.languages);
      }
      if (root.navigator && root.navigator.language) {
        candidates.push(root.navigator.language);
      }
    } catch (err) {
      candidates = [];
    }
    for (var i = 0; i < candidates.length; i += 1) {
      var resolved = I18n.resolveLanguage(candidates[i]);
      if (I18n.isSupported(resolved)) {
        return resolved;
      }
    }
    return 'en';
  }

  function readVersion() {
    var meta = document.querySelector('meta[name="app-version"]');
    VERSION = meta && meta.content ? meta.content : '';
  }

  function announce(text) {
    var region = byId('live-region');
    if (!region) {
      return;
    }
    if (announceTimer) {
      root.clearTimeout(announceTimer);
    }
    region.textContent = '';
    announceTimer = root.setTimeout(function () {
      region.textContent = text;
      announceTimer = null;
    }, 40);
  }

  function setStatus(text) {
    var node = byId('status-message');
    if (node) {
      node.textContent = text;
    }
  }

  /* ---------- Day round clock (24 ticks, one day, seven days per week) ---------- */

  function clearTick() {
    if (tickTimer) {
      root.clearTimeout(tickTimer);
      tickTimer = null;
    }
  }

  function tickDelay(speed) {
    var allowed = Core.CLOCK_SPEEDS.indexOf(speed) >= 0 ? speed : Core.DEFAULT_SPEED;
    return Math.round(1000 / allowed);
  }

  function scheduleTick() {
    clearTick();
    if (!state || state.finished || !state.clock || !state.clock.running || state.clock.hour >= Core.DAY_HOURS) {
      return;
    }
    tickTimer = root.setTimeout(onClockTick, tickDelay(state.clock.speed));
  }

  function onClockTick() {
    tickTimer = null;
    if (!state || !state.clock || !state.clock.running || screen !== 'game') {
      return;
    }
    var res = Core.tickClock(state);
    if (!res.ok) {
      return;
    }
    if (res.ended) {
      var msg = t('sun.dayEnded', {
        day: I18n.formatNumber(state.clock.day),
        days: I18n.formatNumber(Core.DAYS_PER_WEEK)
      });
      resetBuild();
      refreshGame();
      commit(msg);
      return;
    }
    Render.refreshGameGrid(byId('garden-grid'), state, ui);
    Render.renderSunPanel(state);
    var side = document.querySelector('.side-panel');
    var active = document.activeElement;
    if (!side || !active || !side.contains(active)) {
      Render.renderSidePanel(state, ui);
    }
    if (state.clock.hour % 6 === 0) {
      autosave();
    }
    scheduleTick();
  }

  function saveClockState() {
    if (state && screen === 'game') {
      autosave();
    }
  }

  function handleSpeedChoice(value) {
    if (!state || !state.clock || state.finished) {
      return;
    }
    var res;
    var msg;
    if (value === 'pause') {
      res = Core.pauseClock(state);
      msg = t('sun.pausedHint', { time: formatClock(state.clock.hour) });
    } else {
      res = Core.setClockSpeed(state, Number(value));
      if (res.ok) {
        msg = t('sun.runningHint', {
          speed: I18n.formatNumber(state.clock.speed),
          seconds: I18n.formatNumber(Core.DAY_HOURS / state.clock.speed)
        });
      }
    }
    if (!res || !res.ok) {
      var errorText = t('error.' + (res ? res.error : 'unknown'));
      setStatus(errorText);
      announce(errorText);
      return;
    }
    Render.renderSunPanel(state);
    Render.renderSidePanel(state, ui);
    commit(msg);
    scheduleTick();
  }

  function handleNextRound() {
    if (!state || state.finished) {
      return;
    }
    var res = Core.startNextRound(state);
    if (!res.ok) {
      var errorText = t('error.' + res.error);
      setStatus(errorText);
      announce(errorText);
      return;
    }
    resetBuild();
    refreshGame();
    if (res.weekResolved && res.report) {
      ui.lastReport = res.report;
      Render.renderReport(byId('week-report'), ui.lastReport);
    }
    var msg = t('sun.roundStarted', {
      day: I18n.formatNumber(state.clock.day),
      days: I18n.formatNumber(Core.DAYS_PER_WEEK)
    });
    if (res.weekResolved && res.report) {
      msg += ' ' + Render.reportItems(res.report).join(' ');
    }
    commit(msg);
    if (res.finished) {
      openResultModal();
      return;
    }
    scheduleTick();
  }

  function formatClock(hour) {
    return (hour < 10 ? '0' + hour : String(hour)) + ':00';
  }

  function autosave() {
    if (!state || !store) {
      return { ok: false, error: 'storage' };
    }
    return store.saveCurrent(state);
  }

  function commit(message) {
    var msg = message;
    var saved = autosave();
    if (!saved.ok) {
      msg += ' ' + t('saves.storageError');
    }
    setStatus(msg);
    announce(msg);
  }

  function focusHeading(id) {
    var heading = byId(id);
    if (!heading) {
      return;
    }
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
    }
    try {
      heading.focus({ preventScroll: false });
    } catch (err) {
      heading.focus();
    }
  }

  function focusCellIn(container, idx) {
    var btn = container.querySelector('.cell[data-idx="' + idx + '"]');
    if (btn) {
      try {
        btn.focus({ preventScroll: false });
      } catch (err) {
        btn.focus();
      }
    }
  }

  function resetBuild() {
    ui.buildCrop = '';
    ui.buildMethod = '';
    ui.buildStructure = '';
    ui.bedMaterial = '';
  }

  function populateLangSelects() {
    var selects = [byId('lang-select-top'), byId('lang-select-start')];
    for (var i = 0; i < selects.length; i += 1) {
      var select = selects[i];
      if (!select) {
        continue;
      }
      for (var l = 0; l < I18n.LANGUAGES.length; l += 1) {
        var lang = I18n.LANGUAGES[l];
        var opt = document.createElement('option');
        opt.value = lang.code;
        opt.textContent = lang.name;
        select.appendChild(opt);
      }
    }
  }

  function syncLangSelects(code) {
    var selects = [byId('lang-select-top'), byId('lang-select-start')];
    for (var i = 0; i < selects.length; i += 1) {
      if (selects[i]) {
        selects[i].value = code;
      }
    }
  }

  function applyI18n() {
    document.title = t('app.title');
    var textNodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < textNodes.length; i += 1) {
      textNodes[i].textContent = t(textNodes[i].dataset.i18n);
    }
    var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
    for (var a = 0; a < ariaNodes.length; a += 1) {
      ariaNodes[a].setAttribute('aria-label', t(ariaNodes[a].dataset.i18nAria));
    }
    var versionText = t('app.version', { version: VERSION });
    var v1 = byId('version-start');
    if (v1) {
      v1.textContent = versionText;
    }
    var v2 = byId('footer-version');
    if (v2) {
      v2.textContent = versionText;
    }
    var tapHint = byId('setup-tap-hint');
    if (tapHint) {
      tapHint.textContent = t('setup.supplyTapHint', {
        fee: I18n.formatMoney(Core.TAP_FEE),
        price: I18n.formatPrice(Core.TAP_PRICE)
      });
    }
    var rainHint = byId('setup-rain-hint');
    if (rainHint) {
      rainHint.textContent = t('setup.supplyRainHint');
    }
  }

  function showScreen(name, focus) {
    screen = name;
    var names = ['start', 'setup', 'game'];
    for (var i = 0; i < names.length; i += 1) {
      var node = byId('screen-' + names[i]);
      if (node) {
        node.hidden = names[i] !== name;
      }
    }
    var savesBtn = byId('btn-saves-top');
    if (savesBtn) {
      savesBtn.hidden = name !== 'game';
    }
    if (focus) {
      focusHeading(name + '-title');
    }
  }

  function refreshContinueButton() {
    var btn = byId('btn-continue');
    if (!btn || !store) {
      return;
    }
    btn.hidden = !store.loadCurrent();
  }

  function switchLanguage(code) {
    var wanted = I18n.isSupported(code) ? code : 'en';
    writeStoredLanguage(wanted);
    I18n.setLanguage(wanted).then(function (actual) {
      syncLangSelects(actual);
      applyI18n();
      if (screen === 'game' && state) {
        refreshGame();
      } else if (screen === 'setup') {
        renderSetup();
      } else {
        refreshContinueButton();
      }
      setStatus('');
      announce(t('a11y.langChanged', { language: I18n.languageName(actual) }));
    });
  }

  /* ---------- Start and setup ---------- */

  function resetSetupForm() {
    ui.setup = { lodgeKind: 'medium', rotated: false, x: 4, y: 2, supply: 'tap', quiet: true };
    ui.setupView = 0;
    var form = byId('setup-form');
    if (form) {
      var tap = form.querySelector('input[name="supply"][value="tap"]');
      if (tap) {
        tap.checked = true;
      }
      var lodge = byId('setup-lodge-kind');
      if (lodge) {
        lodge.value = 'medium';
      }
      var quiet = byId('setup-quiet');
      if (quiet) {
        quiet.checked = true;
      }
    }
    var err = byId('setup-error');
    if (err) {
      err.hidden = true;
      err.textContent = '';
    }
  }

  function startNewSetup() {
    resetSetupForm();
    showScreen('setup', true);
    renderSetup();
  }

  function previewStateForSetup(setup) {
    if (Core.canPlaceLodge(setup.lodgeKind, setup.x, setup.y, setup.rotated)) {
      return {
        valid: true,
        state: Core.createGame({
          seed: 1,
          supply: setup.supply,
          lodgeKind: setup.lodgeKind,
          lodgeX: setup.x,
          lodgeY: setup.y,
          rotated: setup.rotated,
          respectQuietHours: setup.quiet
        })
      };
    }
    var grid = [];
    for (var i = 0; i < Core.CELL_COUNT; i += 1) {
      grid.push({ kind: 'grass' });
    }
    return {
      valid: false,
      state: { grid: grid, lodge: { kind: setup.lodgeKind, x: 0, y: 0, w: 0, h: 0, area: 0 } }
    };
  }

  function renderSetup() {
    var setup = ui.setup;
    var form = byId('setup-form');
    if (!form) {
      return;
    }
    var tap = form.querySelector('input[name="supply"][value="tap"]');
    var rain = form.querySelector('input[name="supply"][value="rain"]');
    if (tap) {
      tap.checked = setup.supply === 'tap';
    }
    if (rain) {
      rain.checked = setup.supply === 'rain';
    }
    var lodgeSelect = byId('setup-lodge-kind');
    if (lodgeSelect) {
      lodgeSelect.value = setup.lodgeKind;
    }
    var quiet = byId('setup-quiet');
    if (quiet) {
      quiet.checked = setup.quiet;
    }
    var dims = Core.lodgeDims(setup.lodgeKind, setup.rotated);
    var area = Core.LODGES[setup.lodgeKind].area;
    var orientation = byId('setup-orientation');
    if (orientation) {
      orientation.textContent = t('setup.orientation', {
        width: I18n.formatNumber(dims.w),
        height: I18n.formatNumber(dims.h),
        area: I18n.formatNumber(area)
      });
    }
    var preview = previewStateForSetup(setup);
    var anchorIdx = Core.idxOf(setup.x, setup.y);
    Render.refreshSetupGrid(byId('setup-grid'), { state: preview.state, anchorIdx: anchorIdx, valid: preview.valid }, ui.setupView);
    Render.setViewButtons(byId('setup-view-toggle').querySelectorAll('button[data-view]'), ui.setupView);
    var status = byId('setup-place-status');
    if (status) {
      status.textContent = preview.valid
        ? t('setup.validPlace', { area: I18n.formatNumber(area) })
        : t('setup.invalidPlace');
    }
  }

  function showSetupError(text) {
    var err = byId('setup-error');
    if (err) {
      err.textContent = text;
      err.hidden = false;
    }
  }

  function hideSetupError() {
    var err = byId('setup-error');
    if (err) {
      err.hidden = true;
      err.textContent = '';
    }
  }

  function switchSetupView(view) {
    ui.setupView = view;
    var col = Core.colOf(Core.idxOf(ui.setup.x, ui.setup.y));
    var inView = col >= view * 6 && col < view * 6 + 6;
    if (!inView) {
      var dims = Core.lodgeDims(ui.setup.lodgeKind, ui.setup.rotated);
      ui.setup.x = Math.max(0, Math.min(view * 6, Core.COLS - dims.w));
      ui.setup.y = 0;
    }
    hideSetupError();
    renderSetup();
  }

  function onSetupSubmit(event) {
    event.preventDefault();
    var setup = ui.setup;
    if (!Core.canPlaceLodge(setup.lodgeKind, setup.x, setup.y, setup.rotated)) {
      showSetupError(t('setup.invalidPlace'));
      return;
    }
    hideSetupError();
    var seed = (Date.now() ^ Math.floor(Math.random() * 2147483647)) % 2147483647;
    var next = Core.createGame({
      seed: seed,
      supply: setup.supply,
      lodgeKind: setup.lodgeKind,
      lodgeX: setup.x,
      lodgeY: setup.y,
      rotated: setup.rotated,
      respectQuietHours: setup.quiet
    });
    startGameState(next, t('status.newGame', { week: Core.START_WEEK }), true);
  }

  /* ---------- Game rendering and input ---------- */

  function refreshGame() {
    if (!state) {
      return;
    }
    Render.refreshGameGrid(byId('garden-grid'), state, ui);
    Render.setViewButtons(byId('view-toggle').querySelectorAll('button[data-view]'), ui.view);
    Render.renderHud(state);
    Render.renderSidePanel(state, ui);
    var summary = byId('garden-summary');
    if (summary) {
      summary.textContent = Render.gardenSummary(state);
    }
    Render.renderReport(byId('week-report'), ui.lastReport);
    Render.renderSunPanel(state);
    var nextBtn = byId('btn-next-round');
    var resultBtn = byId('btn-result');
    var quietBtn = byId('btn-quiet');
    if (nextBtn) {
      nextBtn.hidden = state.finished;
    }
    if (resultBtn) {
      resultBtn.hidden = !state.finished;
    }
    if (quietBtn) {
      quietBtn.disabled = state.finished || (state.clock && state.clock.hour >= Core.DAY_HOURS);
      quietBtn.setAttribute('aria-pressed', state.respectQuietHours ? 'true' : 'false');
    }
    var quietState = byId('quiet-state');
    if (quietState) {
      quietState.textContent = t(state.respectQuietHours ? 'turn.quietOn' : 'turn.quietOff');
    }
  }

  function startGameState(raw, message, autoStart) {
    clearTick();
    var normalized = Core.normalizeState(raw);
    if (!normalized) {
      var err = t('error.loadFailed');
      setStatus(err);
      announce(err);
      return false;
    }
    state = normalized;
    state.clock.running = Boolean(autoStart) && !state.finished && state.clock.hour < Core.DAY_HOURS;
    ui.selected = null;
    ui.view = 0;
    ui.lastReport = null;
    resetBuild();
    showScreen('game', false);
    Render.buildGardenGrid(byId('garden-grid'));
    refreshGame();
    commit(message);
    focusHeading('game-title');
    if (state.finished && state.result) {
      openResultModal();
    } else {
      scheduleTick();
    }
    return true;
  }

  function selectCell(idx) {
    if (!state) {
      return;
    }
    if (ui.selected !== idx) {
      resetBuild();
    }
    ui.selected = idx;
    Render.refreshGameGrid(byId('garden-grid'), state, ui);
    Render.renderSidePanel(state, ui);
  }

  function switchGameView(view) {
    if (!state) {
      return;
    }
    ui.view = view;
    var selectedView = ui.selected === null ? null : Math.floor(Core.colOf(ui.selected) / 6);
    if (selectedView !== view) {
      ui.selected = Core.idxOf(view * 6, 0);
      resetBuild();
    }
    Render.refreshGameGrid(byId('garden-grid'), state, ui);
    Render.setViewButtons(byId('view-toggle').querySelectorAll('button[data-view]'), ui.view);
    Render.renderSidePanel(state, ui);
  }

  function moveGridFocus(event, container, mode) {
    var btn = event.target.closest ? event.target.closest('.cell') : null;
    if (!btn) {
      return;
    }
    var idx = Number(btn.dataset.idx);
    var col = Core.colOf(idx);
    var row = Core.rowOf(idx);
    var rtl = false;
    try {
      rtl = root.getComputedStyle(container).direction === 'rtl';
    } catch (err) {
      rtl = false;
    }
    var nextCol = col;
    var nextRow = row;
    if (event.key === 'ArrowRight') {
      nextCol += rtl ? -1 : 1;
    } else if (event.key === 'ArrowLeft') {
      nextCol += rtl ? 1 : -1;
    } else if (event.key === 'ArrowUp') {
      nextRow -= 1;
    } else if (event.key === 'ArrowDown') {
      nextRow += 1;
    } else if (event.key === 'Home') {
      nextCol = 0;
    } else if (event.key === 'End') {
      nextCol = Core.COLS - 1;
    } else {
      return;
    }
    if (!Core.inBounds(nextCol, nextRow)) {
      return;
    }
    event.preventDefault();
    var target = Core.idxOf(nextCol, nextRow);
    var view = Math.floor(nextCol / 6);
    if (mode === 'setup') {
      ui.setupView = view;
      ui.setup.x = nextCol;
      ui.setup.y = nextRow;
      hideSetupError();
      renderSetup();
      focusCellIn(byId('setup-grid'), target);
    } else if (state) {
      ui.view = view;
      if (ui.selected !== target) {
        resetBuild();
      }
      ui.selected = target;
      Render.refreshGameGrid(byId('garden-grid'), state, ui);
      Render.setViewButtons(byId('view-toggle').querySelectorAll('button[data-view]'), ui.view);
      Render.renderSidePanel(state, ui);
      focusCellIn(byId('garden-grid'), target);
    }
  }

  function successMessage(res, idx) {
    var cell = Core.cellName(idx);
    var msg;
    if (res.kind === 'bed') {
      msg = t('status.builtBed', { bed: t(res.raised ? 'bed.raised' : 'bed.flat'), cell: cell });
    } else if (res.kind === 'structure') {
      msg = t('status.builtStructure', { structure: t('structure.' + res.structure), cell: cell });
    } else if (res.kind === 'planted') {
      var key = res.ownSeed
        ? (res.warning === 'rotation' ? 'status.plantedSeedRotation' : 'status.plantedSeed')
        : (res.warning === 'rotation' ? 'status.plantedRotation' : 'status.planted');
      msg = t(key, { crop: t('crop.' + res.crop), cell: cell, method: t('method.' + res.method) });
    } else if (res.kind === 'greenManure') {
      msg = t('status.greenManure', { cell: cell });
    } else if (res.kind === 'harvest') {
      msg = t('status.harvested', { crop: t('crop.' + res.crop), cell: cell, units: I18n.formatNumber(res.units), points: I18n.formatNumber(res.points) });
      if (res.seeds > 0) {
        msg += ' ' + t('status.seedsSaved', { seeds: I18n.formatNumber(res.seeds) });
      }
    } else if (res.kind === 'treeHarvest') {
      msg = t('status.treeHarvested', { structure: t('structure.' + res.structure), cell: cell, units: I18n.formatNumber(res.units), points: I18n.formatNumber(res.points) });
    } else if (res.kind === 'dugIn') {
      msg = t('status.dugIn', { cell: cell, fertility: I18n.formatNumber(res.fertility) });
    } else if (res.kind === 'compost') {
      msg = t('status.compostApplied', { cell: cell, fertility: I18n.formatNumber(res.fertility) });
    } else if (res.kind === 'trimmed') {
      msg = t('status.trimmed', { cell: cell });
    } else if (res.kind === 'removed') {
      msg = t('status.removed', { cell: cell });
    } else if (res.kind === 'cover') {
      msg = t(res.cover === 'meadow' ? 'status.meadowSown' : 'status.lawnSown', { cell: cell });
    } else if (res.kind === 'mown') {
      msg = t(res.compostAdded > 0 ? 'status.mown' : 'status.mownPlain', { cell: cell });
    } else if (res.kind === 'coverCleared') {
      msg = t('status.coverCleared', { cell: cell });
    } else if (res.kind === 'mulched') {
      msg = t('status.mulched', { cell: cell });
    } else if (res.kind === 'pruned') {
      msg = t('status.pruned', { cell: cell, wood: I18n.formatNumber(res.wood) });
    } else if (res.kind === 'chipped') {
      msg = t('status.chipped', { wood: I18n.formatNumber(res.wood), chips: I18n.formatNumber(res.chips) });
    } else if (res.kind === 'leavesComposted') {
      msg = t('status.leavesComposted', { compost: I18n.formatNumber(res.compost) });
    } else {
      msg = t('error.unknown');
    }
    if (res.violation) {
      msg += ' ' + t('status.noiseWarning');
    }
    return msg;
  }

  function handleAction(action) {
    if (!state || state.finished || ui.selected === null) {
      return;
    }
    if (state.clock && state.clock.hour >= Core.DAY_HOURS) {
      var closedText = t('error.roundClosed');
      setStatus(closedText);
      announce(closedText);
      return;
    }
    var idx = ui.selected;
    var res = null;
    if (action === 'build-flat') {
      res = Core.buildBed(state, idx, false, ui.bedMaterial || null);
    } else if (action === 'build-raised') {
      res = Core.buildBed(state, idx, true, ui.bedMaterial || null);
    } else if (action === 'sow-meadow') {
      res = Core.sowCover(state, idx, 'meadow');
    } else if (action === 'sow-lawn') {
      res = Core.sowCover(state, idx, 'lawn');
    } else if (action === 'mow') {
      res = Core.mowLawn(state, idx);
    } else if (action === 'clear-cover') {
      res = Core.clearCover(state, idx);
    } else if (action === 'mulch') {
      res = Core.mulchBed(state, idx);
    } else if (action === 'prune') {
      res = Core.pruneTree(state, idx);
    } else if (action === 'build-structure') {
      res = Core.buildStructure(state, idx, ui.buildStructure);
    } else if (action === 'plant') {
      res = Core.plantCrop(state, idx, ui.buildCrop, ui.buildMethod);
    } else if (action === 'sow-green') {
      res = Core.sowGreenManure(state, idx);
    } else if (action === 'harvest') {
      res = Core.harvest(state, idx);
    } else if (action === 'dig-in') {
      res = Core.harvest(state, idx);
    } else if (action === 'harvest-tree') {
      res = Core.harvest(state, idx);
    } else if (action === 'compost') {
      res = Core.applyCompost(state, idx);
    } else if (action === 'trim') {
      res = Core.trimHedge(state, idx);
    } else if (action === 'remove') {
      res = Core.clearCell(state, idx);
    }
    if (!res) {
      return;
    }
    if (!res.ok) {
      var errorText = t('error.' + res.error, { max: store ? store.maxSaves : Storage.MAX_SAVES });
      setStatus(errorText);
      announce(errorText);
      return;
    }
    var msg = successMessage(res, idx);
    resetBuild();
    refreshGame();
    commit(msg);
    if (action === 'build-flat' || action === 'build-raised') {
      var cropSelect = byId('crop-select');
      if (cropSelect) {
        cropSelect.focus();
      } else {
        focusCellIn(byId('garden-grid'), idx);
      }
    } else {
      focusCellIn(byId('garden-grid'), idx);
    }
  }

  function focusCycle() {
    var actions = byId('cycle-actions');
    if (!actions) {
      return;
    }
    var first = actions.querySelector('button');
    if (first && !first.disabled) {
      first.focus();
    }
  }

  function handleCycleAction(action) {
    if (!state || state.finished) {
      return;
    }
    if (state.clock && state.clock.hour >= Core.DAY_HOURS) {
      var closedText = t('error.roundClosed');
      setStatus(closedText);
      announce(closedText);
      return;
    }
    var res = null;
    if (action === 'chip-wood') {
      res = Core.chipWood(state);
    } else if (action === 'compost-leaves') {
      res = Core.compostLeaves(state);
    }
    if (!res) {
      return;
    }
    if (!res.ok) {
      var errorText = t('error.' + res.error);
      setStatus(errorText);
      announce(errorText);
      return;
    }
    var msg = successMessage(res, ui.selected === null ? 0 : ui.selected);
    refreshGame();
    commit(msg);
    focusCycle();
  }

  function handleQuietToggle() {
    if (!state || state.finished) {
      return;
    }
    if (state.clock && state.clock.hour >= Core.DAY_HOURS) {
      var closedText = t('error.roundClosed');
      setStatus(closedText);
      announce(closedText);
      return;
    }
    Core.setQuietMode(state, !state.respectQuietHours);
    var msg = t(state.respectQuietHours ? 'status.quietOn' : 'status.quietOff');
    refreshGame();
    commit(msg);
  }

  /* ---------- Modal, manual, saves ---------- */

  function openModal(title, closeLabel, mode) {
    var modal = byId('modal');
    modalMode = mode;
    byId('modal-title').textContent = title;
    var closeBtn = byId('modal-close');
    closeBtn.textContent = closeLabel;
    closeBtn.setAttribute('aria-label', closeLabel);
    Render.clear(byId('modal-body'));
    if (!modal.open) {
      modal.showModal();
    }
  }

  function closeModal() {
    var modal = byId('modal');
    modalMode = null;
    if (modal && modal.open) {
      modal.close();
    }
  }

  function openResultModal() {
    if (!state || !state.result) {
      return;
    }
    openModal(t('result.title'), t('result.close'), 'result');
    byId('modal-body').appendChild(Render.renderResultBody(state.result));
  }

  function loadManualText(code) {
    return root.fetch('docs/manual.' + code + '.md', { cache: 'no-cache' }).then(function (response) {
      if (!response.ok) {
        throw new Error('manual');
      }
      return response.text();
    });
  }

  function renderManual(container, text) {
    var lines = String(text).replace(/\r\n/g, '\n').split('\n');
    var list = null;
    var listType = '';
    var skippedTitle = false;
    function closeList() {
      list = null;
      listType = '';
    }
    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i].trim();
      if (!line || (line.indexOf('<!--') === 0 && line.lastIndexOf('-->') === line.length - 3)) {
        closeList();
        continue;
      }
      if (line.indexOf('# ') === 0) {
        closeList();
        if (!skippedTitle) {
          skippedTitle = true;
        } else {
          container.appendChild(Render.el('h3', 'manual-h1', line.slice(2)));
        }
      } else if (line.indexOf('## ') === 0) {
        closeList();
        container.appendChild(Render.el('h3', 'manual-h2', line.slice(3)));
      } else if (line.indexOf('### ') === 0) {
        closeList();
        container.appendChild(Render.el('h4', 'manual-h3', line.slice(4)));
      } else if (/^[-*]\s+/.test(line)) {
        if (!list || listType !== 'ul') {
          closeList();
          list = Render.el('ul', 'manual-list');
          listType = 'ul';
          container.appendChild(list);
        }
        list.appendChild(Render.el('li', null, line.replace(/^[-*]\s+/, '')));
      } else if (/^\d+\.\s+/.test(line)) {
        if (!list || listType !== 'ol') {
          closeList();
          list = Render.el('ol', 'manual-list');
          listType = 'ol';
          container.appendChild(list);
        }
        list.appendChild(Render.el('li', null, line.replace(/^\d+\.\s+/, '')));
      } else {
        closeList();
        container.appendChild(Render.el('p', null, line));
      }
    }
  }

  function openManual() {
    openModal(t('manual.title'), t('manual.close'), 'manual');
    var body = byId('modal-body');
    body.appendChild(Render.el('p', 'hint', t('manual.loading')));
    var lang = I18n.getLanguage();
    loadManualText(lang).catch(function () {
      if (lang !== 'en') {
        return loadManualText('en');
      }
      throw new Error('manual');
    }).then(function (text) {
      if (modalMode !== 'manual') {
        return;
      }
      Render.clear(body);
      renderManual(body, text);
    }).catch(function () {
      if (modalMode !== 'manual') {
        return;
      }
      Render.clear(body);
      body.appendChild(Render.el('p', 'form-error', t('manual.error')));
    });
  }

  function openSavesModal() {
    openModal(t('saves.title'), t('saves.close'), 'saves');
    var body = byId('modal-body');
    body.appendChild(Render.el('p', 'lead', t('saves.intro', { max: store.maxSaves })));
    var form = Render.el('div', 'save-form');
    var label = Render.el('label', 'field-label', t('saves.nameLabel'));
    label.htmlFor = 'save-name-input';
    form.appendChild(label);
    var input = Render.el('input', 'input');
    input.id = 'save-name-input';
    input.type = 'text';
    input.maxLength = store.maxNameLength;
    input.autocomplete = 'off';
    input.placeholder = t('saves.namePlaceholder');
    form.appendChild(input);
    form.appendChild(Render.el('p', 'hint', t('saves.nameHint', { max: store.maxSaves })));
    var saveBtn = Render.el('button', 'btn btn-primary', t('saves.saveNew'));
    saveBtn.type = 'button';
    saveBtn.id = 'btn-save-game';
    form.appendChild(saveBtn);
    body.appendChild(form);
    var listWrap = Render.el('div', 'saves-list-wrap');
    listWrap.id = 'saves-list';
    body.appendChild(listWrap);
    renderSavesList();
    var actions = Render.el('div', 'modal-actions');
    var exportBtn = Render.el('button', 'btn btn-secondary', t('saves.export'));
    exportBtn.type = 'button';
    exportBtn.id = 'btn-export-game';
    exportBtn.disabled = !state;
    actions.appendChild(exportBtn);
    var importBtn = Render.el('button', 'btn btn-secondary', t('saves.import'));
    importBtn.type = 'button';
    importBtn.id = 'btn-import-game';
    actions.appendChild(importBtn);
    body.appendChild(actions);
    var status = Render.el('p', 'modal-status', '');
    status.id = 'saves-status';
    status.setAttribute('role', 'status');
    body.appendChild(status);
  }

  function setSavesStatus(text) {
    var node = byId('saves-status');
    if (node) {
      node.textContent = text;
    }
  }

  function renderSavesList() {
    var wrap = byId('saves-list');
    if (!wrap) {
      return;
    }
    Render.clear(wrap);
    var saves = store.listSaves();
    if (saves.length === 0) {
      wrap.appendChild(Render.el('p', 'hint', t('saves.empty')));
      return;
    }
    var list = Render.el('ul', 'saves-items');
    for (var i = 0; i < saves.length; i += 1) {
      var save = saves[i];
      var item = Render.el('li', 'save-item');
      var info = Render.el('div', 'save-item-info');
      info.appendChild(Render.el('strong', 'save-name', save.name));
      info.appendChild(Render.el('span', 'hint', t('saves.meta', {
        week: I18n.formatNumber(save.week),
        date: I18n.formatDate(save.savedAt)
      })));
      item.appendChild(info);
      var buttons = Render.el('div', 'save-item-actions');
      var loadBtn = Render.el('button', 'btn btn-secondary btn-small', t('saves.load'));
      loadBtn.type = 'button';
      loadBtn.dataset.saveLoad = save.id;
      loadBtn.setAttribute('aria-label', t('saves.load') + ': ' + save.name);
      buttons.appendChild(loadBtn);
      var delBtn = Render.el('button', 'btn btn-quiet btn-small', t('saves.delete'));
      delBtn.type = 'button';
      delBtn.dataset.saveDelete = save.id;
      delBtn.dataset.saveName = save.name;
      delBtn.setAttribute('aria-label', t('saves.delete') + ': ' + save.name);
      buttons.appendChild(delBtn);
      item.appendChild(buttons);
      list.appendChild(item);
    }
    wrap.appendChild(list);
  }

  function saveToSlot() {
    if (!state) {
      return;
    }
    var input = byId('save-name-input');
    if (!input) {
      return;
    }
    var res = store.saveGame(state, input.value);
    if (!res.ok) {
      if (res.error === 'nameRequired') {
        setSavesStatus(t('saves.nameRequired'));
      } else {
        setSavesStatus(t('error.' + res.error, { max: store.maxSaves }));
      }
      input.focus();
      return;
    }
    input.value = '';
    renderSavesList();
    setSavesStatus(t('saves.saved', { name: res.save.name }));
  }

  function exportCurrent() {
    if (!state) {
      return;
    }
    var input = byId('save-name-input');
    var res = store.exportJson(state, input ? input.value : '');
    if (!res.ok) {
      setSavesStatus(t('error.' + res.error, { max: store.maxSaves }));
      return;
    }
    try {
      var blob = new Blob([res.text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = res.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      root.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setSavesStatus(t('saves.exported'));
    } catch (err) {
      setSavesStatus(t('status.exportFailed'));
    }
  }

  function importErrorText(res) {
    if (res.error === 'importRead') {
      return t('status.importReadError');
    }
    if (res.error === 'importInvalid') {
      return t('saves.importInvalid');
    }
    return t('error.' + res.error, { max: store.maxSaves });
  }

  function handleImportText(text) {
    var res = store.importJson(text);
    if (!res.ok) {
      setSavesStatus(importErrorText(res));
      return;
    }
    closeModal();
    startGameState(res.state, t('saves.imported', { name: res.save.name }));
  }

  function onImportFileChange() {
    var fileInput = byId('import-file');
    var file = fileInput.files && fileInput.files[0];
    if (!file) {
      return;
    }
    fileInput.value = '';
    if (file.size > 1000000) {
      setSavesStatus(t('saves.importInvalid'));
      return;
    }
    if (typeof file.text === 'function') {
      file.text().then(handleImportText).catch(function () {
        setSavesStatus(t('status.importReadError'));
      });
    } else {
      var reader = new FileReader();
      reader.onload = function () {
        handleImportText(String(reader.result));
      };
      reader.onerror = function () {
        setSavesStatus(t('status.importReadError'));
      };
      reader.readAsText(file);
    }
  }

  /* ---------- Event wiring ---------- */

  function bindEvents() {
    byId('btn-start').addEventListener('click', startNewSetup);
    byId('btn-continue').addEventListener('click', function () {
      var current = store.loadCurrent();
      if (current) {
        startGameState(current, t('status.continued', { week: current.week }));
      } else {
        refreshContinueButton();
      }
    });
    byId('btn-manual-start').addEventListener('click', openManual);
    byId('btn-manual-top').addEventListener('click', openManual);
    byId('btn-saves-top').addEventListener('click', openSavesModal);
    byId('btn-setup-back').addEventListener('click', function () {
      showScreen('start', true);
      refreshContinueButton();
    });
    byId('btn-result').addEventListener('click', openResultModal);
    byId('btn-next-round').addEventListener('click', handleNextRound);
    byId('btn-quiet').addEventListener('click', handleQuietToggle);
    var speedControls = byId('speed-controls');
    speedControls.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button[data-speed]') : null;
      if (!btn || btn.disabled) {
        return;
      }
      handleSpeedChoice(btn.dataset.speed);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        saveClockState();
      }
    });
    root.addEventListener('pagehide', saveClockState);

    var langTop = byId('lang-select-top');
    var langStart = byId('lang-select-start');
    langTop.addEventListener('change', function () { switchLanguage(langTop.value); });
    langStart.addEventListener('change', function () { switchLanguage(langStart.value); });

    var setupForm = byId('setup-form');
    setupForm.addEventListener('submit', onSetupSubmit);
    setupForm.addEventListener('change', function (event) {
      var target = event.target;
      if (target.name === 'supply') {
        ui.setup.supply = target.value === 'rain' ? 'rain' : 'tap';
        renderSetup();
      } else if (target.id === 'setup-lodge-kind') {
        ui.setup.lodgeKind = Core.LODGES[target.value] ? target.value : 'medium';
        hideSetupError();
        renderSetup();
      } else if (target.id === 'setup-quiet') {
        ui.setup.quiet = Boolean(target.checked);
      }
    });
    byId('btn-rotate-lodge').addEventListener('click', function () {
      ui.setup.rotated = !ui.setup.rotated;
      hideSetupError();
      renderSetup();
    });
    var setupGrid = byId('setup-grid');
    setupGrid.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button.cell') : null;
      if (!btn) {
        return;
      }
      var idx = Number(btn.dataset.idx);
      var clickedCol = Core.colOf(idx);
      ui.setup.x = clickedCol;
      ui.setup.y = Core.rowOf(idx);
      ui.setupView = Math.floor(clickedCol / 6);
      hideSetupError();
      renderSetup();
    });
    setupGrid.addEventListener('keydown', function (event) {
      moveGridFocus(event, setupGrid, 'setup');
    });
    var setupViews = byId('setup-view-toggle').querySelectorAll('button[data-view]');
    for (var sv = 0; sv < setupViews.length; sv += 1) {
      setupViews[sv].addEventListener('click', function (event) {
        switchSetupView(Number(event.currentTarget.dataset.view));
      });
    }

    var gardenGrid = byId('garden-grid');
    gardenGrid.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button.cell') : null;
      if (!btn || !state) {
        return;
      }
      var idx = Number(btn.dataset.idx);
      var cell = state.grid[idx];
      if (cell && cell.kind === 'structure') {
        idx = Core.structureAnchorOf(state, idx);
      }
      var col = Core.colOf(idx);
      ui.view = Math.floor(col / 6);
      selectCell(idx);
    });
    gardenGrid.addEventListener('keydown', function (event) {
      moveGridFocus(event, gardenGrid, 'game');
    });
    var gameViews = byId('view-toggle').querySelectorAll('button[data-view]');
    for (var gv = 0; gv < gameViews.length; gv += 1) {
      gameViews[gv].addEventListener('click', function (event) {
        switchGameView(Number(event.currentTarget.dataset.view));
      });
    }

    var sidePanel = document.querySelector('.side-panel');
    sidePanel.addEventListener('click', function (event) {
      var cycleBtn = event.target.closest ? event.target.closest('button[data-cycle-action]') : null;
      if (cycleBtn && !cycleBtn.disabled) {
        handleCycleAction(cycleBtn.dataset.cycleAction);
        return;
      }
      var btn = event.target.closest ? event.target.closest('button[data-action]') : null;
      if (!btn || btn.disabled) {
        return;
      }
      handleAction(btn.dataset.action);
    });
    sidePanel.addEventListener('change', function (event) {
      var target = event.target;
      if (!state) {
        return;
      }
      if (target.id === 'crop-select') {
        ui.buildCrop = target.value;
        ui.buildMethod = '';
        Render.syncBuildControls(state, ui);
      } else if (target.id === 'method-select') {
        ui.buildMethod = target.value;
        Render.syncBuildControls(state, ui);
      } else if (target.id === 'structure-select') {
        ui.buildStructure = target.value;
        Render.syncBuildControls(state, ui);
      } else if (target.id === 'bed-material') {
        ui.bedMaterial = target.value === 'wood' || target.value === 'chips' ? target.value : '';
        Render.renderSidePanel(state, ui);
        var matSelect = byId('bed-material');
        if (matSelect) {
          matSelect.focus();
        }
      }
    });

    var modal = byId('modal');
    byId('modal-close').addEventListener('click', closeModal);
    modal.addEventListener('close', function () {
      modalMode = null;
    });
    modal.addEventListener('click', function (event) {
      if (event.target === modal) {
        closeModal();
      }
    });
    var modalBody = byId('modal-body');
    modalBody.addEventListener('click', function (event) {
      var target = event.target;
      if (target.closest && target.closest('[data-modal-close]')) {
        closeModal();
        return;
      }
      var btn = target.closest ? target.closest('button') : null;
      if (!btn) {
        return;
      }
      if (btn.id === 'btn-save-game') {
        saveToSlot();
      } else if (btn.id === 'btn-export-game') {
        exportCurrent();
      } else if (btn.id === 'btn-import-game') {
        byId('import-file').click();
      } else if (btn.dataset.saveLoad) {
        var loaded = store.loadSave(btn.dataset.saveLoad);
        if (!loaded.ok) {
          setSavesStatus(t('error.loadFailed'));
          return;
        }
        closeModal();
        startGameState(loaded.state, t('saves.loaded', { name: loaded.save.name }));
      } else if (btn.dataset.saveDelete) {
        var name = btn.dataset.saveName || '';
        if (!root.confirm(t('saves.confirmDelete', { name: name }))) {
          return;
        }
        var removed = store.deleteSave(btn.dataset.saveDelete);
        if (!removed.ok) {
          setSavesStatus(t('error.loadFailed'));
          return;
        }
        renderSavesList();
        setSavesStatus(t('saves.deleted', { name: name }));
        var input = byId('save-name-input');
        if (input) {
          input.focus();
        }
      }
    });
    modalBody.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && event.target.id === 'save-name-input') {
        event.preventDefault();
        saveToSlot();
      }
    });
    byId('import-file').addEventListener('change', onImportFileChange);
    byId('skip-link').addEventListener('click', function () {
      root.setTimeout(function () {
        var main = byId('main-content');
        if (main) {
          main.focus();
        }
      }, 0);
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      return;
    }
    try {
      navigator.serviceWorker.register('sw.js').catch(function () {
        // Offline mode is optional; the game also runs without a service worker.
      });
    } catch (err) {
      // Nothing else to do.
    }
  }

  function init() {
    readVersion();
    var backend = getBackend();
    store = Storage.createStore(backend);
    populateLangSelects();
    bindEvents();
    Render.buildGardenGrid(byId('setup-grid'));
    Render.buildGardenGrid(byId('garden-grid'));
    var initial = readStoredLanguage() || detectLanguage();
    I18n.setLanguage(initial).then(function (actual) {
      syncLangSelects(actual);
      applyI18n();
      showScreen('start', false);
      refreshContinueButton();
      registerServiceWorker();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
