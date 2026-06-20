/* ==========================================
   APP STATE & CONSTANTS
   ========================================== */
const DEFAULT_SETTINGS = {
  isPro: false,
  lockEnabled: false,
  lockPin: "",
  biometricsEnabled: true,
  lockDelay: 0,
  darkMode: false,
  fontStyle: "notosans",
  themeColor: "default",
  reminderEnabled: false,
  reminderTime: "21:00",
  reminderTone: "warm"
};

const DUMMY_PROMPTS = [
  "오늘 하루 중 가장 나를 웃게 만들었던 순간은 언제인가요?",
  "최근에 감사함을 느꼈던 사소한 일 한 가지를 떠올려보세요.",
  "오늘 나에게 가장 큰 에너지를 주었던 생각이나 말은 무엇인가요?",
  "지금 이 순간, 마음속에 머물고 있는 감정을 한 단어로 표현한다면?",
  "오늘 어려웠거나 스트레스를 받았던 상황과, 그것을 대처한 방법은?",
  "나 자신을 위해 오늘 베풀었던 작은 배려나 선물이 있나요?",
  "내일의 나에게 건네고 싶은 따뜻한 응원의 메시지를 적어보세요."
];

const SUB_EMOTIONS = {
  joy: ["행복함", "신남", "뿌듯함", "감사함", "설렘", "만족스러움"],
  sadness: ["우울함", "외로움", "허전함", "상실감", "서운함", "슬픔"],
  anger: ["짜증남", "화남", "억울함", "답답함", "분노", "적대감"],
  anxiety: ["초조함", "긴장됨", "걱정됨", "두려움", "혼란스러움", "무력감"],
  calm: ["고요함", "평화로움", "아늑함", "편안함", "홀가분함", "차분함"]
};

const WEATHER_EMOJIS = {
  sunny: "☀️",
  cloudy: "☁️",
  rainy: "🌧️",
  snowy: "❄️",
  windy: "💨"
};

let appState = {
  diaries: [],
  settings: { ...DEFAULT_SETTINGS },
  streak: 0,
  selectedMood: "",
  selectedSubMoods: [],
  currentDraft: null,
  lockoutTimerInterval: null,
  activeView: "home",
  currentCalendarDate: new Date(),
  attachedPhotos: [], // base64 images
  selectedEditId: null
};

// SVG line & doughnut chart objects
let lineChartInstance = null;
let doughnutChartInstance = null;

/* ==========================================
   INITIALIZATION & DATA LOADING
   ========================================== */
document.addEventListener("DOMContentLoaded", () => {
  loadData();
  setupEventListeners();
  hydrateIcons();
  checkAppLock();
  updateStreak();
  renderAllViews();
  setupDefaultSeedDataIfEmpty();
});

function loadData() {
  const localDiaries = localStorage.getItem("moment_diaries");
  const localSettings = localStorage.getItem("moment_settings");
  const localStreak = localStorage.getItem("moment_streak");

  if (localDiaries) appState.diaries = JSON.parse(localDiaries);
  if (localSettings) appState.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) };
  if (localStreak) appState.streak = parseInt(localStreak) || 0;
}

function saveData() {
  localStorage.setItem("moment_diaries", JSON.stringify(appState.diaries));
  localStorage.setItem("moment_settings", JSON.stringify(appState.settings));
  localStorage.setItem("moment_streak", appState.streak.toString());
}

function setupDefaultSeedDataIfEmpty() {
  if (appState.diaries.length > 0) return;

  // Insert mock diary entries from the last 7 days to showcase graphs & calendar immediately
  const mockDiaries = [
    {
      id: "mock-1",
      date: getDaysAgoString(6),
      mood: "joy",
      subMoods: ["행복함", "뿌듯함"],
      intensity: 4,
      text: "오랜만에 친구들을 만나서 맛있는 음식을 먹고 이야기를 나눴다. 옛날 생각도 많이 났고, 다들 잘 지내고 있는 것 같아 뿌듯했다. 사소한 대화 속에서 위로를 얻은 하루.",
      photos: [],
      weather: "sunny",
      createdAt: new Date(getDaysAgoString(6) + "T20:00:00").getTime()
    },
    {
      id: "mock-2",
      date: getDaysAgoString(5),
      mood: "calm",
      subMoods: ["고요함", "편안함"],
      intensity: 3,
      text: "저녁에 공원 산책을 다녀왔다. 바람이 솔솔 불고 풀 냄새가 났다. 일상의 복잡한 머릿속을 정리할 수 있었던 차분한 시간이었다. 매일 오늘만 같았으면 좋겠다.",
      photos: [],
      weather: "windy",
      createdAt: new Date(getDaysAgoString(5) + "T21:30:00").getTime()
    },
    {
      id: "mock-3",
      date: getDaysAgoString(4),
      mood: "anxiety",
      subMoods: ["걱정됨", "초조함"],
      intensity: 3,
      text: "회사 업무 미팅을 앞두고 긴장이 많이 되었다. 준비가 살짝 부족했던 것 같은 마음에 잠이 잘 안 왔다. 심호흡을 하며 마인드 컨트롤을 해보려 노력함.",
      photos: [],
      weather: "cloudy",
      createdAt: new Date(getDaysAgoString(4) + "T23:10:00").getTime()
    },
    {
      id: "mock-4",
      date: getDaysAgoString(3),
      mood: "anger",
      subMoods: ["짜증남", "답답함"],
      intensity: 4,
      text: "진행 중인 프로젝트 일정이 계속 밀려서 너무 답답했다. 의사소통이 삐걱거리는 느낌이다. 퇴근 길에 코인 노래방에 들러 소리를 질렀더니 그나마 가슴이 뻥 뚫렸다.",
      photos: [],
      weather: "rainy",
      createdAt: new Date(getDaysAgoString(3) + "T19:40:00").getTime()
    },
    {
      id: "mock-5",
      date: getDaysAgoString(2),
      mood: "sadness",
      subMoods: ["외로움", "허전함"],
      intensity: 2,
      text: "비가 하루 종일 내린다. 창밖을 보는데 괜스레 센치해지고 감정의 빈자리가 크게 느껴진 하루였다. 예전에 좋아하던 노래들을 정주행하며 조용히 방 안에서 보냈다.",
      photos: [],
      weather: "rainy",
      createdAt: new Date(getDaysAgoString(2) + "T22:00:00").getTime()
    },
    {
      id: "mock-6",
      date: getDaysAgoString(1),
      mood: "calm",
      subMoods: ["고요함", "차분함"],
      intensity: 5,
      text: "주말의 여유를 마음껏 누렸다. 차 한 잔 우려내어 좋아하는 책을 읽었다. 조용한 내 방 구석, 따사로운 햇볕이 너무 행복했다. 충전이 완벽하게 된 주말.",
      photos: [],
      weather: "sunny",
      createdAt: new Date(getDaysAgoString(1) + "T15:20:00").getTime()
    }
  ];

  appState.diaries = mockDiaries;
  appState.streak = 3; // mock streak
  saveData();
  renderAllViews();
}

function getDaysAgoString(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
}

function hydrateIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/* ==========================================
   ROUTING & VIEW NAVIGATION
   ========================================== */
function navigateTo(viewId) {
  appState.activeView = viewId;
  
  // Update nav UI active class
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewId);
  });
  
  // Show / Hide tab containers
  document.querySelectorAll(".tab-view").forEach(view => {
    view.classList.toggle("hidden", view.id !== `view-${viewId}`);
  });

  // Dynamic animations on switching tabs
  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) {
    targetView.style.animation = "none";
    targetView.offsetHeight; // trigger reflow
    targetView.style.animation = null;
  }

  // Refresh dynamic contents per tab
  if (viewId === "home") {
    renderHomeView();
  } else if (viewId === "records") {
    renderRecordsView();
  } else if (viewId === "insights") {
    renderInsightsView();
  } else if (viewId === "settings") {
    renderSettingsView();
  } else if (viewId === "write") {
    resetWriteView();
  }
}

/* ==========================================
   APP LOCK SCREEN ROUTER
   ========================================== */
let lockCodeInput = "";
let lockFailCount = 0;

function checkAppLock() {
  const lockscreen = document.getElementById("lockscreen");
  
  // Check cooldown lockout first
  const cooldownEnd = localStorage.getItem("moment_cooldown_end");
  if (cooldownEnd && parseInt(cooldownEnd) > Date.now()) {
    triggerLockoutCooldown(parseInt(cooldownEnd));
    lockscreen.classList.remove("hidden");
    return;
  }

  if (appState.settings.lockEnabled && appState.settings.lockPin) {
    lockscreen.classList.remove("hidden");
    lockCodeInput = "";
    updateLockDots();
    
    // Toggle Biometric Button representation
    const bioBtn = document.getElementById("btn-biometric");
    if (appState.settings.biometricsEnabled) {
      bioBtn.classList.remove("hidden");
    } else {
      bioBtn.classList.add("hidden");
    }
  } else {
    lockscreen.classList.add("hidden");
  }
}

