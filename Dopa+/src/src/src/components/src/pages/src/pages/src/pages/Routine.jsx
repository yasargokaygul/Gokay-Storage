import React from "react";

export default function Routine() {
  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Günlük Rutin</h2>
      <p style={{ color: "var(--muted)" }}>Rutinlerinizi burada yönetin. Bu demo dosyası kontrollü React yapısına kolayca bağlanabilir.</p>
      <div style={{ marginTop: 12 }}>
        <div className="card">Rutin listesi (demo)</div>
      </div>
    </div>
  );
}