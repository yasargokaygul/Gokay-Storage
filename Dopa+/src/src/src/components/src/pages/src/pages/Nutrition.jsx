import React from "react";

export default function Nutrition() {
  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Beslenme</h2>
      <p style={{ color: "var(--muted)" }}>Beslenme günlüğü alanı (demo). Burada öğün ekleme, düzenleme, makro hesaplama geliştirebilirsiniz.</p>
      <div style={{ marginTop: 12 }}>
        <div className="card">
          <label style={{ display: "block", marginBottom: 8 }}>Sabah Öğünü</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input placeholder="Yiyecek..." />
            <input placeholder="Miktar" type="number" />
            <select>
              <option>gr</option>
              <option>adet</option>
            </select>
            <button className="action-btn">Ekle</button>
          </div>
        </div>
      </div>
    </div>
  );
}