function updateLockDots() {
  const dots = document.querySelectorAll(".pin-dots .dot");
  dots.forEach((dot, idx) => {
    dot.classList.toggle("filled", idx < lockCodeInput.length);
  });
}

function handleLockInput(val) {
  if (lockCodeInput.length >= 4) return;
  
  lockCodeInput += val;
  updateLockDots();

  if (lockCodeInput.length === 4) {
    setTimeout(verifyPasscode, 250);
  }
}

function verifyPasscode() {
  if (lockCodeInput === appState.settings.lockPin) {
    // Unlock success
    lockFailCount = 0;
    const lockscreen = document.getElementById("lockscreen");
    lockscreen.classList.add("hidden");
    lockCodeInput = "";
  } else {
    // Fail pin
    lockFailCount++;
    lockCodeInput = "";
    updateLockDots();
    
    const content = document.querySelector(".lockscreen-content");
    content.classList.add("shake");
    document.getElementById("lock-msg").textContent = `비밀번호가 일치하지 않습니다 (${lockFailCount}/5)`;
    document.getElementById("lock-msg").style.color = "#EF5350";
    
    setTimeout(() => {
      content.classList.remove("shake");
    }, 400);

    if (lockFailCount >= 5) {
      const cooldownPeriod = Date.now() + (30 * 1000); // 30 seconds lockout cooldown
      localStorage.setItem("moment_cooldown_end", cooldownPeriod.toString());
      triggerLockoutCooldown(cooldownPeriod);
    }
  }
}

function triggerLockoutCooldown(endTime) {
  const keyboard = document.querySelector(".pin-keyboard");
  const cooldownTimer = document.getElementById("lockout-cooldown");
  const secondsSpan = document.getElementById("cooldown-seconds");
  const lockMsg = document.getElementById("lock-msg");

  keyboard.style.pointerEvents = "none";
  keyboard.style.opacity = "0.3";
  cooldownTimer.classList.remove("hidden");
  lockMsg.textContent = "오류 한도 초과. 잠시 후 재시도하세요.";

  if (appState.lockoutTimerInterval) clearInterval(appState.lockoutTimerInterval);

  appState.lockoutTimerInterval = setInterval(() => {
    const remaining = Math.max(0, Math.round((endTime - Date.now()) / 1000));
    secondsSpan.textContent = remaining;

    if (remaining <= 0) {
      clearInterval(appState.lockoutTimerInterval);
      keyboard.style.pointerEvents = "auto";
      keyboard.style.opacity = "1";
      cooldownTimer.classList.add("hidden");
      lockMsg.textContent = "기록을 안전하게 보관 중입니다.";
      lockMsg.style.color = "";
      localStorage.removeItem("moment_cooldown_end");
      lockFailCount = 0;
    }
  }, 1000);
}

function simulateBiometrics() {
  // Simulates Face ID / Touch ID overlay and success
  const lockMsg = document.getElementById("lock-msg");
  const logoWrap = document.querySelector(".logo-icon-wrap");
  
  logoWrap.innerHTML = '<i data-lucide="scan-face" class="lock-icon text-joy animate-pulse"></i>';
  hydrateIcons();
  lockMsg.textContent = "생체 인증 정보 확인 중...";

  setTimeout(() => {
    logoWrap.innerHTML = '<i data-lucide="shield-check" class="lock-icon text-calm"></i>';
    hydrateIcons();
    lockMsg.textContent = "인증 성공";
    
    setTimeout(() => {
      // Revert lock screen layout
      logoWrap.innerHTML = '<i data-lucide="lock" class="lock-icon"></i>';
      hydrateIcons();
      lockMsg.textContent = "기록을 안전하게 보관 중입니다.";
      
      const lockscreen = document.getElementById("lockscreen");
      lockscreen.classList.add("hidden");
      lockCodeInput = "";
      updateLockDots();
    }, 500);
  }, 1200);
}

/* ==========================================
   DYNAMIC THEME & GENERAL DESIGN UPDATES
   ========================================== */
function changeActiveMoodTheme(mood) {
  // Clear other mood classes from html
  const htmlEl = document.documentElement;
  htmlEl.classList.remove("mood-joy", "mood-sadness", "mood-anger", "mood-anxiety", "mood-calm");
  
  if (mood) {
    htmlEl.classList.add(`mood-${mood}`);
  }
  
  // Transition background grid ambient aura color
  const glow = document.getElementById("ambientGlow");
  if (glow) {
    glow.style.transform = "translate(-50%, -50%) scale(1.1)";
    setTimeout(() => {
      glow.style.transform = "translate(-50%, -50%) scale(1)";
    }, 200);
  }
}

function updateStreak() {
  // Compute user daily streak count based on consecutive daily records
  if (appState.diaries.length === 0) {
    appState.streak = 0;
    return;
  }
  
  const sortedDates = [...new Set(appState.diaries.map(d => d.date))].sort((a,b) => new Date(b) - new Date(a));
  const todayStr = new Date().toISOString().split("T")[0];
  const yesterdayStr = getDaysAgoString(1);

  // If no entry today and yesterday, streak dies
  if (sortedDates[0] !== todayStr && sortedDates[0] !== yesterdayStr) {
    appState.streak = 0;
    saveData();
    return;
  }

  let streak = 1;
  let currentRef = new Date(sortedDates[0]);

  for (let i = 1; i < sortedDates.length; i++) {
    const nextDate = new Date(sortedDates[i]);
    const diffTime = Math.abs(currentRef - nextDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak++;
      currentRef = nextDate;
    } else if (diffDays > 1) {
      break;
    }
  }
  
  appState.streak = streak;
  saveData();
}

/* ==========================================
   RENDERING METHODS
   ========================================== */
function renderAllViews() {
  renderHomeView();
  renderRecordsView();
  renderInsightsView();
  renderSettingsView();
}

// 1. Home rendering
function renderHomeView() {
  document.getElementById("home-date").textContent = getTodayDateKoreanFormat();
  document.getElementById("stat-streak").textContent = appState.streak;
  document.getElementById("stat-count").textContent = appState.diaries.length;

  const todayStr = new Date().toISOString().split("T")[0];
  const todayDiaries = appState.diaries.filter(d => d.date === todayStr);

  const summaryBox = document.getElementById("today-summary-content");
  const summaryTime = document.getElementById("last-edited-time");

  if (todayDiaries.length > 0) {
    // Sort today's diaries by creation time
    todayDiaries.sort((a,b) => b.createdAt - a.createdAt);
    const latest = todayDiaries[0];
    
    const moodLabels = { joy: "기쁨", sadness: "슬픔", anger: "분노", anxiety: "불안", calm: "평온" };
    const moodEmojis = { joy: "☀️", sadness: "🌧️", anger: "🔥", anxiety: "🔮", calm: "🍃" };
    
    summaryTime.textContent = "마지막 기록: " + formatTime(new Date(latest.createdAt));
    summaryBox.innerHTML = `
      <div class="today-active-summary">
        <p class="summary-meta">
          <strong>오늘의 감정:</strong> ${moodEmojis[latest.mood]} ${moodLabels[latest.mood]} (${latest.intensity}단계)
          ${latest.subMoods.length > 0 ? `<br><small class="text-secondary">${latest.subMoods.join(", ")}</small>` : ""}
        </p>
        <p class="summary-body mt-2">"${latest.text}"</p>
      </div>
    `;
    changeActiveMoodTheme(latest.mood);
  } else {
    summaryTime.textContent = "작성 이력 없음";
    summaryBox.innerHTML = `
      <div class="empty-today-text">
        오늘의 첫 감정 일기를 남겨보세요. 하루가 기록되면 이곳에 감정 상태가 정리됩니다.
      </div>
    `;
    changeActiveMoodTheme("");
  }

  // Populate recent 3 diaries
  const sortedDiaries = [...appState.diaries].sort((a,b) => b.createdAt - a.createdAt).slice(0, 3);
  const feedContainer = document.getElementById("home-recent-feed");
  
  if (sortedDiaries.length === 0) {
    feedContainer.innerHTML = '<p class="empty-today-text text-center py-4">기록된 일기가 없습니다.</p>';
  } else {
    feedContainer.innerHTML = "";
    sortedDiaries.forEach(diary => {
      const card = createDiaryCard(diary);
      feedContainer.appendChild(card);
    });
  }
}

function getTodayDateKoreanFormat() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const date = now.getDate();
  const weekdays = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  const day = weekdays[now.getDay()];
  return `${year}년 ${month}월 ${date}일 ${day}`;
}

