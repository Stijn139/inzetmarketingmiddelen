import { useState } from 'react'
import Badge from './Badge.jsx'
import Btn from './Btn.jsx'
import { Empty } from './UI.jsx'
import { fmtN, fmtD, fmtTs, dlColor, isOverdue, STATUS_COLORS, MIDDEL_STATUSES } from '../helpers.js'
import { db } from '../db.js'

// ─── Expandable detail panel per item ───────────────────────
function ItemPanel({ row, locked, canEditStatus, onUpdate, onRemove, toast, tablesOk }) {
  const [tab, setTab] = useState("details")
  const [notes, setNotes] = useState([])
  const [history, setHistory] = useState([])
  const [noteText, setNoteText] = useState("")
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  if (!loaded) { loadNotes(); loadHistory(); setLoaded(true) }

  async function loadNotes() {
    try { setNotes(await db.get("planner_middel_notities", { eq: { planner_middel_id: row.id }, order: "created_at.desc" })) } catch { setNotes([]) }
  }
  async function loadHistory() {
    try { setHistory(await db.get("planner_middel_historie", { eq: { planner_middel_id: row.id }, order: "created_at.desc" })) } catch { setHistory([]) }
  }
  async function addNote() {
    if (!noteText.trim()) return; setSaving(true)
    try { await db.post("planner_middel_notities", { planner_middel_id: row.id, tekst: noteText.trim(), auteur: "Inkoop" }); setNoteText(""); await loadNotes(); toast("Opmerking opgeslagen") }
    catch { toast("Tabel 'planner_middel_notities' bestaat nog niet", "error") } setSaving(false)
  }

  const tabs = [["details", "Details"], ["notes", `Opmerkingen${notes.length ? ` (${notes.length})` : ""}`], ["history", `Historie${history.length ? ` (${history.length})` : ""}`]]

  return <div style={{ background: "#fafafa", borderTop: "1px solid #e5e5e5" }}>
    {/* Tab bar */}
    <div style={{ display: "flex", background: "#fff", borderBottom: "1px solid #e5e5e5", padding: "0 20px" }}>
      {tabs.map(([id, label]) => <button key={id} onClick={e => { e.stopPropagation(); setTab(id) }} style={{ padding: "10px 14px", border: "none", background: "transparent", cursor: "pointer", fontSize: 13, fontWeight: tab === id ? 700 : 400, color: tab === id ? "#007c31" : "#a3a3a3", borderBottom: `2px solid ${tab === id ? "#007c31" : "transparent"}`, marginBottom: -1 }}>{label}</button>)}
      <div style={{ flex: 1 }} />
      {!locked && <div style={{ display: "flex", alignItems: "center" }} onClick={e => e.stopPropagation()}>
        <Btn small ghost onClick={() => onRemove(row)} style={{ color: "#ef4444", fontSize: 11, padding: "4px 8px" }}>verwijderen</Btn>
      </div>}
    </div>

    {/* Details — without Periode/Deadline/Tarief (those are in the table) */}
    {tab === "details" && <div style={{ padding: "18px 20px" }} onClick={e => e.stopPropagation()}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(155px,1fr))", gap: 14 }}>
        {canEditStatus && !locked && <div>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", marginBottom: 5 }}>Status wijzigen</div>
          <select value={row.status} onChange={e => { e.stopPropagation(); onUpdate(row, { status: e.target.value }) }}
            style={{ padding: "5px 30px 5px 10px", fontSize: 13, fontWeight: 600, borderRadius: 6, color: (STATUS_COLORS[row.status] || {}).fg || "#525252", borderColor: (STATUS_COLORS[row.status] || {}).fg || "#e5e5e5", background: (STATUS_COLORS[row.status] || {}).bg || "#f5f5f5", width: "auto", minWidth: 130, border: "1px solid", appearance: "none", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23a3a3a3' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center", paddingRight: 30 }}>
            {MIDDEL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>}
        {[["Formaat", row.gekozen_formaat || "—"], ["Rubriek", row.marketingmiddel?.rubriek || "—"], ["Segment", row.marketingmiddel?.segment || "—"], ["Thema/campagne", row.thema_campagne || "—"]].map(([lbl, val]) => (
          <div key={lbl}><div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", marginBottom: 5 }}>{lbl}</div><div style={{ fontSize: 13 }}>{val}</div></div>
        ))}
      </div>
    </div>}

    {/* Opmerkingen */}
    {tab === "notes" && <div style={{ padding: "16px 20px" }} onClick={e => e.stopPropagation()}>
      {!locked && <div style={{ marginBottom: 16 }}>
        <textarea placeholder="Voeg een opmerking toe... (Ctrl+Enter om op te slaan)" value={noteText} onChange={e => setNoteText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) addNote() }} style={{ width: "100%", padding: "9px 12px", border: "1px solid #e5e5e5", borderRadius: 5, fontSize: 14, minHeight: 72, resize: "vertical", fontFamily: "Arial,sans-serif" }} />
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
          <Btn small primary disabled={!noteText.trim() || saving} onClick={addNote}>{saving ? "Opslaan..." : "Opmerking plaatsen"}</Btn>
        </div>
      </div>}
      {notes.length === 0 ? <div style={{ textAlign: "center", padding: "20px 0", color: "#a3a3a3", fontSize: 13 }}>Nog geen opmerkingen</div>
        : <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {notes.map(n => <div key={n.id} style={{ background: "#fff", borderRadius: 8, border: "1px solid #e5e5e5", padding: "12px 14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#005a23" }}>{n.auteur || "Gebruiker"}</span>
              <span style={{ fontSize: 11, color: "#a3a3a3" }}>{fmtTs(n.created_at)}</span>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{n.tekst}</p>
          </div>)}
        </div>}
    </div>}

    {/* Historie */}
    {tab === "history" && <div style={{ padding: "16px 20px" }} onClick={e => e.stopPropagation()}>
      {history.length === 0 ? <div style={{ textAlign: "center", padding: "20px 0", color: "#a3a3a3", fontSize: 13 }}>
        Nog geen wijzigingen vastgelegd
        {tablesOk === false && <div style={{ marginTop: 6, fontSize: 11 }}>Voeg tabel <code style={{ background: "#f5f5f5", padding: "1px 5px", borderRadius: 3 }}>planner_middel_historie</code> toe</div>}
      </div> : <div style={{ position: "relative", paddingLeft: 2 }}>
        <div style={{ position: "absolute", left: 14, top: 4, bottom: 4, width: 2, background: "#e5e5e5" }} />
        {history.map(h => <div key={h.id} style={{ display: "flex", gap: 12, marginBottom: 12, position: "relative" }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: "#fff", border: "2px solid #e5e5e5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 1 }}>
            <span style={{ fontSize: 11 }}>{h.actie === "status_gewijzigd" ? "🔄" : "✎"}</span>
          </div>
          <div style={{ flex: 1, background: "#fff", borderRadius: 8, border: "1px solid #e5e5e5", padding: "10px 14px", marginTop: -1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{h.beschrijving}</span>
              <span style={{ fontSize: 11, color: "#a3a3a3" }}>{fmtTs(h.created_at)}</span>
            </div>
            {h.auteur && <span style={{ fontSize: 11, color: "#a3a3a3" }}>{h.auteur}</span>}
          </div>
        </div>)}
      </div>}
    </div>}
  </div>
}

// ─── Main component: grouped + collapsible ──────────────────
export default function GroupedMiddelen({ items, locked, plannerStatus, onUpdate, onRemove, toast, tablesOk, isMkt }) {
  const [collapsed, setCollapsed] = useState({})
  const [expandedRow, setExpandedRow] = useState(null)
  const toggleGroup = k => setCollapsed(p => ({ ...p, [k]: !p[k] }))

  // Group items by middel+formaat
  const grouped = {}
  items.forEach(item => {
    const mid = item.marketingmiddel || {}
    const key = (mid.pakketnaam || "Overig") + (item.gekozen_formaat ? `|${item.gekozen_formaat}` : "")
    if (!grouped[key]) grouped[key] = { key, naam: mid.pakketnaam || "Overig", formaat: item.gekozen_formaat, rubriek: mid.rubriek, segment: mid.segment, type: mid.type_campagne, items: [] }
    grouped[key].items.push(item)
  })

  if (items.length === 0) return <Empty icon="📋" text="Voeg middelen toe via de knop rechtsboven" />

  const fmtPeriod = (s, e) => {
    if (!s || !e) return null
    const ms = ["jan","feb","mrt","apr","mei","jun","jul","aug","sep","okt","nov","dec"]
    const ps = s.split("-"), pe = e.split("-")
    return ps[0] === pe[0] ? `${ms[parseInt(ps[1],10)-1]} – ${ms[parseInt(pe[1],10)-1]} ${ps[0]}` : `${ms[parseInt(ps[1],10)-1]} ${ps[0]} – ${ms[parseInt(pe[1],10)-1]} ${pe[0]}`
  }

  return <div>
    {Object.values(grouped).map((group, gi) => {
      const groupTotal = group.items.reduce((s, m) => s + Number(m.gekozen_tarief || m.marketingmiddel?.tarief || 0), 0)
      const isCollapsed = collapsed[group.key]
      return <div key={gi} style={{ borderBottom: gi < Object.keys(grouped).length - 1 ? "2px solid #e5e5e5" : "none" }}>
        {/* Clickable group header */}
        <div onClick={() => toggleGroup(group.key)} style={{ padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f5f5f5", cursor: "pointer", userSelect: "none", borderBottom: isCollapsed ? "none" : "1px solid #e5e5e5" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ color: "#a3a3a3", fontSize: 16, transform: isCollapsed ? "rotate(0deg)" : "rotate(90deg)", transition: "transform .15s", display: "inline-block" }}>›</span>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{group.naam}</span>
            {group.formaat && <span style={{ fontSize: 12, padding: "2px 8px", borderRadius: 4, background: "#eff6ff", color: "#3b82f6", fontWeight: 600 }}>{group.formaat}</span>}
            {group.rubriek && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 99, background: "#eff6ff", color: "#3b82f6", fontWeight: 500 }}>{group.rubriek}</span>}
            <span style={{ fontSize: 12, color: "#a3a3a3" }}>{group.items.length} {group.items.length === 1 ? "periode" : "periodes"}</span>
          </div>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 14, fontWeight: 700, color: "#007c31" }}>€{fmtN(groupTotal)}</span>
        </div>

        {/* Collapsible table */}
        {!isCollapsed && <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 140px 110px 100px 36px", padding: "8px 20px", fontSize: 11, fontWeight: 600, color: "#a3a3a3", textTransform: "uppercase", letterSpacing: ".05em", borderBottom: "1px solid #e5e5e5", background: "#fff" }}>
            <span>Periode</span><span>Publicatie</span><span>Deadline</span><span>Status</span><span style={{ textAlign: "right" }}>Tarief</span><span></span>
          </div>
          {group.items.map((item, i) => {
            const dl = dlColor(item.deadline)
            const period = item.gekozen_periode || fmtPeriod(item.startdatum, item.einddatum)
            const isExpanded = expandedRow === item.id
            return <div key={item.id}>
              <div onClick={() => setExpandedRow(isExpanded ? null : item.id)}
                style={{ display: "grid", gridTemplateColumns: "1fr 120px 140px 110px 100px 36px", padding: "12px 20px", alignItems: "center", cursor: "pointer", borderBottom: (!isExpanded && i < group.items.length - 1) ? "1px solid #e5e5e5" : "none", background: isExpanded ? "rgba(0,124,49,.04)" : "transparent", transition: "background .1s" }}
                onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = "rgba(0,124,49,.04)" }}
                onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = "transparent" }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{period || "—"}</span>
                <span style={{ fontSize: 13, color: "#525252" }}>{item.startdatum ? fmtD(item.startdatum) : "—"}</span>
                <div>{dl ? <span style={{ fontSize: 12, fontWeight: 600, color: dl.fg, background: dl.bg, padding: "2px 10px", borderRadius: 4, display: "inline-block" }}>{dl.label}</span> : <span style={{ fontSize: 13, color: "#a3a3a3" }}>—</span>}</div>
                <div><Badge status={item.status} /></div>
                <span style={{ fontSize: 13, textAlign: "right", color: "#525252", fontFamily: "'JetBrains Mono',monospace" }}>€{fmtN(item.gekozen_tarief || item.marketingmiddel?.tarief || 0)}</span>
                <span style={{ color: "#a3a3a3", fontSize: 16, textAlign: "center", transform: isExpanded ? "rotate(90deg)" : "rotate(0)", transition: "transform .15s" }}>›</span>
              </div>
              {isExpanded && <div style={{ borderBottom: i < group.items.length - 1 ? "1px solid #e5e5e5" : "none" }}>
                <ItemPanel row={item} locked={locked || isMkt} canEditStatus={plannerStatus === "Actief"} onUpdate={onUpdate} onRemove={onRemove} toast={toast} tablesOk={tablesOk} />
              </div>}
            </div>
          })}
        </>}
      </div>
    })}
  </div>
}
