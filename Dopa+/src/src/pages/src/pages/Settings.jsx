import React, { useState, useEffect } from "react";

export default function Settings({ onThemeChange }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("dopaplus:theme") || "dark");

  useEffect(() => {
    localStorage.setItem("dopaplus:theme", theme);
    if (onThemeChange) onThemeChange(theme === "light" ? "light" : "dark");
    document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "dark");
  }, [theme]);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Ayarlar</h2>
      <div style={{ marginTop: 12 }}>
        <div className="card">
          <label style={{ display: "block", marginBottom: 8 }}>Uygulama Teması</label>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="action-btn" onClick={() => setTheme("dark")}>Koyu</button>
            <button className="action-btn" onClick={() => setTheme("light")}>Açık</button>
          </div>
        </div>
      </div>
    </div>
  );
}