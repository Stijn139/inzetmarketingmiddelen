import { useState } from 'react'
import Btn from './Btn.jsx'
import Badge from './Badge.jsx'
import { Modal, Filters } from './UI.jsx'
import { fmtN, fmtD } from '../helpers.js'
import { MIGRATION } from '../data.js'

const fmt = n => Number(n || 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function SelModal({ onSelect, onClose, existing, toast, leverancierLevel }) {
  const [f, setF] = useState({})
  const [step, setStep] = useState("middel")
  const [selMiddel, setSelMiddel] = useState(null)
  const [selFormaat, setSelFormaat] = useState(null)
  const [selPeriodes, setSelPeriodes] = useState([])
  const [thema, setThema] = useState("")

  const items = MIGRATION.middelen
  const allMM = [...new Set(items.map(m => m.marketingmiddel))].sort()
  const rubs = [...new Set(items.map(m => m.rubriek).filter(Boolean))]
  const segs = [...new Set(items.map(m => m.segment).filter(Boolean))]

  const fl = items.filter(m => {
    if (f.marketingmiddel && m.marketingmiddel !== f.marketingmiddel) return false
    if (f.rubriek && m.rubriek !== f.rubriek) return false
    if (f.segment && m.segment !== f.segment) return false
    // Level filtering: leverancier moet het juiste level hebben
    if (leverancierLevel && m.min_level && leverancierLevel < m.min_level) return false
    return true
  })

  const isLinked = pn => existing.some(e => e === pn)

  function goToFormaat(m) {
    setSelMiddel(m)
    if (m.formaten.length > 0) setStep("formaat")
    else { setSelFormaat({ formaat: null, tarief: m.basistarief }); setSelPeriodes([]); setStep("periode") }
  }

  function goToPeriode(m, fmtObj) { setSelFormaat(fmtObj); setSelPeriodes([]); setStep("periode") }

  function togglePeriode(p) {
    setSelPeriodes(prev => {
      const key = `${p.jaar}-${p.maand}`
      return prev.find(x => `${x.jaar}-${x.maand}` === key) ? prev.filter(x => `${x.jaar}-${x.maand}` !== key) : [...prev, p]
    })
  }

  function confirm() {
    onSelect({ pakketnaam: selMiddel.pakketnaam, marketingmiddel: selMiddel.marketingmiddel, formaat: selFormaat?.formaat || null, tarief: selFormaat?.tarief, rubriek: selMiddel.rubriek, segment: selMiddel.segment, periodes: selPeriodes, thema_campagne: thema || null })
  }

  function goBack() {
    if (step === "periode" && selMiddel?.formaten?.length > 0) { setStep("formaat"); setSelPeriodes([]) }
    else if (step === "periode") { setStep("middel"); setSelMiddel(null); setSelFormaat(null); setSelPeriodes([]) }
    else if (step === "formaat") { setStep("middel"); setSelMiddel(null); setSelFormaat(null) }
  }

  // ── STEP 3: PERIODE ──
  if (step === "periode") {
    const periodes = selMiddel.periodes || []
    const now = new Date().toISOString().slice(0, 10)
    const upcoming = periodes.filter(p => !p.deadline_leverancier || p.deadline_leverancier >= now)
    const past = periodes.filter(p => p.deadline_leverancier && p.deadline_leverancier < now)

    return <Modal title="Periode kiezen" onClose={onClose} wide>
      <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: "1px solid #e5e5e5" }}>
        <div style={{ fontSize: 17, fontWeight: 700 }}>{selMiddel.pakketnaam}</div>
        {selFormaat?.formaat && <span style={{ fontSize: 12, color: "#f59e0b", fontWeight: 600 }}>Formaat: {selFormaat.formaat} · €{fmt(selFormaat.tarief)}</span>}
      </div>
      <div style={{ border: "1px solid #e5e5e5", borderRadius: 6, overflow: "hidden", maxHeight: 320, overflowY: "auto" }}>
        {periodes.length === 0 && <div style={{ padding: "24px 16px", textAlign: "center", color: "#a3a3a3", fontSize: 13 }}>Geen periodes beschikbaar</div>}
        {upcoming.map((p, i) => {
          const key = `${p.jaar}-${p.maand}`
          const selected = selPeriodes.find(x => `${x.jaar}-${x.maand}` === key)
          return <div key={key + i} onClick={() => togglePeriode(p)} style={{ display: "flex", alignItems: "center", padding: "10px 16px", gap: 12, cursor: "pointer", borderBottom: "1px solid #e5e5e5", background: selected ? "#e9f5ee" : "transparent" }}
            onMouseEnter={e => { if (!selected) e.currentTarget.style.background = "rgba(0,124,49,.04)" }}
            onMouseLeave={e => { if (!selected) e.currentTarget.style.background = "transparent" }}>
            <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${selected ? "#007c31" : "#d4d4d4"}`, background: selected ? "#007c31" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {selected && <span style={{ color: "#fff", fontSize: 12, fontWeight: 800 }}>✓</span>}
            </div>
            <div style={{ flex: 1 }}><span style={{ fontWeight: 600, fontSize: 14 }}>{p.maand} {p.jaar}</span></div>
            <div style={{ textAlign: "right", fontSize: 12 }}>
              {p.publicatiedatum && <div style={{ color: "#525252" }}>Publicatie: {fmtD(p.publicatiedatum)}</div>}
              {p.deadline_leverancier && <div style={{ color: "#f59e0b", fontWeight: 600 }}>Deadline: {fmtD(p.deadline_leverancier)}</div>}
            </div>
          </div>
        })}
        {past.length > 0 && <>
          <div style={{ padding: "8px 16px", fontSize: 11, fontWeight: 600, textTransform: "uppercase", color: "#a3a3a3", background: "#f5f5f5", borderBottom: "1px solid #e5e5e5" }}>Verlopen deadlines</div>
          {past.map((p, i) => {
            const key = `${p.jaar}-${p.maand}`; const selected = selPeriodes.find(x => `${x.jaar}-${x.maand}` === key)
            return <div key={key + i} onClick={() => togglePeriode(p)} style={{ display: "flex", alignItems: "center", padding: "10px 16px", gap: 12, cursor: "pointer", borderBottom: i < past.length - 1 ? "1px solid #e5e5e5" : "none", opacity: 0.6, background: selected ? "#fef2f2" : "transparent" }}>
              <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${selected ? "#ef4444" : "#d4d4d4"}`, background: selected ? "#ef4444" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {selected && <span style={{ color: "#fff", fontSize: 12, fontWeight: 800 }}>✓</span>}
              </div>
              <div style={{ flex: 1 }}><span style={{ fontWeight: 600, fontSize: 14 }}>{p.maand} {p.jaar}</span></div>
              <div style={{ fontSize: 12, color: "#ef4444", fontWeight: 600 }}>Verlopen: {fmtD(p.deadline_leverancier)}</div>
            </div>
          })}
        </>}
      </div>
      <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #e5e5e5" }}>
        <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3", marginBottom: 5 }}>Thema / campagne <span style={{ fontWeight: 400 }}>(optioneel)</span></div>
        <input value={thema} onChange={e => setThema(e.target.value)} placeholder="Bijv. Zomercampagne 2026, Back to school..." style={{ fontSize: 13, width: "100%" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, paddingTop: 16, borderTop: "1px solid #e5e5e5" }}>
        <Btn small onClick={goBack}>← Terug</Btn>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {selPeriodes.length > 0 && <span style={{ fontSize: 12, color: "#007c31", fontWeight: 600 }}>{selPeriodes.length} geselecteerd</span>}
          <Btn primary onClick={confirm}>{selPeriodes.length > 0 ? `Toevoegen (${selPeriodes.length})` : "Toevoegen zonder periode"}</Btn>
        </div>
      </div>
    </Modal>
  }

  // ── STEP 2: FORMAAT ──
  if (step === "formaat") {
    return <Modal title="Formaat kiezen" onClose={onClose} wide>
      <div style={{ marginBottom: 16, fontSize: 17, fontWeight: 700 }}>{selMiddel.pakketnaam}</div>
      <div style={{ border: "1px solid #e5e5e5", borderRadius: 6, overflow: "hidden" }}>
        {selMiddel.formaten.map((ft, i) => {
          const lk = isLinked(selMiddel.pakketnaam + ":" + ft.formaat)
          return <div key={i} style={{ display: "flex", alignItems: "center", padding: "12px 16px", borderBottom: i < selMiddel.formaten.length - 1 ? "1px solid #e5e5e5" : "none", gap: 14, opacity: lk ? 0.4 : 1, cursor: lk ? "default" : "pointer" }}
            onClick={() => { if (!lk) goToPeriode(selMiddel, ft) }}
            onMouseEnter={e => { if (!lk) e.currentTarget.style.background = "rgba(0,124,49,.04)" }}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
            <div style={{ flex: 1 }}><span style={{ fontWeight: 600, fontSize: 14 }}>{ft.formaat}</span>{lk && <span style={{ fontSize: 11, color: "#a3a3a3", marginLeft: 8 }}>(gekoppeld)</span>}</div>
            <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 14, fontWeight: 600 }}>€{fmt(ft.tarief)}</span>
            {!lk && <span style={{ fontSize: 12, color: "#007c31", fontWeight: 600 }}>Kies →</span>}
          </div>
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-start", marginTop: 16 }}><Btn small onClick={goBack}>← Terug</Btn></div>
    </Modal>
  }

  // ── STEP 1: MIDDEL ──
  return <Modal title="Middel selecteren" onClose={onClose} wide>
    <Filters vals={f} onChange={(k, v) => setF(p => ({ ...p, [k]: v }))} defs={[
      { key: "marketingmiddel", placeholder: "Alle marketingmiddelen", opts: allMM },
      { key: "rubriek", placeholder: "Alle rubrieken", opts: rubs },
      { key: "segment", placeholder: "Alle segmenten", opts: segs }
    ]} />
    <div style={{ maxHeight: 420, overflow: "auto", borderRadius: 5, border: "1px solid #e5e5e5" }}>
      {fl.length === 0 && <div style={{ padding: "24px 16px", textAlign: "center", color: "#a3a3a3", fontSize: 13 }}>Geen middelen gevonden</div>}
      {fl.map((m, i) => {
        const hasF = m.formaten.length > 0; const hasP = m.periodes.length > 0
        const tarief = hasF ? `€${fmt(Math.min(...m.formaten.map(f => f.tarief)))} – €${fmt(Math.max(...m.formaten.map(f => f.tarief)))}` : m.basistarief != null ? `€${fmt(m.basistarief)}` : "—"
        const lk = !hasF && isLinked(m.pakketnaam)
        return <div key={m._id || i} style={{ display: "flex", alignItems: "center", padding: "12px 16px", borderBottom: i < fl.length - 1 ? "1px solid #e5e5e5" : "none", opacity: lk ? 0.4 : 1, gap: 14, cursor: lk ? "default" : "pointer" }}
          onClick={() => { if (!lk) goToFormaat(m) }}
          onMouseEnter={e => { if (!lk) e.currentTarget.style.background = "rgba(0,124,49,.04)" }}
          onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{m.pakketnaam}</div>
            <div style={{ fontSize: 12, color: "#a3a3a3", marginTop: 2 }}>
              <span>{m.marketingmiddel} · {tarief}</span>
              {hasF && <span style={{ marginLeft: 6, fontSize: 10, padding: "1px 6px", borderRadius: 4, background: "#eff6ff", color: "#3b82f6", fontWeight: 600 }}>{m.formaten.length} formaten</span>}
              {hasP && <span style={{ marginLeft: 4, fontSize: 10, padding: "1px 6px", borderRadius: 4, background: "#fffbeb", color: "#f59e0b", fontWeight: 600 }}>{m.periodes.length} periodes</span>}
            </div>
          </div>
          {!lk && <span style={{ fontSize: 12, color: "#007c31", fontWeight: 600, whiteSpace: "nowrap" }}>{hasF ? "Kies formaat →" : hasP ? "Kies periode →" : "Selecteer →"}</span>}
        </div>
      })}
    </div>
  </Modal>
}
