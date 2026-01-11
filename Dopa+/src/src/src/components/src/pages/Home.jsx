import React from "react";

export default function Home() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div>
        <div style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Hoş geldin, Dopa Üyesi! 👋</h2>
          <p style={{ color: "var(--muted)", marginTop: 6 }}>Bugün harika bir gün olacak. Hedeflerine odaklan.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          <div style={{ background: "rgba(255,255,255,0.02)", padding: 12, borderRadius: 10 }}>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Adım</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>0 / 10000</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.02)", padding: 12, borderRadius: 10 }}>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Seri</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>0 Gün</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.02)", padding: 12, borderRadius: 10 }}>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Kalori</div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>0 kcal</div>
          </div>
        </div>
      </div>

      <div>
        <div style={{ background: "linear-gradient(180deg, rgba(0,255,136,0.06), rgba(0,184,255,0.02))", padding: 12, borderRadius: 10 }}>
          <h3 style={{ margin: 0 }}>Su Takibi</h3>
          <p style={{ marginTop: 6, color: "var(--muted)" }}>Hedef: 2500 ml</p>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button className="action-btn" onClick={() => alert("Bu demo butonudur")}>-200</button>
            <input aria-label="su miktarı" defaultValue="0" className="card" style={{ padding: 8, borderRadius: 8, width: 80 }} />
            <button className="action-btn" onClick={() => alert("Bu demo butonudur")}>+200</button>
          </div>
        </div>
      </div>
    </div>
  );
}