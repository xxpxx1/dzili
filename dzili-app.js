import { mountScheduleDashboard } from "./jadwal-dashboard.js";
import { mountTaskProductivity } from "./tugas-produktivitas.js?v=63";
import { mountBinderLibrary } from "./binder-library.js?v=52";
import { mountFocusProductivity } from "./fokus-produktivitas.js?v=63";
import { mountAcademicSemester } from "./akademik-semester.js";
import { createScientificCalculatorModal } from "./kalkulator-ilmiah.js";
import { createSettingsModal, loadDziliPrefs } from "./pengaturan-dzili.js?v=64";

function mountSantaiLazy(panel) {
  let inner = null;
  import("./santai-dzili.js?v=63")
    .then((m) => { inner = m.mountSantai(panel); })
    .catch(() => { panel.textContent = "Tab Santai gagal dimuat. Coba muat ulang halaman."; });
  return { refresh() { if (inner && typeof inner.refresh === "function") inner.refresh(); } };
}

if (!document.getElementById("dzili-nav6-style")) {
  const navFit = document.createElement("style");
  navFit.id = "dzili-nav6-style";
  navFit.textContent = ".dzili-shell .dzili-bottom-nav{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;column-gap:0!important}.dzili-shell .dzili-bottom-nav .dzili-nav-btn{font-size:clamp(10px,2.9vw,12.5px)!important;padding-left:1px!important;padding-right:1px!important;min-width:0!important;white-space:nowrap!important;letter-spacing:0!important}";
  document.head.appendChild(navFit);
}

const TABS = [
  { id: "jadwal", label: "Jadwal", mount: mountScheduleDashboard },
  { id: "tugas", label: "Tugas", mount: mountTaskProductivity },
  { id: "binder", label: "Binder", mount: mountBinderLibrary },
  { id: "fokus", label: "Fokus", mount: mountFocusProductivity },
  { id: "santai", label: "Santai", mount: mountSantaiLazy },
  { id: "akademik", label: "Akademik", mount: mountAcademicSemester }
];

