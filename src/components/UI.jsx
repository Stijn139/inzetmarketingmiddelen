import { useState, useEffect } from 'react'
import Btn from './Btn.jsx'

export function Card({ children, style }) {
  return <div style={{ background: "#fff", borderRadius: 8, border: "1px solid #e5e5e5", boxShadow: "0 1px 2px rgba(0,0,0,.05)", overflow: "hidden", animation: "fadeIn .25s ease both", ...style }}>{children}</div>
}

export function Modal({ title, onClose, children, wide }) {
  return <div style={{ position: "fixed", inset: 0, background: "rgba(0,20,10,.35)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }} onClick={onClose}>
    <div style={{ background: "#fff", borderRadius: 18, width: wide ? 740 : 540, maxWidth: "96vw", maxHeight: "92vh", overflow: "auto", boxShadow: "0 10px 40px rgba(0,0,0,.12)" }} onClick={e => e.stopPropagation()}>
      <div style={{ padding: "20px 24px", borderBottom: "1px solid #e5e5e5", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
        <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h3><Btn small onClick={onClose}>✕</Btn>
      </div>
      <div style={{ padding: 24 }}>{children}</div>
    </div>
  </div>
}

export function Field({ label, required, children }) {
  return <div style={{ marginBottom: 16 }}>
    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#a3a3a3", marginBottom: 5, textTransform: "uppercase", letterSpacing: ".06em" }}>
      {label}{required && <span style={{ color: "#ef4444", marginLeft: 2 }}>*</span>}
    </label>
    {children}
  </div>
}

export function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3200); return () => clearTimeout(t) }, [onClose])
  return <div style={{ position: "fixed", top: 16, right: 16, zIndex: 2000, padding: "12px 20px", borderRadius: 12, background: type === "error" ? "#ef4444" : "#005a23", color: "#fff", fontWeight: 600, fontSize: 13, boxShadow: "0 10px 40px rgba(0,0,0,.12)", maxWidth: 400, display: "flex", alignItems: "center", gap: 8 }}>
    <span style={{ fontSize: 16 }}>{type === "error" ? "✕" : "✓"}</span>{msg}
  </div>
}

export function StatCard({ label, value, delay = 0 }) {
  return <div style={{ background: "#fff", borderRadius: 6, border: "1px solid #e5e5e5", padding: "16px 20px", animation: `fadeIn .25s ease ${delay}ms both` }}>
    <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", marginBottom: 6 }}>{label}</div>
    <div style={{ fontSize: 28, fontWeight: 700, color: "#171717", fontFamily: "'JetBrains Mono',monospace", lineHeight: 1 }}>{value}</div>
  </div>
}

export function Stat({ label, value }) {
  return <div style={{ background: "#fff", borderRadius: 6, border: "1px solid #e5e5e5", padding: "14px 18px" }}>
    <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", marginBottom: 5 }}>{label}</div>
    <div style={{ fontSize: 22, fontWeight: 700, color: "#171717", fontFamily: "'JetBrains Mono',monospace", lineHeight: 1 }}>{value}</div>
  </div>
}

export function Empty({ icon, text }) {
  return <div style={{ padding: "48px 24px", textAlign: "center", color: "#a3a3a3" }}>
    <div style={{ fontSize: 36, marginBottom: 12, opacity: .6 }}>{icon}</div>
    <p style={{ fontSize: 14, lineHeight: 1.5 }}>{text}</p>
  </div>
}

export function Filters({ defs, vals, onChange }) {
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
    {defs.map(f => <select key={f.key} value={vals[f.key] || ""} onChange={e => onChange(f.key, e.target.value)} style={{ width: "auto", minWidth: 150, padding: "7px 36px 7px 12px", fontSize: 14, borderColor: vals[f.key] ? "#007c31" : undefined, background: vals[f.key] ? "#e9f5ee" : undefined, border: "1px solid #e5e5e5", borderRadius: 5, appearance: "none", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23a3a3a3' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center", paddingRight: 30 }}>
      <option value="">{f.placeholder}</option>{f.opts.map(o => <option key={o} value={o}>{o}</option>)}
    </select>)}
    {Object.values(vals).some(v => v) && <Btn small onClick={() => defs.forEach(f => onChange(f.key, ""))}>Wis filters</Btn>}
  </div>
}

export function Th({ children }) {
  return <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", borderBottom: "1.5px solid #e5e5e5", background: "#f5f5f5" }}>{children}</th>
}

export function Td({ children, bold, mono, style: sx }) {
  return <td style={{ padding: "12px 16px", fontSize: 14, fontWeight: bold ? 600 : 400, color: bold ? "#171717" : "#525252", fontFamily: mono ? "'JetBrains Mono',monospace" : undefined, ...sx }}>{children}</td>
}
