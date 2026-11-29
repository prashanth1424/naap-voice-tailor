(function () {
  'use strict';

  const STORAGE_KEY = 'naapvoice_orders_v1';

  const FALLBACK_TEMPLATES = {
    blouse: {
      id: 'blouse',
      label: 'Blouse',
      fields: [
        { key: 'length', label: 'Length', hindi: 'Lambai', min: 11, max: 19, required: true },
        { key: 'chest', label: 'Chest', hindi: 'Chhati / Seena', min: 26, max: 54, required: true },
        { key: 'waist', label: 'Waist', hindi: 'Kamar', min: 22, max: 48, required: true },
        { key: 'shoulder', label: 'Shoulder', hindi: 'Kandha / Teera', min: 11, max: 19, required: true },
        { key: 'sleeve', label: 'Sleeve', hindi: 'Baju / Aasteen', min: 3, max: 24, required: false },
        { key: 'armhole', label: 'Armhole', hindi: 'Mudda', min: 12, max: 24, required: false },
        { key: 'frontNeck', label: 'Front Neck', hindi: 'Aage Gala', min: 4, max: 11, required: false },
        { key: 'backNeck', label: 'Back Neck', hindi: 'Peeche Gala', min: 4, max: 14, required: false },
        { key: 'apex', label: 'Dot Point', hindi: 'Apex', min: 7, max: 13, required: false }
      ]
    },
    kurta: {
      id: 'kurta',
      label: 'Kurta',
      fields: [
        { key: 'length', label: 'Length', hindi: 'Lambai', min: 30, max: 54, required: true },
        { key: 'chest', label: 'Chest', hindi: 'Chhati / Seena', min: 28, max: 58, required: true },
        { key: 'waist', label: 'Waist', hindi: 'Kamar', min: 24, max: 54, required: true },
        { key: 'hip', label: 'Hip / Seat', hindi: 'Hip', min: 30, max: 62, required: true },
        { key: 'shoulder', label: 'Shoulder', hindi: 'Kandha / Teera', min: 12, max: 22, required: true },
        { key: 'sleeve', label: 'Sleeve', hindi: 'Baju / Aasteen', min: 5, max: 27, required: false },
        { key: 'armhole', label: 'Armhole', hindi: 'Mudda', min: 14, max: 26, required: false },
        { key: 'neck', label: 'Neck', hindi: 'Gala', min: 4, max: 12, required: false },
        { key: 'slit', label: 'Slit / Chak', hindi: 'Chak', min: 14, max: 28, required: false }
      ]
    },
    salwar: {
      id: 'salwar',
      label: 'Salwar Suit',
      fields: [
        { key: 'kameezLength', label: 'Kameez Length', hindi: 'Kameez Lambai', min: 32, max: 52, required: true },
        { key: 'chest', label: 'Chest', hindi: 'Chhati / Seena', min: 28, max: 56, required: true },
        { key: 'waist', label: 'Waist', hindi: 'Kamar', min: 24, max: 52, required: true },
        { key: 'hip', label: 'Hip / Seat', hindi: 'Hip', min: 30, max: 60, required: true },
        { key: 'shoulder', label: 'Shoulder', hindi: 'Kandha / Teera', min: 12, max: 20, required: false },
        { key: 'sleeve', label: 'Sleeve', hindi: 'Baju / Aasteen', min: 4, max: 25, required: false },
        { key: 'salwarLength', label: 'Salwar Length', hindi: 'Salwar Lambai', min: 34, max: 46, required: true },
        { key: 'mohri', label: 'Mohri / Poncha', hindi: 'Mohri', min: 5, max: 16, required: false },
        { key: 'neck', label: 'Neck', hindi: 'Gala', min: 4, max: 12, required: false }
      ]
    }
  };

  const DEMO_CHIPS = [
    { label: 'Chhati saade 36, kamar paune 30', text: 'Chhati saade 36, kamar paune 30' },
    { label: 'Lambai 15, kandha sawa 14, baju 10', text: 'Lambai 15, kandha sawa 14, baju 10' },
    { label: 'Mudda 16, aage gala 6.5, peeche gala 9', text: 'Mudda 16, aage gala 6.5, peeche gala 9' },
    { label: 'Chest 360 (Error Test)', text: 'Chest 360', warn: true },
    { label: 'Yes', text: 'Yes' },
    { label: 'No', text: 'No' },
    { label: 'Hold on', text: 'Hold on' },
    { label: 'Resume', text: 'Resume' },
    { label: 'Mohri saade 6, salwar lambai 39', text: 'Mohri saade 6, salwar lambai 39' }
  ];

  const state = {
    templates: FALLBACK_TEMPLATES,
    activeTemplateId: 'blouse',
    values: {},
    flaggedFields: {},
    promptedFields: new Set(),
    pendingConfirmation: null,
    isListening: false,
    isPaused: false,
    ttsEnabled: true,
    missingTimer: null,
    recognition: null,
    audioCtx: null,
    orders: []
  };

  const dom = {
    waveform: document.getElementById('waveform'),
    statusBadge: document.getElementById('statusBadge'),
    ttsToggleBtn: document.getElementById('ttsToggleBtn'),
    demoChips: document.getElementById('demoChips'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    micBtn: document.getElementById('micBtn'),
    pauseBtn: document.getElementById('pauseBtn'),
    clearBtn: document.getElementById('clearBtn'),
    manualCommandForm: document.getElementById('manualCommandForm'),
    manualCommandInput: document.getElementById('manualCommandInput'),
    heardText: document.getElementById('heardText'),
    replyText: document.getElementById('replyText'),
    amberAlert: document.getElementById('amberAlert'),
    amberTitle: document.getElementById('amberTitle'),
    amberMessage: document.getElementById('amberMessage'),
    amberYesBtn: document.getElementById('amberYesBtn'),
    amberNoBtn: document.getElementById('amberNoBtn'),
    customerName: document.getElementById('customerName'),
    customerPhone: document.getElementById('customerPhone'),
    orderNotes: document.getElementById('orderNotes'),
    templateTitle: document.getElementById('templateTitle'),
    progressText: document.getElementById('progressText'),
    fieldsGrid: document.getElementById('fieldsGrid'),
    slipPreview: document.getElementById('slipPreview'),
    whatsappLink: document.getElementById('whatsappLink'),
    copySlipBtn: document.getElementById('copySlipBtn'),
    saveOrderBtn: document.getElementById('saveOrderBtn'),
    orderCount: document.getElementById('orderCount'),
    registerSearch: document.getElementById('registerSearch'),
    orderHistory: document.getElementById('orderHistory')
  };

  function getActiveTemplate() {
    return state.templates[state.activeTemplateId] || FALLBACK_TEMPLATES.blouse;
  }

  /**
   * Web Audio API confirmation chimes (no external audio files needed).
   */
  function playChime(type) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

      const now = state.audioCtx.currentTime;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);

      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (type === 'warn') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.setValueAtTime(280, now + 0.12);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.31);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
      }
    } catch (_err) {
      // Ignore audio context restrictions
    }
  }

  /**
   * Speaks a reply aloud using browser speechSynthesis (prefers en-IN).
   */
  function speakReply(text) {
    dom.replyText.textContent = text;
    if (!state.ttsEnabled || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const indianVoice = voices.find((v) => v.lang && v.lang.toLowerCase().includes('en-in'));
      if (indianVoice) utter.voice = indianVoice;
      utter.lang = 'en-IN';
      utter.rate = 1.03;
      window.speechSynthesis.speak(utter);
    } catch (_err) {
      // Ignore TTS errors in headless/restricted environments
    }
  }

  function updateStatusBadge() {
    const activelyListening = state.isListening && !state.isPaused;
    if (dom.waveform) {
      dom.waveform.classList.toggle('active', activelyListening);
    }

    if (state.isPaused) {
      dom.statusBadge.textContent = 'Paused (Hold On)';
      dom.statusBadge.className = 'status-badge status-paused';
      dom.pauseBtn.textContent = '▶️ Resume';
    } else if (state.isListening) {
      dom.statusBadge.textContent = 'Listening (en-IN)';
      dom.statusBadge.className = 'status-badge status-listening';
      dom.pauseBtn.textContent = '⏸️ Hold On';
    } else {
      dom.statusBadge.textContent = 'Ready (No-Mic Demo OK)';
      dom.statusBadge.className = 'status-badge status-ready';
      dom.pauseBtn.textContent = '⏸️ Hold On';
    }
  }

  function scheduleMissingFieldPrompt() {
    if (state.missingTimer) {
      clearTimeout(state.missingTimer);
      state.missingTimer = null;
    }

    if (state.isPaused || state.pendingConfirmation) return;

    const template = getActiveTemplate();
    const hasAnyValue = Object.values(state.values).some((v) => v !== '' && v !== undefined && v !== null);
    if (!hasAnyValue) return;

    const missingRequired = template.fields.filter(
      (f) => f.required && (state.values[f.key] === undefined || state.values[f.key] === '')
    );

    if (missingRequired.length === 0) return;

    state.missingTimer = setTimeout(() => {
      if (state.isPaused || state.pendingConfirmation) return;
      const upToThree = missingRequired.slice(0, 3);
      state.promptedFields = new Set(upToThree.map((f) => f.key));
      renderFields();
      const names = upToThree.map((f) => f.label).join(', ');
      speakReply(`Still need ${names}.`);
    }, 2500);
  }

  function showAmberConfirmation(measurement) {
    const suggested = measurement.suggestedFix;
    state.pendingConfirmation = {
      fieldKey: measurement.fieldKey,
      label: measurement.label,
      heardValue: measurement.value,
      suggestedValue: suggested
    };
    state.flaggedFields[measurement.fieldKey] = measurement.value;

    const question = suggested !== null
      ? `Did you say ${measurement.label} ${suggested}?`
      : `${measurement.label} ${measurement.value} is outside ${measurement.min}-${measurement.max}". Discard?`;

    dom.amberTitle.textContent = `${measurement.label} ${measurement.value}" looks out of range (${measurement.min}-${measurement.max}")`;
    dom.amberMessage.textContent = question;
    dom.amberYesBtn.textContent = suggested !== null ? `Yes (Use ${suggested}")` : 'Keep Anyway';
    dom.amberNoBtn.textContent = 'No (Discard)';
    dom.amberAlert.classList.remove('hidden');

    playChime('warn');
    speakReply(question);
    renderFields();
  }

  function resolveAmberConfirmation(accepted) {
    if (!state.pendingConfirmation) return;
    const { fieldKey, label, heardValue, suggestedValue } = state.pendingConfirmation;
    delete state.flaggedFields[fieldKey];
    state.pendingConfirmation = null;
    dom.amberAlert.classList.add('hidden');

    if (accepted) {
      const finalVal = suggestedValue !== null ? suggestedValue : heardValue;
      state.values[fieldKey] = finalVal;
      state.promptedFields.delete(fieldKey);
      playChime('success');
      speakReply(`Saved ${label} ${finalVal} inches.`);
    } else {
      playChime('neutral');
      speakReply(`Discarded ${label}. Please say it again.`);
    }

    renderFields();
    updateSlip();
    scheduleMissingFieldPrompt();
  }

  function processCommand(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;

    dom.heardText.textContent = text;
    dom.heardText.classList.remove('muted');

    const control = window.NaapParser.detectControl(text);

    // Handle pending Yes/No confirmation first
    if (state.pendingConfirmation && control) {
      if (control.action === 'CONFIRM_YES') {
        resolveAmberConfirmation(true);
        return;
      }
      if (control.action === 'CONFIRM_NO') {
        resolveAmberConfirmation(false);
        return;
      }
    }

    if (control) {
      if (control.action === 'PAUSE') {
        state.isPaused = true;
        if (state.missingTimer) clearTimeout(state.missingTimer);
        updateStatusBadge();
        playChime('neutral');
        speakReply('Okay, holding on. Say Resume when ready.');
        return;
      }
      if (control.action === 'RESUME') {
        state.isPaused = false;
        updateStatusBadge();
        playChime('success');
        speakReply('Resumed. Ready for measurements.');
        scheduleMissingFieldPrompt();
        return;
      }
      if (control.action === 'CLEAR') {
        clearCurrentForm();
        return;
      }
    }

    if (state.isPaused) {
      speakReply('Currently on hold. Say Resume or click Resume first.');
      return;
    }

    const template = getActiveTemplate();
    const parsed = window.NaapParser.parseUtterance(text, template);

    if (parsed.measurements.length === 0) {
      playChime('warn');
      speakReply('Could not match a measurement. Try e.g. "Chhati saade 36" or "Kamar 30".');
      return;
    }

    const savedSummary = [];
    let flaggedItem = null;

    for (const item of parsed.measurements) {
      if (item.inRange) {
        delete state.flaggedFields[item.fieldKey];
        state.promptedFields.delete(item.fieldKey);
        state.values[item.fieldKey] = item.value;
        savedSummary.push(`${item.label} ${item.value}`);
      } else if (!flaggedItem) {
        flaggedItem = item;
      }
    }

    renderFields();
    updateSlip();

    if (flaggedItem) {
      showAmberConfirmation(flaggedItem);
    } else if (savedSummary.length > 0) {
      playChime('success');
      speakReply(`Recorded ${savedSummary.join(', ')}.`);
      scheduleMissingFieldPrompt();
    }
  }

  function renderDemoChips() {
    dom.demoChips.innerHTML = '';
    DEMO_CHIPS.forEach((chip) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = chip.warn ? 'chip-btn chip-warn' : 'chip-btn';
      btn.textContent = chip.label;
      btn.addEventListener('click', () => processCommand(chip.text));
      dom.demoChips.appendChild(btn);
    });
  }

  function renderFields() {
    const template = getActiveTemplate();
    dom.templateTitle.textContent = `${template.label} Measurements (Inches)`;

    let reqTotal = 0;
    let reqFilled = 0;
    dom.fieldsGrid.innerHTML = '';

    template.fields.forEach((field) => {
      const val = state.values[field.key];
      const isFilled = val !== undefined && val !== '';
      const isFlagged = Object.prototype.hasOwnProperty.call(state.flaggedFields, field.key);
      const isPrompted = state.promptedFields.has(field.key);

      if (field.required) {
        reqTotal += 1;
        if (isFilled) reqFilled += 1;
      }

      const card = document.createElement('div');
      card.className = 'field-card';
      if (isFlagged) card.classList.add('flagged');
      else if (isFilled) card.classList.add('filled');
      else if (isPrompted) card.classList.add('prompted');

      const top = document.createElement('div');
      top.className = 'field-top';
      top.innerHTML = `
        <span class="field-name">${field.label}${field.required ? ' <span class="req-star">*</span>' : ''}</span>
        <span class="field-range">${field.min}–${field.max}"</span>
      `;

      const hindi = document.createElement('div');
      hindi.className = 'field-hindi';
      hindi.textContent = field.hindi;

      const wrap = document.createElement('div');
      wrap.className = 'field-input-wrap';

      const input = document.createElement('input');
      input.type = 'number';
      input.step = '0.25';
      input.className = 'field-input';
      input.placeholder = '—';
      input.value = isFlagged ? state.flaggedFields[field.key] : (isFilled ? val : '');
      input.addEventListener('change', (e) => {
        const num = parseFloat(e.target.value);
        if (Number.isNaN(num)) {
          delete state.values[field.key];
          delete state.flaggedFields[field.key];
        } else if (num < field.min || num > field.max) {
          showAmberConfirmation({
            fieldKey: field.key,
            label: field.label,
            value: num,
            min: field.min,
            max: field.max,
            suggestedFix: window.NaapParser.suggestFix(num, field.min, field.max)
          });
          return;
        } else {
          delete state.flaggedFields[field.key];
          state.promptedFields.delete(field.key);
          state.values[field.key] = num;
        }
        renderFields();
        updateSlip();
      });

      const unit = document.createElement('span');
      unit.className = 'unit-label';
      unit.textContent = 'in';

      wrap.appendChild(input);
      wrap.appendChild(unit);
      card.appendChild(top);
      card.appendChild(hindi);
      card.appendChild(wrap);
      dom.fieldsGrid.appendChild(card);
    });

    dom.progressText.textContent = `${reqFilled} / ${reqTotal} required filled`;
  }

  function buildSlipText() {
    const template = getActiveTemplate();
    const customer = dom.customerName.value.trim() || 'Walk-in Customer';
    const phone = dom.customerPhone.value.trim();
    const notes = dom.orderNotes.value.trim();
    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const lines = [
      `*NaapVoice Tailor Slip*`,
      `Date: ${dateStr}`,
      `Customer: ${customer}`,
      phone ? `Phone: ${phone}` : null,
      `Garment: ${template.label}`,
      `------------------------`
    ].filter(Boolean);

    let count = 0;
    template.fields.forEach((field) => {
      const val = state.values[field.key];
      if (val !== undefined && val !== '') {
        lines.push(`${field.label} (${field.hindi.split('/')[0].trim()}): ${val}"`);
        count += 1;
      }
    });

    if (count === 0) {
      lines.push('(No measurements entered yet)');
    }

    if (notes) {
      lines.push(`------------------------`);
      lines.push(`Notes: ${notes}`);
    }

    return lines.join('\n');
  }

  function updateSlip() {
    const text = buildSlipText();
    dom.slipPreview.textContent = text;

    const rawPhone = dom.customerPhone.value.replace(/\D/g, '');
    const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const encoded = encodeURIComponent(text);
    dom.whatsappLink.href = waPhone
      ? `https://wa.me/${waPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  }

  function clearCurrentForm() {
    state.values = {};
    state.flaggedFields = {};
    state.promptedFields.clear();
    state.pendingConfirmation = null;
    if (state.missingTimer) clearTimeout(state.missingTimer);
    dom.amberAlert.classList.add('hidden');
    dom.customerName.value = '';
    dom.customerPhone.value = '';
    dom.orderNotes.value = '';
    renderFields();
    updateSlip();
    speakReply('Cleared measurement book.');
  }

  function loadOrdersFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      state.orders = raw ? JSON.parse(raw) : [];
    } catch (_err) {
      state.orders = [];
    }
    renderOrders();
  }

  function saveCurrentOrder() {
    const template = getActiveTemplate();
    const hasValues = Object.keys(state.values).length > 0;
    if (!hasValues) {
      speakReply('Add at least one measurement before saving.');
      return;
    }

    const order = {
      id: `ord_${Date.now()}`,
      createdAt: new Date().toISOString(),
      templateId: template.id,
      templateLabel: template.label,
      customerName: dom.customerName.value.trim() || 'Walk-in Customer',
      customerPhone: dom.customerPhone.value.trim(),
      notes: dom.orderNotes.value.trim(),
      values: { ...state.values }
    };

    state.orders.unshift(order);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.orders));
    playChime('success');
    speakReply(`Saved ${template.label} order for ${order.customerName}.`);
    renderOrders();
  }

  function renderOrders() {
    const query = dom.registerSearch.value.trim().toLowerCase();
    const filtered = state.orders.filter((o) => {
      if (!query) return true;
      return (
        o.customerName.toLowerCase().includes(query) ||
        o.templateLabel.toLowerCase().includes(query) ||
        (o.customerPhone && o.customerPhone.includes(query))
      );
    });

    dom.orderCount.textContent = `${state.orders.length} saved`;
    dom.orderHistory.innerHTML = '';

    if (filtered.length === 0) {
      dom.orderHistory.innerHTML = '<p class="muted" style="font-size:0.84rem;">No saved orders yet.</p>';
      return;
    }

    filtered.forEach((order) => {
      const item = document.createElement('div');
      item.className = 'order-item';

      const dateStr = new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short'
      });

      const meta = document.createElement('div');
      meta.className = 'order-meta';
      meta.innerHTML = `
        <strong>${order.customerName} — ${order.templateLabel}</strong>
        <span>${dateStr} • ${Object.keys(order.values).length} measurements</span>
      `;

      const btns = document.createElement('div');
      btns.className = 'order-btns';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn btn-secondary btn-xs';
      loadBtn.textContent = 'Load';
      loadBtn.addEventListener('click', () => {
        switchTemplate(order.templateId);
        state.values = { ...order.values };
        dom.customerName.value = order.customerName;
        dom.customerPhone.value = order.customerPhone || '';
        dom.orderNotes.value = order.notes || '';
        renderFields();
        updateSlip();
        speakReply(`Loaded ${order.customerName}'s ${order.templateLabel}.`);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-ghost btn-xs';
      delBtn.textContent = '✕';
      delBtn.title = 'Delete order';
      delBtn.addEventListener('click', () => {
        state.orders = state.orders.filter((o) => o.id !== order.id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.orders));
        renderOrders();
      });

      btns.appendChild(loadBtn);
      btns.appendChild(delBtn);
      item.appendChild(meta);
      item.appendChild(btns);
      dom.orderHistory.appendChild(item);
    });
  }

  function switchTemplate(templateId) {
    if (!state.templates[templateId]) return;
    state.activeTemplateId = templateId;
    state.values = {};
    state.flaggedFields = {};
    state.promptedFields.clear();
    state.pendingConfirmation = null;
    dom.amberAlert.classList.add('hidden');

    dom.tabBtns.forEach((btn) => {
      const active = btn.dataset.template === templateId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    renderFields();
    updateSlip();
  }

  function setupSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      dom.micBtn.textContent = '🎙️ Mic Unsupported (Use Demo Chips)';
      dom.micBtn.disabled = true;
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last && last.isFinal) {
        processCommand(last[0].transcript);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        state.isListening = false;
        dom.micBtn.textContent = '🎙️ Start Voice (en-IN)';
        dom.micBtn.classList.remove('listening');
        updateStatusBadge();
        speakReply('Microphone permission denied. Use the No-Mic Demo chips above.');
      }
    };

    recognition.onend = () => {
      if (state.isListening) {
        try {
          recognition.start();
        } catch (_err) {
          state.isListening = false;
          updateStatusBadge();
        }
      }
    };

    state.recognition = recognition;
  }

  function toggleMic() {
    if (!state.recognition) return;
    if (state.isListening) {
      state.isListening = false;
      state.recognition.stop();
      dom.micBtn.textContent = '🎙️ Start Voice (en-IN)';
      dom.micBtn.classList.remove('listening');
      updateStatusBadge();
    } else {
      state.isListening = true;
      state.isPaused = false;
      try {
        state.recognition.start();
        dom.micBtn.textContent = '⏹️ Stop Voice';
        dom.micBtn.classList.add('listening');
        playChime('neutral');
        updateStatusBadge();
      } catch (_err) {
        state.isListening = false;
        updateStatusBadge();
      }
    }
  }

  async function init() {
    try {
      const res = await fetch('/api/templates');
      if (res.ok) {
        const data = await res.json();
        if (data && data.templates) state.templates = data.templates;
      }
    } catch (_err) {
      // Fallback templates already loaded
    }

    renderDemoChips();
    setupSpeechRecognition();
    loadOrdersFromStorage();
    renderFields();
    updateSlip();
    updateStatusBadge();

    dom.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTemplate(btn.dataset.template));
    });

    dom.micBtn.addEventListener('click', toggleMic);
    dom.pauseBtn.addEventListener('click', () => {
      processCommand(state.isPaused ? 'Resume' : 'Hold on');
    });
    dom.clearBtn.addEventListener('click', clearCurrentForm);

    dom.ttsToggleBtn.addEventListener('click', () => {
      state.ttsEnabled = !state.ttsEnabled;
      dom.ttsToggleBtn.textContent = state.ttsEnabled ? '🔊 Voice Replies: ON' : '🔇 Voice Replies: OFF';
    });

    dom.manualCommandForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = dom.manualCommandInput.value;
      dom.manualCommandInput.value = '';
      processCommand(val);
    });

    dom.amberYesBtn.addEventListener('click', () => resolveAmberConfirmation(true));
    dom.amberNoBtn.addEventListener('click', () => resolveAmberConfirmation(false));

    [dom.customerName, dom.customerPhone, dom.orderNotes].forEach((el) => {
      el.addEventListener('input', updateSlip);
    });

    dom.copySlipBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildSlipText());
        dom.copySlipBtn.textContent = '✅ Copied!';
        setTimeout(() => { dom.copySlipBtn.textContent = '📋 Copy'; }, 1500);
      } catch (_err) {
        speakReply('Copy failed. Please copy from the slip box.');
      }
    });

    dom.saveOrderBtn.addEventListener('click', saveCurrentOrder);
    dom.registerSearch.addEventListener('input', renderOrders);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
