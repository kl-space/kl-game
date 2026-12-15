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
  const STORAGE_KEY_DATE = "kl_birth_date_v2";
  const STORAGE_KEY_R12 = "kl_room12_unlocked_v2";

  let state = {
    birthDate: localStorage.getItem(STORAGE_KEY_DATE) || KL_CONFIG.defaultBirthDate,
    room12Unlocked: localStorage.getItem(STORAGE_KEY_R12) === "true",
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
    const parts = isoDate.split("-");
    if (parts.length !== 3) return null;

    const yearStr = parts[0];
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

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

    // Подсвечиваем активную кнопку в нижней панели (если экран относится к ней)
    navButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.target === screenId);
    });

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      showScreen(btn.dataset.target);
    });
  });

  document.querySelectorAll("[data-action='open-house']").forEach((el) => {
    el.addEventListener("click", () => showScreen("screen-house"));
  });

  document.querySelectorAll("[data-action='open-portal']").forEach((el) => {
    el.addEventListener("click", () => showScreen("screen-portal"));
  });

  // 5. Рендер Экрана 3 (Архитектура Дома)
  const dateInput = document.getElementById("birth-date-input");
  const displayDateEl = document.getElementById("display-birth-date");
  const mainRoomsGrid = document.getElementById("main-rooms-grid");
  const room12Tile = document.getElementById("room-12-tile");
  const room12Lock = document.getElementById("room-12-lock");
  const room12Title = document.getElementById("room-12-title");
  const room12Sub = document.getElementById("room-12-sub");

  function renderHouse() {
    state.calculated = calculateHouse(state.birthDate);
    if (!state.calculated) return;

    dateInput.value = state.birthDate;
    displayDateEl.textContent = state.calculated.formattedDate;

    // Рендер 6 открытых комнат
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

    // Обновление состояния Комнаты 12 • Бафф
    if (state.room12Unlocked) {
      const k12Data = KL_BASE_KEYS[state.calculated.k12];
      room12Tile.classList.add("unlocked");
      room12Lock.style.display = "none";
      room12Title.innerHTML = `<span class="text-lime">${k12Data.roman}</span> • 12 БАФФ`;
      room12Sub.textContent = k12Data.name;
    } else {
      room12Tile.classList.remove("unlocked");
      room12Lock.style.display = "inline-block";
      room12Title.textContent = "12 БАФФ";
      room12Sub.textContent = "БОНУС КАПСУЛЫ";
    }
  }

  document.getElementById("btn-build-house").addEventListener("click", () => {
    if (!dateInput.value) return;
    state.birthDate = dateInput.value;
    localStorage.setItem(STORAGE_KEY_DATE, state.birthDate);
    renderHouse();
    renderKeyBox();
  });

  // Клик по Комнате 12 • Бафф
  room12Tile.addEventListener("click", () => {
    if (state.room12Unlocked && state.calculated) {
      openKeyModal(state.calculated.k12, ROOM_12_CONFIG.roomTitle, true);
    } else {
      document.getElementById("room12-code-input").value = "";
      document.getElementById("room12-error").textContent = "";
      openModal("modal-room12");
    }
  });

  // Проверка секретного кода Комнаты 12 (KL12)
  document.getElementById("btn-unlock-room12").addEventListener("click", () => {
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

  // 6. Рендер Экрана 5 (Key Box • 22 Ключа)
  const keyboxGrid = document.getElementById("keybox-grid");

  function renderKeyBox() {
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

  // 7. Модальные окна (Правила, Комната 12, Карточка Ключа)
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
    body.innerHTML = KL_RULES.map(
      (rule) => `
      <div class="info-block">
        <div class="info-block-title">${rule.title}</div>
        <div class="info-block-text">${rule.text}</div>
      </div>
    `
    ).join("");
  }

  document.getElementById("btn-open-rules").addEventListener("click", () => {
    openModal("modal-rules");
  });

  // Карточка Ключа
  function openKeyModal(keyNumber, contextText, isRoom12) {
    const baseKey = KL_BASE_KEYS[keyNumber];
    const custom12 = isRoom12 && ROOM_12_CUSTOM_KEYS[keyNumber] ? ROOM_12_CUSTOM_KEYS[keyNumber] : null;
    const data = custom12 ? { ...baseKey, ...custom12 } : baseKey;

    document.getElementById("key-modal-context").textContent = contextText;
    document.getElementById("key-modal-title").textContent = `${baseKey.roman} — ${baseKey.name}`;

    const purposeItems = data.purpose.map((p) => `<li>${p}</li>`).join("");

    document.getElementById("key-modal-body").innerHTML = `
      <div class="info-block">
        <div class="info-block-title">ФОРМУЛА КЛЮЧА</div>
        <div class="key-formula-text">${data.formula}</div>
      </div>

      <div class="info-block">
        <div class="info-block-title">СУПЕРСИЛЫ</div>
        <div class="info-block-text">${data.superpowers}</div>
      </div>

      <div class="info-block">
        <div class="info-block-title">ДЛЯ ЧЕГО ТЕБЕ ДАН КЛЮЧ</div>
        <ul class="key-purpose-list">${purposeItems}</ul>
        <div class="key-feature-line">
          <span class="text-cyan">Фича ключа:</span> <span class="text-lime">${data.feature}</span>
        </div>
      </div>

      <div class="info-block">
        <div class="info-block-title">В ЕДИНСТВЕ</div>
        <div class="info-block-text">${data.unity}</div>
      </div>
    `;

    openModal("modal-key");
  }

  // 8. Оплата Активации (прямой переход на Lava.top без сброса на главную)
  document.getElementById("btn-pay-activation").addEventListener("click", () => {
    const url = KL_CONFIG.activationPaymentUrl;
    if (tg && typeof tg.openLink === "function") {
      tg.openLink(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  });

  // Первичный рендер
  renderRules();
  renderHouse();
  renderKeyBox();
})();
