// =========================================================
// КОД ЛИЧНОСТИ | KL — Логика приложения, расчёты и состояния
// =========================================================

(function () {
  const STORAGE_KEYS = {
    dob: "kl_user_dob",
    activationUnlocked: "kl_activation_unlocked",
    room12Unlocked: "kl_room12_unlocked"
  };

  let state = {
    dob: localStorage.getItem(STORAGE_KEYS.dob) || "",
    activationUnlocked: localStorage.getItem(STORAGE_KEYS.activationUnlocked) === "true",
    room12Unlocked: localStorage.getItem(STORAGE_KEYS.room12Unlocked) === "true",
    calculatedRooms: null
  };

  // --- Утилита приведения числа к диапазону 1..22 ---
  function reduceTo22(num) {
    let n = Math.abs(parseInt(num, 10));
    while (n > 22) {
      n = String(n)
        .split("")
        .reduce((acc, d) => acc + parseInt(d, 10), 0);
    }
    return n === 0 ? 22 : n;
  }

  // --- Расчёт базовых комнат Дома по дате рождения (YYYY-MM-DD) ---
  function calculateHouse(dobStr) {
    if (!dobStr) return null;
    const parts = dobStr.split("-");
    if (parts.length !== 3) return null;

    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    const yearSum = String(year)
      .split("")
      .reduce((acc, d) => acc + parseInt(d, 10), 0);

    const r1 = reduceTo22(day); // Фундамент
    const r2 = reduceTo22(month); // Рост
    const r3 = reduceTo22(yearSum); // Прогресс
    const r4 = reduceTo22(r1 + r2 + r3); // Тайник
    const r5 = reduceTo22(r1 + r2 + r3 + r4); // Ценности
    const r6 = reduceTo22(r1 + r3); // Чит-код
    const r12 = reduceTo22(r4 + r5); // Бафф (Комната 12)

    return {
      1: r1,
      2: r2,
      3: r3,
      4: r4,
      5: r5,
      6: r6,
      12: r12
    };
  }

  function formatDateRu(dobStr) {
    const [y, m, d] = dobStr.split("-");
    return `${d}.${m}.${y}`;
  }

  // --- Навигация между экранами ---
  function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    const target = document.getElementById(screenId);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      if (btn.dataset.target === screenId) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // --- Генерация 10-строчных матриц для Скрытого этажа и Секторов ---
  function initMatrices() {
    const hiddenFloorLines = [
      "0xKL // 22-II-XII // NODE_09 // SEALED //",
      "AI_LIKO_CORE // 10_11_15 // HASH_LOCK //",
      "SYNTHESIS_READY // 16_17_18 // 0xKL //",
      "KEY_MATRIX // 19_20_21 // ENCRYPTED //",
      "PROOF_OF_TRANSFORMATION // 0xKL //",
      "SECTOR_HIDDEN // ACCESS_AI_LIKO //",
      "0xKL // 09-10-11-15-16-17-18-19-20-21 //",
      "SYSTEM_INTEGRITY // VERIFIED // 0xKL //",
      "DEEP_OCEAN_PROTOCOL // LIKO_NODE //",
      "QUANTUM_SEAL // 22-XVII-X // 0xKL //"
    ];

    const sectorLines = [
      "0xKL // UNIVERSE_SECTOR_01 // SEALED //",
      "ARCHITECT_ACCESS // 22-II-XII // HASH_LOCK //",
      "SECTOR_HIDDEN // QUANTUM_NODE // 0xKL //",
      "DEEP_OCEAN_PROTOCOL // ENCRYPTED // 0xKL //",
      "KEY_MATRIX // 19_20_21 // LOCKED_ZONE //",
      "PROOF_OF_AUTHOR // LIKO_NODE // 0xKL //",
      "QUANTUM_SEAL // 22-XVII-X // 0xKL //",
      "ACCESS_BEYOND_FIELD // 09_10_11 // SEALED //",
      "SYSTEM_INTEGRITY // VERIFIED // 0xKL //",
      "UNIVERSE_CORE // 15_16_17_18 // HASH_LOCK //"
    ];

    document.querySelectorAll(".matrix-bg").forEach((container) => {
      const type = container.dataset.matrix;
      const lines = type === "hidden-floor" ? hiddenFloorLines : sectorLines;
      container.innerHTML = "";

      lines.forEach((lineText, idx) => {
        const row = document.createElement("div");
        row.className = `matrix-row ${idx % 2 === 0 ? "dir-left" : "dir-right"}`;
        row.style.animationDelay = `${(idx * 0.35).toFixed(2)}s`;

        const track = document.createElement("span");
        track.className = "matrix-track";
        const repeated = `${lineText} ${lineText} ${lineText} ${lineText}`;
        track.textContent = `${repeated} ${repeated}`;

        row.appendChild(track);
        container.appendChild(row);
      });
    });
  }

  // --- Обновление карточек уровней на экране «Путь» ---
  function syncPathLevelsUI() {
    const card0 = document.getElementById("card-level-0");
    const badge0 = document.getElementById("badge-level-0");
    const card1 = document.getElementById("card-level-1");
    const badge1 = document.getElementById("badge-level-1");

    if (state.activationUnlocked) {
      // Уровень 0 -> Открыт (бирюзовая рамка)
      card0.classList.remove("level-active");
      card0.classList.add("level-open");
      badge0.className = "status-badge badge-cyan";
      badge0.textContent = "Открыт";

      // Уровень 1 -> Активный (салатовая рамка)
      card1.classList.remove("level-available", "level-open");
      card1.classList.add("level-active");
      badge1.className = "status-badge badge-lime";
      badge1.textContent = "Ты здесь";
    } else {
      // Уровень 0 -> Активный (салатовая рамка)
      card0.classList.remove("level-open");
      card0.classList.add("level-active");
      badge0.className = "status-badge badge-lime";
      badge0.textContent = "Ты здесь";

      // Уровень 1 -> Доступен (бирюзовая рамка)
      card1.classList.remove("level-active");
      card1.classList.add("level-available");
      badge1.className = "status-badge badge-cyan";
      badge1.textContent = "Доступен";
    }
  }

  // --- Отрисовка Дома по дате рождения ---
  function renderHouse(dobStr, persist = true) {
    const rooms = calculateHouse(dobStr);
    if (!rooms) return;

    state.dob = dobStr;
    state.calculatedRooms = rooms;
    if (persist) {
      localStorage.setItem(STORAGE_KEYS.dob, dobStr);
    }

    document.getElementById("artifact-date-display").textContent = formatDateRu(dobStr);

    [1, 2, 3, 4, 5, 6].forEach((roomNum) => {
      const keyId = rooms[roomNum];
      const keyData = KL_KEYS[keyId];
      document.getElementById(`room-${roomNum}-roman`).textContent = keyData.roman;
      document.getElementById(`room-${roomNum}-keyname`).textContent = keyData.name;
    });

    syncRoom12UI();
    document.getElementById("house-result-container").classList.remove("hidden");
    renderKeyBox();
    renderActivationContent();
  }

  function syncRoom12UI() {
    const card12 = document.getElementById("room-12-card");
    const lock12 = document.getElementById("room-12-lock");
    const roman12 = document.getElementById("room-12-roman");
    const sub12 = document.getElementById("room-12-sub");

    if (state.room12Unlocked && state.calculatedRooms) {
      const keyData = KL_KEYS[state.calculatedRooms[12]];
      card12.classList.add("unlocked");
      lock12.classList.add("hidden");
      roman12.classList.remove("hidden");
      roman12.textContent = keyData.roman;
      sub12.textContent = keyData.name;
      sub12.classList.add("text-cyan");
    } else {
      card12.classList.remove("unlocked");
      lock12.classList.remove("hidden");
      roman12.classList.add("hidden");
      sub12.textContent = "БОНУС КАПСУЛЫ";
      sub12.classList.remove("text-cyan");
    }
  }

  // --- Открытие модалки Ключа ---
  function openKeyModal(keyId, customKicker) {
    const keyData = KL_KEYS[keyId];
    if (!keyData) return;

    document.getElementById("modal-key-kicker").textContent =
      customKicker || "КЛЮЧ ПРОСТРАНСТВА KL";
    document.getElementById("modal-key-title").textContent = `${keyData.roman} — ${keyData.name}`;
    document.getElementById("modal-key-formula").textContent = keyData.formula;
    document.getElementById("modal-key-powers").textContent = keyData.powers;

    const ul = document.getElementById("modal-key-purpose");
    ul.innerHTML = "";
    keyData.purpose.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });

    document.getElementById("modal-key-feature").textContent = ` ${keyData.feature}`;
    document.getElementById("modal-key-unity").textContent = keyData.unity;

    document.getElementById("modal-key").classList.remove("hidden");
  }

  // --- Отрисовка экрана Key Box ---
  function renderKeyBox() {
    const grid = document.getElementById("keybox-grid");
    grid.innerHTML = "";

    const userKeyIds = new Set();
    if (state.calculatedRooms) {
      [1, 2, 3, 4, 5, 6].forEach((r) => userKeyIds.add(state.calculatedRooms[r]));
      if (state.room12Unlocked) {
        userKeyIds.add(state.calculatedRooms[12]);
      }
    }

    for (let id = 1; id <= 22; id++) {
      const k = KL_KEYS[id];
      const isYours = userKeyIds.has(id);

      const card = document.createElement("div");
      card.className = `keybox-card ${isYours ? "is-yours" : ""}`;
      card.innerHTML = `
        <div class="keybox-top">
          <span class="keybox-roman">${k.roman}</span>
          ${isYours ? '<span class="yours-tag">ТВОЙ</span>' : ""}
        </div>
        <div class="keybox-name">${k.name}</div>
      `;
      card.addEventListener("click", () => {
        openKeyModal(id, isYours ? "ТВОЙ ЛИЧНЫЙ КЛЮЧ • KL" : "КЛЮЧ ПРОСТРАНСТВА KL");
      });
      grid.appendChild(card);
    }
  }

  // --- Отрисовка Глоссария (Язык Дома) ---
  function renderGlossary() {
    const list = document.getElementById("glossary-list");
    list.innerHTML = "";
    KL_GLOSSARY.forEach((item) => {
      const card = document.createElement("div");
      card.className = "card glossary-card";
      card.innerHTML = `
        <div class="glossary-term">${item.term}</div>
        <div class="glossary-def">${item.def}</div>
      `;
      list.appendChild(card);
    });
  }

  // --- Отрисовка контента Уровня 1 • Активация ---
  function renderActivationContent() {
    const container = document.getElementById("activation-rooms-list");
    container.innerHTML = "";

    const roomConfigs = [
      {
        num: 1,
        title: "КОМНАТА 1 • ФУНДАМЕНТ",
        subtitle: "Твоя базовая опора, проявления и точка сборки дохода"
      },
      {
        num: 2,
        title: "КОМНАТА 2 • РОСТ",
        subtitle: "Главные уроки, зоны роста и искажения, блокирующие масштаб"
      },
      {
        num: 5,
        title: "КОМНАТА 5 • ЦЕННОСТИ",
        subtitle: "За что мир готов платить тебе и где происходят утечки ресурса"
      }
    ];

    roomConfigs.forEach((rc) => {
      const keyId = state.calculatedRooms ? state.calculatedRooms[rc.num] : null;
      const keyData = keyId ? KL_KEYS[keyId] : null;

      const card = document.createElement("div");
      card.className = "card activation-room-card";
      card.innerHTML = `
        <div class="level-top">
          <div class="floor-title text-cyan">${rc.title}</div>
          <span class="status-badge badge-lime">${keyData ? `${keyData.roman} • ${keyData.name}` : "Введи дату в Исходнике"}</span>
        </div>
        <p class="level-desc">${rc.subtitle}</p>
      `;

      card.addEventListener("click", () => {
        if (keyId) {
          openKeyModal(keyId, `${rc.title} • ДЕШИФРОВКА`);
        } else {
          showScreen("screen-house");
        }
      });

      container.appendChild(card);
    });
  }

  // --- Инициализация всех событий ---
  function bindEvents() {
    // Нижняя навигация
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        showScreen(btn.dataset.target);
      });
    });

    // Клик по Уровню 0 (Исходник) на экране Путь
    document.getElementById("card-level-0").addEventListener("click", () => {
      showScreen("screen-house");
    });

    // Клик по Уровню 1 (Активация) на экране Путь
    document.getElementById("card-level-1").addEventListener("click", () => {
      if (state.activationUnlocked) {
        showScreen("screen-activation");
      } else {
        document.getElementById("activation-code-input").value = "";
        document.getElementById("activation-code-error").classList.add("hidden");
        document.getElementById("modal-activation-access").classList.remove("hidden");
      }
    });

    // Подтверждение кода доступа к Активации
    document.getElementById("btn-submit-activation-code").addEventListener("click", () => {
      const val = document.getElementById("activation-code-input").value.trim().toUpperCase();
      if (KL_CONFIG.activationCodes.includes(val)) {
        state.activationUnlocked = true;
        localStorage.setItem(STORAGE_KEYS.activationUnlocked, "true");
        syncPathLevelsUI();
        document.getElementById("modal-activation-access").classList.add("hidden");
        showScreen("screen-activation");
      } else {
        document.getElementById("activation-code-error").classList.remove("hidden");
      }
    });

    // Кнопка «Сделать переход» в модалке Активации -> экран Портал в Активацию
    document.getElementById("btn-modal-make-transition").addEventListener("click", () => {
      document.getElementById("modal-activation-access").classList.add("hidden");
      showScreen("screen-portal");
    });

    // Кнопка «Построить» на экране Исходник
    document.getElementById("btn-build-house").addEventListener("click", () => {
      const dobInput = document.getElementById("dob-input");
      if (!dobInput.value) {
        dobInput.focus();
        return;
      }
      renderHouse(dobInput.value, true);
    });

    // Клики по Комнатам 1-6 в Доме
    document.querySelectorAll(".room-card").forEach((card) => {
      card.addEventListener("click", () => {
        if (!state.calculatedRooms) return;
        const roomNum = parseInt(card.dataset.room, 10);
        const roomTitle = card.querySelector(".room-name").textContent;
        const keyId = state.calculatedRooms[roomNum];
        openKeyModal(keyId, `КОМНАТА ${roomNum} • ${roomTitle}`);
      });
    });

    // Клик по Комнате 12 (Бафф)
    document.getElementById("room-12-card").addEventListener("click", () => {
      if (!state.calculatedRooms) return;
      if (state.room12Unlocked) {
        openKeyModal(state.calculatedRooms[12], "КОМНАТА 12 • БАФФ");
      } else {
        document.getElementById("room12-code-input").value = "";
        document.getElementById("room12-code-error").classList.add("hidden");
        document.getElementById("modal-room-12").classList.remove("hidden");
      }
    });

    // Подтверждение ключа от Комнаты 12
    document.getElementById("btn-submit-room12").addEventListener("click", () => {
      if (!state.calculatedRooms) return;
      const val = document.getElementById("room12-code-input").value.trim().toUpperCase();
      const expectedKey = KL_KEYS[state.calculatedRooms[12]];
      const validTokens = [
        expectedKey.roman,
        expectedKey.name,
        String(state.calculatedRooms[12]),
        "BUFF12",
        "KL12"
      ];

      if (validTokens.includes(val)) {
        state.room12Unlocked = true;
        localStorage.setItem(STORAGE_KEYS.room12Unlocked, "true");
        syncRoom12UI();
        renderKeyBox();
        document.getElementById("modal-room-12").classList.add("hidden");
        openKeyModal(state.calculatedRooms[12], "КОМНАТА 12 • БАФФ");
      } else {
        document.getElementById("room12-code-error").classList.remove("hidden");
      }
    });

    // Переход из Дома на Портал в Активацию
    document.getElementById("btn-to-portal").addEventListener("click", () => {
      showScreen("screen-portal");
    });

    // Переход из Шага 1 Портала в «Архитектура твоего Дома»
    document.getElementById("btn-portal-to-house").addEventListener("click", () => {
      showScreen("screen-house");
    });

    // Возврат с экрана Активации на карту Пути
    document.getElementById("btn-back-to-path").addEventListener("click", () => {
      showScreen("screen-path");
    });

    // Открытие модалки правил
    document.getElementById("btn-open-rules").addEventListener("click", () => {
      document.getElementById("modal-rules").classList.remove("hidden");
    });

    // Закрытие всех модалок по крестику или клику на фон
    document.querySelectorAll(".modal-close").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById(btn.dataset.close).classList.add("hidden");
      });
    });

    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          overlay.classList.add("hidden");
        }
      });
    });
  }

  // --- Старт приложения ---
  document.addEventListener("DOMContentLoaded", () => {
    initMatrices();
    renderGlossary();
    syncPathLevelsUI();

    // Поле даты рождения при первом входе всегда пустое (без даты по умолчанию)
    const dobInput = document.getElementById("dob-input");
    if (state.dob) {
      dobInput.value = state.dob;
      renderHouse(state.dob, false);
    } else {
      dobInput.value = "";
      document.getElementById("house-result-container").classList.add("hidden");
      renderKeyBox();
      renderActivationContent();
    }

    // Ссылка на оплату из конфигурации
    const payBtn = document.getElementById("btn-pay-activation");
    if (payBtn && KL_CONFIG.lavaPaymentUrl) {
      payBtn.href = KL_CONFIG.lavaPaymentUrl;
    }

    bindEvents();
  });
})();
