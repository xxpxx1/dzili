import { mountDziliWorkspace } from "./dzili-app.js?v=58";

    const FORMULAS = [
      { title: "Identitas Euler", expr: "e^(iπ) + 1 = 0", cat: "Analisis", meaning: "Lima konstanta fundamental dalam satu persamaan", note: "“Menghubungkan e, i, π, 1, dan 0 secara harmonis.”" },
      { title: "Teorema Pythagoras", expr: "a² + b² = c²", cat: "Geometri", meaning: "Relasi sisi segitiga siku-siku pada bidang Euclid", note: "“Dasar perhitungan jarak dan vektor di ruang berdimensi n.”" },
      { title: "Deret Geometri Tak Hingga", expr: "S∞ = a / (1 − r)", cat: "Kalkulus", meaning: "Konvergen saat nilai mutlak rasio |r| < 1", note: "“Penjumlahan tak hingga yang menghasilkan nilai berhingga.”" },
      { title: "Teorema Dasar Kalkulus", expr: "∫ₐᵇ f(x) dx = F(b) − F(a)", cat: "Kalkulus", meaning: "Menghubungkan turunan dan integral tentu", note: "“Luas di bawah kurva cukup dihitung dari antiturunannya.”" },
      { title: "Identitas Trigonometri", expr: "sin²θ + cos²θ = 1", cat: "Trigonometri", meaning: "Proyeksi koordinat titik pada lingkaran satuan", note: "“Berlaku untuk setiap sudut θ di bilangan real.”" },
      { title: "Rumus Kombinasi", expr: "C(n, k) = n! / (k!(n − k)!)", cat: "Diskrit", meaning: "Banyak cara memilih k objek tanpa urutan", note: "“Fondasi peluang dan koefisien ekspansi binomial.”" }
    ];

    let idx = 0;
    let workspaceApi = null;

    function renderFormula() {
      const item = FORMULAS[idx];
      document.getElementById("lpFormulaIndex").textContent = `${idx + 1} / ${FORMULAS.length}`;
      document.getElementById("lpFormulaTitle").textContent = item.title;
      document.getElementById("lpFormulaExpr").textContent = item.expr;
      document.getElementById("lpFormulaCat").textContent = item.cat;
      document.getElementById("lpFormulaMeaning").textContent = item.meaning;
      document.getElementById("lpFormulaNote").textContent = item.note;
    }

    function ensureWorkspaceMounted() {
      if (!workspaceApi) {
        workspaceApi = mountDziliWorkspace(document.getElementById("dzili-root"), {
          onBackLanding: () => {
            document.getElementById("dzili-root").style.display = "none";
            document.getElementById("dziliLandingView").style.display = "block";
            window.scrollTo({ top: 0, behavior: "instant" });
          }
        });
      }
      return workspaceApi;
    }

    function enterApp(tabId) {
      document.getElementById("dziliLandingView").style.display = "none";
      document.getElementById("dzili-root").style.display = "grid";
      const api = ensureWorkspaceMounted();
      if (api && tabId && typeof api.switchTab === "function") {
        api.switchTab(tabId);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    document.getElementById("lpOpenAppTop").addEventListener("click", () => enterApp());
    document.getElementById("lpStartBtn").addEventListener("click", () => enterApp());
    document.getElementById("lpShuffleBtn").addEventListener("click", () => {
      idx = (idx + 1) % FORMULAS.length;
      renderFormula();
    });
    document.getElementById("lpCopyBtn").addEventListener("click", () => {
      const item = FORMULAS[idx];
      const text = `${item.title}: ${item.expr}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      const statusEl = document.getElementById("lpCopyStatus");
      statusEl.textContent = "Rumus disalin ke papan klip";
      setTimeout(() => { statusEl.textContent = "Ringkasan cepat untuk pemanasan"; }, 1600);
    });

    document.querySelectorAll("[data-lp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => enterApp(btn.getAttribute("data-lp-tab")));
    });

    renderFormula();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js?v=57").catch(() => {});
    }
