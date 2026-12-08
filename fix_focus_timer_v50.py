import glob, re

with open("fokus-produktivitas.js", "r", encoding="utf-8") as f:
    src = f.read()

# 1. Perluas defaultState & loadFocusState dengan field timer persisten
old_default = """  function defaultState() {
    return {
      dailyTargetMin: 75,
      streak: 0,
      lastActiveDate: "",
      dailyMinutes: {},
      sessions: [],
      quickNote: "",
      cookieSession: "",
      cookiesLeft: 3
    };
  }"""

new_default = """  function defaultState() {
    return {
      dailyTargetMin: 75,
      streak: 0,
      lastActiveDate: "",
      dailyMinutes: {},
      sessions: [],
      quickNote: "",
      cookieSession: "",
      cookiesLeft: 3,
      timerModeIdx: 0,
      timerRemainingSec: 25 * 60,
      timerRunning: false,
      timerEndAt: 0
    };
  }"""

if old_default not in src:
    raise RuntimeError("defaultState tidak ditemukan")
src = src.replace(old_default, new_default, 1)

old_load_return = """        cookieSession: sessionSlot,
        cookiesLeft: sameSlot && Number.isFinite(Number(p.cookiesLeft))
          ? Math.max(0, Math.min(3, Math.round(Number(p.cookiesLeft))))
          : 3
      };"""

new_load_return = """        cookieSession: sessionSlot,
        cookiesLeft: sameSlot && Number.isFinite(Number(p.cookiesLeft))
          ? Math.max(0, Math.min(3, Math.round(Number(p.cookiesLeft))))
          : 3,
        timerModeIdx: Number.isInteger(Number(p.timerModeIdx)) && Number(p.timerModeIdx) >= 0 && Number(p.timerModeIdx) < 3
          ? Number(p.timerModeIdx)
          : 0,
        timerRemainingSec: Number.isFinite(Number(p.timerRemainingSec))
          ? Math.max(0, Math.min(180 * 60, Math.round(Number(p.timerRemainingSec))))
          : 25 * 60,
        timerRunning: Boolean(p.timerRunning),
        timerEndAt: Number.isFinite(Number(p.timerEndAt)) ? Math.max(0, Math.round(Number(p.timerEndAt))) : 0
      };"""

if old_load_return not in src:
    raise RuntimeError("loadFocusState return block tidak ditemukan")
src = src.replace(old_load_return, new_load_return, 1)

# 2. Ganti logika timer di dalam mountFocusProductivity agar berbasis timestamp & persisten
old_timer_section_start = "    let modeIdx = 0;\n    let remainingSec = MODES[0].minutes * 60;\n    let timerId = null;"
old_timer_section_end = """    function pauseTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      startBtn.textContent = "Mulai";
    }

    function completeSession() {
      const dzFirst = state.sessions && state.sessions[0];
      setTimeout(() => {
        try {
          const s0 = state.sessions && state.sessions[0];
          if (s0 && s0 !== dzFirst) {
            window.dispatchEvent(new CustomEvent("dzili:maskot", { detail: { type: "focus", minutes: s0.minutes } }));
          }
        } catch {}
      }, 60);
      pauseTimer();
      const curMode = MODES[modeIdx];
      const today = todayISO();
      const nowTime = new Date().toTimeString().slice(0, 5);

      if (curMode.key === "focus") {
        state.dailyMinutes[today] = (state.dailyMinutes[today] || 0) + curMode.minutes;
        updateStreakOnComplete(state, today);
      }

      state.sessions.unshift({
        id: `ses_${Date.now()}`,
        mode: curMode.label,
        minutes: curMode.minutes,
        date: today,
        time: nowTime
      });
      state.sessions = state.sessions.slice(0, 30);
      saveFocusState(state);
      remainingSec = curMode.minutes * 60;
      renderAll();
    }

    function startTimer() {
      if (timerId) return;
      startBtn.textContent = "Jeda";
      timerId = setInterval(() => {
        remainingSec -= 1;
        if (remainingSec <= 0) {
          completeSession();
        } else {
          renderTimer();
        }
      }, 1000);
    }

    startBtn.addEventListener("click", () => {
      if (timerId) pauseTimer();
      else startTimer();
    });

    resetBtn.addEventListener("click", () => {
      pauseTimer();
      remainingSec = MODES[modeIdx].minutes * 60;
      renderTimer();
    });"""

