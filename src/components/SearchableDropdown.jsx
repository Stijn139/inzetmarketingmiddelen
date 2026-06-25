import { useState, useEffect, useRef } from 'react'
import Btn from './Btn.jsx'

export default function SearchableDropdown({ value, options, onChange, placeholder, allowNew, disabled }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [adding, setAdding] = useState(false)
  const [newVal, setNewVal] = useState("")
  const ref = useRef(null)

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setAdding(false) } }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const filtered = options.filter(o => o.toLowerCase().includes(q.toLowerCase()))

  function select(v) { onChange(v); setOpen(false); setQ(""); setAdding(false) }
  function addNew() { if (!newVal.trim()) return; select(newVal.trim()); setNewVal(""); setAdding(false) }

  return <div ref={ref} style={{ position: "relative" }}>
    <div onClick={() => { if (!disabled) setOpen(o => !o) }}
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 12px", border: "1px solid #e5e5e5", borderRadius: 5, background: disabled ? "#f5f5f5" : "#fff", cursor: disabled ? "default" : "pointer", fontSize: 14, color: value ? "#171717" : "#a3a3a3", minHeight: 38, borderColor: open ? "#007c31" : "#e5e5e5", boxShadow: open ? "0 0 0 2px rgba(0,124,49,.05)" : "none" }}>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{value || placeholder || "Selecteer..."}</span>
      <span style={{ color: "#a3a3a3", fontSize: 10, marginLeft: 8, flexShrink: 0 }}>▼</span>
    </div>
    {open && <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50, marginTop: 4, background: "#fff", border: "1.5px solid #e5e5e5", borderRadius: 6, boxShadow: "0 10px 40px rgba(0,0,0,.12)", maxHeight: 260, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "6px 8px", borderBottom: "1px solid #e5e5e5" }}>
        <input placeholder="Zoeken..." value={q} onChange={e => setQ(e.target.value)} onClick={e => e.stopPropagation()} autoFocus style={{ border: "1px solid #e5e5e5", padding: "6px 10px", fontSize: 13, borderRadius: 4, width: "100%" }} />
      </div>
      <div style={{ overflow: "auto", flex: 1, maxHeight: 180 }}>
        {filtered.map(o => <div key={o} onClick={() => select(o)} style={{ padding: "8px 12px", fontSize: 13, cursor: "pointer", background: o === value ? "#e9f5ee" : "transparent", fontWeight: o === value ? 600 : 400, borderBottom: "1px solid #e5e5e5" }}
          onMouseEnter={e => { if (o !== value) e.currentTarget.style.background = "rgba(0,124,49,.05)" }}
          onMouseLeave={e => { if (o !== value) e.currentTarget.style.background = "transparent" }}>{o}</div>)}
        {filtered.length === 0 && <div style={{ padding: "10px 12px", fontSize: 12, color: "#a3a3a3" }}>Geen resultaten</div>}
      </div>
      {allowNew !== false && <div style={{ borderTop: "1px solid #e5e5e5", padding: "6px 8px" }}>
        {adding ? <div style={{ display: "flex", gap: 4 }}>
          <input placeholder="Nieuwe waarde..." value={newVal} onChange={e => setNewVal(e.target.value)} onKeyDown={e => e.key === "Enter" && addNew()} autoFocus style={{ flex: 1, padding: "6px 10px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 4 }} />
          <Btn small primary onClick={addNew}>✓</Btn><Btn small onClick={() => { setAdding(false); setNewVal("") }}>✕</Btn>
        </div> : <div onClick={() => setAdding(true)} style={{ padding: "6px 8px", fontSize: 13, color: "#007c31", fontWeight: 600, cursor: "pointer", borderRadius: 4 }}
          onMouseEnter={e => e.currentTarget.style.background = "#e9f5ee"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>+ Nieuw aanmaken</div>}
      </div>}
    </div>}
  </div>
}