function formatTime(dateObj) {
  let hrs = dateObj.getHours();
  let mins = dateObj.getMinutes();
  const ampm = hrs >= 12 ? '오후' : '오전';
  hrs = hrs % 12;
  hrs = hrs ? hrs : 12; // hour 0 should be 12
  mins = mins < 10 ? '0'+mins : mins;
  return `${ampm} ${hrs}:${mins}`;
}

function createDiaryCard(diary) {
  const card = document.createElement("div");
  card.className = "diary-feed-card glass-card";
  
  const colors = { joy: "#FFB300", sadness: "#1E88E5", anger: "#E53935", anxiety: "#8E24AA", calm: "#43A047" };
  const bgs = { joy: "rgba(255, 179, 0, 0.08)", sadness: "rgba(30, 136, 229, 0.08)", anger: "rgba(229, 57, 53, 0.08)", anxiety: "rgba(142, 36, 170, 0.08)", calm: "rgba(67, 160, 71, 0.08)" };
  const labels = { joy: "기쁨", sadness: "슬픔", anger: "분노", anxiety: "불안", calm: "평온" };

  card.style.setProperty("--mood-accent", colors[diary.mood]);
  card.style.setProperty("--mood-accent-bg", bgs[diary.mood]);

  const hasPhoto = diary.photos && diary.photos.length > 0;
  const photoIndicator = hasPhoto ? `<span class="card-attachments"><i data-lucide="image" class="w-3.5 h-3.5 inline-icon"></i> ${diary.photos.length}</span>` : "";

  card.innerHTML = `
    <div class="card-top">
      <div class="card-mood-info">
        <span class="mood-dot-card"></span>
        <span class="card-mood-name">${labels[diary.mood]}</span>
        <span class="card-intensity">${diary.intensity}단계</span>
      </div>
      <span class="card-date">${diary.date}</span>
    </div>
    <div class="card-body-preview">${diary.text}</div>
    <div class="card-meta-bottom">
      <div class="flex items-center gap-2">
        <span class="card-weather">${WEATHER_EMOJIS[diary.weather]}</span>
        ${photoIndicator}
      </div>
      ${diary.subMoods.length > 0 ? `<span class="text-xs text-secondary-desc">${diary.subMoods.slice(0, 2).join(", ")}</span>` : ""}
    </div>
  `;

  card.addEventListener("click", () => showDiaryDetailModal(diary));
  setTimeout(() => {
    if (window.lucide) window.lucide.createIcons({ node: card });
  }, 0);

  return card;
}

// 2. Records view rendering
let filterMoods = new Set();
let calendarMonthOffset = 0;

function renderRecordsView() {
  const segmentTarget = document.querySelector(".segmented-control .seg-btn.active").dataset.target;
  
  if (segmentTarget === "calendar") {
    document.getElementById("subview-calendar").classList.add("active");
    document.getElementById("subview-list").classList.remove("active");
    renderCalendarGrid();
  } else {
    document.getElementById("subview-calendar").classList.remove("active");
    document.getElementById("subview-list").classList.add("active");
    renderListView();
  }
}

function renderCalendarGrid() {
  const date = new Date();
  date.setMonth(date.getMonth() + calendarMonthOffset);
  
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed

  document.getElementById("cal-title").textContent = `${year}년 ${month + 1}월`;

  const calendarGrid = document.getElementById("calendar-grid");
  calendarGrid.innerHTML = "";

  // Get first day of month and total days
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const prevMonthTotalDays = new Date(year, month, 0).getDate();

  const colors = { joy: "#FFB300", sadness: "#1E88E5", anger: "#E53935", anxiety: "#8E24AA", calm: "#43A047" };

  // Previous month cells placeholder
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const cell = document.createElement("div");
    cell.className = "cal-day-cell other-month";
    cell.innerHTML = `<span class="cal-day-num">${prevMonthTotalDays - i}</span>`;
    calendarGrid.appendChild(cell);
  }

  // Current month cells
  const todayStr = new Date().toISOString().split("T")[0];

  for (let day = 1; day <= totalDays; day++) {
    const cell = document.createElement("div");
    cell.className = "cal-day-cell";
    
    const dayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cell.innerHTML = `<span class="cal-day-num">${day}</span>`;

    if (dayStr === todayStr) cell.classList.add("today");

    // Check if there is a diary entry on this date
    const dayDiaries = appState.diaries.filter(d => d.date === dayStr);
    if (dayDiaries.length > 0) {
      // Show mood dot indicator (takes latest mood recorded that day)
      dayDiaries.sort((a,b) => b.createdAt - a.createdAt);
      const dot = document.createElement("span");
      dot.className = "cal-mood-dot";
      dot.style.backgroundColor = colors[dayDiaries[0].mood];
      cell.appendChild(dot);
    }

    cell.addEventListener("click", () => handleCalendarDaySelect(dayStr, cell));
    calendarGrid.appendChild(cell);
  }
}

function handleCalendarDaySelect(dayStr, cellElement) {
  // Highlight selected cell
  document.querySelectorAll(".calendar-days-grid .cal-day-cell").forEach(c => c.classList.remove("selected"));
  cellElement.classList.add("selected");

  const previewPanel = document.getElementById("calendar-detail-card");
  const dayDiaries = appState.diaries.filter(d => d.date === dayStr);

  if (dayDiaries.length > 0) {
    // Show preview of first diary card
    previewPanel.innerHTML = "";
    previewPanel.classList.remove("hidden");
    dayDiaries.sort((a,b) => b.createdAt - a.createdAt);
    
    const label = document.createElement("h5");
    label.className = "text-xs font-semibold mb-2 text-primary";
    label.textContent = "기록 미리보기";
    previewPanel.appendChild(label);
    
    const card = createDiaryCard(dayDiaries[0]);
    previewPanel.appendChild(card);
  } else {
    previewPanel.classList.add("hidden");
  }
}

function renderListView() {
  const keyword = document.getElementById("search-input").value.toLowerCase();
  const listContainer = document.getElementById("records-list-container");
  
  // Filter diaries based on keyword and selected mood tags
  let filtered = appState.diaries.filter(diary => {
    const textMatch = diary.text.toLowerCase().includes(keyword) || 
                      diary.mood.toLowerCase().includes(keyword) || 
                      diary.subMoods.some(sm => sm.toLowerCase().includes(keyword));
    
    const moodMatch = filterMoods.size === 0 || filterMoods.has(diary.mood);
    return textMatch && moodMatch;
  });

  // Sort by date/created descending
  filtered.sort((a,b) => b.createdAt - a.createdAt);

  document.getElementById("list-count-text").textContent = `총 ${filtered.length}개의 기록`;
  listContainer.innerHTML = "";

  if (filtered.length === 0) {
    listContainer.innerHTML = '<p class="empty-today-text text-center py-8">조건에 부합하는 일기가 없습니다.</p>';
    return;
  }

  filtered.forEach(diary => {
    const card = createDiaryCard(diary);
    listContainer.appendChild(card);
  });
}

// 3. Insights rendering
function renderInsightsView() {
  const activePeriod = document.querySelector("#view-insights .segmented-control .seg-btn.active").getAttribute("data-period");
  
  // Enforce PRO lock rules on periods
  if (activePeriod !== "7" && !appState.settings.isPro) {
    // Pro features check - fallback to 7 days
    document.querySelector("#view-insights .segmented-control .seg-btn[data-period='7']").classList.add("active");
    const otherBtns = document.querySelectorAll("#view-insights .segmented-control .seg-btn:not([data-period='7'])");
    otherBtns.forEach(btn => btn.classList.remove("active"));
    showProModal();
    return;
  }

  // Filter records in correct scope
  let daysLimit = activePeriod === "7" ? 7 : (activePeriod === "30" ? 30 : 9999);
  
  // Get date strings
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysLimit);
  const cutoffStr = cutoffDate.toISOString().split("T")[0];

  const filteredDiaries = appState.diaries.filter(d => activePeriod === "all" || d.date >= cutoffStr);

  renderTrendChart(filteredDiaries, daysLimit);
  renderDistributionChart(filteredDiaries);
  renderTopMoodsList(filteredDiaries);
  renderMonthlyReport(filteredDiaries);
}

