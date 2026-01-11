import React, { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Nutrition from "./pages/Nutrition";
import Routine from "./pages/Routine";
import Workout from "./pages/Workout";
import Activity from "./pages/Activity";
import CalendarPage from "./pages/Calendar";
import Coin from "./pages/Coin";
import Squad from "./pages/Squad";
import Ai from "./pages/Ai";
import Settings from "./pages/Settings";

/**
 * Root app.
 * - Controlled tab state stored in localStorage
 * - Accessible tab switching
 * - Simple "pages" rendered conditionally
 */

const TABS = [
  "home",
  "nutrition",
  "routine",
  "workout",
  "activity",
  "calendar",
  "coin",
  "squad",
  "ai",
  "settings"
];

function App() {
  const [tab, setTab] = useState(() => {
    try {
      return localStorage.getItem("dopaplus:tab") || "home";
    } catch {
      return "home";
    }
  });

  // persist
  useEffect(() => {
    try {
      localStorage.setItem("dopaplus:tab", tab);
    } catch {}
  }, [tab]);

  // keyboard left/right to change tabs (optional)
  useEffect(() => {
    function onKey(e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const idx = TABS.indexOf(tab);
        if (idx === -1) return;
        const next = e.key === "ArrowLeft" ? (idx - 1 + TABS.length) % TABS.length : (idx + 1) % TABS.length;
        setTab(TABS[next]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab]);

  return (
    <div className="app" data-theme="dark">
      <aside className="sidebar" aria-label="Ana menü">
        <div className="brand">DopaPlus</div>
        <nav className="menu" role="tablist" aria-orientation="vertical">
          <Sidebar current={tab} onChange={setTab} />
        </nav>
      </aside>

      <main className="main">
        <header className="header">
          <div>
            <h1 style={{ margin: 0, fontSize: 20 }}>{tab === "home" ? "Ana Sayfa" : tab[0].toUpperCase() + tab.slice(1)}</h1>
            <p style={{ color: "var(--muted)", margin: "6px 0 0" }}>{getQuoteForTab(tab)}</p>
          </div>
          <div style={{ color: "var(--muted)" }}>DopaPlus</div>
        </header>

        <section className="card" style={{ minHeight: 320 }}>
          {tab === "home" && <Home />}
          {tab === "nutrition" && <Nutrition />}
          {tab === "routine" && <Routine />}
          {tab === "workout" && <Workout />}
          {tab === "activity" && <Activity />}
          {tab === "calendar" && <CalendarPage />}
          {tab === "coin" && <Coin />}
          {tab === "squad" && <Squad />}
          {tab === "ai" && <Ai />}
          {tab === "settings" && <Settings onThemeChange={(theme) => document.documentElement.setAttribute("data-theme", theme)} />}
        </section>
      </main>
    </div>
  );
}

function getQuoteForTab(tab) {
  const map = {
    home: "Büyük işler, küçük adımlarla başlar.",
    nutrition: "Yediğin her şey ya hastalıkla savaşır ya da onu besler.",
    routine: "Motivasyon başlatır, alışkanlık devam ettirir.",
    workout: "Acı geçicidir, vazgeçmenin pişmanlığı sonsuzdur.",
    activity: "Hareket et, hayatın ritmini yakala.",
    calendar: "Zamanı yöneten, hayatı yönetir.",
    coin: "Disiplin en büyük yatırımdır.",
    squad: "Yalnız hızlı gidersin, birlikte uzağa gidersin.",
    ai: "Bilgi güçtür, doğru kullan.",
    settings: "Kendi hayatının mimarı sensin."
  };
  return map[tab] || "";
}

export default App;