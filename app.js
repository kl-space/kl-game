// ОСНОВНАЯ ЛОГИКА MINI APP «КОД ЛИЧНОСТИ | KL»

(function () {
  // 1. Инициализация Telegram WebApp SDK
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
    if (typeof tg.disableVerticalSwipes === "function") {
      tg.disableVerticalSwipes();
    }
    if (typeof tg.setHeaderColor === "function") {
      tg.setHeaderColor("#041226");
    }
    if (typeof tg.setBackgroundColor === "function") {
      tg.setBackgroundColor("#041226");
    }
  }

  // 2. Состояние приложения (сохраняется в localStorage)
  const STORAGE_KEY_DATE = "kl_birth_date_v3";
  const STORAGE_KEY_R12 = "kl_room12_unlocked_v2";
  const STORAGE_KEY_ACT1 = "kl_level1_activation_unlocked_v1";
  const STORAGE_KEY_CURRENT_LEVEL = "kl_current_level_v1";

  const savedDate = localStorage.getItem(STORAGE_KEY_DATE);
  const initialDate = savedDate !== null ? savedDate : (KL_CONFIG.defaultBirthDate || "");

  let state = {
    birthDate: initialDate,
    room12Unlocked: localStorage.getItem(STORAGE_KEY_R12) === "true",
    activationUnlocked: localStorage.getItem(STORAGE_KEY_ACT1) === "true",
    currentLevel: parseInt(localStorage.getItem(STORAGE_KEY_CURRENT_LEVEL) || "0", 10),
    calculated: null
  };

  // 3. Математика приведения к 22
  function reduceTo22(num) {
    let n = Math.abs(parseInt(num, 10)) || 0;
    while (n > 22) {
      n -= 22;
    }
    return n === 0 ? 22 : n;
  }

  // Расчёт всех Комнат по дате формата YYYY-MM-DD
  function calculateHouse(isoDate) {
    if (!isoDate || typeof isoDate !== "string") return null;
    const parts = isoDate.split("-");
    if (parts.length !== 3) return null;

    const yearStr = parts[0];
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    if (!yearStr || isNaN(month) || isNaN(day)) return null;

    const yearDigitsSum = yearStr
      .split("")
      .reduce((acc, ch) => acc + (parseInt(ch, 10) || 0), 0);

    const k1 = reduceTo22(day);
    const k2 = reduceTo22(month);
    const k3 = reduceTo22(yearDigitsSum);
    const k4 = reduceTo22(k1 + k2);
    const k5 = reduceTo22(k2 + k3);
    const k6 = reduceTo22(k4 + k5);

    // Скрытые для расчёта К7, К8 и Комната 12 (Бафф)
    const k7 = reduceTo22(k4 + k3);
    const k8 = reduceTo22(k2 + k6);
    const k12 = reduceTo22(k7 + k8);

    const personalKeysSet = new Set([k1, k2, k3, k4, k5, k6]);
    if (state.room12Unlocked) {
      personalKeysSet.add(k12);
    }

    return {
      formattedDate: `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}.${yearStr}`,
      k1,
      k2,
      k3,
      k4,
      k5,
      k6,
      k7,
      k8,
      k12,
      personalKeys: personalKeysSet
    };
  }

  // 4. Навигация между экранами
  const screens = document.querySelectorAll(".screen");
  const navButtons = document.querySelectorAll(".nav-btn");

  function showScreen(screenId) {
    screens.forEach((s) => s.classList.toggle("active", s.id === screenId));

    navButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.target === screenId);
    });

    if (screenId === "screen-path") {
      renderPathLevels();
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      showScreen(btn.dataset.target);
    });
  });

  document.querySelectorAll("[data-action='open-house']").forEach((el) => {
    el.addEventListener("click", () => {
      setCurrentLevel(0);
      showScreen("screen-house");
    });
  });

  document.querySelectorAll("[data-action='open-portal']").forEach((el) => {
    el.addEventListener("click", () => {
      closeModal("modal-activation-code");
      showScreen("screen-portal");
    });
  });

  // 5. Состояние уровней на экране «Путь» (0 — Исходник, 1 — Активация)
  const pathStatusEl = document.getElementById("path-current-status") || document.getElementById("path-status-label");
  const levelCards = document.querySelectorAll("[data-level]");
  const level0Card = document.querySelector("[data-level='0']");
  const level1Card = document.querySelector("[data-level='1']");

  function setCurrentLevel(levelNum) {
    state.currentLevel = levelNum;
    localStorage.setItem(STORAGE_KEY_CURRENT_LEVEL, String(levelNum));
    renderPathLevels();
  }

  function updateLevelCardVisual(card, levelNum) {
    if (!card) return;
    const isCurrent = state.currentLevel === levelNum;
    const isUnlocked = levelNum === 0 || (levelNum === 1 && state.activationUnlocked);

    card.classList.toggle("is-current", isCurrent);
    card.classList.toggle("is-active-frame", isCurrent);
    card.classList.toggle("is-unlocked", !isCurrent && isUnlocked);
    card.classList.toggle("is-open-frame", !isCurrent && isUnlocked);

    const badge = card.querySelector("[data-level-badge], .level-status-badge, .level-badge");
    if (badge) {
      if (isCurrent) {
        badge.textContent = "Ты здесь";
      } else if (isUnlocked) {
        badge.textContent = "Открыт";
      }
    }
  }

  function renderPathLevels() {
    updateLevelCardVisual(level0Card, 0);
    updateLevelCardVisual(level1Card, 1);

    if (pathStatusEl) {
      if (state.currentLevel === 1 && state.activationUnlocked) {
        pathStatusEl.textContent = "Уровень 1 • Активация";
      } else {
        pathStatusEl.textContent = "Уровень 0 • Исходник — вход в Пространство KL";
      }
    }
  }

  levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      const lvl = parseInt(card.dataset.level, 10);
      if (lvl === 0) {
        setCurrentLevel(0);
        showScreen("screen-house");
      } else if (lvl === 1) {
        if (state.activationUnlocked) {
          setCurrentLevel(1);
          const activationScreen = document.getElementById("screen-activation");
          if (activationScreen) {
            showScreen("screen-activation");
          } else {
            showScreen("screen-portal");
          }
        } else {
          const codeInput = document.getElementById("activation-code-input");
          const errorEl = document.getElementById("activation-code-error");
          if (codeInput) codeInput.value = "";
          if (errorEl) errorEl.textContent = "";
          openModal("modal-activation-code");
        }
      }
    });
  });

  const btnUnlockActivation = document.getElementById("btn-unlock-activation");
  if (btnUnlockActivation) {
    btnUnlockActivation.addEventListener("click", () => {
      const codeInput = document.getElementById("activation-code-input");
      const errorEl = document.getElementById("activation-code-error");
      const entered = codeInput ? codeInput.value.trim().toUpperCase() : "";
      const expected = (KL_CONFIG.activationAccessCode || "KL1").toUpperCase();

      if (entered && entered === expected) {
        state.activationUnlocked = true;
        localStorage.setItem(STORAGE_KEY_ACT1, "true");
        setCurrentLevel(1);
        closeModal("modal-activation-code");
        const activationScreen = document.getElementById("screen-activation");
        if (activationScreen) {
          showScreen("screen-activation");
        }
      } else if (errorEl) {
        errorEl.textContent = "Неверный код. Проверь сообщение от LiKo.";
      }
    });
  }

  // 6. Рендер Экрана 3 (Архитектура Дома)
  const dateInput = document.getElementById("birth-date-input");
  const displayDateEl = document.getElementById("display-birth-date");
  const mainRoomsGrid = document.getElementById("main-rooms-grid");
  const room12Tile = document.getElementById("room-12-tile");
  const room12Lock = document.getElementById("room-12-lock");
  const room12Title = document.getElementById("room-12-title");
  const room12Sub = document.getElementById("room-12-sub");
  const houseResultEl =
    document.getElementById("house-calculated-wrap") ||
    document.getElementById("house-result") ||
    document.getElementById("house-architecture-body");

  function setHouseBuiltVisibility(isBuilt) {
    if (houseResultEl) {
      houseResultEl.style.display = isBuilt ? "" : "none";
      houseResultEl.classList.toggle("hidden", !isBuilt);
    }
  }

  function renderHouse() {
    if (dateInput) {
      dateInput.value = state.birthDate || "";
    }

    state.calculated = calculateHouse(state.birthDate);
    if (!state.calculated) {
      setHouseBuiltVisibility(false);
      if (displayDateEl) {
        displayDateEl.textContent = "";
      }
      if (mainRoomsGrid) {
        mainRoomsGrid.innerHTML = "";
      }
      return;
    }

    setHouseBuiltVisibility(true);

    if (displayDateEl) {
      displayDateEl.textContent = state.calculated.formattedDate;
    }

    // Рендер 6 открытых комнат
    if (mainRoomsGrid) {
      mainRoomsGrid.innerHTML = "";
      MAIN_FLOOR_ROOMS.forEach((room) => {
        const keyNum = state.calculated[room.code];
        const keyData = KL_BASE_KEYS[keyNum];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "room-open-tile";
        btn.innerHTML = `
          <div class="room-tile-top">
            <div>
              <div class="room-num">КОМНАТА ${room.num}</div>
              <div class="room-title">${room.name}</div>
            </div>
            <div class="room-key-badge">
              <div class="room-roman">${keyData.roman}</div>
              <div class="room-key-name">${keyData.name}</div>
            </div>
          </div>
          <div class="room-desc">${room.desc}</div>
        `;

        btn.addEventListener("click", () => {
          openKeyModal(keyNum, `КОМНАТА ${room.num} • ${room.name}`, false);
        });

        mainRoomsGrid.appendChild(btn);
      });
    }

    // Обновление состояния Комнаты 12 • Бафф
    if (state.room12Unlocked && room12Tile) {
      const k12Data = KL_BASE_KEYS[state.calculated.k12];
      room12Tile.classList.remove("unlocked");
      room12Tile.classList.add("room12-open-tile");
      if (room12Lock) room12Lock.style.display = "none";
      if (room12Title) {
        room12Title.innerHTML = `
          <div class="room12-tile-num">КОМНАТА 12</div>
          <div class="room12-tile-name">БАФФ</div>
        `;
      }
      if (room12Sub) {
        room12Sub.innerHTML = `<span class="text-lime">${k12Data.roman}</span> <span class="text-cyan">• ${k12Data.name}</span>`;
      }
    } else if (room12Tile) {
      room12Tile.classList.remove("unlocked", "room12-open-tile");
      if (room12Lock) room12Lock.style.display = "inline-block";
      if (room12Title) room12Title.textContent = "12 БАФФ";
      if (room12Sub) room12Sub.textContent = "БОНУС КАПСУЛЫ";
    }
  }

  const btnBuildHouse = document.getElementById("btn-build-house");
  if (btnBuildHouse) {
    btnBuildHouse.addEventListener("click", () => {
      if (!dateInput || !dateInput.value) return;
      state.birthDate = dateInput.value;
      localStorage.setItem(STORAGE_KEY_DATE, state.birthDate);
      renderHouse();
      renderKeyBox();
    });
  }

  // Клик по Комнате 12 • Бафф
  if (room12Tile) {
    room12Tile.addEventListener("click", () => {
      if (state.room12Unlocked && state.calculated) {
        openKeyModal(state.calculated.k12, ROOM_12_CONFIG.roomTitle, true);
      } else {
        const r12Input = document.getElementById("room12-code-input");
        const r12Err = document.getElementById("room12-error");
        if (r12Input) r12Input.value = "";
        if (r12Err) r12Err.textContent = "";
        openModal("modal-room12");
      }
    });
  }

  // Проверка секретного кода Комнаты 12 (KL12)
  const btnUnlockRoom12 = document.getElementById("btn-unlock-room12");
  if (btnUnlockRoom12) {
    btnUnlockRoom12.addEventListener("click", () => {
      const inputVal = document.getElementById("room12-code-input").value.trim().toUpperCase();
      const errorEl = document.getElementById("room12-error");

      if (inputVal === ROOM_12_CONFIG.secretCode.toUpperCase()) {
        state.room12Unlocked = true;
        localStorage.setItem(STORAGE_KEY_R12, "true");
        closeModal("modal-room12");
        renderHouse();
        renderKeyBox();
        if (state.calculated) {
          openKeyModal(state.calculated.k12, ROOM_12_CONFIG.roomTitle, true);
        }
      } else {
        errorEl.textContent = "Неверный код. Проверь сообщение от LiKo в чате.";
      }
    });
  }

  // 7. Рендер Экрана 5 (Key Box • 22 Ключа)
  const keyboxGrid = document.getElementById("keybox-grid");

  function renderKeyBox() {
    if (!keyboxGrid) return;
    keyboxGrid.innerHTML = "";
    const personalSet = state.calculated ? state.calculated.personalKeys : new Set();

    for (let i = 1; i <= 22; i++) {
      const k = KL_BASE_KEYS[i];
      const isMine = personalSet.has(i);

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = `key-tile ${isMine ? "is-mine" : ""}`;
      tile.innerHTML = `
        <div class="key-tile-top">
          <span class="key-tile-roman">${k.roman}</span>
          ${isMine ? '<span class="key-mine-tag">ТВОЙ</span>' : ""}
        </div>
        <div class="key-tile-name">${k.name}</div>
      `;

      tile.addEventListener("click", () => {
        openKeyModal(i, "КЛЮЧ ПРОСТРАНСТВА KL", false);
      });

      keyboxGrid.appendChild(tile);
    }
  }

  // 8. Модальные окна (Правила, Комната 12, Код Активации, Карточка Ключа)
  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) {
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
    }
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) {
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    }
  }

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(btn.dataset.closeModal);
    });
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        closeModal(backdrop.id);
      }
    });
  });

  // Правила игры
  function renderRules() {
    const body = document.getElementById("rules-modal-body");
    if (!body) return;
    body.innerHTML = KL_RULES.map(
      (rule) => `
      <div class="info-block">
        <div class="info-block-title">${rule.title}</div>
        <div class="info-block-text">${rule.text}</div>
      </div>
    `
    ).join("");
  }

  const btnOpenRules = document.getElementById("btn-open-rules");
  if (btnOpenRules) {
    btnOpenRules.addEventListener("click", () => {
      openModal("modal-rules");
    });
  }

  // Карточка Ключа (строгая изоляция наборов расшифровок по уровням)
  function openKeyModal(keyNumber, contextText, isRoom12) {
    const baseKey = KL_BASE_KEYS[keyNumber];
    const contextEl = document.getElementById("key-modal-context");
    const titleEl = document.getElementById("key-modal-title");
    const bodyEl = document.getElementById("key-modal-body");

    if (isRoom12) {
      const custom12 =
        typeof ROOM_12_CUSTOM_KEYS !== "undefined" && ROOM_12_CUSTOM_KEYS[keyNumber]
          ? ROOM_12_CUSTOM_KEYS[keyNumber]
          : null;
      const cfg12 = typeof ROOM_12_CONFIG !== "undefined" ? ROOM_12_CONFIG : null;

      if (contextEl) {
        contextEl.textContent = cfg12 ? cfg12.roomTitle : "КОМНАТА 12 • БАФФ";
        contextEl.classList.add("room12-context-badge");
      }
      if (titleEl) {
        titleEl.textContent = "";
        titleEl.style.display = "none";
      }
      if (!custom12 || !cfg12) {
        bodyEl.innerHTML = `<div class="info-block"><div class="info-block-text">Данные Комнаты 12 • Бафф не загружены.</div></div>`;
        openModal("modal-key");
        return;
      }

      bodyEl.innerHTML = `
        <div class="room12-sheet">
          <p class="room12-intro">${cfg12.roomIntro}</p>

          <div class="room12-divider"></div>

          <div class="room12-key-frame">
            <div class="room12-key-name">${baseKey ? `${baseKey.roman} — ${baseKey.name}` : ""}</div>
          </div>

          <div class="room12-desc-frame">
            <div class="room12-item">
              <div class="room12-item-title">Сверхресурс при обнулении</div>
              <div class="room12-item-text">${custom12.overcharge}</div>
            </div>

            <div class="room12-item">
              <div class="room12-item-title room12-item-title--practice">ПРАКТИКА</div>
              <div class="room12-item-text">${custom12.practice}</div>
            </div>

            <div class="room12-item">
              <div class="room12-item-title">Точка усиления</div>
              <div class="room12-item-text">${custom12.boost}</div>
            </div>
          </div>

          <div class="room12-divider"></div>

          <div class="room12-outro">
            <div class="room12-outro-title">${cfg12.roomOutroTitle}</div>
            <p class="room12-outro-text">${cfg12.roomOutroText}</p>
          </div>

          <button type="button" id="btn-room12-portal" class="room12-portal-btn">${cfg12.portalLabel}</button>
        </div>
      `;

      const portalBtn = document.getElementById("btn-room12-portal");
      if (portalBtn) {
        portalBtn.addEventListener("click", () => {
          closeModal("modal-key");
          if (state.activationUnlocked && document.getElementById("screen-activation")) {
            setCurrentLevel(1);
            showScreen("screen-activation");
          } else {
            showScreen("screen-portal");
          }
        });
      }

      openModal("modal-key");
      return;
    }

    if (contextEl) {
      contextEl.textContent = contextText;
      contextEl.classList.remove("room12-context-badge");
    }

    if (titleEl && baseKey) {
      titleEl.style.display = "";
      titleEl.textContent = `${baseKey.roman} — ${baseKey.name}`;
    }

    const purposeItems = baseKey.purpose.map((p) => `<li>${p}</li>`).join("");

    bodyEl.innerHTML = `
      <div class="info-block">
        <div class="info-block-title">ФОРМУЛА КЛЮЧА</div>
        <div class="key-formula-text">${baseKey.formula}</div>
      </div>

      <div class="info-block">
        <div class="info-block-title">СУПЕРСИЛЫ</div>
        <div class="info-block-text">${baseKey.superpowers}</div>
      </div>

      <div class="info-block">
        <div class="info-block-title">ДЛЯ ЧЕГО ТЕБЕ ДАН КЛЮЧ</div>
        <ul class="key-purpose-list">${purposeItems}</ul>
        <div class="key-feature-line">
          <strong class="text-cyan">Фича ключа:</strong> <span class="key-feature-desc">${baseKey.feature}</span>
        </div>
      </div>

      <div class="info-block">
        <div class="info-block-title">В ЕДИНСТВЕ</div>
        <div class="info-block-text">${baseKey.unity}</div>
      </div>
    `;

    openModal("modal-key");
  }

  // 9. Оплата Активации (прямой переход на Lava.top без сброса на главную)
  const btnPayActivation = document.getElementById("btn-pay-activation");
  if (btnPayActivation) {
    btnPayActivation.addEventListener("click", () => {
      const url = KL_CONFIG.activationPaymentUrl;
      if (tg && typeof tg.openLink === "function") {
        tg.openLink(url);
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    });
  }

  // Первичный рендер
  renderRules();
  renderPathLevels();
  renderHouse();
  renderKeyBox();
})();
