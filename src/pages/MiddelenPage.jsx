import { useState } from 'react'
import { MIGRATION } from '../data.js'
import { fmtD } from '../helpers.js'
import Btn from '../components/Btn.jsx'
import SearchableDropdown from '../components/SearchableDropdown.jsx'
import { Card, Modal, Field, Empty, Filters, StatCard, Th, Td } from '../components/UI.jsx'

const fmt = n => Number(n || 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function CapBar({ used, total }) {
  const pct = total > 0 ? (used / total) * 100 : 0
  const av = total - used
  const cl = av <= 0 ? "#ef4444" : av <= 3 ? "#f59e0b" : "#007c31"
  return <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <div style={{ flex: 1, height: 6, borderRadius: 99, background: "#e5e5e5", overflow: "hidden" }}>
      <div style={{ width: `${Math.min(pct, 100)}%`, height: "100%", borderRadius: 99, background: cl, transition: "width .4s" }} />
    </div>
    <span style={{ fontSize: 12, fontWeight: 600, color: cl, minWidth: 44, textAlign: "right", fontFamily: "'JetBrains Mono',monospace" }}>{av}/{total}</span>
  </div>
}

function MiddelForm({ item, onSave, onClose, allMM, allRub, allSeg, pakketten }) {
  const [d, setD] = useState(item || { marketingmiddel: "", pakketnaam: "", rubriek: "", segment: "", doorbelasting: false, min_level: 1 })
  const s = (k, v) => setD(p => ({ ...p, [k]: v }))
  const ok = d.marketingmiddel && d.pakketnaam
  const pkOpts = d.marketingmiddel ? pakketten(d.marketingmiddel) : []
  return <Modal title={item?._id != null ? "Middel bewerken" : "Nieuw marketingmiddel"} onClose={onClose}>
    <Field label="Marketingmiddel" required><SearchableDropdown value={d.marketingmiddel} options={allMM} onChange={v => { s("marketingmiddel", v); if (!pkOpts.includes(d.pakketnaam)) s("pakketnaam", "") }} placeholder="Selecteer of maak nieuw aan" /></Field>
    <Field label="Pakketnaam" required><SearchableDropdown value={d.pakketnaam} options={pkOpts} onChange={v => s("pakketnaam", v)} placeholder={d.marketingmiddel ? "Selecteer of maak nieuw aan" : "Kies eerst een marketingmiddel"} disabled={!d.marketingmiddel} /></Field>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
      <Field label="Rubriek"><SearchableDropdown value={d.rubriek} options={allRub} onChange={v => s("rubriek", v)} placeholder="Selecteer..." /></Field>
      <Field label="Segment"><SearchableDropdown value={d.segment} options={allSeg} onChange={v => s("segment", v)} placeholder="Selecteer..." /></Field>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
      <Field label="Minimum leverancierslevel">
        <div style={{ display: "flex", gap: 8 }}>
          {[1, 2].map(l => <button key={l} onClick={() => s("min_level", l)} style={{ padding: "7px 20px", borderRadius: 5, border: `1.5px solid ${(d.min_level || 1) === l ? "#007c31" : "#e5e5e5"}`, background: (d.min_level || 1) === l ? "#e9f5ee" : "#fff", color: (d.min_level || 1) === l ? "#005a23" : "#525252", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Level {l}</button>)}
        </div>
      </Field>
      <Field label="Doorbelasting Productnieuws">
        <div style={{ display: "flex", gap: 8 }}>
          {[{ v: true, l: "Ja" }, { v: false, l: "Nee" }].map(o => <button key={o.l} onClick={() => s("doorbelasting", o.v)} style={{ padding: "7px 20px", borderRadius: 5, border: `1.5px solid ${d.doorbelasting === o.v ? "#007c31" : "#e5e5e5"}`, background: d.doorbelasting === o.v ? "#e9f5ee" : "#fff", color: d.doorbelasting === o.v ? "#005a23" : "#525252", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{o.l}</button>)}
        </div>
      </Field>
    </div>
    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20, paddingTop: 16, borderTop: "1px solid #e5e5e5" }}>
      <Btn onClick={onClose}>Annuleren</Btn>
      <Btn primary disabled={!ok} onClick={() => onSave({ marketingmiddel: d.marketingmiddel, pakketnaam: d.pakketnaam, rubriek: d.rubriek, segment: d.segment, doorbelasting: d.doorbelasting, min_level: d.min_level || 1 }, item?._id)}>Opslaan</Btn>
    </div>
  </Modal>
}

export default function MiddelenPage({ toast, role }) {
  const [items, setItems] = useState(() => MIGRATION.middelen.map((m, i) => ({ ...m, _id: i })))
  const [detail, setDetail] = useState(null)
  const [modal, setModal] = useState(null)
  const [f, setF] = useState({})
  const isInkoop = role === "inkoop"

  const allMM = [...new Set([...MIGRATION.dropdowns.marketingmiddelen, ...items.map(i => i.marketingmiddel)])].sort()
  const allRub = [...new Set([...MIGRATION.dropdowns.rubrieken, ...items.map(i => i.rubriek).filter(Boolean)])].sort()
  const allSeg = [...new Set([...MIGRATION.dropdowns.segmenten, ...items.map(i => i.segment).filter(Boolean)])].sort()
  const allFmt = [...new Set([...MIGRATION.dropdowns.formaten, ...items.flatMap(i => i.formaten.map(f => f.formaat))])].sort()
  const pakketten = mm => [...new Set(items.filter(i => i.marketingmiddel === mm).map(i => i.pakketnaam))]

  const filtered = items.filter(m => {
    if (f.marketingmiddel && m.marketingmiddel !== f.marketingmiddel) return false
    if (f.rubriek && m.rubriek !== f.rubriek) return false
    if (f.segment && m.segment !== f.segment) return false
    if (f.doorbelasting === "ja" && !m.doorbelasting) return false
    if (f.doorbelasting === "nee" && m.doorbelasting) return false
    return true
  })

  function save(data, editId) {
    if (editId != null) { setItems(p => p.map(m => m._id === editId ? { ...m, ...data } : m)); setDetail(p => p && p._id === editId ? { ...p, ...data } : p); toast("Bijgewerkt") }
    else { const n = { ...data, _id: Date.now(), formaten: [], periodes: [] }; setItems(p => [...p, n]); setDetail(n); toast("Aangemaakt") }
    setModal(null)
  }
  function remove(m) { if (!confirm(`"${m.pakketnaam}" verwijderen?`)) return; setItems(p => p.filter(x => x._id !== m._id)); setDetail(null); toast("Verwijderd") }

  const upd = (mid, fn) => { setItems(p => p.map(m => m._id === mid ? fn(m) : m)); setDetail(p => p && p._id === mid ? fn(p) : p) }
  const addFormaat = mid => upd(mid, m => ({ ...m, formaten: [...m.formaten, { formaat: "", tarief: 0 }] }))
  const updateFormaat = (mid, idx, key, val) => upd(mid, m => ({ ...m, formaten: m.formaten.map((f, i) => i === idx ? { ...f, [key]: val } : f) }))
  const removeFormaat = (mid, idx) => upd(mid, m => ({ ...m, formaten: m.formaten.filter((_, i) => i !== idx) }))
  const addPeriode = mid => upd(mid, m => ({ ...m, periodes: [...m.periodes, { jaar: 2026, maand: "", publicatiedatum: null, deadline_leverancier: null, totale_capaciteit: 0, gereserveerd: 0 }] }))
  const updatePeriode = (mid, idx, key, val) => upd(mid, m => ({ ...m, periodes: m.periodes.map((p, i) => i === idx ? { ...p, [key]: val } : p) }))
  const removePeriode = (mid, idx) => upd(mid, m => ({ ...m, periodes: m.periodes.filter((_, i) => i !== idx) }))
  const updateBasistarief = (mid, val) => upd(mid, m => ({ ...m, basistarief: val }))

  // ── DETAIL VIEW ──
  if (detail) {
    const d = items.find(m => m._id === detail._id) || detail
    const hasF = d.formaten.length > 0
    const nextDl = d.periodes.filter(p => p.deadline_leverancier && new Date(p.deadline_leverancier) >= new Date()).sort((a, b) => a.deadline_leverancier.localeCompare(b.deadline_leverancier))[0]

    return <div>
      <button onClick={() => setDetail(null)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#007c31", marginBottom: 20, padding: 0 }}>← Terug naar overzicht</button>
      <Card style={{ padding: "24px 28px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ fontSize: 12, color: "#a3a3a3", marginBottom: 2 }}>{d.marketingmiddel}</div>
            <h2 style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}>{d.pakketnaam}</h2>
            <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
              {d.rubriek && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 99, background: "#eff6ff", color: "#3b82f6", fontWeight: 600 }}>{d.rubriek}</span>}
              {d.segment && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 99, background: "#f5f5f5", color: "#525252" }}>{d.segment}</span>}
              <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 99, background: (d.min_level || 1) >= 2 ? "#FEF3C7" : "#DBEAFE", color: (d.min_level || 1) >= 2 ? "#92400E" : "#1E40AF", fontWeight: 600 }}>Min. level {d.min_level || 1}</span>
              {d.doorbelasting && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 99, background: "#e9f5ee", color: "#005a23", fontWeight: 600 }}>Doorbelasting PN</span>}
            </div>
          </div>
          {!isInkoop && <div style={{ display: "flex", gap: 8 }}><Btn small onClick={() => setModal(d)}>✎ Bewerken</Btn><Btn small danger onClick={() => remove(d)}>Verwijderen</Btn></div>}
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
        <StatCard label="Formaten" value={d.formaten.length || "—"} />
        <StatCard label={hasF ? "Vanaf" : "Basistarief"} value={hasF ? `€${fmt(Math.min(...d.formaten.map(f => f.tarief)))}` : d.basistarief != null ? `€${fmt(d.basistarief)}` : "—"} delay={50} />
        <StatCard label="Periodes" value={d.periodes.length} delay={100} />
        <StatCard label="Volgende deadline" value={nextDl ? fmtD(nextDl.deadline_leverancier) : "—"} delay={150} />
      </div>

      {/* Formaten */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ padding: "18px 24px", borderBottom: "1px solid #e5e5e5" }}><h3 style={{ fontSize: 15, fontWeight: 700 }}>Formaten & Tarieven</h3></div>
        {hasF ? <div>
          {d.formaten.map((ff, i) => <div key={i} style={{ display: "flex", alignItems: "center", padding: "10px 24px", borderBottom: i === d.formaten.length - 1 ? "none" : "1px solid #e5e5e5", gap: 16 }}>
            <div style={{ flex: 1, minWidth: 140 }}>
              {i === 0 && <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", color: "#a3a3a3", marginBottom: 4 }}>Formaat</div>}
              {isInkoop ? <span style={{ fontSize: 14, fontWeight: 600 }}>{ff.formaat}</span>
                : <select value={ff.formaat} onChange={e => updateFormaat(d._id, i, "formaat", e.target.value)} style={{ width: "100%", maxWidth: 220, padding: "8px 36px 8px 12px", fontSize: 13 }}>
                  {!ff.formaat && <option value="">Kies...</option>}{allFmt.map(o => <option key={o} value={o}>{o}</option>)}
                  {ff.formaat && !allFmt.includes(ff.formaat) && <option value={ff.formaat}>{ff.formaat}</option>}
                </select>}
            </div>
            <div>
              {i === 0 && <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", color: "#a3a3a3", marginBottom: 4 }}>Tarief</div>}
              {isInkoop ? <span style={{ fontSize: 14, fontWeight: 600, fontFamily: "'JetBrains Mono',monospace" }}>€{fmt(ff.tarief)}</span>
                : <input type="number" step="0.01" value={ff.tarief} onChange={e => updateFormaat(d._id, i, "tarief", parseFloat(e.target.value) || 0)} style={{ width: 120, fontFamily: "'JetBrains Mono',monospace", fontSize: 13, paddingLeft: 24 }} />}
            </div>
            {!isInkoop && <Btn small ghost onClick={() => removeFormaat(d._id, i)} style={{ color: "#ef4444", padding: "4px 6px" }}>✕</Btn>}
          </div>)}
          {!isInkoop && <div style={{ padding: "12px 24px", borderTop: "1px solid #e5e5e5" }}><Btn small onClick={() => addFormaat(d._id)} style={{ color: "#007c31" }}>+ Formaat toevoegen</Btn></div>}
        </div> : <div style={{ padding: "20px 24px" }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", marginBottom: 8 }}>Basistarief</div>
          {isInkoop ? <span style={{ fontSize: 22, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>{d.basistarief != null ? `€${fmt(d.basistarief)}` : "—"}</span>
            : <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input type="number" step="0.01" value={d.basistarief ?? ""} onChange={e => updateBasistarief(d._id, e.target.value ? parseFloat(e.target.value) : null)} style={{ width: 160, fontFamily: "'JetBrains Mono',monospace", paddingLeft: 28 }} placeholder="0,00" />
              <span style={{ fontSize: 12, color: "#a3a3a3" }}>of</span>
              <Btn small onClick={() => addFormaat(d._id)}>+ Formaatvarianten</Btn>
            </div>}
        </div>}
      </Card>

      {/* Periodes */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ padding: "18px 24px", borderBottom: "1px solid #e5e5e5" }}><h3 style={{ fontSize: 15, fontWeight: 700 }}>Capaciteitsperiodes <span style={{ color: "#a3a3a3", fontWeight: 400 }}>({d.periodes.length})</span></h3></div>
        {d.periodes.length === 0 ? <Empty text="Nog geen capaciteitsperiodes" /> : <div>
          {d.periodes.map((p, i) => {
            const dlO = p.deadline_leverancier && new Date(p.deadline_leverancier) < new Date()
            const cap = p.totale_capaciteit || 0, res = p.gereserveerd || 0
            return <div key={i} style={{ display: "flex", alignItems: "center", padding: "12px 24px", borderBottom: i < d.periodes.length - 1 ? "1px solid #e5e5e5" : "none", gap: 16, flexWrap: "wrap" }}>
              <div style={{ minWidth: 200 }}>
                {isInkoop ? <span style={{ fontSize: 14, fontWeight: 600 }}>{p.maand} <span style={{ color: "#a3a3a3", fontFamily: "'JetBrains Mono',monospace" }}>{p.jaar}</span></span>
                  : <div style={{ display: "flex", gap: 6 }}><input value={p.maand} onChange={e => updatePeriode(d._id, i, "maand", e.target.value)} style={{ width: 130, fontSize: 13 }} placeholder="bijv. april" /><input type="number" value={p.jaar || ""} onChange={e => updatePeriode(d._id, i, "jaar", parseInt(e.target.value) || null)} style={{ width: 76, fontFamily: "'JetBrains Mono',monospace", fontSize: 13 }} /></div>}
              </div>
              <div style={{ minWidth: 140 }}>
                <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", color: "#a3a3a3", marginBottom: 3 }}>Publicatie</div>
                {isInkoop ? <span style={{ fontSize: 13, color: "#525252" }}>{p.publicatiedatum ? fmtD(p.publicatiedatum) : "—"}</span>
                  : <input type="date" value={p.publicatiedatum || ""} onChange={e => updatePeriode(d._id, i, "publicatiedatum", e.target.value || null)} style={{ fontSize: 12 }} />}
              </div>
              <div style={{ minWidth: 140 }}>
                <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", color: dlO ? "#ef4444" : "#a3a3a3", marginBottom: 3 }}>Deadline{dlO ? " ⚠" : ""}</div>
                {isInkoop ? <span style={{ fontSize: 13, fontWeight: dlO ? 600 : 400, color: dlO ? "#ef4444" : "#525252" }}>{p.deadline_leverancier ? fmtD(p.deadline_leverancier) : "—"}</span>
                  : <input type="date" value={p.deadline_leverancier || ""} onChange={e => updatePeriode(d._id, i, "deadline_leverancier", e.target.value || null)} style={{ fontSize: 12 }} />}
              </div>
              <div style={{ minWidth: 130, flex: 1 }}>
                <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", color: "#a3a3a3", marginBottom: 3 }}>Capaciteit</div>
                {isInkoop ? (cap > 0 ? <CapBar used={res} total={cap} /> : <span style={{ fontSize: 12, color: "#a3a3a3" }}>—</span>)
                  : <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                    <input type="number" min="0" value={res} onChange={e => updatePeriode(d._id, i, "gereserveerd", parseInt(e.target.value) || 0)} style={{ width: 44, fontFamily: "'JetBrains Mono',monospace", textAlign: "center", padding: "5px 2px", fontSize: 13 }} />
                    <span style={{ color: "#a3a3a3", fontSize: 11 }}>/</span>
                    <input type="number" min="0" value={cap} onChange={e => updatePeriode(d._id, i, "totale_capaciteit", parseInt(e.target.value) || 0)} style={{ width: 44, fontFamily: "'JetBrains Mono',monospace", textAlign: "center", padding: "5px 2px", fontSize: 13 }} />
                    {cap > 0 && <div style={{ width: 50, marginLeft: 4 }}><CapBar used={res} total={cap} /></div>}
                  </div>}
              </div>
              {!isInkoop && <Btn small ghost onClick={() => removePeriode(d._id, i)} style={{ color: "#ef4444", padding: "4px 6px" }}>✕</Btn>}
            </div>
          })}
        </div>}
        {!isInkoop && <div style={{ padding: "12px 24px", borderTop: d.periodes.length > 0 ? "1px solid #e5e5e5" : "none" }}><Btn small onClick={() => addPeriode(d._id)} style={{ color: "#007c31" }}>+ Periode toevoegen</Btn></div>}
      </Card>
      {modal && <MiddelForm item={modal} onSave={save} onClose={() => setModal(null)} allMM={allMM} allRub={allRub} allSeg={allSeg} pakketten={pakketten} />}
    </div>
  }

  // ── LIST VIEW ──
  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Marketingmiddelen{isInkoop && <span style={{ fontSize: 12, color: "#a3a3a3", fontWeight: 400 }}> (read-only)</span>}</h2>
        <p style={{ fontSize: 13, color: "#a3a3a3", marginTop: 2 }}>{filtered.length} van {items.length} middelen</p>
      </div>
      {!isInkoop && <Btn primary onClick={() => setModal("new")}>+ Nieuw middel</Btn>}
    </div>
    <Filters vals={f} onChange={(k, v) => setF(p => ({ ...p, [k]: v }))} defs={[
      { key: "marketingmiddel", placeholder: "Alle marketingmiddelen", opts: allMM },
      { key: "rubriek", placeholder: "Alle rubrieken", opts: allRub },
      { key: "segment", placeholder: "Alle segmenten", opts: allSeg },
      { key: "doorbelasting", placeholder: "Doorbelasting", opts: ["ja", "nee"] }
    ]} />
    <Card style={{ padding: 0 }}>
      <table><thead><tr><Th>Marketingmiddel</Th><Th>Pakketnaam</Th><Th>Rubriek</Th><Th>Segment</Th><Th>Min. level</Th><Th>Formaten</Th><Th>Periodes</Th><Th>Tarief</Th><Th>Doorb.</Th></tr></thead>
        <tbody>{filtered.map(m => {
          const tarief = m.formaten.length > 0 ? `€${fmt(Math.min(...m.formaten.map(f => f.tarief)))} – €${fmt(Math.max(...m.formaten.map(f => f.tarief)))}` : m.basistarief != null ? `€${fmt(m.basistarief)}` : "—"
          return <tr key={m._id} onClick={() => setDetail(m)} style={{ cursor: "pointer", borderBottom: "1px solid #e5e5e5", transition: "background .1s" }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(0,124,49,.04)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
            <Td><span style={{ fontSize: 12, color: "#a3a3a3" }}>{m.marketingmiddel}</span></Td><Td bold>{m.pakketnaam}</Td><Td>{m.rubriek || "—"}</Td>
            <Td><span style={{ fontSize: 12 }}>{m.segment || "—"}</span></Td>
            <Td><span style={{ fontSize: 11, fontWeight: 600, padding: "2px 6px", borderRadius: 4, background: (m.min_level || 1) >= 2 ? "#FEF3C7" : "#DBEAFE", color: (m.min_level || 1) >= 2 ? "#92400E" : "#1E40AF", whiteSpace: "nowrap" }}>{m.min_level || 1}</span></Td>
            <Td mono>{m.formaten.length || "—"}</Td><Td mono>{m.periodes.length || "—"}</Td><Td mono style={{ fontSize: 12 }}>{tarief}</Td>
            <Td>{m.doorbelasting ? <span style={{ color: "#007c31", fontWeight: 600 }}>Ja</span> : <span style={{ color: "#a3a3a3" }}>Nee</span>}</Td>
          </tr>
        })}</tbody>
      </table>
      {filtered.length === 0 && <Empty icon="📦" text="Geen middelen gevonden" />}
    </Card>
    {modal && <MiddelForm item={typeof modal === "object" ? modal : null} onSave={save} onClose={() => setModal(null)} allMM={allMM} allRub={allRub} allSeg={allSeg} pakketten={pakketten} />}
  </div>
}