function renderTrendChart(diaries, daysLimit) {
  const ctx = document.getElementById("moodLineChart").getContext("2d");
  
  // Prepare labels & dataset values
  // Group by date, get max intensity as a metric (or avg) mapped to a scale
  // Mood values mapping: joy=5, calm=4, anxiety=3, sadness=2, anger=1
  const moodWeights = { joy: 5, calm: 4, anxiety: 3, sadness: 2, anger: 1 };
  const moodColors = { joy: "#FFB300", calm: "#43A047", anxiety: "#8E24AA", sadness: "#1E88E5", anger: "#E53935" };

  // Generate date list chronologically
  const dates = [];
  const startDay = daysLimit === 9999 ? 30 : daysLimit; // scale limit for chart labels
  
  for (let i = startDay - 1; i >= 0; i--) {
    dates.push(getDaysAgoString(i));
  }

  const values = dates.map(dt => {
    const dayDiaries = diaries.filter(d => d.date === dt);
    if (dayDiaries.length === 0) return null;
    
    // Sort and get heaviest weight
    dayDiaries.sort((a,b) => moodWeights[b.mood] - moodWeights[a.mood]);
    return {
      y: moodWeights[dayDiaries[0].mood],
      mood: dayDiaries[0].mood
    };
  });

  if (lineChartInstance) {
    lineChartInstance.destroy();
  }

  const dataPoints = values.map(v => v ? v.y : null);
  const backgroundColors = values.map(v => v ? moodColors[v.mood] : "#ccc");

  lineChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: dates.map(dt => dt.slice(5)), // MM-DD
      datasets: [{
        label: "마음 상태",
        data: dataPoints,
        borderColor: "rgba(124, 77, 255, 0.4)",
        borderWidth: 2,
        pointBackgroundColor: backgroundColors,
        pointRadius: 6,
        pointHoverRadius: 8,
        tension: 0.2,
        spanGaps: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          min: 1,
          max: 5,
          ticks: {
            stepSize: 1,
            callback: function(val) {
              const labels = { 5: "☀️ 기쁨", 4: "🍃 평온", 3: "🔮 불안", 2: "🌧️ 슬픔", 1: "🔥 분노" };
              return labels[val] || "";
            }
          },
          grid: {
            color: "rgba(124, 77, 255, 0.05)"
          }
        },
        x: {
          grid: { display: false }
        }
      }
    }
  });
}

function renderDistributionChart(diaries) {
  const ctx = document.getElementById("moodDoughnutChart").getContext("2d");

  const counts = { joy: 0, sadness: 0, anger: 0, anxiety: 0, calm: 0 };
  diaries.forEach(d => {
    if (counts[d.mood] !== undefined) counts[d.mood]++;
  });

  const dataVals = [counts.joy, counts.calm, counts.anxiety, counts.sadness, counts.anger];
  const moodColors = ["#FFB300", "#43A047", "#8E24AA", "#1E88E5", "#E53935"];
  const moodLabels = ["기쁨 ☀️", "평온 🍃", "불안 🔮", "슬픔 🌧️", "분노 🔥"];

  if (doughnutChartInstance) {
    doughnutChartInstance.destroy();
  }

  // Check if empty
  const total = dataVals.reduce((a,b) => a+b, 0);
  
  doughnutChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: moodLabels,
      datasets: [{
        data: total === 0 ? [1] : dataVals,
        backgroundColor: total === 0 ? ["#ECEFF1"] : moodColors,
        borderWidth: 2,
        borderColor: "rgba(255, 255, 255, 0.15)"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            font: { size: 10 },
            boxWidth: 10,
            padding: 8
          }
        }
      },
      cutout: "70%"
    }
  });
}

function renderTopMoodsList(diaries) {
  const container = document.getElementById("top-moods-list-container");
  container.innerHTML = "";

  const counts = { joy: 0, sadness: 0, anger: 0, anxiety: 0, calm: 0 };
  diaries.forEach(d => {
    if (counts[d.mood] !== undefined) counts[d.mood]++;
  });

  const list = Object.keys(counts)
    .map(key => ({ mood: key, count: counts[key] }))
    .filter(item => item.count > 0)
    .sort((a,b) => b.count - a.count);

  if (list.length === 0) {
    container.innerHTML = '<p class="empty-today-text text-center">기록이 부족합니다.</p>';
    return;
  }

  const colors = { joy: "#FFB300", calm: "#43A047", anxiety: "#8E24AA", sadness: "#1E88E5", anger: "#E53935" };
  const labels = { joy: "기쁨 ☀️", calm: "평온 🍃", anxiety: "불안 🔮", sadness: "슬픔 🌧️", anger: "분노 🔥" };
  const total = list.reduce((a,b) => a + b.count, 0);

  list.slice(0, 3).forEach((item, idx) => {
    const percent = Math.round((item.count / total) * 100);
    const row = document.createElement("div");
    row.className = "top-mood-row";
    row.style.setProperty("--mood-color", colors[item.mood]);
    row.style.setProperty("--percent-width", `${percent}%`);

    row.innerHTML = `
      <div class="top-mood-left">
        <span class="font-bold text-xs">${idx + 1}위</span>
        <span class="text-xs font-semibold">${labels[item.mood]}</span>
        <div class="top-mood-bar"></div>
      </div>
      <div class="top-mood-right">
        <span class="top-count">${item.count}회</span>
        <span class="top-percent">(${percent}%)</span>
      </div>
    `;

    row.addEventListener("click", () => {
      navigateTo("records");
      document.querySelector(".segmented-control .seg-btn[data-target='list']").click();
      
      // Select chip for filter
      const chip = document.querySelector(`.mood-chips-scroll .mood-chip[data-mood='${item.mood}']`);
      if (chip) chip.click();
    });

    container.appendChild(row);
  });
}