new_timer_section = """    let modeIdx = Number.isInteger(state.timerModeIdx) && MODES[state.timerModeIdx] ? state.timerModeIdx : 0;
    let remainingSec = typeof state.timerRemainingSec === "number" && state.timerRemainingSec > 0
      ? state.timerRemainingSec
      : MODES[modeIdx].minutes * 60;
    let isRunning = Boolean(state.timerRunning);
    let targetEndAt = Number(state.timerEndAt || 0);
    let timerId = null;

    function persistTimerState() {
      state.timerModeIdx = modeIdx;
      state.timerRemainingSec = Math.max(0, Math.round(remainingSec));
      state.timerRunning = Boolean(isRunning);
      state.timerEndAt = isRunning ? Math.round(targetEndAt) : 0;
      saveFocusState(state);
    }

    function syncRemainingFromClock() {
      if (!isRunning) return remainingSec;
      if (!targetEndAt) {
        targetEndAt = Date.now() + Math.max(1, remainingSec) * 1000;
      }
      const left = Math.max(0, Math.ceil((targetEndAt - Date.now()) / 1000));
      remainingSec = left;
      return remainingSec;
    }

    function pauseTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (isRunning) {
        syncRemainingFromClock();
      }
      isRunning = false;
      targetEndAt = 0;
      startBtn.textContent = "Mulai";
      persistTimerState();
    }

    function completeSession() {
      const dzFirst = state.sessions && state.sessions[0];
      setTimeout(() => {
        try {
          const s0 = state.sessions && state.sessions[0];
          if (s0 && s0 !== dzFirst) {
            window.dispatchEvent(new CustomEvent("dzili:maskot", { detail: { type: "focus", minutes: s0.minutes } }));
          }
        } catch {}
      }, 60);
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      isRunning = false;
      targetEndAt = 0;
      startBtn.textContent = "Mulai";

      const curMode = MODES[modeIdx];
      const today = todayISO();
      const nowTime = new Date().toTimeString().slice(0, 5);

      if (curMode.key === "focus") {
        state.dailyMinutes[today] = (state.dailyMinutes[today] || 0) + curMode.minutes;
        updateStreakOnComplete(state, today);
      }

      state.sessions.unshift({
        id: `ses_${Date.now()}`,
        mode: curMode.label,
        minutes: curMode.minutes,
        date: today,
        time: nowTime
      });
      state.sessions = state.sessions.slice(0, 30);
      remainingSec = curMode.minutes * 60;
      persistTimerState();
      renderAll();
    }

    function startTimer() {
      if (remainingSec <= 0) {
        remainingSec = MODES[modeIdx].minutes * 60;
      }
      isRunning = true;
      targetEndAt = Date.now() + remainingSec * 1000;
      startBtn.textContent = "Jeda";
      persistTimerState();

      if (timerId) clearInterval(timerId);
      timerId = setInterval(() => {
        const left = syncRemainingFromClock();
        if (left <= 0) {
          completeSession();
        } else {
          renderTimer();
        }
      }, 500);
    }

    startBtn.addEventListener("click", () => {
      if (isRunning || timerId) pauseTimer();
      else startTimer();
    });

    resetBtn.addEventListener("click", () => {
      pauseTimer();
      remainingSec = MODES[modeIdx].minutes * 60;
      persistTimerState();
      renderTimer();
    });

    const handleVisibilityOrFocus = () => {
      if (!isRunning) return;
      const left = syncRemainingFromClock();
      if (left <= 0) {
        completeSession();
      } else {
        renderTimer();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);"""

s_idx = src.find(old_timer_section_start)
e_idx = src.find(old_timer_section_end)
if s_idx == -1 or e_idx == -1:
    raise RuntimeError("Blok timer di mountFocusProductivity tidak ditemukan")

src = src[:s_idx] + new_timer_section + src[e_idx + len(old_timer_section_end):]

# Perbarui modeBtns click agar menyimpan state timer
old_mode_click = """      b.addEventListener("click", () => {
        pauseTimer();
        modeIdx = idx;
        remainingSec = m.minutes * 60;
        renderTimer();
      });"""

new_mode_click = """      b.addEventListener("click", () => {
        pauseTimer();
        modeIdx = idx;
        remainingSec = m.minutes * 60;
        persistTimerState();
        renderTimer();
      });"""

if old_mode_click in src:
    src = src.replace(old_mode_click, new_mode_click, 1)

# Pulihkan timer yang sedang berjalan saat mount ulang
old_mount_end = """    hostEl.append(sumStrip, timerCard, chartCard, historyCard, noteCard);
    renderAll();
    return { refresh: renderAll };"""

new_mount_end = """    if (isRunning) {
      const left = syncRemainingFromClock();
      if (left <= 0) {
        completeSession();
      } else {
        startTimer();
      }
    }

    hostEl.append(sumStrip, timerCard, chartCard, historyCard, noteCard);
    renderAll();
    return { refresh: renderAll };"""

if old_mount_end not in src:
    raise RuntimeError("Akhir mountFocusProductivity tidak ditemukan")
src = src.replace(old_mount_end, new_mount_end, 1)

with open("fokus-produktivitas.js", "w", encoding="utf-8") as f:
    f.write(src)

for path in sorted(glob.glob("*.html") + glob.glob("*.js")):
    with open(path, "r", encoding="utf-8") as f:
        txt = f.read()
    new_txt = re.sub(r"dzili-v\d+", "dzili-v50", txt)
    new_txt = re.sub(r"\?v=\d+", "?v=50", new_txt)
    if new_txt != txt:
        with open(path, "w", encoding="utf-8") as f:
            f.write(new_txt)

print("Update v50 timer Fokus persisten & berbasis waktu nyata selesai.")
