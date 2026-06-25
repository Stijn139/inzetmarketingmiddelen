import { useState, useEffect, useCallback } from 'react'
import { db } from './db.js'
import { Card } from './components/UI.jsx'
import { Toast } from './components/UI.jsx'
import PlannersPage from './pages/PlannersPage.jsx'
import MiddelenPage from './pages/MiddelenPage.jsx'
import LeveranciersPage from './pages/LeveranciersPage.jsx'

export default function App() {
  const [page, setPage] = useState("planners")
  const [role, setRole] = useState("inkoop")
  const [toast, setToast] = useState(null)
  const [dbOk, setDbOk] = useState(null)
  const show = useCallback((m, t = "success") => setToast({ msg: m, type: t }), [])

  useEffect(() => {
    (async () => { try { await db.get("leverancier", { limit: 1 }); setDbOk(true) } catch { setDbOk(false) } })()
  }, [])

  const nav = [
    { id: "planners", label: "Planners" },
    { id: "middelen", label: "Middelen" },
    { id: "leveranciers", label: "Leveranciers" }
  ]

  return <div style={{ display: "flex", minHeight: "100vh" }}>
    {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

    {/* Sidebar */}
    <aside style={{ width: 240, background: "#fff", borderRight: "1px solid #e5e5e5", display: "flex", flexDirection: "column", flexShrink: 0, position: "sticky", top: 0, height: "100vh" }}>
      <div style={{ padding: "14px 18px", borderBottom: "1px solid #e5e5e5" }}>
        <img src="https://s3-eu-west-1.amazonaws.com/tpd/logos/5cd29708478699000150bf99/0x0.png" alt="Technische Unie" style={{ width: "100%", maxWidth: 200, objectFit: "contain", display: "block" }} onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex" }} />
        <div style={{ display: "none", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14, color: "#007c31" }}>
          <span style={{ width: 22, height: 22, borderRadius: 4, background: "#007c31", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800 }}>TU</span>Technische Unie
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#525252", marginTop: 6 }}>Inzet Marketingmiddelen</div>
      </div>

      <nav style={{ padding: "12px 10px", flex: 1 }}>
        {nav.map(n => <button key={n.id} onClick={() => setPage(n.id)} style={{
          display: "flex", alignItems: "center", width: "100%", padding: "8px 10px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 13,
          fontWeight: page === n.id ? 600 : 400,
          background: page === n.id ? "#e9f5ee" : "transparent",
          color: page === n.id ? "#005a23" : "#525252",
          marginBottom: 2, transition: "all .1s", textAlign: "left"
        }}>{n.label}</button>)}
      </nav>

      <div style={{ padding: "12px 18px", borderTop: "1px solid #e5e5e5" }}>
        <div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 8 }}>Actieve rol</div>
        <div style={{ display: "flex", background: "#f5f5f5", borderRadius: 6, padding: 2, gap: 2 }}>
          {[{ id: "inkoop", l: "Inkoop" }, { id: "marketing", l: "Marketing" }].map(r =>
            <button key={r.id} onClick={() => setRole(r.id)} style={{
              flex: 1, padding: "5px 0", borderRadius: 4, border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600, transition: "all .12s",
              background: role === r.id ? "#007c31" : "transparent",
              color: role === r.id ? "#fff" : "#a3a3a3"
            }}>{r.l}</button>
          )}
        </div>
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: 6, background: dbOk === null ? "#f59e0b" : dbOk ? "#007c31" : "#ef4444" }} />
          <span style={{ fontSize: 11, color: "#a3a3a3" }}>{dbOk === null ? "Verbinden..." : dbOk ? "Database online" : "Database offline"}</span>
        </div>
      </div>
    </aside>

    {/* Main content */}
    <div style={{ flex: 1, background: "#fafafa" }}>
      <div style={{ padding: "12px 28px", borderBottom: "1px solid #e5e5e5", background: "#fff", fontSize: 13, color: "#a3a3a3", display: "flex", alignItems: "center", gap: 6 }}>
        <span>Home</span><span style={{ color: "#d4d4d4" }}>›</span>
        <span style={{ color: "#171717", fontWeight: 500 }}>{nav.find(n => n.id === page)?.label}</span>
      </div>
      <main style={{ padding: "24px 28px 60px" }}>
        {dbOk === false && <Card style={{ padding: 16, marginBottom: 16, borderColor: "#ef4444" }}>
          <strong style={{ color: "#ef4444" }}>Database niet gevonden</strong>
          <span style={{ fontSize: 13, color: "#525252", marginLeft: 8 }}>Controleer Supabase verbinding.</span>
        </Card>}
        {page === "planners" && <PlannersPage toast={show} role={role} />}
        {page === "middelen" && <MiddelenPage toast={show} role={role} />}
        {page === "leveranciers" && <LeveranciersPage toast={show} />}
      </main>
    </div>
  </div>
}