function renderMonthlyReport(diaries) {
  const lockScreen = document.getElementById("monthly-report-lock");
  const reportContent = document.getElementById("monthly-report-unlocked");

  if (!appState.settings.isPro) {
    lockScreen.classList.remove("hidden");
    reportContent.classList.add("hidden");
    return;
  }

  lockScreen.classList.add("hidden");
  reportContent.classList.remove("hidden");

  const summaryBox = document.getElementById("report-summary-box");
  const wordCloudBox = document.getElementById("word-cloud-box");

  if (diaries.length < 3) {
    summaryBox.innerHTML = `
      <div class="empty-today-text">
        이번 달 작성된 일기가 충분하지 않습니다. 적어도 3개 이상의 기록이 쌓이면 AI 분석 리포트와 감정 단어 클라우드가 활성화됩니다. (현재: ${diaries.length}건)
      </div>
    `;
    wordCloudBox.classList.add("hidden");
    return;
  }

  wordCloudBox.classList.remove("hidden");

  // Determine dominant mood
  const counts = { joy: 0, sadness: 0, anger: 0, anxiety: 0, calm: 0 };
  diaries.forEach(d => counts[d.mood]++);
  
  const dominant = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
  const total = diaries.length;
  const ratio = Math.round((counts[dominant] / total) * 100);

  const moodTexts = {
    joy: "행복과 감사의 기운이 충만한 한 달이었습니다. 긍정적인 생각과 뿌듯한 순간들이 이어지며 주변 사람들과 긍정적인 관계를 유지하고 스스로의 성취를 만끽했습니다.",
    sadness: "감정이 가라앉고 외로움이나 공허함이 두드러진 시기였습니다. 자신을 몰아세우기보다는 따뜻하게 안아주고 조용한 휴식을 선사하는 마음챙김의 시간이 필요합니다.",
    anger: "일상에서 마주한 스트레스와 억울함으로 인해 마음의 피로가 누적된 상태입니다. 분노를 억제하기보다는 건강하게 배출할 수 있는 혼자만의 취미나 발산 창구를 가꾸어가세요.",
    anxiety: "업무나 미팅, 다양한 고민들로 걱정이 앞선 한 달이었습니다. 모든 일을 당장 통제하기보다는 '오늘 할 수 있는 사소한 한 가지'에 집중하며 차근차근 호흡을 정리해보세요.",
    calm: "평화롭고 아늑한 감정의 파동이 흐른 한 달입니다. 일상의 소박한 즐거움에서 안정감을 찾고, 서두르지 않으며 한걸음씩 나만의 템포를 지켜나가고 있습니다."
  };

  const adviceTexts = {
    joy: "지속해서 감사의 마음을 기록하고 나눕시다. 성취의 기쁨을 동력 삼아 더 큰 꿈을 향해 나아가보세요.",
    sadness: "매일 한 조각의 햇빛 산책, 가벼운 대화를 늘려보세요. 작은 위로들이 모여 우울의 구름을 걷어줄 것입니다.",
    anger: "격렬한 운동이나 감정 해소 일기를 통해 화를 식히세요. 타인과의 직접 충돌 전, 심호흡 3회를 연습해보세요.",
    anxiety: "명상과 따뜻한 물로 샤워하기 등 신체 긴장 완화 루틴을 구축해보세요. 생각보다 불안은 머릿속 가짜 경보인 경우가 많습니다.",
    calm: "완벽한 균형 상태를 유지 중입니다. 이 에너지를 밑거름 삼아 미루어두었던 작은 시도들을 기쁜 마음으로 시작하기 좋은 때입니다."
  };

  summaryBox.innerHTML = `
    <p>이번 달 당신의 마음 사계절을 돌아본 결과, 전체 기록 중 <strong>${ratio}%</strong>의 비중으로 <strong>${dominant === "joy" ? "기쁨 ☀️" : dominant === "sadness" ? "슬픔 🌧️" : dominant === "anger" ? "분노 🔥" : dominant === "anxiety" ? "불안 🔮" : "평온 🍃"}</strong>이 주된 마음 날씨였습니다.</p>
    <p class="mt-2" style="font-size:0.8rem; line-height:1.5;">${moodTexts[dominant]}</p>
    <div class="glass-card mt-4" style="background: rgba(255,255,255,0.05); border: 1px dashed var(--primary-color);">
      <h6 class="text-xs font-bold text-primary mb-1">💡 감정 케어 제안</h6>
      <p class="text-xs text-secondary-desc" style="line-height:1.4;">${adviceTexts[dominant]}</p>
    </div>
  `;

  // Draw simple text word cloud
  const cloudContainer = document.getElementById("word-cloud-container");
  cloudContainer.innerHTML = "";

  // Extract frequent words (pseudo NLP processing)
  const fullText = diaries.map(d => d.text).join(" ");
  const words = fullText.split(/[\s,.\?"\(\)]+/).filter(w => w.length >= 2 && !["오늘", "나는", "하루", "너무", "있다", "것이다", "하고", "했다", "많이", "그리고", "하고", "같아"].includes(w));
  
  const wordFreqs = {};
  words.forEach(w => {
    wordFreqs[w] = (wordFreqs[w] || 0) + 1;
  });

  const cloudList = Object.keys(wordFreqs)
    .map(key => ({ word: key, count: wordFreqs[key] }))
    .sort((a,b) => b.count - a.count)
    .slice(0, 10);

  const colors = ["#FF8F00", "#1565C0", "#6A1B9A", "#2E7D32", "#7C4DFF", "#FFB300", "#1E88E5", "#8E24AA", "#43A047", "#EC407A"];

  cloudList.forEach((item, idx) => {
    const span = document.createElement("span");
    span.className = "word-cloud-tag";
    span.textContent = item.word;
    
    // Scale font size based on frequency
    const size = 0.7 + (item.count * 0.15); // rem
    span.style.fontSize = `${size}rem`;
    span.style.color = colors[idx % colors.length];
    
    // Place randomly inside word cloud container
    const x = 5 + Math.random() * 70; // percent
    const y = 10 + Math.random() * 65; // percent
    span.style.left = `${x}%`;
    span.style.top = `${y}%`;

    cloudContainer.appendChild(span);
  });
}

// 4. Settings rendering
function renderSettingsView() {
  document.getElementById("setting-lock-toggle").checked = appState.settings.lockEnabled;
  document.getElementById("setting-biometrics-toggle").checked = appState.settings.biometricsEnabled;
  document.getElementById("setting-lock-delay").value = appState.settings.lockDelay;
  document.getElementById("setting-darkmode-toggle").checked = appState.settings.darkMode;
  
  // Font
  const fontDropdown = document.getElementById("setting-font");
  fontDropdown.value = appState.settings.fontStyle;
  fontDropdown.disabled = !appState.settings.isPro;

  // Theme
  const themeGrid = document.getElementById("custom-theme-selector-grid");
  const lockIcon = document.getElementById("theme-editor-lock-icon");
  if (appState.settings.isPro) {
    themeGrid.classList.remove("disabled-panel");
    lockIcon.classList.add("hidden");
  } else {
    themeGrid.classList.add("disabled-panel");
    lockIcon.classList.remove("hidden");
  }

  // Active theme highlight
  document.querySelectorAll(".theme-option").forEach(opt => {
    opt.classList.toggle("active", opt.dataset.theme === appState.settings.themeColor);
  });

  // Lock Sub-Settings
  document.getElementById("lock-detail-settings").classList.toggle("hidden", !appState.settings.lockEnabled);

  // Pro info label
  const promoCard = document.getElementById("settings-pro-card");
  const upgradeBtn = document.getElementById("btn-settings-upgrade");
  const statusDesc = document.getElementById("pro-status-desc");

  if (appState.settings.isPro) {
    promoCard.style.background = "linear-gradient(135deg, rgba(156, 39, 176, 0.15) 0%, rgba(233, 30, 99, 0.15) 100%)";
    promoCard.style.borderColor = "rgba(233, 30, 99, 0.25)";
    upgradeBtn.textContent = "구독 관리";
    statusDesc.textContent = "Moment Pro 활성화 중";
    document.getElementById("btn-subscription").classList.add("is-pro");
  } else {
    promoCard.style.background = "";
    promoCard.style.borderColor = "";
    upgradeBtn.textContent = "업그레이드";
    statusDesc.textContent = "무료 플랜 이용 중";
    document.getElementById("btn-subscription").classList.remove("is-pro");
  }

  // Reminder Sub-Settings
  document.getElementById("setting-reminder-toggle").checked = appState.settings.reminderEnabled;
  document.getElementById("reminder-detail-settings").classList.toggle("hidden", !appState.settings.reminderEnabled);
  document.getElementById("setting-reminder-time").value = appState.settings.reminderTime;
  document.getElementById("setting-reminder-tone").value = appState.settings.reminderTone;
}

/* ==========================================
   DIARY WRITE FLOW LOGIC & HELPERS
   ========================================== */
let activePromptIndex = 0;

function resetWriteView() {
  appState.selectedMood = "";
  appState.selectedSubMoods = [];
  appState.attachedPhotos = [];
  appState.selectedEditId = null;

  // UI Reset
  document.getElementById("emotion-wheel").className = "emotion-wheel";
  document.querySelectorAll(".wheel-slice").forEach(sl => sl.classList.remove("active"));
  document.getElementById("sub-emotion-box").classList.add("hidden");
  document.getElementById("sub-emotion-chips-container").innerHTML = "";

  document.getElementById("intensity-input").value = 3;
  document.getElementById("intensity-display").textContent = "3단계 (보통)";
  updateIntensityEmojiHighlight(3);

  // Load Prompt
  activePromptIndex = Math.floor(Math.random() * DUMMY_PROMPTS.length);
  document.getElementById("prompt-question-text").textContent = DUMMY_PROMPTS[activePromptIndex];

  document.getElementById("diary-textarea").value = "";
  
  // Font styling apply
  applyEditorFontStyle();

  // Reset photos
  renderPhotoPreviews();

  // Reset weather
  document.querySelectorAll(".weather-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.weather === "sunny");
  });

  // Limit check
  document.getElementById("photo-count-badge").textContent = appState.settings.isPro ? "최대 3장" : "최대 1장";

  // Check Draft
  const draft = localStorage.getItem("moment_draft");
  if (draft) {
    const draftData = JSON.parse(draft);
    if (confirm("작성 중이던 임시 저장 글이 있습니다. 불러오시겠습니까?")) {
      loadDraftIntoEditor(draftData);
    }
  }
}

function loadDraftIntoEditor(draft) {
  appState.selectedMood = draft.mood;
  appState.selectedSubMoods = draft.subMoods || [];
  appState.attachedPhotos = draft.photos || [];

  // Wheel state
  const wheel = document.getElementById("emotion-wheel");
  wheel.className = `emotion-wheel active-${draft.mood}`;
  
  document.querySelectorAll(".wheel-slice").forEach(slice => {
    slice.classList.toggle("active", slice.dataset.mood === draft.mood);
  });

  populateSubMoodChips(draft.mood);
  
  // Select active sub chips
  document.querySelectorAll("#sub-emotion-chips-container .sub-chip").forEach(chip => {
    chip.classList.toggle("active", appState.selectedSubMoods.includes(chip.dataset.sub));
  });

  document.getElementById("intensity-input").value = draft.intensity;
  document.getElementById("intensity-display").textContent = `${draft.intensity}단계`;
  updateIntensityEmojiHighlight(draft.intensity);

  document.getElementById("diary-textarea").value = draft.text;
  
  renderPhotoPreviews();

  document.querySelectorAll(".weather-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.weather === draft.weather);
  });
}

function updateIntensityEmojiHighlight(val) {
  document.querySelectorAll(".intensity-emoji-item").forEach(item => {
    const active = parseInt(item.dataset.val) === parseInt(val);
    item.classList.toggle("active", active);
  });
}

function populateSubMoodChips(primaryMood) {
  const container = document.getElementById("sub-emotion-chips-container");
  container.innerHTML = "";

  const subList = SUB_EMOTIONS[primaryMood];
  if (!subList) return;

  document.getElementById("sub-emotion-box").classList.remove("hidden");

  subList.forEach(sub => {
    const chip = document.createElement("span");
    chip.className = "sub-chip";
    chip.dataset.sub = sub;
    chip.textContent = sub;

    chip.addEventListener("click", () => {
      chip.classList.toggle("active");
      if (chip.classList.contains("active")) {
        appState.selectedSubMoods.push(sub);
      } else {
        appState.selectedSubMoods = appState.selectedSubMoods.filter(s => s !== sub);
      }
    });

    container.appendChild(chip);
  });
}

