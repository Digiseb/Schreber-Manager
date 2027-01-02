/*!
 * Schreber-Manager – Eingabe, Ablauf und Verbindung der Module
 * Copyright (c) 2026 Schreber-Manager Contributors
 * SPDX-License-Identifier: GPL-3.0-only
 */
(function (root) {
  'use strict';

  var Core = root.SM.Core;
  var Storage = root.SM.Storage;
  var I18n = root.SM.I18n;
  var Render = root.SM.Render;

  var LANG_KEY = 'pp.lang.v1';
  var CAMPAIGN_KEY = 'pp.campaign.v1';
  var VERSION = '';
  var store = null;
  var state = null;
  var screen = 'start';
  var modalMode = null;
  var announceTimer = null;
  var tickTimer = null;
  var tickSinceSave = 0;
  var undoEntry = null;
  var undoTimer = null;
  var swRegistration = null;
  var swWaitingWorker = null;
  var swReloading = false;
  var swUpdateTimer = null;
  var ui = {
    selected: null,
    view: 0,
    mainView: 'garden',
    setupView: 0,
    buildCrop: '',
    buildMethod: '',
    buildStructure: '',
    buildPath: '',
    buildIrrigation: '',
    bedMaterial: '',
    lastReport: null,
    shopOpen: null,
    setup: { lodgeKind: 'medium', rotated: false, x: 4, y: 2, supply: 'tap', budgetPreset: 'hobby', startBudget: 700, monthlyBudget: 100, look: { gender: 'female', hair: 'brown', skin: 'medium', shirt: 'blue', hat: 'straw' } }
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

  function readCampaignProgress() {
    try {
      var raw = root.localStorage.getItem(CAMPAIGN_KEY);
      var data = raw ? JSON.parse(raw) : null;
      var done = data && typeof data === 'object' && data.completed && typeof data.completed === 'object' ? data.completed : {};
      var clean = {};
      for (var i = 0; i < Core.CAMPAIGN_IDS.length; i += 1) {
        if (done[Core.CAMPAIGN_IDS[i]]) {
          clean[Core.CAMPAIGN_IDS[i]] = true;
        }
      }
      return clean;
    } catch (err) {
      return {};
    }
  }

  function writeCampaignProgress(completed) {
    try {
      root.localStorage.setItem(CAMPAIGN_KEY, JSON.stringify({ completed: completed }));
    } catch (err) {
      // Campaign progress is a convenience; the scenario still ends normally.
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

  /* ---------- Continuous clock: real time, one day per second or pause ---------- */

  function clearTick() {
    if (tickTimer) {
      root.clearTimeout(tickTimer);
      tickTimer = null;
    }
  }

  function scheduleTick() {
    clearTick();
    if (!state || state.finished || !state.clock || !state.clock.running || screen !== 'game') {
      return;
    }
    tickTimer = root.setTimeout(onClockTick, 1000);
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
    var orderTexts = [];
    if (res.orders && res.orders.length) {
      for (var oe = 0; oe < res.orders.length; oe += 1) {
        var ev = res.orders[oe];
        var evName = Render.orderTitle(state, ev.order);
        if (ev.ok) {
          orderTexts.push(t('status.orderDone', { name: evName }) + ' ' + successMessage(ev.result, ev.idx === null ? 0 : ev.idx));
        } else {
          orderTexts.push(t('status.orderFailed', { name: evName }) + ' ' + actionErrorText(ev.result));
        }
      }
    }
    if (res.dayEnded) {
      clearUndo();
    }
    if (res.weekResolved && res.report) {
      ui.lastReport = res.report;
      resetBuild();
      refreshGame();
      var reportText = Render.reportItems(res.report).join(' ');
      if (orderTexts.length) {
        reportText += ' ' + orderTexts.join(' ');
      }
      if (res.report.firstWeek) {
        reportText += ' ' + t(res.report.firstWeek.completed ? 'firstWeek.allDone' : 'firstWeek.ended');
      }
      if (res.returnedTools && res.returnedTools.length) {
        reportText += ' ' + t('status.loanEnded', { tools: res.returnedTools.map(function (id) { return t('tool.' + id); }).join(', ') });
      }
      commit(reportText);
      tickSinceSave = 0;
      autosave();
      if (res.finished || state.finished) {
        openResultModal();
        return;
      }
      if (res.report.yearEnded) {
        openResultModal();
      }
      scheduleTick();
      return;
    }
    if (res.dayEnded) {
      resetBuild();
      refreshGame();
      if (res.returnedTools && res.returnedTools.length) {
        var loanEndedText = t('status.loanEnded', { tools: res.returnedTools.map(function (id) { return t('tool.' + id); }).join(', ') });
        setStatus(loanEndedText);
        announce(loanEndedText);
      }
    } else {
      if (orderTexts.length) {
        resetBuild();
        refreshGame();
        commit(orderTexts.join(' '));
        autosave();
      } else {
        Render.refreshGameGrid(byId('garden-grid'), state, ui);
        Render.renderSunPanel(state);
      }
      var gameViews = document.querySelector('.game-views');
      var active = document.activeElement;
      var shopOpen = Core.shopIsOpen(state);
      if (!gameViews || !active || !gameViews.contains(active) || ui.shopOpen !== shopOpen) {
        ui.shopOpen = shopOpen;
        Render.renderSidePanel(state, ui);
      }
    }
    tickSinceSave += 1;
    if (tickSinceSave >= 30) {
      tickSinceSave = 0;
      autosave();
    }
    scheduleTick();
  }

  function saveClockState() {
    if (state && screen === 'game') {
      autosave();
    }
  }

  function speedLabel(speed) {
    return t(Core.speedTextKey(speed));
  }

  function handleSpeedChoice(value) {
    if (!state || !state.clock || state.finished) {
      return;
    }
    var res;
    var msg;
    if (value === 'pause') {
      res = Core.pauseClock(state);
      msg = t('sun.pausedHint', { time: formatClock(state.clock.hour, state.clock.minute, state.clock.second) });
    } else {
      res = Core.setClockSpeed(state, Number(value));
      if (res.ok) {
        msg = t('sun.runningHint', { speed: speedLabel(state.clock.speed) });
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

  function formatClock(hour, minute, second) {
    var m = isFiniteNumber(minute) ? minute : 0;
    var s = isFiniteNumber(second) ? second : 0;
    return (hour < 10 ? '0' + hour : String(hour)) + ':' + (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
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

  function stopUndoTimer() {
    if (undoTimer) {
      root.clearInterval(undoTimer);
      undoTimer = null;
    }
  }

  function renderUndoButton() {
    var btn = byId('btn-undo');
    if (!btn) {
      return;
    }
    if (!undoEntry || !state || state.finished || screen !== 'game') {
      btn.hidden = true;
      btn.disabled = true;
      btn.textContent = t('undo.action');
      btn.setAttribute('aria-label', t('undo.action'));
      return;
    }
    var seconds = Core.undoRemainingSeconds(undoEntry, Date.now());
    if (seconds <= 0) {
      undoEntry = null;
      stopUndoTimer();
      btn.hidden = true;
      btn.disabled = true;
      btn.textContent = t('undo.action');
      btn.setAttribute('aria-label', t('undo.action'));
      return;
    }
    btn.hidden = false;
    btn.disabled = false;
    btn.textContent = t('undo.button', { seconds: I18n.formatNumber(seconds) });
    btn.setAttribute('aria-label', t('undo.label', { seconds: I18n.formatNumber(seconds) }));
  }

  function clearUndo() {
    undoEntry = null;
    stopUndoTimer();
    renderUndoButton();
  }

  function captureUndo() {
    return state ? Core.createUndoEntry(state, Date.now()) : null;
  }

  function armUndo(entry) {
    if (!entry) {
      clearUndo();
      return;
    }
    undoEntry = entry;
    stopUndoTimer();
    undoTimer = root.setInterval(renderUndoButton, 500);
    renderUndoButton();
  }

  function handleUndo() {
    if (!undoEntry || !state || state.finished) {
      return;
    }
    var restored = Core.restoreUndo(undoEntry, Date.now());
    clearUndo();
    if (!restored) {
      return;
    }
    restored.clock.running = Boolean(state.clock && state.clock.running) && !restored.finished;
    if (state.clock && restored.clock) {
      restored.clock.speed = state.clock.speed;
    }
    state = restored;
    resetBuild();
    refreshGame();
    commit(t('undo.done'));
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
    ui.buildPath = '';
    ui.buildIrrigation = '';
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
    document.title = t('app.title') + ' ' + t('app.by');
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
    var names = ['start', 'campaign', 'setup', 'game'];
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
      renderUndoButton();
      if (screen === 'game' && state) {
        refreshGame();
      } else if (screen === 'setup') {
        renderSetup();
      } else if (screen === 'campaign') {
        Render.renderCampaignList(byId('campaign-list'), readCampaignProgress());
      } else {
        refreshContinueButton();
      }
      setStatus('');
      announce(t('a11y.langChanged', { language: I18n.languageName(actual) }));
    });
  }

  /* ---------- Start and setup ---------- */

  function showCampaign(focus) {
    showScreen('campaign', focus);
    Render.renderCampaignList(byId('campaign-list'), readCampaignProgress());
  }

  function startCampaign(id) {
    closeModal();
    var next = Core.createCampaignGame(id);
    if (!next) {
      return;
    }
    startGameState(next, t('status.campaignStart', { title: t('campaign.scenario.' + id + '.title') }), true);
  }

  function resetSetupForm() {
    ui.setup = { lodgeKind: 'medium', rotated: false, x: 4, y: 2, supply: 'tap', budgetPreset: 'hobby', startBudget: 700, monthlyBudget: 100, look: { gender: 'female', hair: 'brown', skin: 'medium', shirt: 'blue', hat: 'straw' } };
    ui.setupView = 0;
    var form = byId('setup-form');
    if (form) {
      var tap = form.querySelector('input[name="supply"][value="tap"]');
      if (tap) {
        tap.checked = true;
      }
      var budget = form.querySelector('input[name="budgetPreset"][value="hobby"]');
      if (budget) {
        budget.checked = true;
      }
      var lodge = byId('setup-lodge-kind');
      if (lodge) {
        lodge.value = 'medium';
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

  function currentSetupBudget() {
    return Core.budgetPlanFor(ui.setup.budgetPreset, ui.setup.startBudget, ui.setup.monthlyBudget);
  }

  function updateSetupBudgetUI() {
    var custom = byId('setup-budget-custom');
    if (custom) {
      custom.hidden = ui.setup.budgetPreset !== 'custom';
    }
    var startInput = byId('setup-start-budget');
    if (startInput && document.activeElement !== startInput) {
      startInput.value = String(ui.setup.startBudget);
    }
    var monthlyInput = byId('setup-monthly-budget');
    if (monthlyInput && document.activeElement !== monthlyInput) {
      monthlyInput.value = String(ui.setup.monthlyBudget);
    }
    var summary = byId('setup-budget-summary');
    if (summary) {
      var plan = currentSetupBudget();
      summary.textContent = t('budget.summary', {
        start: I18n.formatMoney(plan.start),
        monthly: I18n.formatMoney(plan.monthly),
        weeks: I18n.formatNumber(Core.BUDGET_PERIOD_WEEKS)
      });
    }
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
          rotated: setup.rotated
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
    var budgetRadios = form.querySelectorAll('input[name="budgetPreset"]');
    for (var br = 0; br < budgetRadios.length; br += 1) {
      budgetRadios[br].checked = budgetRadios[br].value === setup.budgetPreset;
    }
    updateSetupBudgetUI();
    var look = Core.normalizeLook(setup.look);
    var lookIds = [['setup-worker-gender', 'gender'], ['setup-worker-hair', 'hair'], ['setup-worker-skin', 'skin'], ['setup-worker-shirt', 'shirt'], ['setup-worker-hat', 'hat']];
    for (var li = 0; li < lookIds.length; li += 1) {
      var lookSelect = byId(lookIds[li][0]);
      if (lookSelect) {
        lookSelect.value = look[lookIds[li][1]];
      }
    }
    Render.renderWorkerPreview(byId('worker-preview'), look);
    var lodgeSelect = byId('setup-lodge-kind');
    if (lodgeSelect) {
      lodgeSelect.value = setup.lodgeKind;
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
    updateSetupBudgetUI();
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
      budgetPreset: setup.budgetPreset,
      startBudget: Number(setup.startBudget),
      monthlyBudget: Number(setup.monthlyBudget),
      look: setup.look
    });
    startGameState(next, t('status.newGame', { week: Core.START_WEEK }), true);
  }

  /* ---------- Game rendering and input ---------- */

  function refreshGame() {
    if (!state) {
      return;
    }
    var lightProfile = Core.fieldLight(state);
    Render.refreshGameGrid(byId('garden-grid'), state, ui, lightProfile);
    Render.setViewButtons(byId('view-toggle').querySelectorAll('button[data-view]'), ui.view);
    Render.renderHud(state);
    Render.renderPlantingCalendar(byId('planting-list'), state);
    Render.renderCampaignPanel(state);
    Render.renderFirstWeekPanel(state);
    Render.renderSidePanel(state, ui, lightProfile);
    ui.shopOpen = Core.shopIsOpen(state);
    var summary = byId('garden-summary');
    if (summary) {
      summary.textContent = Render.gardenSummary(state);
    }
    var lightSummary = byId('garden-light');
    if (lightSummary) {
      lightSummary.textContent = Render.gardenLightSummary(state, lightProfile);
    }
    Render.renderReport(byId('week-report'), ui.lastReport);
    Render.renderSunPanel(state);
    switchMainView(ui.mainView);
    var resultBtn = byId('btn-result');
    if (resultBtn) {
      resultBtn.hidden = !state.result || Boolean(state.result.campaign);
    }
    var quietState = byId('quiet-state');
    if (quietState) {
      quietState.textContent = t('turn.quietOn');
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
    state.clock.running = Boolean(autoStart) && !state.finished;
    ui.selected = null;
    ui.view = 0;
    ui.mainView = 'garden';
    ui.lastReport = null;
    resetBuild();
    showScreen('game', false);
    clearUndo();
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
    var selectedCell = state.grid[idx];
    if (selectedCell && selectedCell.kind !== 'lodge') {
      try {
        if (root.matchMedia && root.matchMedia('(max-width: 899px)').matches) {
          var panel = document.querySelector('.side-panel');
          if (panel && panel.scrollIntoView) {
            var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
            panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          }
        }
      } catch (err) {
        // Scrolling to the choices is only a comfort feature.
      }
    }
  }

  var MAIN_VIEWS = ['garden', 'lodge', 'market', 'classifieds'];

  function switchMainView(view) {
    if (!state) {
      return;
    }
    var wanted = MAIN_VIEWS.indexOf(view) >= 0 ? view : 'garden';
    ui.mainView = wanted;
    if (wanted === 'classifieds') {
      var cdata = Core.ensureClassifieds(state);
      if (cdata && !cdata.seen) {
        Core.markClassifiedsSeen(state);
        autosave();
      }
    }
    var badge = byId('tab-classifieds-badge');
    if (badge) {
      badge.hidden = !Core.hasNewClassifieds(state);
    }
    var tabs = document.querySelectorAll('#game-tabs button[data-main-view]');
    for (var i = 0; i < tabs.length; i += 1) {
      var selected = tabs[i].dataset.mainView === wanted;
      tabs[i].setAttribute('aria-selected', selected ? 'true' : 'false');
      tabs[i].tabIndex = selected ? 0 : -1;
    }
    for (var v = 0; v < MAIN_VIEWS.length; v += 1) {
      var panel = byId('view-' + MAIN_VIEWS[v]);
      if (panel) {
        panel.hidden = MAIN_VIEWS[v] !== wanted;
      }
    }
  }

  function switchGameView(view) {
    if (!state) {
      return;
    }
    ui.view = view;
    // Switching the view never selects a field on its own: the player orders
    // only on a field that was clicked. A field outside the new view leaves
    // the selection empty.
    var nextSelected = Core.selectionForView(ui.selected, view);
    if (nextSelected !== ui.selected) {
      ui.selected = nextSelected;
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
    if (res.kind === 'tool') {
      msg = t('status.boughtTool', { tool: t('tool.' + res.tool), quality: t('tool.quality.' + res.quality), percent: I18n.formatNumber(res.condition) });
    } else if (res.kind === 'toolLoan') {
      msg = t('status.toolLoaned', { tool: t('tool.' + res.tool), days: I18n.formatNumber(res.days), cost: I18n.formatMoney(res.cost) });
    } else if (res.kind === 'barrel') {
      msg = t('status.barrelBought', { cost: I18n.formatMoney(res.cost), count: I18n.formatNumber(res.stock) });
    } else if (res.kind === 'good') {
      msg = t('status.goodBought', { item: t(Core.GOODS[res.good].nameKey), cost: I18n.formatMoney(res.cost), count: I18n.formatNumber(res.stock) });
    } else if (res.kind === 'seed') {
      msg = t('status.boughtSeed', { crop: t('crop.' + res.crop), cost: I18n.formatMoney(res.cost), count: I18n.formatNumber(res.count) });
    } else if (res.kind === 'classifiedTool') {
      msg = t('status.boughtClassifiedTool', { tool: t('tool.' + res.tool), quality: t('tool.quality.' + res.quality), percent: I18n.formatNumber(res.condition) });
    } else if (res.kind === 'classifiedPlant') {
      msg = t('status.boughtClassifiedPlant', { crop: t('crop.' + res.crop), count: I18n.formatNumber(res.count), cost: I18n.formatMoney(res.cost), stock: I18n.formatNumber(res.seedStock) });
    } else if (res.kind === 'soldTool') {
      msg = t('status.soldTool', { tool: t('tool.' + res.tool), cost: I18n.formatMoney(res.cost) });
    } else if (res.kind === 'soldSeed') {
      msg = t('status.soldSeeds', { crop: t('crop.' + res.crop), count: I18n.formatNumber(res.sold), cost: I18n.formatMoney(res.cost) });
    } else if (res.kind === 'soldProduce') {
      var soldCropName = res.crop === 'tree_apple' || res.crop === 'tree_pear' ? t('structure.' + res.crop) : t('crop.' + res.crop);
      msg = t('status.soldProduce', { crop: soldCropName, units: I18n.formatNumber(res.units), cost: I18n.formatMoney(res.cost) });
    } else if (res.kind === 'request') {
      msg = t('status.requestFulfilled', { cost: I18n.formatMoney(res.cost) });
    } else if (res.kind === 'insuranceBought') {
      msg = t('status.insuranceBought', { policy: t('insurance.' + res.policy), cost: I18n.formatMoney(res.cost) });
    } else if (res.kind === 'insuranceCancelled') {
      msg = t('status.insuranceCancelled', { policy: t('insurance.' + res.policy) });
    } else if (res.kind === 'bed') {
      msg = t('status.builtBed', { bed: t(res.raised ? 'bed.raised' : 'bed.flat'), cell: cell });
    } else if (res.kind === 'structure') {
      msg = t('status.builtStructure', { structure: t('structure.' + res.structure), cell: cell });
    } else if (res.kind === 'greenhouseExtended') {
      msg = t('status.extendedGreenhouse', { cell: cell });
    } else if (res.kind === 'bedCover') {
      msg = t('status.covered', { cell: cell, cover: t('bedCover.' + res.cover) });
    } else if (res.kind === 'bedCoverRemoved') {
      msg = t('status.coverRemoved', { cell: cell });
    } else if (res.kind === 'whitewashed') {
      msg = t('status.whitewashed', { cell: cell });
    } else if (res.kind === 'snailsCollected') {
      msg = t('status.snailsCollected');
    } else if (res.kind === 'snailPellets') {
      msg = t('status.snailPellets');
    } else if (res.kind === 'lodgeExpanded') {
      msg = t('status.lodgeExpanded', { area: I18n.formatNumber(res.area) });
    } else if (res.kind === 'lodgeItem') {
      msg = t('status.boughtLodgeItem', { item: t('lodge.item.' + res.item) });
    } else if (res.kind === 'repairedTool') {
      msg = t('status.repairedTool', { tool: t('tool.' + res.tool), percent: I18n.formatNumber(res.condition) });
    } else if (res.kind === 'restStarted') {
      msg = t('status.restStarted');
    } else if (res.kind === 'restStopped') {
      msg = t('status.restStopped');
    } else if (res.kind === 'path') {
      msg = t('status.builtPath', { path: t('path.' + res.path), cell: cell });
    } else if (res.kind === 'irrigation') {
      msg = t('status.builtIrrigation', { type: t('irrigation.' + res.irrigation), cell: cell });
    } else if (res.kind === 'watered') {
      msg = t('status.watered', { cell: cell, liters: I18n.formatNumber(res.liters) });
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
      msg = res.barrelReturned ? t('status.barrelReturned') : t('status.removed', { cell: cell });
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
    if (res.returnedGoods && res.returnedGoods.length > 0 && !res.barrelReturned) {
      var returnedNames = [];
      for (var rg = 0; rg < res.returnedGoods.length; rg += 1) {
        var rgood = Core.GOODS[res.returnedGoods[rg]];
        if (rgood) {
          returnedNames.push(t(rgood.nameKey));
        }
      }
      if (returnedNames.length > 0) {
        msg += ' ' + t('status.goodsReturned', { items: returnedNames.join(', ') });
      }
    }
    if (res.violation) {
      msg += ' ' + t('status.noiseWarning');
    }
    if (res.toolBroke) {
      var brokeTool = state.tools && state.tools[res.toolBroke];
      if (brokeTool && brokeTool.owned) {
        msg += ' ' + t('status.replacedTool', { tool: t('tool.' + res.toolBroke), percent: I18n.formatNumber(Math.round(brokeTool.condition)) });
      } else {
        msg += ' ' + t('status.brokeTool', { tool: t('tool.' + res.toolBroke) });
      }
      if (brokeTool && brokeTool.claim > 0) {
        msg += ' ' + t('status.insuranceBreakClaim', { policy: t('insurance.theft'), amount: I18n.formatMoney(brokeTool.claim) });
      }
    }
    return msg;
  }

  // Error text for failed actions. A missing good or seed gets the hint that
  // says what is missing and where to buy it.
  function actionErrorText(res, extra) {
    var params = { max: store ? store.maxSaves : Storage.MAX_SAVES, tool: res.tool ? t('tool.' + res.tool) : '', crop: res.crop ? t('crop.' + res.crop) : '' };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) {
          params[k] = extra[k];
        }
      }
    }
    if (res.error === 'missingGood' && Core.GOODS[res.good]) {
      var gdef = Core.GOODS[res.good];
      return t('hint.missingGood', { item: t(gdef.nameKey), need: I18n.formatNumber(res.need), have: I18n.formatNumber(res.have), section: t('goods.cat.' + gdef.category) });
    }
    if (res.error === 'noSeed') {
      return t(res.special ? 'hint.missingSeedClassifieds' : 'hint.missingSeedMarket', { crop: t('crop.' + res.crop) });
    }
    return t('error.' + res.error, params);
  }

  var actionHintTimer = null;

  function hideActionHint() {
    var hb = byId('action-hint');
    if (hb) {
      hb.hidden = true;
      hb.textContent = '';
    }
    if (actionHintTimer) {
      root.clearTimeout(actionHintTimer);
      actionHintTimer = null;
    }
  }

  // Show the hint for a greyed-out button near the button.
  function showActionHint(btn, text) {
    if (!text) {
      return;
    }
    var hb = byId('action-hint');
    if (!hb) {
      setStatus(text);
      announce(text);
      return;
    }
    hb.textContent = text;
    hb.hidden = false;
    try {
      var rect = btn.getBoundingClientRect();
      var left = Math.max(8, Math.min(root.innerWidth - 336, rect.left));
      var top = rect.bottom + 8;
      if (top + 90 > root.innerHeight) {
        top = rect.top - 90;
      }
      top = Math.max(8, Math.min(top, root.innerHeight - 100));
      hb.style.left = left + 'px';
      hb.style.top = top + 'px';
    } catch (err) {
      /* ignore positioning errors */
    }
    announce(text);
    if (actionHintTimer) {
      root.clearTimeout(actionHintTimer);
    }
    actionHintTimer = root.setTimeout(hideActionHint, 6000);
  }

  function handleAction(action) {
    if (!state || state.finished || ui.selected === null) {
      return;
    }
    hideActionHint();
    if (!state.clock || !state.clock.running) {
      var closedText = t('error.roundClosed');
      setStatus(closedText);
      announce(closedText);
      return;
    }
    var idx = ui.selected;
    var undoDraft = captureUndo();
    var res = Core.orderAction(state, idx, action, {
      material: ui.bedMaterial || '',
      structure: ui.buildStructure || '',
      crop: ui.buildCrop || '',
      method: ui.buildMethod || '',
      path: ui.buildPath || '',
      irrigation: ui.buildIrrigation || ''
    });
    if (!res.ok) {
      var errorText = actionErrorText(res);
      setStatus(errorText);
      announce(errorText);
      return;
    }
    var ordered = state.orders[state.orders.length - 1];
    var msg = t('status.ordered', { name: Render.orderTitle(state, ordered), time: Render.formatDuration(res.minutes * 60) });
    armUndo(undoDraft);
    resetBuild();
    refreshGame();
    commit(msg);
    focusCellIn(byId('garden-grid'), idx);
  }

  function handleLodgeAction(action) {
    if (!state || state.finished) {
      return;
    }
    if (action !== 'rest' && (!state.clock || !state.clock.running)) {
      var closedText = t('error.roundClosed');
      setStatus(closedText);
      announce(closedText);
      return;
    }
    var undoDraft = captureUndo();
    var res = null;
    if (action === 'expand') {
      res = Core.expandLodge(state);
    } else if (action === 'rest') {
      res = Core.toggleRest(state);
    } else if (action.indexOf('buy-') === 0) {
      res = Core.buyLodgeItem(state, action.slice(4));
    }
    if (!res) {
      return;
    }
    if (!res.ok) {
      var errorText = actionErrorText(res);
      setStatus(errorText);
      announce(errorText);
      return;
    }
    var msg = successMessage(res, ui.selected === null ? 0 : ui.selected);
    armUndo(undoDraft);
    refreshGame();
    commit(msg);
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
    if (!state.clock || !state.clock.running) {
      var closedText = t('error.roundClosed');
      setStatus(closedText);
      announce(closedText);
      return;
    }
    var undoDraft = captureUndo();
    var res = Core.orderAction(state, null, action, {});
    if (!res.ok) {
      var errorText = actionErrorText(res);
      setStatus(errorText);
      announce(errorText);
      return;
    }
    var ordered = state.orders[state.orders.length - 1];
    var msg = t('status.ordered', { name: Render.orderTitle(state, ordered), time: Render.formatDuration(res.minutes * 60) });
    armUndo(undoDraft);
    refreshGame();
    commit(msg);
    focusCycle();
  }

  function focusOption(action) {
    var actions = byId('cell-actions');
    if (!actions) {
      return;
    }
    var btn = actions.querySelector('button[data-action="' + action + '"]');
    if (btn) {
      try {
        btn.focus({ preventScroll: false });
      } catch (err) {
        btn.focus();
      }
    }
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

  function recordCampaignResult() {
    if (!state || !state.result || !state.result.campaign || !state.result.campaign.success) {
      return;
    }
    var completed = readCampaignProgress();
    if (!completed[state.result.campaign.id]) {
      completed[state.result.campaign.id] = true;
      writeCampaignProgress(completed);
    }
  }

  function openResultModal() {
    if (!state || !state.result) {
      return;
    }
    recordCampaignResult();
    var title = state.result.campaign ? t('campaign.resultTitle') : t('result.title');
    var freeNext = 0;
    if (!state.result.campaign && state.mode !== 'campaign' && state.result.year && !state.finished) {
      freeNext = Math.max(state.result.year + 1, state.year || 1);
    }
    var closeLabel = freeNext > 0 ? t('result.continue', { year: freeNext }) : t('result.close');
    openModal(title, closeLabel, 'result');
    byId('modal-body').appendChild(Render.renderResultBody(state.result, state.chronicle, freeNext > 0 ? { nextYear: freeNext, week: state.startWeek } : null));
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
      } else if (/^!\[[^\]]*\]\([^)]+\)$/.test(line)) {
        closeList();
        var imagePart = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line);
        var imageSrc = imagePart[2];
        if (imageSrc.indexOf('/') !== 0 && imageSrc.indexOf('docs/') !== 0 && !/^[a-z]+:/i.test(imageSrc)) {
          imageSrc = 'docs/' + imageSrc;
        }
        var image = Render.el('img', 'manual-image');
        image.src = imageSrc;
        image.alt = imagePart[1];
        image.loading = 'lazy';
        image.decoding = 'async';
        container.appendChild(image);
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
    byId('btn-campaign').addEventListener('click', function () {
      showCampaign(true);
    });
    byId('btn-campaign-back').addEventListener('click', function () {
      showScreen('start', true);
      refreshContinueButton();
    });
    byId('campaign-list').addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button[data-campaign-start]') : null;
      if (!btn || btn.disabled) {
        return;
      }
      startCampaign(btn.dataset.campaignStart);
    });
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
    byId('btn-undo').addEventListener('click', handleUndo);
    var firstWeekSkip = byId('btn-first-week-skip');
    if (firstWeekSkip) {
      firstWeekSkip.addEventListener('click', function () {
        if (!state || state.finished) {
          return;
        }
        var undoDraft = captureUndo();
        var skipped = Core.skipFirstWeekGuide(state);
        if (!skipped.ok) {
          return;
        }
        armUndo(undoDraft);
        refreshGame();
        commit(t('firstWeek.skipped'));
      });
    }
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
      } else if (target.name === 'budgetPreset') {
        ui.setup.budgetPreset = target.value === 'custom' || Core.BUDGET_PRESETS[target.value] ? target.value : 'hobby';
        updateSetupBudgetUI();
      } else if (target.id === 'setup-lodge-kind') {
        ui.setup.lodgeKind = Core.LODGES[target.value] ? target.value : 'medium';
        hideSetupError();
        renderSetup();
      } else if (target.id === 'setup-worker-gender') {
        ui.setup.look.gender = target.value;
        ui.setup.look = Core.normalizeLook(ui.setup.look);
        Render.renderWorkerPreview(byId('worker-preview'), ui.setup.look);
      } else if (target.id === 'setup-worker-hair') {
        ui.setup.look.hair = target.value;
        ui.setup.look = Core.normalizeLook(ui.setup.look);
        Render.renderWorkerPreview(byId('worker-preview'), ui.setup.look);
      } else if (target.id === 'setup-worker-skin') {
        ui.setup.look.skin = target.value;
        ui.setup.look = Core.normalizeLook(ui.setup.look);
        Render.renderWorkerPreview(byId('worker-preview'), ui.setup.look);
      } else if (target.id === 'setup-worker-shirt') {
        ui.setup.look.shirt = target.value;
        ui.setup.look = Core.normalizeLook(ui.setup.look);
        Render.renderWorkerPreview(byId('worker-preview'), ui.setup.look);
      } else if (target.id === 'setup-worker-hat') {
        ui.setup.look.hat = target.value;
        ui.setup.look = Core.normalizeLook(ui.setup.look);
        Render.renderWorkerPreview(byId('worker-preview'), ui.setup.look);
      }
    });
    setupForm.addEventListener('input', function (event) {
      var target = event.target;
      if (target.id === 'setup-start-budget') {
        var startValue = Number(target.value);
        ui.setup.startBudget = isFiniteNumber(startValue) ? startValue : 700;
        updateSetupBudgetUI();
      } else if (target.id === 'setup-monthly-budget') {
        var monthlyValue = Number(target.value);
        ui.setup.monthlyBudget = isFiniteNumber(monthlyValue) ? monthlyValue : 100;
        updateSetupBudgetUI();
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

    var mainTabs = byId('game-tabs');
    if (mainTabs) {
      var tabButtons = mainTabs.querySelectorAll('button[data-main-view]');
      for (var mt = 0; mt < tabButtons.length; mt += 1) {
        tabButtons[mt].addEventListener('click', function (event) {
          switchMainView(event.currentTarget.dataset.mainView);
        });
      }
      mainTabs.addEventListener('keydown', function (event) {
        var key = event.key;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') {
          return;
        }
        var list = Array.prototype.slice.call(mainTabs.querySelectorAll('button[data-main-view]'));
        var current = list.indexOf(document.activeElement);
        if (current < 0) {
          return;
        }
        event.preventDefault();
        var next = key === 'Home' ? 0 : (key === 'End' ? list.length - 1 : current + (key === 'ArrowRight' ? 1 : -1));
        next = (next + list.length) % list.length;
        list[next].focus();
        switchMainView(list[next].dataset.mainView);
      });
    }

    var gameViewBox = byId('game-views');
    gameViewBox.addEventListener('click', function (event) {
      var hintBtn = event.target.closest ? event.target.closest('button[aria-disabled="true"][data-hint]') : null;
      if (hintBtn) {
        showActionHint(hintBtn, hintBtn.dataset.hint);
        return;
      }
      hideActionHint();
      var lodgeBtn = event.target.closest ? event.target.closest('button[data-lodge-action]') : null;
      if (lodgeBtn && !lodgeBtn.disabled) {
        handleLodgeAction(lodgeBtn.dataset.lodgeAction);
        return;
      }
      var repairBtn = event.target.closest ? event.target.closest('button[data-tool-repair]') : null;
      if (repairBtn && !repairBtn.disabled && state) {
        var repairUndo = captureUndo();
        var repairRes = Core.repairTool(state, repairBtn.dataset.toolRepair);
        if (!repairRes.ok) {
          var repairErr = actionErrorText(repairRes);
          setStatus(repairErr);
          announce(repairErr);
          return;
        }
        var repairMsg = successMessage(repairRes, ui.selected === null ? 0 : ui.selected);
        armUndo(repairUndo);
        refreshGame();
        commit(repairMsg);
        return;
      }
      var toolBtn = event.target.closest ? event.target.closest('button[data-tool-buy]') : null;
      if (toolBtn && !toolBtn.disabled && state) {
        var undoDraft = captureUndo();
        var buyRes = Core.buyTool(state, toolBtn.dataset.toolBuy, toolBtn.dataset.toolQuality);
        if (!buyRes.ok) {
          var buyErr = t('error.' + buyRes.error, { max: store ? store.maxSaves : Storage.MAX_SAVES, tool: buyRes.tool ? t('tool.' + buyRes.tool) : '' });
          setStatus(buyErr);
          announce(buyErr);
          return;
        }
        var buyMsg = successMessage(buyRes, ui.selected === null ? 0 : ui.selected);
        armUndo(undoDraft);
        refreshGame();
        commit(buyMsg);
        return;
      }
      var loanBtn = event.target.closest ? event.target.closest('button[data-tool-loan]') : null;
      if (loanBtn && !loanBtn.disabled && state) {
        var loanUndo = captureUndo();
        var loanRes = Core.borrowTool(state, loanBtn.dataset.toolLoan);
        if (!loanRes.ok) {
          var loanErr = t('error.' + loanRes.error, { max: store ? store.maxSaves : Storage.MAX_SAVES, tool: loanRes.tool ? t('tool.' + loanRes.tool) : '' });
          setStatus(loanErr);
          announce(loanErr);
          return;
        }
        var loanMsg = successMessage(loanRes, ui.selected === null ? 0 : ui.selected);
        armUndo(loanUndo);
        refreshGame();
        commit(loanMsg);
        return;
      }
      var barrelBtn = event.target.closest ? event.target.closest('button[data-barrel-buy]') : null;
      if (barrelBtn && !barrelBtn.disabled && state) {
        var barrelUndo = captureUndo();
        var barrelRes = Core.buyBarrel(state);
        if (!barrelRes.ok) {
          var barrelErr = t('error.' + barrelRes.error, { max: store ? store.maxSaves : Storage.MAX_SAVES });
          setStatus(barrelErr);
          announce(barrelErr);
          return;
        }
        var barrelMsg = successMessage(barrelRes, ui.selected === null ? 0 : ui.selected);
        armUndo(barrelUndo);
        refreshGame();
        commit(barrelMsg);
        return;
      }
      var goodBtn = event.target.closest ? event.target.closest('button[data-good-buy]') : null;
      if (goodBtn && !goodBtn.disabled && state) {
        var goodUndo = captureUndo();
        var goodRes = Core.buyGood(state, goodBtn.dataset.goodBuy);
        if (!goodRes.ok) {
          var goodErr = actionErrorText(goodRes);
          setStatus(goodErr);
          announce(goodErr);
          return;
        }
        var goodMsg = successMessage(goodRes, ui.selected === null ? 0 : ui.selected);
        armUndo(goodUndo);
        refreshGame();
        commit(goodMsg);
        return;
      }
      var seedBtn = event.target.closest ? event.target.closest('button[data-seed-buy]') : null;
      if (seedBtn && !seedBtn.disabled && state) {
        var seedUndo = captureUndo();
        var seedRes = Core.buySeed(state, seedBtn.dataset.seedBuy);
        if (!seedRes.ok) {
          var seedErr = t('error.' + seedRes.error, { max: store ? store.maxSaves : Storage.MAX_SAVES, tool: '', crop: t('crop.' + seedBtn.dataset.seedBuy) });
          setStatus(seedErr);
          announce(seedErr);
          return;
        }
        var seedMsg = successMessage(seedRes, ui.selected === null ? 0 : ui.selected);
        armUndo(seedUndo);
        refreshGame();
        commit(seedMsg);
        return;
      }
      var insuranceBtn = event.target.closest ? event.target.closest('button[data-insurance-buy], button[data-insurance-cancel]') : null;
      if (insuranceBtn && !insuranceBtn.disabled && state) {
        var insuranceUndo = captureUndo();
        var insuranceRes = insuranceBtn.dataset.insuranceBuy
          ? Core.buyInsurance(state, insuranceBtn.dataset.insuranceBuy)
          : Core.cancelInsurance(state, insuranceBtn.dataset.insuranceCancel);
        if (!insuranceRes.ok) {
          var insuranceErr = t('error.' + insuranceRes.error, { max: store ? store.maxSaves : Storage.MAX_SAVES });
          setStatus(insuranceErr);
          announce(insuranceErr);
          return;
        }
        var insuranceMsg = successMessage(insuranceRes, ui.selected === null ? 0 : ui.selected);
        armUndo(insuranceUndo);
        refreshGame();
        commit(insuranceMsg);
        return;
      }
      var classifiedBtn = event.target.closest ? event.target.closest('button[data-classified-buy], button[data-fulfill-request], button[data-sell-tool], button[data-sell-spare], button[data-sell-seed], button[data-sell-seed-all], button[data-sell-produce], button[data-sell-produce-all]') : null;
      if (classifiedBtn && !classifiedBtn.disabled && state) {
        var classifiedUndo = captureUndo();
        var cds = classifiedBtn.dataset;
        var classifiedRes;
        if (cds.fulfillRequest) {
          classifiedRes = Core.fulfillRequest(state, cds.fulfillRequest);
        } else if (cds.classifiedBuy) {
          classifiedRes = Core.buyClassified(state, cds.classifiedBuy);
        } else if (cds.sellTool) {
          classifiedRes = Core.sellTool(state, cds.sellTool, null);
        } else if (cds.sellSpare !== undefined) {
          classifiedRes = Core.sellTool(state, null, Number(cds.sellSpare));
        } else if (cds.sellSeedAll) {
          classifiedRes = Core.sellSeed(state, cds.sellSeedAll, Core.seedCount(state, cds.sellSeedAll));
        } else if (cds.sellSeed) {
          var seedRow = classifiedBtn.closest ? classifiedBtn.closest('.sell-row') : null;
          var seedInput = seedRow ? seedRow.querySelector('input[data-seed-amount]') : null;
          classifiedRes = Core.sellSeed(state, cds.sellSeed, seedInput ? Number(seedInput.value) : 1);
        } else if (cds.sellProduceAll) {
          classifiedRes = Core.sellProduce(state, cds.sellProduceAll);
        } else {
          var produceRow = classifiedBtn.closest ? classifiedBtn.closest('.sell-row') : null;
          var produceInput = produceRow ? produceRow.querySelector('input[data-produce-amount]') : null;
          classifiedRes = Core.sellProduce(state, cds.sellProduce, produceInput ? Number(produceInput.value) : NaN);
        }
        if (!classifiedRes.ok) {
          var classifiedErr = t('error.' + classifiedRes.error, { max: store ? store.maxSaves : Storage.MAX_SAVES, tool: classifiedRes.tool ? t('tool.' + classifiedRes.tool) : '', crop: classifiedRes.crop ? t('crop.' + classifiedRes.crop) : '' });
          setStatus(classifiedErr);
          announce(classifiedErr);
          return;
        }
        var classifiedMsg = successMessage(classifiedRes, ui.selected === null ? 0 : ui.selected);
        armUndo(classifiedUndo);
        refreshGame();
        commit(classifiedMsg);
        return;
      }
      var orderBtn = event.target.closest ? event.target.closest('button[data-order-cancel], button[data-order-up], button[data-order-down]') : null;
      if (orderBtn && !orderBtn.disabled && state) {
        var orderRes;
        if (orderBtn.dataset.orderCancel) {
          orderRes = Core.cancelOrder(state, Number(orderBtn.dataset.orderCancel));
        } else if (orderBtn.dataset.orderUp) {
          orderRes = Core.moveOrder(state, Number(orderBtn.dataset.orderUp), -1);
        } else {
          orderRes = Core.moveOrder(state, Number(orderBtn.dataset.orderDown), 1);
        }
        if (!orderRes.ok) {
          var orderErr = actionErrorText(orderRes);
          setStatus(orderErr);
          announce(orderErr);
          return;
        }
        refreshGame();
        if (orderRes.kind === 'orderCancelled') {
          commit(t('status.orderCancelled', { name: Render.orderTitle(state, { action: orderRes.action, options: orderRes.options }) }));
        } else {
          autosave();
        }
        return;
      }
      var cycleBtn = event.target.closest ? event.target.closest('button[data-cycle-action]') : null;
      if (cycleBtn && !cycleBtn.disabled) {
        handleCycleAction(cycleBtn.dataset.cycleAction);
        return;
      }
      var btn = event.target.closest ? event.target.closest('button[data-action]') : null;
      if (!btn || btn.disabled || !state || ui.selected === null) {
        return;
      }
      var ds = btn.dataset;
      var action = ds.action;
      if (action === 'pick-crop') {
        ui.buildCrop = ds.crop || '';
        ui.buildMethod = '';
        Render.renderSidePanel(state, ui);
        focusOption('plant');
        return;
      }
      if (action === 'back-to-crops') {
        ui.buildCrop = '';
        ui.buildMethod = '';
        Render.renderSidePanel(state, ui);
        focusOption('pick-crop');
        return;
      }
      ui.buildCrop = ds.crop || '';
      ui.buildMethod = ds.method || '';
      ui.buildStructure = ds.structure || '';
      ui.buildPath = ds.path || '';
      ui.buildIrrigation = ds.irrigation || '';
      ui.bedMaterial = ds.material === 'wood' || ds.material === 'chips' ? ds.material : '';
      handleAction(action);
    });

    document.addEventListener('click', function (event) {
      var hb = event.target.closest ? event.target.closest('button[aria-disabled="true"][data-hint]') : null;
      if (!hb) {
        hideActionHint();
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
      if (target.closest && target.closest('[data-campaign-back]')) {
        closeModal();
        showCampaign(false);
        return;
      }
      var campaignBtn = target.closest ? target.closest('button[data-campaign-start]') : null;
      if (campaignBtn && !campaignBtn.disabled) {
        startCampaign(campaignBtn.dataset.campaignStart);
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

  function showUpdateBanner(worker) {
    if (worker) {
      swWaitingWorker = worker;
    }
    var banner = byId('update-banner');
    if (banner) {
      banner.hidden = false;
    }
  }

  function applyUpdate() {
    var worker = swWaitingWorker || (swRegistration && swRegistration.waiting);
    if (!worker) {
      root.location.reload();
      return;
    }
    swReloading = true;
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } catch (err) {
      root.location.reload();
      return;
    }
    root.setTimeout(function () {
      if (swReloading) {
        root.location.reload();
      }
    }, 2000);
  }

  function watchInstallingWorker(worker) {
    if (!worker) {
      return;
    }
    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        showUpdateBanner(worker);
      }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      return;
    }
    var reloadButton = byId('btn-update-reload');
    if (reloadButton) {
      reloadButton.addEventListener('click', applyUpdate);
    }
    try {
      navigator.serviceWorker.register('sw.js').then(function (registration) {
        swRegistration = registration;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (swReloading) {
            swReloading = false;
            root.location.reload();
          }
        });
        if (registration.waiting && navigator.serviceWorker.controller) {
          showUpdateBanner(registration.waiting);
        }
        watchInstallingWorker(registration.installing);
        registration.addEventListener('updatefound', function () {
          watchInstallingWorker(registration.installing);
        });
        var checkForUpdate = function () {
          if (document.visibilityState === 'hidden') {
            return;
          }
          registration.update().catch(function () {
            // Offline or paused; try again later.
          });
        };
        document.addEventListener('visibilitychange', checkForUpdate);
        root.addEventListener('online', checkForUpdate);
        swUpdateTimer = root.setInterval(checkForUpdate, 30 * 60 * 1000);
      }).catch(function () {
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