function make(tag, className = "", text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

export function mountDziliWorkspace(rootEl, options = {}) {
  if (!rootEl) return null;
  const prefs = loadDziliPrefs();
  let studentName =
    typeof options.studentName === "string" && options.studentName.trim()
      ? options.studentName.trim().slice(0, 40)
      : prefs.studentName;

  rootEl.textContent = "";
  rootEl.className = "dzili-shell";

  const calcModal = createScientificCalculatorModal();

  function svgIcon(paths) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    paths.forEach((d) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  const topBar = make("header", "dzili-topbar");
  const greetBox = make("div", "dzili-greet");
  const sapaanWaktu = () => {
    const h = new Date().getHours();
    if (h >= 4 && h < 11) return "Selamat Pagi";
    if (h >= 11 && h < 15) return "Selamat Siang";
    if (h >= 15 && h < 18) return "Selamat Sore";
    return "Selamat Malam";
  };
  const greetTitle = make("h2", "", `${sapaanWaktu()}, ${studentName}!`);
  const refreshSapaan = () => { greetTitle.textContent = `${sapaanWaktu()}, ${studentName}!`; };
  setInterval(refreshSapaan, 60000);
  document.addEventListener("visibilitychange", refreshSapaan);
  const dateStr = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short"
  });
  greetBox.append(greetTitle, make("small", "", dateStr));

  const actionIcons = make("div", "dzili-top-actions");

  const homeBtn = make("button", "dzili-icon-btn");
  homeBtn.type = "button";
  homeBtn.title = "Landing Page";
  homeBtn.setAttribute("aria-label", "Kembali ke Landing Page");
  homeBtn.appendChild(svgIcon(["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"]));
  homeBtn.addEventListener("click", () => {
    if (typeof options.onBackLanding === "function") {
      options.onBackLanding();
    } else {
      const lp = document.getElementById("dziliLandingView");
      if (lp) {
        rootEl.style.display = "none";
        lp.style.display = "block";
      }
    }
  });

  const calcBtn = make("button", "dzili-icon-btn");
  calcBtn.type = "button";
  calcBtn.title = "Kalkulator Ilmiah";
  calcBtn.setAttribute("aria-label", "Buka Kalkulator Ilmiah");
  calcBtn.appendChild(svgIcon(["M4 4h16v16H4z", "M8 8h8", "M8 12h2", "M14 12h2", "M8 16h2", "M14 16h2"]));
  calcBtn.addEventListener("click", () => calcModal.open());

  const settingsBtn = make("button", "dzili-icon-btn");
  settingsBtn.type = "button";
  settingsBtn.title = "Pengaturan";
  settingsBtn.setAttribute("aria-label", "Buka Pengaturan");
  settingsBtn.appendChild(svgIcon(["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"]));

  actionIcons.append(homeBtn, calcBtn, settingsBtn);
  topBar.append(greetBox, actionIcons);

  const banner = make(
    "div",
    "dzili-banner",
    prefs.bannerMessage
  );

  const stage = make("main", "dzili-stage");
  const panels = {};
  const mounted = {};

  TABS.forEach((t) => {
    const panel = make("section", "dzili-panel");
    panel.id = `dzili-panel-${t.id}`;
    panel.setAttribute("data-panel", t.id);
    panel.style.setProperty("display", "none", "important");
    panels[t.id] = panel;
    stage.appendChild(panel);
  });

  const nav = make("nav", "dzili-bottom-nav");
  nav.setAttribute("aria-label", "Navigasi utama Dzili");

  const navBtns = TABS.map((t) => {
    const btn = make("button", "dzili-nav-btn", t.label);
    btn.type = "button";
    btn.dataset.tab = t.id;
    btn.addEventListener("click", () => switchTab(t.id));
    nav.appendChild(btn);
    return btn;
  });

  // === Ikon navigasi bawah ===
  const NAV_ICONS = {
    jadwal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    tugas: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    binder: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    fokus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    santai: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    akademik: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/>'
  };
  navBtns.forEach((b) => {
    const d = NAV_ICONS[b.dataset.tab];
    if (!d || b.querySelector(".dzili-nav-ico")) return;
    const label = b.textContent;
    b.textContent = "";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "dzili-nav-ico");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = d;
    b.append(svg, make("span", "dzili-nav-lbl", label));
  });

  // === Micro interaction navigasi bawah ===
  if (!document.getElementById("dzili-nav-fx-style")) {
    const navStyle = document.createElement("style");
    navStyle.id = "dzili-nav-fx-style";
    navStyle.textContent = [
      ".dzili-bottom-nav .dzili-nav-btn{position:relative;z-index:1;overflow:hidden;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:color .28s ease,transform .22s cubic-bezier(.34,1.56,.64,1)}",
      ".dzili-bottom-nav .dzili-nav-btn:active{transform:scale(.9)}",
      ".dzili-bottom-nav.has-pill .dzili-nav-btn.is-active{background:transparent}",
      ".dzili-nav-pill{position:absolute;top:0;left:0;width:0;height:0;border-radius:14px;background:#ffe2eb;z-index:0;pointer-events:none;opacity:0;will-change:transform;transition:transform .42s cubic-bezier(.34,1.45,.64,1),width .42s cubic-bezier(.34,1.45,.64,1),opacity .2s ease}",
      ".dzili-nav-btn.dzili-pop{animation:dzili-nav-pop .46s cubic-bezier(.34,1.56,.64,1)}",
      "@keyframes dzili-nav-pop{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-3px) scale(1.1)}70%{transform:translateY(0) scale(.97)}100%{transform:translateY(0) scale(1)}}",
      ".dzili-nav-ripple{position:absolute;border-radius:50%;background:rgba(236,58,104,.22);transform:scale(0);pointer-events:none;animation:dzili-nav-ripple .55s ease-out forwards}",
      "@keyframes dzili-nav-ripple{to{transform:scale(1);opacity:0}}",
      "@media (prefers-reduced-motion:reduce){.dzili-nav-pill,.dzili-bottom-nav .dzili-nav-btn{transition:none!important;animation:none!important}.dzili-nav-btn.dzili-pop{animation:none!important}.dzili-nav-ripple{display:none!important}}"
    ].join("\n");
    document.head.appendChild(navStyle);
  }

  const navPill = make("span", "dzili-nav-pill");
  nav.insertBefore(navPill, nav.firstChild);
  let navPillPlaced = false;

  const placeNavPill = (animate) => {
    const cur = navBtns.find((b) => b.classList.contains("is-active"));
    if (!cur || !cur.offsetWidth) return;
    const instant = !animate || !navPillPlaced;
    if (instant) navPill.style.transition = "none";
    navPill.style.width = cur.offsetWidth + "px";
    navPill.style.height = cur.offsetHeight + "px";
    navPill.style.transform = "translate(" + cur.offsetLeft + "px," + cur.offsetTop + "px)";
    navPill.style.opacity = "1";
    nav.classList.add("has-pill");
    if (instant) {
      void navPill.offsetWidth;
      navPill.style.transition = "";
    }
    navPillPlaced = true;
  };

  if (window.ResizeObserver) new ResizeObserver(() => placeNavPill(false)).observe(nav);
  window.addEventListener("resize", () => placeNavPill(false));

  nav.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".dzili-nav-btn");
    if (!b) return;
    const r = b.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const rip = document.createElement("span");
    rip.className = "dzili-nav-ripple";
    rip.style.width = size + "px";
    rip.style.height = size + "px";
    rip.style.left = (e.clientX - r.left - size / 2) + "px";
    rip.style.top = (e.clientY - r.top - size / 2) + "px";
    b.appendChild(rip);
    rip.addEventListener("animationend", () => rip.remove());
    setTimeout(() => rip.remove(), 800);
  });

  nav.addEventListener("click", (e) => {
    const b = e.target.closest(".dzili-nav-btn");
    if (!b || b.classList.contains("is-active")) return;
    if (navigator.vibrate) {
      try { navigator.vibrate(8); } catch (_) {}
    }
    b.classList.remove("dzili-pop");
    void b.offsetWidth;
    b.classList.add("dzili-pop");
    setTimeout(() => b.classList.remove("dzili-pop"), 500);
  }, true);

  function switchTab(tabId) {
    const target = TABS.find((t) => t.id === tabId) || TABS[0];
    TABS.forEach((t) => {
      const isTarget = t.id === target.id;
      const panel = panels[t.id];
      panel.hidden = !isTarget;
      panel.style.setProperty("display", isTarget ? "grid" : "none", "important");
      if (isTarget && !mounted[t.id]) {
        try {
          mounted[t.id] = target.mount(panel);
        } catch (err) {
          panel.textContent = "";
          const errBox = make("div", "dzili-card");
          errBox.append(
            make("strong", "", `Error memuat ${t.label}:`),
            make("pre", "", String(err && (err.stack || err.message) || err))
          );
          panel.appendChild(errBox);
        }
      } else if (isTarget && mounted[t.id] && typeof mounted[t.id].refresh === "function") {
        mounted[t.id].refresh();
      }
    });
    navBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === target.id));
    rootEl.dataset.tab = target.id;
    document.body.dataset.dzTab = target.id;
    banner.classList.remove("is-open");
    placeNavPill(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const settingsModal = createSettingsModal((updated) => {
    studentName = updated.studentName;
    greetTitle.textContent = `${sapaanWaktu()}, ${studentName}!`;
    if (updated.bannerMessage) banner.textContent = updated.bannerMessage;
    Object.values(mounted).forEach((m) => {
      if (m && typeof m.refresh === "function") m.refresh();
    });
  });

  settingsBtn.addEventListener("click", () => settingsModal.open());

  rootEl.append(topBar, banner, stage, nav);
  banner.addEventListener("click", () => banner.classList.toggle("is-open"));
  import("./dzili-owner.js?v=64").then((m) => m.attachOwnerEdit(banner)).catch(() => {});
  import("./dzili-maskot.js?v=66").then((m) => m.mountMaskot(rootEl)).catch(() => {});
  switchTab("jadwal");

  return {
    switchTab,
    openCalculator: () => calcModal.open(),
    openSettings: () => settingsModal.open()
  };
}