function applyEditorFontStyle() {
  const area = document.getElementById("diary-textarea");
  area.classList.remove("font-serif", "font-handwriting");

  if (appState.settings.isPro) {
    if (appState.settings.fontStyle === "serif") {
      area.classList.add("font-serif");
    } else if (appState.settings.fontStyle === "handwriting") {
      area.classList.add("font-handwriting");
    }
  }
}

function handlePhotoUpload(e) {
  const files = Array.from(e.target.files);
  const limit = appState.settings.isPro ? 3 : 1;
  const currentCount = appState.attachedPhotos.length;

  if (currentCount + files.length > limit) {
    alert(`무료 회원은 하루 최대 1장까지, PRO는 최대 3장까지 사진 첨부가 가능합니다.`);
    if (!appState.settings.isPro) showProModal();
    return;
  }

  files.forEach(file => {
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      // Auto compress simulated via Base64 limits
      appState.attachedPhotos.push(event.target.result);
      renderPhotoPreviews();
    };
    reader.readAsDataURL(file);
  });
  
  // Clear input
  e.target.value = "";
}

function renderPhotoPreviews() {
  const container = document.getElementById("image-previews");
  container.innerHTML = "";

  appState.attachedPhotos.forEach((src, idx) => {
    const item = document.createElement("div");
    item.className = "img-preview-item";
    
    item.innerHTML = `
      <img src="${src}" alt="attached preview">
      <button class="btn-remove-img" data-idx="${idx}">
        <i data-lucide="x"></i>
      </button>
    `;

    item.querySelector(".btn-remove-img").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      appState.attachedPhotos.splice(idx, 1);
      renderPhotoPreviews();
    });

    container.appendChild(item);
  });

  hydrateIcons();
}

function saveDiaryEntry(e) {
  const text = document.getElementById("diary-textarea").value.trim();
  
  if (!appState.selectedMood) {
    alert("오늘 느낀 마음(감정)을 먼저 선택해주세요.");
    return;
  }
  if (!text) {
    alert("일기 내용을 입력해주세요.");
    return;
  }

  const intensity = parseInt(document.getElementById("intensity-input").value);
  const weather = document.querySelector(".weather-selector .weather-btn.active").dataset.weather;
  const todayStr = new Date().toISOString().split("T")[0];

  const newEntry = {
    id: appState.selectedEditId || "diary-" + Date.now(),
    date: todayStr,
    mood: appState.selectedMood,
    subMoods: [...appState.selectedSubMoods],
    intensity: intensity,
    text: text,
    photos: [...appState.attachedPhotos],
    weather: weather,
    createdAt: Date.now()
  };

  // If in edit mode, replace, else append
  if (appState.selectedEditId) {
    appState.diaries = appState.diaries.map(d => d.id === appState.selectedEditId ? newEntry : d);
    appState.selectedEditId = null;
  } else {
    appState.diaries.push(newEntry);
  }

  // Clear drafts
  localStorage.removeItem("moment_draft");

  saveData();
  updateStreak();
  
  // Particle explosion on save coordinates
  triggerSaveBurstAnimation(e);

  setTimeout(() => {
    navigateTo("home");
  }, 400);
}

function triggerSaveBurstAnimation(clickEvent) {
  // Capture coordinates
  const x = clickEvent.clientX || window.innerWidth / 2;
  const y = clickEvent.clientY || window.innerHeight / 2;

  const colors = ["#FFB300", "#1E88E5", "#E53935", "#8E24AA", "#43A047", "#7C4DFF"];

  for (let i = 0; i < 18; i++) {
    const p = document.createElement("div");
    p.className = "save-burst-particle";
    p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;

    // random explosion offsets
    const tx = (Math.random() - 0.5) * 160;
    const ty = (Math.random() - 0.5) * 160;
    p.style.setProperty("--tx", `${tx}px`);
    p.style.setProperty("--ty", `${ty}px`);

    document.body.appendChild(p);
    
    setTimeout(() => {
      p.remove();
    }, 850);
  }
}

function saveDraftToLocalStorage() {
  const text = document.getElementById("diary-textarea").value.trim();
  const intensity = parseInt(document.getElementById("intensity-input").value);
  const weather = document.querySelector(".weather-selector .weather-btn.active").dataset.weather;

  if (!appState.selectedMood && !text) {
    alert("저장할 내용이 없습니다.");
    return;
  }

  const draft = {
    mood: appState.selectedMood,
    subMoods: [...appState.selectedSubMoods],
    intensity: intensity,
    text: text,
    photos: [...appState.attachedPhotos],
    weather: weather
  };

  localStorage.setItem("moment_draft", JSON.stringify(draft));
  alert("임시 저장이 완료되었습니다. 다음 작성 시 불러올 수 있습니다.");
}

/* ==========================================
   DETAIL DIARY MODAL VIEW & LOGIC
   ========================================== */
let activeDetailId = null;

function showDiaryDetailModal(diary) {
  activeDetailId = diary.id;
  
  const modal = document.getElementById("modal-diary-detail");
  const weatherLabels = { sunny: "☀️ 맑음", cloudy: "☁️ 흐림", rainy: "🌧️ 비", snowy: "❄️ 눈", windy: "💨 바람" };
  
  document.getElementById("modal-detail-weather").textContent = weatherLabels[diary.weather] || diary.weather;
  document.getElementById("modal-detail-date").textContent = diary.date;

  // Banner details
  const colors = { joy: "#FFB300", sadness: "#1E88E5", anger: "#E53935", anxiety: "#8E24AA", calm: "#43A047" };
  const bgs = { joy: "rgba(255, 179, 0, 0.08)", sadness: "rgba(30, 136, 229, 0.08)", anger: "rgba(229, 57, 53, 0.08)", anxiety: "rgba(142, 36, 170, 0.08)", calm: "rgba(67, 160, 71, 0.08)" };
  const labels = { joy: "기쁨", sadness: "슬픔", anger: "분노", anxiety: "불안", calm: "평온" };
  const emojis = { joy: "🌳", sadness: "🌧️", anger: "🔥", anxiety: "🔮", calm: "🍃" };

  const banner = document.getElementById("modal-detail-mood-banner");
  banner.style.backgroundColor = bgs[diary.mood];
  banner.style.setProperty("--mood-accent", colors[diary.mood]);
  
  document.getElementById("modal-detail-mood-emoji").textContent = emojis[diary.mood];
  document.getElementById("modal-detail-mood-name").textContent = `${labels[diary.mood]} (${diary.intensity}단계)`;
  document.getElementById("modal-detail-mood-name").style.color = colors[diary.mood];
  document.getElementById("modal-detail-sub-emotions").textContent = diary.subMoods.join(", ") || "세부 감정 없음";

  // Attached photos carousel
  const carouselContainer = document.getElementById("modal-detail-photos-carousel");
  const track = document.getElementById("modal-detail-carousel-track");
  const dotsContainer = document.getElementById("modal-detail-carousel-dots");

  track.innerHTML = "";
  dotsContainer.innerHTML = "";

  if (diary.photos && diary.photos.length > 0) {
    carouselContainer.classList.remove("hidden");
    
    diary.photos.forEach((photo, idx) => {
      const img = document.createElement("img");
      img.src = photo;
      img.alt = "diary attach";
      track.appendChild(img);

      const dot = document.createElement("span");
      dot.className = `carousel-dot ${idx === 0 ? 'active' : ''}`;
      dotsContainer.appendChild(dot);
    });

    setupCarouselGestures(track, dotsContainer, diary.photos.length);
  } else {
    carouselContainer.classList.add("hidden");
  }

  // Body content & Font styles
  const bodyText = document.getElementById("modal-detail-text");
  bodyText.textContent = diary.text;
  bodyText.className = "detail-text-body";
  
  if (appState.settings.fontStyle === "serif") {
    bodyText.classList.add("font-serif");
  } else if (appState.settings.fontStyle === "handwriting") {
    bodyText.classList.add("font-handwriting");
  }

  modal.classList.remove("hidden");
  
  // Quick animation
  modal.querySelector(".modal-card").style.animation = "none";
  modal.querySelector(".modal-card").offsetHeight;
  modal.querySelector(".modal-card").style.animation = null;
}

