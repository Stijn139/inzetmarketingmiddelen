import { useState, useEffect } from 'react'
import { db } from '../db.js'
import Btn from '../components/Btn.jsx'
import { Card, Field, Empty } from '../components/UI.jsx'

const fmt = n => n != null ? "€ " + Number(n).toLocaleString("nl-NL") : "—"
const LEVELS = { 1: { label: "Level 1", bg: "#DBEAFE", fg: "#1E40AF" }, 2: { label: "Level 2", bg: "#FEF3C7", fg: "#92400E" } }
const BETAAL = ["Credit aanvragen", "Betalen", "Verrekenen"]
const TERMIJN = ["Maandelijks", "Per kwartaal"]

export default function LeveranciersPage({ toast }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [edits, setEdits] = useState({})
  const [saving, setSaving] = useState(false)
  const [q, setQ] = useState("")
  const [fLevel, setFLevel] = useState("")
  const [fPm, setFPm] = useState("")
  const [fBetaal, setFBetaal] = useState("")
  const [fHoofdgroep, setFHoofdgroep] = useState("")
  const [fGroep, setFGroep] = useState("")
  const [fProductgroep, setFProductgroep] = useState("")
  const [fSegment, setFSegment] = useState("")

  useEffect(() => { load() }, [])
  async function load() {
    setLoading(true)
    try { setItems(await db.get("leverancier", { order: "bedrijfsnaam.asc" })) }
    catch (e) { toast(e.message, "error") }
    setLoading(false)
  }

  function toggle(id) {
    if (expanded === id) { setExpanded(null); setEdits({}) }
    else { const l = items.find(x => x.id === id); setExpanded(id); setEdits({ ...l }) }
  }

  async function save() {
    setSaving(true)
    try {
      const { id, created_at, updated_at, bedrijfsnaam, leveranciernummer, logo_url, ...rest } = edits
      await db.patch("leverancier", expanded, rest)
      toast("Opgeslagen")
      await load()
    } catch (e) { toast(e.message, "error") }
    setSaving(false)
  }

  const pms = [...new Set(items.map(l => l.pm_er).filter(Boolean))].sort()
  const levels = [...new Set(items.map(l => l.level_lp).filter(Boolean))].sort()
  const hoofdgroepen = [...new Set(items.map(l => l.hoofdgroep).filter(x => x != null))].sort((a, b) => a - b)
  const groepen = [...new Set(items.map(l => l.groep).filter(x => x != null))].sort((a, b) => a - b)
  const productgroepen = [...new Set(items.map(l => l.productgroep).filter(Boolean))].sort()
  const segmenten = [...new Set(items.map(l => l.segment).filter(Boolean))].sort()

  const filtered = items.filter(l => {
    if (q) { const lq = q.toLowerCase(); if (!l.bedrijfsnaam.toLowerCase().includes(lq) && !String(l.leveranciernummer).includes(lq) && !(l.contactpersoon_mediaplanner || "").toLowerCase().includes(lq)) return false }
    if (fLevel && l.level_lp !== parseInt(fLevel)) return false
    if (fPm && l.pm_er !== fPm) return false
    if (fBetaal && l.betaalwijze !== fBetaal) return false
    if (fHoofdgroep && String(l.hoofdgroep) !== fHoofdgroep) return false
    if (fGroep && String(l.groep) !== fGroep) return false
    if (fProductgroep && l.productgroep !== fProductgroep) return false
    if (fSegment && l.segment !== fSegment) return false
    return true
  })

  const s = (k, v) => setEdits(p => ({ ...p, [k]: v }))

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Leveranciers</h2>
        <p style={{ fontSize: 13, color: "#a3a3a3", marginTop: 2 }}>{filtered.length} leveranciers</p>
      </div>
      <input placeholder="Zoek op naam, nummer of contactpersoon..." value={q} onChange={e => setQ(e.target.value)} style={{ width: 340, padding: "8px 14px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 6 }} />
    </div>

    <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
      <select value={fLevel} onChange={e => setFLevel(e.target.value)} style={{ width: "auto", minWidth: 110, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fLevel ? "#e9f5ee" : "#fff" }}>
        <option value="">Level</option>{levels.map(l => <option key={l} value={l}>Level {l}</option>)}
      </select>
      <select value={fPm} onChange={e => setFPm(e.target.value)} style={{ width: "auto", minWidth: 140, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fPm ? "#e9f5ee" : "#fff" }}>
        <option value="">PM'er</option>{pms.map(p => <option key={p} value={p}>{p}</option>)}
      </select>
      <select value={fBetaal} onChange={e => setFBetaal(e.target.value)} style={{ width: "auto", minWidth: 140, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fBetaal ? "#e9f5ee" : "#fff" }}>
        <option value="">Betaalwijze</option>{BETAAL.map(b => <option key={b} value={b}>{b}</option>)}
      </select>
      <select value={fHoofdgroep} onChange={e => setFHoofdgroep(e.target.value)} style={{ width: "auto", minWidth: 120, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fHoofdgroep ? "#e9f5ee" : "#fff" }}>
        <option value="">Hoofdgroep</option>{hoofdgroepen.map(h => <option key={h} value={h}>{h}</option>)}
      </select>
      <select value={fGroep} onChange={e => setFGroep(e.target.value)} style={{ width: "auto", minWidth: 100, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fGroep ? "#e9f5ee" : "#fff" }}>
        <option value="">Groep</option>{groepen.map(g => <option key={g} value={g}>{g}</option>)}
      </select>
      <select value={fProductgroep} onChange={e => setFProductgroep(e.target.value)} style={{ width: "auto", minWidth: 130, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fProductgroep ? "#e9f5ee" : "#fff" }}>
        <option value="">Productgroep</option>{productgroepen.map(p => <option key={p} value={p}>{p}</option>)}
      </select>
      <select value={fSegment} onChange={e => setFSegment(e.target.value)} style={{ width: "auto", minWidth: 110, padding: "7px 30px 7px 12px", fontSize: 13, border: "1px solid #e5e5e5", borderRadius: 5, background: fSegment ? "#e9f5ee" : "#fff" }}>
        <option value="">Segment</option>{segmenten.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
      {(fLevel || fPm || fBetaal || fHoofdgroep || fGroep || fProductgroep || fSegment) && <Btn small onClick={() => { setFLevel(""); setFPm(""); setFBetaal(""); setFHoofdgroep(""); setFGroep(""); setFProductgroep(""); setFSegment("") }}>Wis filters</Btn>}
    </div>

    {loading ? <Card style={{ padding: 24, textAlign: "center", color: "#a3a3a3" }}>Laden...</Card>
      : <Card style={{ padding: 0 }}>
      {/* Grid header */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 90px 150px 80px 1.5fr 130px 110px 30px", alignItems: "center", padding: "10px 16px", borderBottom: "1px solid #e5e5e5" }}>
        {["Bedrijfsnaam", "Nummer", "PM", "Level", "Contactpersoon", "Betaalwijze", "Dekking", ""].map(h => <span key={h} style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", color: "#a3a3a3" }}>{h}</span>)}
      </div>
      {/* Rows */}
      {filtered.map(l => {
        const isOpen = expanded === l.id
        const lv = LEVELS[l.level_lp]
        return <div key={l.id} style={{ borderBottom: "1px solid #e5e5e5", background: isOpen ? "rgba(0,124,49,.03)" : "transparent" }}>
          <div onClick={() => toggle(l.id)} style={{ display: "grid", gridTemplateColumns: "2fr 90px 150px 80px 1.5fr 130px 110px 30px", alignItems: "center", padding: "12px 16px", cursor: "pointer" }}
            onMouseEnter={e => { if (!isOpen) e.currentTarget.style.background = "rgba(0,124,49,.03)" }} onMouseLeave={e => { if (!isOpen) e.currentTarget.style.background = "transparent" }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{l.bedrijfsnaam}</span>
            <span style={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace", color: "#525252" }}>{l.leveranciernummer}</span>
            <span style={{ fontSize: 12, fontWeight: 500, color: "#525252" }}>{l.pm_er || "—"}</span>
            {lv ? <span style={{ fontSize: 11, fontWeight: 600, background: lv.bg, color: lv.fg, borderRadius: 4, padding: "2px 8px", textAlign: "center", justifySelf: "start" }}>{lv.label}</span> : <span style={{ fontSize: 12, color: "#a3a3a3" }}>—</span>}
            <span style={{ fontSize: 13, color: "#525252" }}>{l.contactpersoon_mediaplanner || "—"}</span>
            {l.betaalwijze ? <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 4, justifySelf: "start", background: l.betaalwijze === "Credit aanvragen" ? "#FEF3C7" : l.betaalwijze === "Betalen" ? "#DBEAFE" : "#E6F5ED", color: l.betaalwijze === "Credit aanvragen" ? "#92400E" : l.betaalwijze === "Betalen" ? "#1E40AF" : "#007A36" }}>{l.betaalwijze}</span> : <span style={{ fontSize: 12, color: "#a3a3a3" }}>—</span>}
            <span style={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace" }}>{fmt(l.bedrag_dekking)}</span>
            <span style={{ color: "#a3a3a3", fontSize: 14, transform: isOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform .15s", textAlign: "center" }}>▾</span>
          </div>

              {/* Expanded detail */}
              {isOpen && <div style={{ padding: "0 20px 20px", borderTop: "1px solid #e5e5e5" }}>
                {/* SAP read-only */}
                <div style={{ marginTop: 16, marginBottom: 20 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "#171717", marginBottom: 10 }}>Classificatie & SAP — <span style={{ fontWeight: 400, color: "#a3a3a3", textTransform: "none", letterSpacing: 0 }}>read-only</span></h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
                    {[["Relatienummer", l.relatienummer], ["Hoofdgroep (H)", l.hoofdgroep], ["Groep (G)", l.groep], ["Productgroep", l.productgroep], ["Segment", l.segment]].map(([lbl, val]) =>
                      <div key={lbl}><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>{lbl}</div><div style={{ fontSize: 14, fontWeight: 500 }}>{val || "—"}</div></div>
                    )}
                  </div>
                </div>

                {/* Contactgegevens — bewerkbaar */}
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "#171717", marginBottom: 10 }}>Contactgegevens <span style={{ fontWeight: 400, color: "#a3a3a3", textTransform: "none", letterSpacing: 0 }}>bewerkbaar</span></h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Contactpersoon mediaplanner</div><input value={edits.contactpersoon_mediaplanner || ""} onChange={e => s("contactpersoon_mediaplanner", e.target.value)} style={{ fontSize: 13 }} /></div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>E-mail mediaplanner</div><input value={edits.email_mediaplanner || ""} onChange={e => s("email_mediaplanner", e.target.value)} style={{ fontSize: 13 }} /></div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>E-mail marketing/traffic</div><input value={edits.email_marketing_traffic || ""} onChange={e => s("email_marketing_traffic", e.target.value)} style={{ fontSize: 13 }} /></div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>E-mail facturatie</div><input value={edits.email_facturatie || ""} onChange={e => s("email_facturatie", e.target.value)} style={{ fontSize: 13 }} /></div>
                  </div>
                </div>

                {/* Financieel — bewerkbaar */}
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "#171717", marginBottom: 10 }}>Financieel <span style={{ fontWeight: 400, color: "#a3a3a3", textTransform: "none", letterSpacing: 0 }}>bewerkbaar</span></h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Referentienummer factuur</div><input value={edits.referentienummer_factuur || ""} onChange={e => s("referentienummer_factuur", e.target.value)} style={{ fontSize: 13 }} /></div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Factuurafspraak</div><input value={edits.factuurafspraak || ""} onChange={e => s("factuurafspraak", e.target.value)} style={{ fontSize: 13 }} /></div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Facturatietermijn</div>
                      <select value={edits.facturatietermijn || ""} onChange={e => s("facturatietermijn", e.target.value)} style={{ fontSize: 13 }}>
                        <option value="">—</option>{TERMIJN.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Betaalwijze</div>
                      <select value={edits.betaalwijze || ""} onChange={e => s("betaalwijze", e.target.value)} style={{ fontSize: 13 }}>
                        <option value="">—</option>{BETAAL.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Bedrag dekking (€)</div><input type="number" value={edits.bedrag_dekking || ""} onChange={e => s("bedrag_dekking", e.target.value ? parseFloat(e.target.value) : null)} style={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace" }} /></div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12, marginTop: 12 }}>
                    <div><div style={{ fontSize: 11, color: "#a3a3a3", marginBottom: 3 }}>Afspraak bonus/dekking</div><input value={edits.afspraak_bonus_dekking || ""} onChange={e => s("afspraak_bonus_dekking", e.target.value)} style={{ fontSize: 13 }} /></div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Btn primary disabled={saving} onClick={save}>{saving ? "Opslaan..." : "Opslaan"}</Btn>
                </div>
              </div>}
          </div>
        })}
      {filtered.length === 0 && <Empty icon="👥" text="Geen leveranciers gevonden" />}
    </Card>}
  </div>
}
