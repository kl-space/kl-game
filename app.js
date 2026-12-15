// Основная логика Mini App «Код Личности | KL»

(function () {
  const STORAGE_KEYS = {
    dob: 'kl_user_dob_v2',
    activationUnlocked: 'kl_activation_unlocked_v2',
    room12Unlocked: 'kl_room12_unlocked_v2'
  };

  const state = {
    dob: localStorage.getItem(STORAGE_KEYS.dob) || '',
    activationUnlocked: localStorage.getItem(STORAGE_KEYS.activationUnlocked) === 'true',
    room12Unlocked: localStorage.getItem(STORAGE_KEYS.room12Unlocked) === 'true',
    roomKeys: []
  };

  // ==================== МАТЕМАТИКА KL (ПРИВЕДЕНИЕ К 1..22) ====================
  function reduceTo22(num) {
    let n = Math.abs(parseInt(num, 10)) || 22;
    while (n > 22) {
      n = String(n)
        .split('')
        .reduce((acc, d) => acc + parseInt(d, 10), 0);
    }
    return n === 0 ? 22 : n;
  }

  function sumDigits(str) {
    return String(str)
      .replace(/\D/g, '')
      .split('')
      .reduce((acc, d) => acc + parseInt(d, 10), 0);
  }

  function calculateHouseKeys(isoDate) {
    // isoDate: YYYY-MM-DD
    const parts = isoDate.split('-');
    if (parts.length !== 3) return null;
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];

    const k1 = reduceTo22(parseInt(day, 10)); // Комната 1: Фундамент
    const k2 = reduceTo22(parseInt(month, 10)); // Комната 2: Рост
    const k3 = reduceTo22(sumDigits(year)); // Комната 3: Прогресс
    const k4 = reduceTo22(k1 + k2 + k3); // Комната 4: Тайник
    const k5 = reduceTo22(k1 + k2 + k3 + k4); // Комната 5: Ценности
    const k6 = reduceTo22(k1 + k4); // Комната 6: Чит-код

    return [k1, k2, k3, k4, k5, k6];
  }

  function formatDisplayDate(isoDate) {
    const [y, m, d] = isoDate.split('-');
    return `${d}.${m}.${y}`;
  }

  function getKeyObj(id) {
    return KL_KEYS.find((k) => k.id === id) || KL_KEYS[0];
  }

  // ==================== НАВИГАЦИЯ ПО ЭКРАНАМ ====================
  const screens = document.querySelectorAll('.screen');
  const navButtons = document.querySelectorAll('.nav-btn');

  function showScreen(screenId, activeTabId) {
    screens.forEach((s) => s.classList.remove('active'));
    const target = document.getElementById(screenId);
    if (target) target.classList.add('active');

    const tabToHighlight = activeTabId || screenId;
    navButtons.forEach((btn) => {
      if (btn.dataset.target === tabToHighlight) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      showScreen(btn.dataset.target, btn.dataset.target);
    });
  });

  // ==================== ДИНАМИЧЕСКИЕ РАМКИ УРОВНЕЙ НА ЭКРАНЕ «ПУТЬ» ====================
  function updatePathLevelsUI() {
    const card0 = document.getElementById('card-level-0');
    const badge0 = document.getElementById('badge-level-0');
    const card1 = document.getElementById('card-level-1');
    const badge1 = document.getElementById('badge-level-1');

    if (state.activationUnlocked) {
      // Уровень 0 становится Открытым (бирюзовая рамка)
      card0.classList.remove('is-current');
      card0.classList.add('is-opened');
      badge0.className = 'level-badge badge-opened';
      badge0.textContent = 'Открыт';

      // Уровень 1 получает салатовую рамку «Ты здесь»
      card1.classList.remove('is-available');
      card1.classList.add('is-current');
      badge1.className = 'level-badge badge-current';
      badge1.textContent = 'Ты здесь';
    } else {
      // Уровень 0 в салатовой рамке «Ты здесь»
      card0.classList.remove('is-opened');
      card0.classList.add('is-current');
      badge0.className = 'level-badge badge-current';
      badge0.textContent = 'Ты здесь';

      // Уровень 1 в бирюзовой рамке «Доступен»
      card1.classList.remove('is-current');
      card1.classList.add('is-available');
      badge1.className = 'level-badge badge-available';
      badge1.textContent = 'Доступен';
    }
  }

  // Клик по Уровню 0 -> Архитектура твоего Дома
  document.getElementById('card-level-0').addEventListener('click', () => {
    showScreen('screen-house', 'screen-path');
  });

  // Клик по Уровню 1 -> если открыт, сразу в контент Уровня 1; если нет -> модалка ввода кода
  document.getElementById('card-level-1').addEventListener('click', () => {
    if (state.activationUnlocked) {
      renderActivationScreen();
      showScreen('screen-activation', 'screen-path');
    } else {
      openModal('modal-activation-access');
    }
  });

  // ==================== РЕНДЕР ДОМА (УРОВЕНЬ 0) ====================
  const dobInput = document.getElementById('dob-input');
  const houseResult = document.getElementById('house-result');
  const mainRoomsGrid = document.getElementById('main-rooms-grid');

  function renderHouse(isoDate) {
    const keys = calculateHouseKeys(isoDate);
    if (!keys) return;

    state.roomKeys = keys;
    document.getElementById('artifact-date-display').textContent = formatDisplayDate(isoDate);

    mainRoomsGrid.innerHTML = '';
    KL_ROOMS_META.forEach((room, idx) => {
      const keyObj = getKeyObj(keys[idx]);
      const card = document.createElement('article');
      card.className = 'room-card';
      card.innerHTML = `
        <div class="room-card-top">
          <div>
            <div class="room-num-label">${room.numLabel}</div>
            <div class="room-title">${room.title}</div>
          </div>
          <div class="room-key-box">
            <div class="room-roman">${keyObj.roman}</div>
            <div class="room-key-name">${keyObj.name}</div>
          </div>
        </div>
        <p class="room-meaning">${room.meaning}</p>
      `;
      card.addEventListener('click', () => openKeyModal(keyObj.id, `${room.numLabel} • ${room.title}`));
      mainRoomsGrid.appendChild(card);
    });

    updateRoom12UI();
    houseResult.classList.remove('hidden');
    renderKeyBox();
  }

  document.getElementById('btn-build-house').addEventListener('click', () => {
    const val = dobInput.value;
    if (!val) {
      dobInput.focus();
      return;
    }
    state.dob = val;
    localStorage.setItem(STORAGE_KEYS.dob, val);
    renderHouse(val);
  });

  document.getElementById('btn-to-portal').addEventListener('click', () => {
    showScreen('screen-portal', 'screen-path');
  });

  document.getElementById('btn-portal-to-house').addEventListener('click', () => {
    showScreen('screen-house', 'screen-path');
  });

  document.getElementById('btn-back-to-path').addEventListener('click', () => {
    showScreen('screen-path', 'screen-path');
  });

  // ==================== KEY BOX (22 КЛЮЧА) ====================
  function renderKeyBox() {
    const grid = document.getElementById('keybox-grid');
    if (!grid) return;

    const uniquePersonal = new Set(state.roomKeys);
    grid.innerHTML = '';

    KL_KEYS.forEach((k) => {
      const isPersonal = uniquePersonal.has(k.id);
      const card = document.createElement('article');
      card.className = `keybox-card${isPersonal ? ' is-personal' : ''}`;
      card.innerHTML = `
        <div class="keybox-top">
          <span class="keybox-roman">${k.roman}</span>
          ${isPersonal ? '<span class="keybox-own-tag">ТВОЙ</span>' : ''}
        </div>
        <div class="keybox-name">${k.name}</div>
      `;
      card.addEventListener('click', () => openKeyModal(k.id, 'КЛЮЧ ПРОСТРАНСТВА KL'));
      grid.appendChild(card);
    });
  }

  // ==================== КОНТЕНТ УРОВНЯ 1 • АКТИВАЦИЯ ====================
  function renderActivationScreen() {
    const container = document.getElementById('activation-content-container');
    const keys = state.roomKeys.length === 6 ? state.roomKeys : [1, 2, 3, 4, 5, 6];
    const financeRoomIndices = [0, 1, 4]; // Комнаты 1, 2 и 5

    container.innerHTML = '';

    if (!state.dob) {
      const notice = document.createElement('div');
      notice.className = 'act-room-card';
      notice.innerHTML = `
        <div class="act-room-title" style="margin-bottom:6px;">Сначала построй свой Дом</div>
        <p class="act-text" style="margin-bottom:12px;">Чтобы увидеть персональную расшифровку Комнат 1, 2 и 5 по твоим Ключам, введи дату рождения в Уровне 0 • Исходник.</p>
        <button type="button" class="btn-lime btn-full-cta" id="btn-act-to-dob">Перейти к расчёту Дома</button>
      `;
      container.appendChild(notice);
      document.getElementById('btn-act-to-dob').addEventListener('click', () => {
        showScreen('screen-house', 'screen-path');
      });
      return;
    }

    financeRoomIndices.forEach((idx) => {
      const room = KL_ROOMS_META[idx];
      const keyObj = getKeyObj(keys[idx]);
      const card = document.createElement('article');
      card.className = 'act-room-card';
      card.innerHTML = `
        <div class="act-room-header">
          <div class="act-room-title">${room.numLabel} • ${room.title}</div>
          <div class="act-room-key">${keyObj.roman} ${keyObj.name}</div>
        </div>
        <div class="act-section-label">Твой формат дохода и реализации:</div>
        <p class="act-text">${keyObj.activation.income}</p>
        <div class="act-section-label">Точки утечки ресурса и искажения:</div>
        <p class="act-text">${keyObj.activation.leak}</p>
      `;
      container.appendChild(card);
    });
  }

  // ==================== ЯЗЫК ДОМА (ГЛОССАРИЙ) ====================
  function renderGlossary() {
    const container = document.getElementById('glossary-container');
    if (!container) return;
    container.innerHTML = '';
    KL_GLOSSARY.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'glossary-card';
      card.innerHTML = `
        <h3 class="glossary-term">${item.term}</h3>
        <p class="glossary-def">${item.def}</p>
      `;
      container.appendChild(card);
    });
  }

  // ==================== МОДАЛЬНЫЕ ОКНА ====================
  const backdrop = document.getElementById('modal-backdrop');
  const allModals = document.querySelectorAll('.modal-card');

  function openModal(modalId) {
    allModals.forEach((m) => m.classList.add('hidden'));
    const target = document.getElementById(modalId);
    if (target) {
      target.classList.remove('hidden');
      backdrop.classList.remove('hidden');
    }
  }

  function closeAllModals() {
    backdrop.classList.add('hidden');
    allModals.forEach((m) => m.classList.add('hidden'));
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAllModals();
  });

  function openKeyModal(keyId, kickerText) {
    const k = getKeyObj(keyId);
    document.getElementById('modal-key-kicker').textContent = kickerText || 'КЛЮЧ ПРОСТРАНСТВА KL';
    document.getElementById('modal-key-title').textContent = `${k.roman} — ${k.name}`;

    const purposeItems = k.purpose.map((p) => `<li>${p}</li>`).join('');
    document.getElementById('modal-key-body').innerHTML = `
      <div class="modal-block">
        <div class="modal-block-title">ФОРМУЛА КЛЮЧА</div>
        <div class="modal-formula">${k.formula}</div>
      </div>
      <div class="modal-block">
        <div class="modal-block-title">СУПЕРСИЛЫ</div>
        <div class="act-text">${k.superpowers}</div>
      </div>
      <div class="modal-block">
        <div class="modal-block-title">ДЛЯ ЧЕГО ТЕБЕ ДАН КЛЮЧ</div>
        <ul class="modal-list">${purposeItems}</ul>
        <div class="key-feature-box">
          <span class="key-feature-label">Фича ключа:</span> ${k.feature}
        </div>
      </div>
      <div class="modal-block">
        <div class="modal-block-title">В ЕДИНСТВЕ</div>
        <div class="act-text">${k.unity}</div>
      </div>
    `;
    openModal('modal-key');
  }

  // Модалка кода доступа в Уровень 1 • Активация
  const actInput = document.getElementById('activation-code-input');
  const actError = document.getElementById('activation-code-error');

  document.getElementById('btn-submit-activation-code').addEventListener('click', () => {
    const code = actInput.value.trim().toUpperCase();
    if (KL_ACCESS_CODES.activation.includes(code)) {
      state.activationUnlocked = true;
      localStorage.setItem(STORAGE_KEYS.activationUnlocked, 'true');
      actError.classList.add('hidden');
      actInput.value = '';
      updatePathLevelsUI();
      closeAllModals();
      renderActivationScreen();
      showScreen('screen-activation', 'screen-path');
    } else {
      actError.classList.remove('hidden');
    }
  });

  document.getElementById('btn-modal-make-transition').addEventListener('click', () => {
    closeAllModals();
    showScreen('screen-portal', 'screen-path');
  });

  // Модалка Комнаты 12 (Бафф)
  function updateRoom12UI() {
    const trigger = document.getElementById('btn-room-12');
    const lock = document.getElementById('room-12-lock');
    const sub = document.getElementById('room-12-sub');
    if (state.room12Unlocked) {
      trigger.classList.add('unlocked');
      lock.textContent = '✦';
      sub.textContent = 'ОТКРЫТ';
      sub.style.color = '#78E825';
    }
  }

  document.getElementById('btn-room-12').addEventListener('click', () => {
    if (state.room12Unlocked) {
      const buffId = state.roomKeys.length === 6 ? reduceTo22(state.roomKeys[0] + state.roomKeys[4]) : 19;
      openKeyModal(buffId, 'КОМНАТА 12 • БАФФ (СВЕРХРЕСУРС)');
    } else {
      openModal('modal-room12');
    }
  });

  const room12Input = document.getElementById('room12-code-input');
  const room12Error = document.getElementById('room12-code-error');

  document.getElementById('btn-submit-room12').addEventListener('click', () => {
    const code = room12Input.value.trim().toUpperCase();
    if (KL_ACCESS_CODES.room12.includes(code)) {
      state.room12Unlocked = true;
      localStorage.setItem(STORAGE_KEYS.room12Unlocked, 'true');
      room12Error.classList.add('hidden');
      room12Input.value = '';
      updateRoom12UI();
      closeAllModals();
      const buffId = state.roomKeys.length === 6 ? reduceTo22(state.roomKeys[0] + state.roomKeys[4]) : 19;
      openKeyModal(buffId, 'КОМНАТА 12 • БАФФ (СВЕРХРЕСУРС)');
    } else {
      room12Error.classList.remove('hidden');
    }
  });

  // Модалка правил игры
  document.getElementById('btn-rules').addEventListener('click', () => {
    document.getElementById('modal-rules-body').innerHTML = KL_RULES_HTML;
    openModal('modal-rules');
  });

  // ==================== ГЕНЕРАЦИЯ 10-СТРОЧНЫХ МАТРИЦ (БЕЗ ВИНЬЕТКИ) ====================
  function initGlitchMatrices() {
    const classifiedLines = [
      '0xKL // UNIVERSE_SECTOR_01 // SEALED // ',
      'ARCHITECT_ACCESS // 22-II-XII // HASH_LOCK // ',
      'SECTOR_HIDDEN // QUANTUM_NODE // 0xKL // ',
      'DEEP_OCEAN_PROTOCOL // ENCRYPTED // 0xKL // ',
      'KEY_MATRIX // 19_20_21 // LOCKED_ZONE // ',
      'PROOF_OF_AUTHOR // LIKO_NODE // 0xKL // ',
      'QUANTUM_SEAL // 22-XVII-X // 0xKL // ',
      'ACCESS_BEYOND_FIELD // 09_10_11 // SEALED // ',
      'SYSTEM_INTEGRITY // VERIFIED // 0xKL // ',
      'UNIVERSE_CORE // 15_16_17_18 // HASH_LOCK // '
    ];

    const hiddenFloorLines = [
      '0xKL // 22-II-XII // NODE_09 // SEALED // ',
      'AI_LIKO_CORE // 10_11_15 // HASH_LOCK // ',
      'SYNTHESIS_READY // 16_17_18 // 0xKL // ',
      'KEY_MATRIX // 19_20_21 // ENCRYPTED // ',
      'PROOF_OF_TRANSFORMATION // 0xKL // ',
      'SECTOR_HIDDEN // ACCESS_AI_LIKO // ',
      '0xKL // 09-10-11-15-16-17-18-19-20-21 // ',
      'SYSTEM_INTEGRITY // VERIFIED // 0xKL // ',
      'DEEP_OCEAN_PROTOCOL // LIKO_NODE // ',
      'QUANTUM_SEAL // 22-XVII-X // 0xKL // '
    ];

    document.querySelectorAll('.glitch-matrix').forEach((container) => {
      const type = container.dataset.matrix;
      const lines = type === 'hidden-floor' ? hiddenFloorLines : classifiedLines;
      container.innerHTML = '';

      lines.forEach((lineText, idx) => {
        const row = document.createElement('div');
        const dirClass = idx % 2 === 0 ? 'dir-left' : 'dir-right';
        const rgbClass = idx % 3 === 1 ? ' glitch-rgb' : '';
        row.className = `matrix-row ${dirClass}${rgbClass}`;
        row.style.animationDelay = `${(idx * 0.37).toFixed(2)}s`;

        const repeated = lineText.repeat(6);
        row.innerHTML = `<span class="matrix-track">${repeated}</span>`;
        container.appendChild(row);
      });
    });
  }

  // ==================== ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ ====================
  function init() {
    initGlitchMatrices();
    renderGlossary();
    updatePathLevelsUI();

    if (state.dob) {
      dobInput.value = state.dob;
      renderHouse(state.dob);
    } else {
      dobInput.value = '';
      houseResult.classList.add('hidden');
      renderKeyBox();
    }
  }

  init();
})();