let carouselIndex = 0;
function setupCarouselGestures(track, dotsContainer, len) {
  carouselIndex = 0;
  track.style.transform = `translateX(0px)`;
  
  // Add quick swipes
  let startX = 0;
  track.addEventListener("touchstart", (e) => {
    startX = e.touches[0].clientX;
  });

  track.addEventListener("touchend", (e) => {
    const endX = e.changedTouches[0].clientX;
    const diff = startX - endX;

    if (diff > 50 && carouselIndex < len - 1) {
      // swipe left (next)
      carouselIndex++;
    } else if (diff < -50 && carouselIndex > 0) {
      // swipe right (prev)
      carouselIndex--;
    }

    track.style.transform = `translateX(-${carouselIndex * 100}%)`;
    
    // Update dots
    const dots = dotsContainer.querySelectorAll(".carousel-dot");
    dots.forEach((d, idx) => {
      d.classList.toggle("active", idx === carouselIndex);
    });
  });
}

function handleDiaryDelete() {
  if (!activeDetailId) return;

  if (confirm("정말 이 일기를 삭제하시겠습니까? 복구할 수 없습니다.")) {
    appState.diaries = appState.diaries.filter(d => d.id !== activeDetailId);
    saveData();
    updateStreak();
    
    document.getElementById("modal-diary-detail").classList.add("hidden");
    renderAllViews();
  }
}

function handleDiaryEdit() {
  const diary = appState.diaries.find(d => d.id === activeDetailId);
  if (!diary) return;

  // Close modal
  document.getElementById("modal-diary-detail").classList.add("hidden");
  
  // Set view to Write
  navigateTo("write");

  // Load content
  appState.selectedEditId = diary.id;
  appState.selectedMood = diary.mood;
  appState.selectedSubMoods = [...diary.subMoods];
  appState.attachedPhotos = [...diary.photos];

  // Rotate wheel & highlights
  const wheel = document.getElementById("emotion-wheel");
  wheel.className = `emotion-wheel active-${diary.mood}`;
  
  document.querySelectorAll(".wheel-slice").forEach(sl => {
    sl.classList.toggle("active", sl.dataset.mood === diary.mood);
  });

  populateSubMoodChips(diary.mood);
  document.querySelectorAll("#sub-emotion-chips-container .sub-chip").forEach(chip => {
    chip.classList.toggle("active", appState.selectedSubMoods.includes(chip.dataset.sub));
  });

  document.getElementById("intensity-input").value = diary.intensity;
  document.getElementById("intensity-display").textContent = `${diary.intensity}단계`;
  updateIntensityEmojiHighlight(diary.intensity);

  document.getElementById("diary-textarea").value = diary.text;
  
  renderPhotoPreviews();

  document.querySelectorAll(".weather-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.weather === diary.weather);
  });
}

function handleDiaryShare() {
  const diary = appState.diaries.find(d => d.id === activeDetailId);
  if (!diary) return;

  // Create pretty clipboard copy
  const weatherLabels = { sunny: "☀️ 맑음", cloudy: "☁️ 흐림", rainy: "🌧️ 비", snowy: "❄️ 눈", windy: "💨 바람" };
  const shareText = `[MOMENT - 감성 일기]\n날짜: ${diary.date} (${weatherLabels[diary.weather]})\n감정: ${diary.mood} (${diary.subMoods.join(", ")})\n\n내용:\n${diary.text}`;

  navigator.clipboard.writeText(shareText).then(() => {
    alert("일기 텍스트가 클립보드에 복사되었습니다! 소셜 앱에 붙여넣기 하세요.");
  }).catch(() => {
    alert("복사 실패. 공유 기능을 이용할 수 없는 브라우저입니다.");
  });
}

/* ==========================================
   PRO UPGRADE (SIMULATED PAYMENT SYSTEM)
   ========================================== */
function showProModal() {
  document.getElementById("modal-pro-checkout").classList.remove("hidden");
}

function handlePaymentCheckoutFlow() {
  const selectedPlan = document.querySelector('input[name="pro-plan"]:checked').value;
  const drawer = document.getElementById("simulated-billing-drawer");
  
  const productName = selectedPlan === "annual" ? "Moment Pro 연간 구독권 (1년)" : "Moment Pro 월간 구독권 (1개월)";
  const productPrice = selectedPlan === "annual" ? "₩39,000" : "₩4,900";

  document.getElementById("billing-product-name").textContent = productName;
  document.getElementById("billing-product-price").textContent = productPrice;

  drawer.classList.remove("hidden");
}

function confirmSimulatedPayment() {
  // Show animated spinner or feedback
  const confirmBtn = document.getElementById("btn-confirm-billing");
  confirmBtn.disabled = true;
  confirmBtn.innerHTML = '<span>승인 진행 중...</span>';

  setTimeout(() => {
    confirmBtn.innerHTML = '<span>승인 완료!</span>';
    
    setTimeout(() => {
      // Close billing drawer & checkout modal
      document.getElementById("simulated-billing-drawer").classList.add("hidden");
      document.getElementById("modal-pro-checkout").classList.add("hidden");
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = '<span>인증 및 결제하기</span>';

      // Grant Pro status
      appState.settings.isPro = true;
      saveData();
      
      // Refresh themes font options
      document.getElementById("setting-font").disabled = false;
      document.getElementById("custom-theme-selector-grid").classList.remove("disabled-panel");
      document.getElementById("theme-editor-lock-icon").classList.add("hidden");

      alert("축하합니다! MOMENT PRO 혜택이 정상적으로 적용되었습니다.");
      renderAllViews();
    }, 600);
  }, 1500);
}

/* ==========================================
   BACKUP & RESTORE SERIALIZATION
   ========================================== */
function exportBackupData() {
  if (appState.diaries.length === 0) {
    alert("백업할 일기 데이터가 존재하지 않습니다.");
    return;
  }

  const exportPayload = {
    diaries: appState.diaries,
    streak: appState.streak,
    exportedAt: Date.now()
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload));
  const dlAnchor = document.createElement("a");
  dlAnchor.setAttribute("href", dataStr);
  
  const today = new Date().toISOString().split("T")[0];
  dlAnchor.setAttribute("download", `moment_backup_${today}.json`);
  
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
}

function importBackupData(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      
      if (parsed.diaries && Array.isArray(parsed.diaries)) {
        if (confirm(`가져오기 시 기존 기록(${appState.diaries.length}개)에 백업 기록(${parsed.diaries.length}개)이 병합됩니다. 진행하시겠습니까?`)) {
          
          // Merge avoiding duplicates by ID
          const existingIds = new Set(appState.diaries.map(d => d.id));
          const newEntries = parsed.diaries.filter(d => !existingIds.has(d.id));

          appState.diaries = [...appState.diaries, ...newEntries];
          appState.streak = Math.max(appState.streak, parsed.streak || 0);

          saveData();
          renderAllViews();
          alert("성공적으로 데이터를 가져왔습니다.");
        }
      } else {
        alert("올바르지 않은 백업 파일 형식입니다.");
      }
    } catch (err) {
      alert("백업 파일을 파싱하는 데 실패했습니다.");
    }
  };
  
  reader.readAsText(file);
  e.target.value = ""; // reset input
}

/* ==========================================
   EVENT LISTENERS BINDING
   ========================================== */
