import React from "react";

export default function Activity() {
  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Aktivite</h2>
      <p style={{ color: "var(--muted)" }}>Adım, kalori ve kilometre girişleri için arayüz.</p>
      <div style={{ marginTop: 12 }} className="card">
        <label>Adım sayısı</label>
        <input type="number" placeholder="Örn: 8500" style={{ marginTop: 8 }} />
        <div style={{ marginTop: 12 }}>
          <button className="action-btn">Kaydet</button>
        </div>
      </div>
    </div>
  );
}