function setupEventListeners() {
  
  // Navigation Tabs Click
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
      navigateTo(item.dataset.view);
    });
  });

  // Nav Center Write Trigger
  document.getElementById("btn-nav-write-action").addEventListener("click", () => {
    navigateTo("write");
  });
  document.getElementById("btn-home-write").addEventListener("click", () => {
    navigateTo("write");
  });
  document.getElementById("btn-home-more").addEventListener("click", () => {
    navigateTo("records");
    document.querySelector(".segmented-control .seg-btn[data-target='list']").click();
  });

  // PIN lock keyboard keypad
  document.querySelectorAll(".pin-keyboard .key-btn[data-val]").forEach(key => {
    key.addEventListener("click", () => {
      handleLockInput(key.dataset.val);
    });
  });
  document.getElementById("btn-backspace").addEventListener("click", () => {
    if (lockCodeInput.length > 0) {
      lockCodeInput = lockCodeInput.slice(0, -1);
      updateLockDots();
    }
  });
  document.getElementById("btn-biometric").addEventListener("click", simulateBiometrics);

  // Pro features checkout modal
  document.getElementById("btn-subscription").addEventListener("click", showProModal);
  document.querySelectorAll(".btn-trigger-pro").forEach(btn => {
    btn.addEventListener("click", showProModal);
  });
  document.getElementById("btn-close-pro-modal").addEventListener("click", () => {
    document.getElementById("modal-pro-checkout").classList.add("hidden");
  });

  // Price toggles in Pro page
  document.getElementById("plan-annual-card").addEventListener("click", () => {
    document.getElementById("plan-annual-card").classList.add("active");
    document.getElementById("plan-monthly-card").classList.remove("active");
    document.getElementById("btn-pay-text").textContent = "연간 구독 시작하기 (₩39,000)";
  });
  document.getElementById("plan-monthly-card").addEventListener("click", () => {
    document.getElementById("plan-monthly-card").classList.add("active");
    document.getElementById("plan-annual-card").classList.remove("active");
    document.getElementById("btn-pay-text").textContent = "월간 구독 시작하기 (₩4,900)";
  });

  document.getElementById("btn-pro-pay-action").addEventListener("click", handlePaymentCheckoutFlow);
  document.getElementById("btn-close-billing-drawer").addEventListener("click", () => {
    document.getElementById("simulated-billing-drawer").classList.add("hidden");
  });
  document.getElementById("btn-confirm-billing").addEventListener("click", confirmSimulatedPayment);

  // Records View Segment Toggles
  document.querySelectorAll(".segmented-control .seg-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      // Toggle Active class
      const parent = btn.parentElement;
      parent.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      // Check target type
      if (btn.dataset.target) {
        renderRecordsView();
      } else if (btn.dataset.period) {
        renderInsightsView();
      }
    });
  });

  // Calendar Controls
  document.getElementById("cal-prev-month").addEventListener("click", () => {
    calendarMonthOffset--;
    renderCalendarGrid();
    document.getElementById("calendar-detail-card").classList.add("hidden");
  });
  document.getElementById("cal-next-month").addEventListener("click", () => {
    calendarMonthOffset++;
    renderCalendarGrid();
    document.getElementById("calendar-detail-card").classList.add("hidden");
  });

  // Search input list view
  document.getElementById("search-input").addEventListener("input", renderListView);

  // List view chips filter
  document.querySelectorAll(".mood-chips-scroll .mood-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      const mood = chip.dataset.mood;
      chip.classList.toggle("active");

      const colors = { joy: "#FFB300", sadness: "#1E88E5", anger: "#E53935", anxiety: "#8E24AA", calm: "#43A047" };
      const bgs = { joy: "rgba(255, 179, 0, 0.08)", sadness: "rgba(30, 136, 229, 0.08)", anger: "rgba(229, 57, 53, 0.08)", anxiety: "rgba(142, 36, 170, 0.08)", calm: "rgba(67, 160, 71, 0.08)" };
      
      chip.style.setProperty("--mood-accent", colors[mood]);
      chip.style.setProperty("--mood-accent-bg", bgs[mood]);

      if (chip.classList.contains("active")) {
        filterMoods.add(mood);
      } else {
        filterMoods.delete(mood);
      }
      renderListView();
    });
  });

  // Emotion Wheel slices clicking
  document.querySelectorAll(".wheel-slice").forEach(slice => {
    slice.addEventListener("click", () => {
      const mood = slice.dataset.mood;
      appState.selectedMood = mood;
      appState.selectedSubMoods = []; // clear sub selections

      // Highlight selected slice
      document.querySelectorAll(".wheel-slice").forEach(sl => sl.classList.remove("active"));
      slice.classList.add("active");

      // Apply wheel rotation styling classes
      const wheel = document.getElementById("emotion-wheel");
      wheel.className = `emotion-wheel active-${mood}`;

      // Change background ambient design theme
      changeActiveMoodTheme(mood);

      // Populate tags
      populateSubMoodChips(mood);
    });
  });

  // Intensity slider adjustments
  const intensityInput = document.getElementById("intensity-input");
  intensityInput.addEventListener("input", (e) => {
    const val = e.target.value;
    const stages = { 1: "아주 약함", 2: "조금 약함", 3: "보통", 4: "강함", 5: "매우 강함" };
    document.getElementById("intensity-display").textContent = `${val}단계 (${stages[val]})`;
    updateIntensityEmojiHighlight(val);
  });

  // Refresh daily prompt helper
  document.getElementById("btn-refresh-prompt").addEventListener("click", (e) => {
    e.preventDefault();
    let nextIdx = activePromptIndex;
    while (nextIdx === activePromptIndex) {
      nextIdx = Math.floor(Math.random() * DUMMY_PROMPTS.length);
    }
    activePromptIndex = nextIdx;
    document.getElementById("prompt-question-text").textContent = DUMMY_PROMPTS[activePromptIndex];
  });

  // File upload change
  document.getElementById("diary-file-input").addEventListener("change", handlePhotoUpload);

  // Weather selection chips
  document.querySelectorAll(".weather-selector .weather-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll(".weather-selector .weather-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  // Save diary button
  document.getElementById("btn-save-diary").addEventListener("click", saveDiaryEntry);
  document.getElementById("btn-save-draft").addEventListener("click", saveDraftToLocalStorage);

  // Detail Modal Actions
  document.getElementById("btn-close-detail-modal").addEventListener("click", () => {
    document.getElementById("modal-diary-detail").classList.add("hidden");
    activeDetailId = null;
  });
  document.getElementById("btn-delete-diary").addEventListener("click", handleDiaryDelete);
  document.getElementById("btn-edit-diary").addEventListener("click", handleDiaryEdit);
  document.getElementById("btn-share-diary").addEventListener("click", handleDiaryShare);

  // Settings Actions
  document.getElementById("setting-lock-toggle").addEventListener("change", (e) => {
    const enabled = e.target.checked;
    appState.settings.lockEnabled = enabled;

    if (enabled && !appState.settings.lockPin) {
      // prompt to set PIN
      const pin = prompt("잠금에 사용할 4자리 비밀번호 PIN을 입력하세요:");
      if (pin && /^\d{4}$/.test(pin)) {
        appState.settings.lockPin = pin;
        alert("비밀번호 설정이 완료되었습니다.");
      } else {
        alert("올바르지 않은 비밀번호 형식입니다. 활성화를 취소합니다.");
        e.target.checked = false;
        appState.settings.lockEnabled = false;
      }
    }
    
    saveData();
    renderSettingsView();
  });

  document.getElementById("setting-biometrics-toggle").addEventListener("change", (e) => {
    appState.settings.biometricsEnabled = e.target.checked;
    saveData();
  });

  document.getElementById("setting-lock-delay").addEventListener("change", (e) => {
    appState.settings.lockDelay = parseInt(e.target.value);
    saveData();
  });

  document.getElementById("setting-darkmode-toggle").addEventListener("change", (e) => {
    const dark = e.target.checked;
    appState.settings.darkMode = dark;
    document.documentElement.classList.toggle("dark-mode", dark);
    saveData();
  });

  // Settings custom fonts (Pro locked check)
  const fontDropdown = document.getElementById("setting-font");
  fontDropdown.addEventListener("change", (e) => {
    if (!appState.settings.isPro) {
      fontDropdown.value = "notosans";
      showProModal();
      return;
    }
    appState.settings.fontStyle = e.target.value;
    saveData();
  });

  // Custom Theme Selector Grid (Pro locked check)
  document.querySelectorAll(".custom-themes-grid .theme-option").forEach(opt => {
    opt.addEventListener("click", () => {
      if (!appState.settings.isPro) {
        showProModal();
        return;
      }

      const theme = opt.dataset.theme;
      appState.settings.themeColor = theme;
      
      // Clear custom theme class from body/html
      const htmlEl = document.documentElement;
      htmlEl.classList.remove("theme-rose", "theme-ocean", "theme-forest", "theme-sunset", "theme-aurora");
      htmlEl.classList.add(`theme-${theme}`);
      
      saveData();
      renderSettingsView();
    });
  });

  // Reminders Settings
  document.getElementById("setting-reminder-toggle").addEventListener("change", (e) => {
    const active = e.target.checked;
    appState.settings.reminderEnabled = active;
    
    if (active) {
      // Trigger browser permission modal
      if ("Notification" in window) {
        Notification.requestPermission().then(perm => {
          if (perm === "granted") {
            alert("알림 설정이 완료되었습니다! 매일 지정된 시각에 알림이 울립니다.");
          } else {
            alert("브라우저 알림 권한이 거부되었습니다. 권한을 수동으로 활성화해야 알림을 받을 수 있습니다.");
          }
        });
      }
    }
    
    saveData();
    renderSettingsView();
  });

  document.getElementById("setting-reminder-time").addEventListener("change", (e) => {
    appState.settings.reminderTime = e.target.value;
    saveData();
  });

  document.getElementById("setting-reminder-tone").addEventListener("change", (e) => {
    appState.settings.reminderTone = e.target.value;
    saveData();
  });

  // Backups export / imports
  document.getElementById("btn-backup-export").addEventListener("click", exportBackupData);
  document.getElementById("btn-backup-import").addEventListener("change", importBackupData);

  // Quick theme change button header
  document.getElementById("btn-quick-theme").addEventListener("click", () => {
    navigateTo("settings");
    setTimeout(() => {
      const offsetTop = document.querySelector(".theme-editor-section").offsetTop;
      document.querySelector(".app-main").scrollTop = offsetTop - 20;
    }, 100);
  });
}
