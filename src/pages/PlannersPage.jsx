import React, { useState, useEffect, useCallback } from 'react'
import { db } from '../db.js'
import { fmtN, fmtD, fmtTs, isOverdue, PLANNER_STATUSES, pmNaam } from '../helpers.js'
import Badge from '../components/Badge.jsx'
import Btn from '../components/Btn.jsx'
import { Card, Modal, Field, Toast, StatCard, Stat, Empty, Filters, Th, Td } from '../components/UI.jsx'
import GroupedMiddelen from '../components/GroupedMiddelen.jsx'
import { MIGRATION } from '../data.js'
import SelModal from '../components/SelModal.jsx'

const fmt = n => Number(n || 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function PlannersPage({ toast, role }) {
  const [planners, setPlanners] = useState([])
  const [levs, setLevs] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [detail, setDetail] = useState(null)
  const [pm, setPm] = useState([])
  const [selModal, setSelModal] = useState(false)
  const [f, setF] = useState({})
  const [counts, setCounts] = useState({})
  const [allPm, setAllPm] = useState([])
  const [expanded, setExpanded] = useState({})
  const [tablesOk, setTablesOk] = useState(null)
  const [exportModal, setExportModal] = useState(false)
  const isMkt = role === "marketing"

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, l, ap] = await Promise.all([
        db.get("leveranciers_marketing_planner", { select: "*,leverancier:leverancier_id(bedrijfsnaam,leveranciernummer,pm_er,level_lp,segment,hoofdgroep,groep,productgroep,relatienummer,betaalwijze,bedrag_dekking,facturatietermijn,referentienummer_factuur,factuurafspraak,contactpersoon_mediaplanner,email_mediaplanner,email_facturatie)", order: "created_at.desc" }),
        db.get("leverancier", { order: "bedrijfsnaam.asc" }),
        db.get("planner_marketingmiddel", { select: "*,marketingmiddel:marketingmiddel_id(pakketnaam,rubriek,tarief,segment,type_campagne,formaat,min_level)" })
      ])
      setPlanners(p); setLevs(l); setAllPm(ap)
      const c = {}; ap.forEach(x => c[x.planner_id] = (c[x.planner_id] || 0) + 1); setCounts(c)
    } catch (e) { toast(e.message, "error") }
    setLoading(false)
    try { await db.get("planner_middel_notities", { limit: 1 }); await db.get("planner_middel_historie", { limit: 1 }); setTablesOk(true) }
    catch { setTablesOk(false) }
  }, [toast])

  useEffect(() => { load() }, [load])

  const loadPm = useCallback(async pid => {
    try { setPm(await db.get("planner_marketingmiddel", { select: "*,marketingmiddel:marketingmiddel_id(pakketnaam,rubriek,tarief,segment,type_campagne)", eq: { planner_id: pid }, order: "created_at.asc" })) }
    catch (e) { toast(e.message, "error") }
  }, [toast])

  useEffect(() => { if (detail) loadPm(detail.id) }, [detail, loadPm])

  const tps = [...new Set(planners.map(p => p.type).filter(Boolean))]
  const levHoofdgroepen = [...new Set(planners.map(p => p.leverancier?.hoofdgroep).filter(x => x != null))].sort((a, b) => a - b)
  const levGroepen = [...new Set(planners.map(p => p.leverancier?.groep).filter(x => x != null))].sort((a, b) => a - b)
  const levProductgroepen = [...new Set(planners.map(p => p.leverancier?.productgroep).filter(Boolean))].sort()
  const levSegmenten = [...new Set(planners.map(p => p.leverancier?.segment).filter(Boolean))].sort()

  const filtered = planners.filter(p => {
    if (f.status && p.status !== f.status) return false
    if (f.type && p.type !== f.type) return false
    if (f.hoofdgroep && String(p.leverancier?.hoofdgroep) !== f.hoofdgroep) return false
    if (f.groep && String(p.leverancier?.groep) !== f.groep) return false
    if (f.productgroep && p.leverancier?.productgroep !== f.productgroep) return false
    if (f.segment && p.leverancier?.segment !== f.segment) return false
    return true
  })

  async function create(data) {
    try {
      const res = await db.post("leveranciers_marketing_planner", { ...data, status: data.status || "Concept" })
      toast("Planner aangemaakt"); setModal(false); load()
      const full = await db.get("leveranciers_marketing_planner", { select: "*,leverancier:leverancier_id(bedrijfsnaam,leveranciernummer,pm_er,level_lp,segment,hoofdgroep,groep,productgroep,relatienummer,betaalwijze,bedrag_dekking,facturatietermijn,referentienummer_factuur,factuurafspraak,contactpersoon_mediaplanner,email_mediaplanner,email_facturatie)", eq: { id: res[0].id } })
      setDetail(full[0])
    } catch (e) { toast(e.message, "error") }
  }

  async function chgStatus(pl, ns) {
    try {
      if (ns === "Actief") {
        const lk = await db.get("planner_marketingmiddel", { eq: { planner_id: pl.id } })
        if (!lk.length) { toast("Min. 1 middel vereist", "error"); return }
        // Bij activeren: zet alle middelen op "Gepland"
        for (const m of lk) {
          if (["Concept", "Voorstel", "Ingediend"].includes(m.status)) {
            await db.patch("planner_marketingmiddel", m.id, { status: "Gepland" })
          }
        }
      }
      if (ns === "Afgerond") {
        // Check: alle middelen moeten Gefactureerd of Geannuleerd zijn
        const lk = await db.get("planner_marketingmiddel", { eq: { planner_id: pl.id } })
        const nietKlaar = lk.filter(m => !["Gefactureerd", "Geannuleerd"].includes(m.status))
        if (nietKlaar.length > 0) {
          const statussen = [...new Set(nietKlaar.map(m => m.status))].join(", ")
          toast(`Kan niet afronden: ${nietKlaar.length} middel(en) nog op status ${statussen}. Alle middelen moeten Gefactureerd of Geannuleerd zijn.`, "error")
          return
        }
      }
      if (ns === "Geannuleerd") {
        if (!confirm("Annuleren? Alle openstaande middelen worden geannuleerd.")) return
        const lk = await db.get("planner_marketingmiddel", { eq: { planner_id: pl.id } })
        for (const m of lk.filter(l => !["Gefactureerd", "Geannuleerd"].includes(l.status))) {
          await db.patch("planner_marketingmiddel", m.id, { status: "Geannuleerd" })
        }
      }
      // Bij pre-actieve statussen: middelen volgen de plannerstatus
      if (["Concept", "Voorstel", "Ingediend"].includes(ns)) {
        const lk = await db.get("planner_marketingmiddel", { eq: { planner_id: pl.id } })
        for (const m of lk.filter(l => ["Concept", "Voorstel", "Ingediend"].includes(l.status))) {
          await db.patch("planner_marketingmiddel", m.id, { status: ns })
        }
      }
      await db.patch("leveranciers_marketing_planner", pl.id, { status: ns })
      toast(`Status → ${ns}`)
      const full = await db.get("leveranciers_marketing_planner", { select: "*,leverancier:leverancier_id(bedrijfsnaam,leveranciernummer,pm_er,level_lp,segment,hoofdgroep,groep,productgroep,relatienummer,betaalwijze,bedrag_dekking,facturatietermijn,referentienummer_factuur,factuurafspraak,contactpersoon_mediaplanner,email_mediaplanner,email_facturatie)", eq: { id: pl.id } })
      setDetail(full[0]); loadPm(pl.id); load()
    } catch (e) { toast(e.message, "error") }
  }

  async function addMiddel(midInfo) {
    try {
      let midId
      const existing = await db.get("marketingmiddel", { eq: { pakketnaam: midInfo.pakketnaam }, limit: 1 })
      if (existing.length > 0) { midId = existing[0].id }
      else {
        const created = await db.post("marketingmiddel", { pakketnaam: midInfo.pakketnaam, rubriek: midInfo.rubriek || "", segment: midInfo.segment || "", tarief: midInfo.tarief || 0, formaat: midInfo.formaat || "", type_campagne: midInfo.rubriek || "" })
        midId = created[0].id
      }
      // Middelen erven de plannerstatus: Concept/Voorstel/Ingediend → zelfde status
      // Alleen als planner Actief is worden ze "Gepland"
      const middelStatus = ["Actief", "Afgerond"].includes(detail.status) ? "Gepland" : detail.status
      const periodes = midInfo.periodes || []
      if (periodes.length === 0) {
        await db.post("planner_marketingmiddel", { planner_id: detail.id, marketingmiddel_id: midId, status: middelStatus, gekozen_formaat: midInfo.formaat || null, gekozen_tarief: midInfo.tarief || null, gekozen_periode: null, startdatum: null, deadline: null, thema_campagne: midInfo.thema_campagne || null })
      } else {
        for (const p of periodes) {
          await db.post("planner_marketingmiddel", { planner_id: detail.id, marketingmiddel_id: midId, status: middelStatus, gekozen_formaat: midInfo.formaat || null, gekozen_tarief: midInfo.tarief || null, gekozen_periode: `${p.maand} ${p.jaar}`, startdatum: p.publicatiedatum || null, deadline: p.deadline_leverancier || null, thema_campagne: midInfo.thema_campagne || null })
        }
      }
      toast(`${midInfo.pakketnaam} toegevoegd`); setSelModal(false); loadPm(detail.id)
    } catch (e) { toast(e.message, "error") }
  }

  async function rmMiddel(row) {
    if (!confirm(`"${row.marketingmiddel?.pakketnaam}" verwijderen?`)) return
    try { await db.del("planner_marketingmiddel", row.id); toast("Verwijderd"); loadPm(detail.id) }
    catch (e) { toast(e.message, "error") }
  }

  async function updMiddel(row, data) {
    try {
      await db.patch("planner_marketingmiddel", row.id, data)
      if (tablesOk && data.status && data.status !== row.status) {
        try { await db.post("planner_middel_historie", { planner_middel_id: row.id, actie: "status_gewijzigd", beschrijving: `Status gewijzigd van ${row.status} naar ${data.status}`, oude_waarde: row.status, nieuwe_waarde: data.status, auteur: role === "inkoop" ? "Inkoop" : "Marketing" }) } catch {}
      }
      toast("Bijgewerkt"); loadPm(detail.id)
    } catch (e) { toast(e.message, "error") }
  }

  const getPmFor = pid => allPm.filter(x => x.planner_id === pid)
  const getTotTarief = pid => getPmFor(pid).reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)

  // ── DETAIL VIEW ──
  if (detail) {
    const locked = ["Afgerond", "Geannuleerd"].includes(detail.status)
    const tot = pm.reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)

    return <div>
      <button onClick={() => { setDetail(null); load() }} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#007c31", marginBottom: 20, padding: 0 }}>← Terug</button>

      <Card style={{ padding: 28, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div>
            <Badge status={detail.status} />
            <h2 style={{ fontSize: 24, fontWeight: 700, marginTop: 8 }}>{detail.titel}</h2>
            <div style={{ display: "flex", gap: 20, marginTop: 10, fontSize: 13, color: "#525252" }}>
              <span><strong style={{ color: "#171717" }}>{detail.leverancier?.bedrijfsnaam}</strong> #{detail.leverancier?.leveranciernummer}</span>
              <span>{detail.type}</span>
            </div>
          </div>
          {/* Status workflow buttons */}
          {!isMkt && !locked && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {detail.status === "Concept" && <Btn small style={{ color: "#3730A3", borderColor: "#3730A3" }} onClick={() => chgStatus(detail, "Voorstel")}>→ Voorstel</Btn>}
            {detail.status === "Voorstel" && <Btn small style={{ color: "#1E40AF", borderColor: "#1E40AF" }} onClick={() => chgStatus(detail, "Concept")}>→ Concept</Btn>}
            {(detail.status === "Concept" || detail.status === "Ingediend" || detail.status === "Voorstel") && <Btn small primary onClick={() => chgStatus(detail, "Actief")}>Activeren</Btn>}
            {detail.status === "Actief" && <Btn small onClick={() => chgStatus(detail, "Afgerond")} style={{ color: "#7B1FA2", borderColor: "#7B1FA2" }}>Afronden</Btn>}
            {!["Afgerond", "Geannuleerd"].includes(detail.status) && <Btn small danger onClick={() => chgStatus(detail, "Geannuleerd")}>Annuleren</Btn>}
          </div>}
        </div>
      </Card>

      {(() => {
        const actief = pm.filter(r => r.status !== "Geannuleerd")
        const totActief = actief.reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)
        const gefactureerd = pm.filter(r => r.status === "Gefactureerd").reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)
        const nogTeFactureren = pm.filter(r => r.status === "Te factureren").reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)
        return <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
          <StatCard label="Middelen" value={`${actief.length} / ${pm.length}`} delay={0} />
          <StatCard label="Totaal tarief" value={`€${fmt(totActief)}`} delay={50} />
          <StatCard label="Nog te factureren" value={`€${fmt(nogTeFactureren)}`} delay={100} />
          <StatCard label="Gefactureerd" value={`€${fmt(gefactureerd)}`} delay={150} />
        </div>
      })()}

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", borderBottom: "1px solid #e5e5e5" }}>
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Middelen <span style={{ color: "#a3a3a3", fontWeight: 400 }}>({pm.length})</span></h3>
          {!isMkt && !locked && <Btn small primary onClick={() => setSelModal(true)}>+ Toevoegen</Btn>}
        </div>
        <GroupedMiddelen items={pm} locked={locked} plannerStatus={detail.status} onUpdate={updMiddel} onRemove={rmMiddel} toast={toast} tablesOk={tablesOk} isMkt={isMkt} />
      </Card>

      {selModal && <SelModal onSelect={addMiddel} onClose={() => setSelModal(false)} existing={pm.map(r => r.gekozen_formaat ? r.marketingmiddel?.pakketnaam + ":" + r.gekozen_formaat : r.marketingmiddel?.pakketnaam)} toast={toast} leverancierLevel={detail?.leverancier?.level_lp} />}
    </div>
  }

  // ── LIST VIEW ──
  const toggleExpand = id => setExpanded(p => ({ ...p, [id]: !p[id] }))
  const allExpanded = filtered.length > 0 && filtered.every(p => expanded[p.id])
  const toggleAll = () => { const next = !allExpanded; const e = {}; filtered.forEach(p => { e[p.id] = next }); setExpanded(e) }

  // Collect unique middel names for filter
  const middelNamen = [...new Set(allPm.map(m => m.marketingmiddel?.pakketnaam).filter(Boolean))].sort()

  // Filter planners by middel if selected
  const middelFiltered = f.middel
    ? filtered.filter(p => allPm.some(m => m.planner_id === p.id && m.marketingmiddel?.pakketnaam === f.middel))
    : filtered

  // Build full row data for exports (leverancier + planner + middel)
  function buildExportRows(statusFilter) {
    const rows = []
    middelFiltered.forEach(p => {
      const lev = p.leverancier || {}
      const mm = getPmFor(p.id).filter(m => statusFilter ? statusFilter.includes(m.status) : true)
      mm.forEach(m => {
        rows.push({
          planner_titel: p.titel, planner_status: p.status, planner_type: p.type,
          lev_bedrijfsnaam: lev.bedrijfsnaam, lev_nummer: lev.leveranciernummer, lev_pm: pmNaam(lev.pm_er), lev_level: lev.level_lp, lev_segment: lev.segment, lev_hoofdgroep: lev.hoofdgroep, lev_groep: lev.groep, lev_productgroep: lev.productgroep, lev_relatienummer: lev.relatienummer, lev_betaalwijze: lev.betaalwijze, lev_dekking: lev.bedrag_dekking, lev_facturatietermijn: lev.facturatietermijn, lev_referentienummer: lev.referentienummer_factuur, lev_factuurafspraak: lev.factuurafspraak, lev_contactpersoon: lev.contactpersoon_mediaplanner, lev_email_mediaplanner: lev.email_mediaplanner, lev_email_facturatie: lev.email_facturatie,
          middel_naam: m.marketingmiddel?.pakketnaam, middel_formaat: m.gekozen_formaat, middel_periode: m.gekozen_periode, middel_tarief: Number(m.gekozen_tarief || m.marketingmiddel?.tarief || 0), middel_status: m.status, middel_startdatum: m.startdatum, middel_deadline: m.deadline, middel_rubriek: m.marketingmiddel?.rubriek, middel_segment: m.marketingmiddel?.segment, middel_thema: m.thema_campagne, middel_formaat_overschreven: m.formaat_overschreven, middel_tarief_overschreven: m.tarief_overschreven
        })
      })
    })
    return rows
  }

  const EXPORT_HEADERS = ["Planner titel", "Planner status", "Planner type", "Leverancier", "Lev. nummer", "PM", "Level", "Segment (lev)", "Hoofdgroep", "Groep", "Productgroep", "Relatienummer", "Betaalwijze", "Dekking (EUR)", "Facturatietermijn", "Ref.nr factuur", "Factuurafspraak", "Contactpersoon", "Email mediaplanner", "Email facturatie", "Middel naam", "Formaat", "Periode", "Tarief (EUR)", "Status middel", "Startdatum", "Deadline", "Rubriek (middel)", "Segment (middel)", "Thema/campagne", "Formaat overschreven", "Tarief overschreven"]

  function rowToArray(r) {
    return [r.planner_titel, r.planner_status, r.planner_type, r.lev_bedrijfsnaam, r.lev_nummer, r.lev_pm, r.lev_level, r.lev_segment, r.lev_hoofdgroep, r.lev_groep, r.lev_productgroep, r.lev_relatienummer, r.lev_betaalwijze, r.lev_dekking, r.lev_facturatietermijn, r.lev_referentienummer, r.lev_factuurafspraak, r.lev_contactpersoon, r.lev_email_mediaplanner, r.lev_email_facturatie, r.middel_naam, r.middel_formaat, r.middel_periode, r.middel_tarief, r.middel_status, r.middel_startdatum, r.middel_deadline, r.middel_rubriek, r.middel_segment, r.middel_thema, r.middel_formaat_overschreven ? "Ja" : "", r.middel_tarief_overschreven ? "Ja" : ""]
  }

  async function doExport(type) {
    const label = { overview: "Planners overzicht", facturatie: "Facturatie", creditering: "Creditering", doorbelasting: "Doorbelasting" }[type]
    toast(`${label} export wordt voorbereid...`)
    try {
      const XLSX = await import("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm")
      const wb = XLSX.utils.book_new()
      const date = new Date().toISOString().slice(0, 10)

      if (type === "overview") {
        // Alle middelen, geen statusfilter
        const rows = buildExportRows(null)
        const ws = XLSX.utils.aoa_to_sheet([EXPORT_HEADERS, ...rows.map(rowToArray)])
        ws["!cols"] = EXPORT_HEADERS.map(() => ({ wch: 18 }))
        XLSX.utils.book_append_sheet(wb, ws, "Alle middelen")
        XLSX.writeFile(wb, `planners_overzicht_${date}.xlsx`)
      } else if (type === "facturatie") {
        const rows = buildExportRows(["Te factureren"])
        if (!rows.length) { toast("Geen middelen met status 'Te factureren' gevonden", "error"); return }
        const ws = XLSX.utils.aoa_to_sheet([EXPORT_HEADERS, ...rows.map(rowToArray)])
        ws["!cols"] = EXPORT_HEADERS.map(() => ({ wch: 18 }))
        XLSX.utils.book_append_sheet(wb, ws, "Te factureren")
        XLSX.writeFile(wb, `facturatie_export_${date}.xlsx`)
      } else if (type === "creditering") {
        const rows = buildExportRows(["Te factureren"])
        if (!rows.length) { toast("Geen middelen met status 'Te factureren' gevonden", "error"); return }
        const ws = XLSX.utils.aoa_to_sheet([EXPORT_HEADERS, ...rows.map(rowToArray)])
        ws["!cols"] = EXPORT_HEADERS.map(() => ({ wch: 18 }))
        XLSX.utils.book_append_sheet(wb, ws, "Creditering")
        XLSX.writeFile(wb, `creditering_export_${date}.xlsx`)
      } else if (type === "doorbelasting") {
        const rows = buildExportRows(["Gefactureerd"])
        if (!rows.length) { toast("Geen middelen met status 'Gefactureerd' gevonden", "error"); return }
        const ws = XLSX.utils.aoa_to_sheet([EXPORT_HEADERS, ...rows.map(rowToArray)])
        ws["!cols"] = EXPORT_HEADERS.map(() => ({ wch: 18 }))
        XLSX.utils.book_append_sheet(wb, ws, "Doorbelasting")
        XLSX.writeFile(wb, `doorbelasting_export_${date}.xlsx`)
      }
      toast(`${label} export gedownload`)
      setExportModal(false)
    } catch (e) { toast("Export mislukt: " + e.message, "error") }
  }

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>Planners{isMkt && <span style={{ fontSize: 12, color: "#a3a3a3", fontWeight: 400 }}> (read-only)</span>}</h2>
        <p style={{ fontSize: 13, color: "#a3a3a3", marginTop: 2 }}>{middelFiltered.length} planners</p>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <Btn onClick={() => setExportModal(true)}>Export (.xlsx)</Btn>
        {!isMkt && <Btn primary onClick={() => setModal(true)}>+ Nieuwe planner</Btn>}
      </div>
    </div>

    <Filters vals={f} onChange={(k, v) => setF(p => ({ ...p, [k]: v }))} defs={[
      { key: "status", placeholder: "Status", opts: PLANNER_STATUSES },
      { key: "type", placeholder: "Type", opts: tps.length ? tps : ["Jaarafspraak", "Campagne", "Incidenteel"] },
      { key: "middel", placeholder: "Middel", opts: middelNamen },
      { key: "hoofdgroep", placeholder: "Hoofdgroep", opts: levHoofdgroepen.map(String) },
      { key: "groep", placeholder: "Groep", opts: levGroepen.map(String) },
      { key: "productgroep", placeholder: "Productgroep", opts: levProductgroepen },
      { key: "segment", placeholder: "Segment", opts: levSegmenten }
    ]} />

    {!loading && middelFiltered.length > 0 && (() => {
      const totTarief = middelFiltered.reduce((s, p) => s + getTotTarief(p.id), 0)
      const filteredPm = allPm.filter(r => middelFiltered.some(p => p.id === r.planner_id))
      const gefactureerd = filteredPm.filter(r => r.status === "Gefactureerd").reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)
      const nogTeFactureren = filteredPm.filter(r => r.status === "Te factureren").reduce((s, r) => s + Number(r.gekozen_tarief || r.marketingmiddel?.tarief || 0), 0)
      return <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr) repeat(3,1fr)", gap: 10, marginBottom: 20 }}>
        <Stat label="Totaal planners" value={middelFiltered.length} />
        <Stat label="Actief" value={middelFiltered.filter(p => p.status === "Actief").length} />
        <Stat label="Totaal middelen" value={middelFiltered.reduce((s, p) => s + (counts[p.id] || 0), 0)} />
        <Stat label="Totaal tarief" value={"€" + fmt(totTarief)} />
        <Stat label="Nog te factureren" value={"€" + fmt(nogTeFactureren)} />
        <Stat label="Gefactureerd" value={"€" + fmt(gefactureerd)} />
      </div>
    })()}

    {loading
      ? <Card style={{ padding: 0 }}>{[...Array(3)].map((_, i) => <div key={i} style={{ padding: "16px 20px", borderBottom: "1px solid #e5e5e5" }}><div style={{ background: "linear-gradient(90deg,#f5f5f5 25%,#e5e5e5 50%,#f5f5f5 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite", borderRadius: 4, height: 16, width: "50%", marginBottom: 6 }} /><div style={{ background: "linear-gradient(90deg,#f5f5f5 25%,#e5e5e5 50%,#f5f5f5 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite", borderRadius: 4, height: 16, width: "25%" }} /></div>)}</Card>
      : middelFiltered.length === 0 ? <Card><Empty text="Geen planners gevonden" /></Card>
      : <Card style={{ padding: 0 }}>
        <table>
          <thead><tr>
            <Th><button onClick={toggleAll} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "#a3a3a3", padding: "2px 4px" }} title={allExpanded ? "Alles inklappen" : "Alles uitklappen"}>{allExpanded ? "▾" : "▸"}</button></Th>
            <Th>Titel</Th><Th>Leverancier</Th><Th>Type</Th><Th>Status</Th><Th>Middelen</Th><Th>Tarief</Th><Th></Th>
          </tr></thead>
          <tbody>{middelFiltered.map(p => {
            const isOpen = expanded[p.id]
            const pItems = getPmFor(p.id)
            return <React.Fragment key={p.id}>
              <tr style={{ borderBottom: isOpen ? "none" : "1px solid #e5e5e5", background: isOpen ? "rgba(0,124,49,.04)" : "transparent" }}>
              <td style={{ padding: "10px 6px 10px 14px", width: 30 }}>
                <button onClick={() => toggleExpand(p.id)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#a3a3a3", transform: isOpen ? "rotate(90deg)" : "rotate(0)", transition: "transform .15s", padding: "2px 4px" }}>›</button>
              </td>
              <Td bold style={{ cursor: "pointer" }}><span onClick={() => setDetail(p)}>{p.titel}</span></Td>
              <Td>{p.leverancier?.bedrijfsnaam || "—"}</Td>
              <Td>{p.type}</Td>
              <Td><Badge status={p.status} /></Td>
              <Td mono>{counts[p.id] || 0}</Td>
              <Td mono>€{fmt(getTotTarief(p.id))}</Td>
              <Td style={{ width: 40 }}><Btn small onClick={() => setDetail(p)}>→</Btn></Td>
            </tr>
            {isOpen && <tr style={{ borderBottom: "1px solid #e5e5e5" }}>
              <td colSpan={8} style={{ padding: 0 }}>
                <div style={{ background: "#fafafa", borderTop: "1px solid #e5e5e5" }}>
                  {pItems.length === 0
                    ? <div style={{ padding: "12px 44px", fontSize: 12, color: "#a3a3a3" }}>Geen middelen gekoppeld</div>
                    : <table style={{ tableLayout: "fixed" }}>
                      <colgroup><col style={{ width: "28%" }} /><col style={{ width: "10%" }} /><col style={{ width: "18%" }} /><col style={{ width: "14%" }} /><col style={{ width: "14%" }} /><col style={{ width: "16%" }} /></colgroup>
                      <thead><tr>{["Middel", "Formaat", "Periode", "Deadline", "Tarief", "Status"].map(h => <th key={h} style={{ textAlign: "left", padding: "6px 14px", fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", color: "#a3a3a3", borderBottom: "1px solid #e5e5e5" }}>{h}</th>)}</tr></thead>
                      <tbody>{pItems.map((item, ii) => {
                        const dlP = item.deadline && new Date(item.deadline) < new Date()
                        return <tr key={item.id} style={{ borderBottom: ii < pItems.length - 1 ? "1px solid #e5e5e5" : "none" }}>
                          <td style={{ padding: "8px 14px", fontSize: 13, fontWeight: 500 }}>{item.marketingmiddel?.pakketnaam}</td>
                          <td style={{ padding: "8px 14px", fontSize: 12, color: item.gekozen_formaat ? "#3b82f6" : "#a3a3a3", fontWeight: item.gekozen_formaat ? 600 : 400 }}>{item.gekozen_formaat || "—"}</td>
                          <td style={{ padding: "8px 14px", fontSize: 12, color: "#525252" }}>{item.gekozen_periode || (item.startdatum ? fmtD(item.startdatum) : "—")}</td>
                          <td style={{ padding: "8px 14px", fontSize: 12 }}>{item.deadline ? <span style={{ color: dlP ? "#ef4444" : "#f59e0b", fontWeight: 600 }}>{fmtD(item.deadline)}</span> : "—"}</td>
                          <td style={{ padding: "8px 14px", fontSize: 12, fontFamily: "'JetBrains Mono',monospace" }}>€{fmt(item.gekozen_tarief || item.marketingmiddel?.tarief || 0)}</td>
                          <td style={{ padding: "8px 14px" }}><Badge status={item.status} /></td>
                        </tr>
                      })}</tbody>
                    </table>}
                </div>
              </td>
            </tr>}
            </React.Fragment>
          })}</tbody>
        </table>
      </Card>}

    {modal && <PlannerForm levs={levs} onSave={create} onClose={() => setModal(false)} />}

    {exportModal && <Modal title="Exporteren naar Excel" onClose={() => setExportModal(false)}>
      {(() => {
        const teFactureren = allPm.filter(r => middelFiltered.some(p => p.id === r.planner_id) && r.status === "Te factureren").length
        const gefactureerd = allPm.filter(r => middelFiltered.some(p => p.id === r.planner_id) && r.status === "Gefactureerd").length
        const totaal = allPm.filter(r => middelFiltered.some(p => p.id === r.planner_id)).length
        return <div style={{ display: "grid", gap: 10 }}>
          {[
            { type: "overview", label: "Overzicht", desc: `Alle ${totaal} middelen over ${middelFiltered.length} planners`, icon: "📋", count: totaal },
            { type: "facturatie", label: "Facturatie", desc: "Middelen met status 'Te factureren'", icon: "💰", count: teFactureren },
            { type: "creditering", label: "Creditering", desc: "Middelen met status 'Te factureren'", icon: "↩️", count: teFactureren },
            { type: "doorbelasting", label: "Doorbelasting", desc: "Middelen met status 'Gefactureerd'", icon: "📤", count: gefactureerd }
          ].map(e => <button key={e.type} onClick={() => doExport(e.type)} disabled={e.count === 0} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", border: "1.5px solid #e5e5e5", borderRadius: 8, background: e.count === 0 ? "#fafafa" : "#fff", cursor: e.count === 0 ? "not-allowed" : "pointer", textAlign: "left", opacity: e.count === 0 ? 0.5 : 1, transition: "border-color .1s" }}
            onMouseEnter={ev => { if (e.count > 0) ev.currentTarget.style.borderColor = "#007c31" }} onMouseLeave={ev => ev.currentTarget.style.borderColor = "#e5e5e5"}>
            <span style={{ fontSize: 24 }}>{e.icon}</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{e.label} <span style={{ fontWeight: 400, color: "#a3a3a3", fontSize: 12 }}>({e.count} middelen)</span></div>
              <div style={{ fontSize: 12, color: "#737373", marginTop: 2 }}>{e.desc}</div>
            </div>
          </button>)}
        </div>
      })()}
    </Modal>}
  </div>
}

// ─── Planner creation form ──────────────────────────────────
function PlannerForm({ levs, onSave, onClose }) {
  const [d, setD] = useState({ titel: "", type: "Jaarafspraak", leverancier_id: "", status: "Concept" })
  const [q, setQ] = useState("")
  const ok = d.titel && d.type && d.leverancier_id
  const fl = levs.filter(l => l.bedrijfsnaam.toLowerCase().includes(q.toLowerCase()) || String(l.leveranciernummer).includes(q))
  const sel = levs.find(l => l.id === d.leverancier_id)

  return <Modal title="Nieuwe planner" onClose={onClose}>
    <Field label="Titel" required><input value={d.titel} onChange={e => setD(p => ({ ...p, titel: e.target.value }))} placeholder="Bijv. Jaarplan Schneider 2026" /></Field>
    <Field label="Type" required><select value={d.type} onChange={e => setD(p => ({ ...p, type: e.target.value }))}><option>Jaarafspraak</option><option>Campagne</option><option>Incidenteel</option></select></Field>
    <Field label="Initiële status">
      <div style={{ display: "flex", gap: 8 }}>
        {[{ v: "Concept", l: "Concept", desc: "Leverancier vult zelf in" }, { v: "Voorstel", l: "Voorstel", desc: "Inkoop maakt voorstel" }].map(o => (
          <button key={o.v} onClick={() => setD(p => ({ ...p, status: o.v }))}
            style={{ flex: 1, padding: "10px 14px", borderRadius: 6, border: `1.5px solid ${d.status === o.v ? "#007c31" : "#e5e5e5"}`, background: d.status === o.v ? "#e9f5ee" : "#fff", cursor: "pointer", textAlign: "left" }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: d.status === o.v ? "#005a23" : "#525252" }}>{o.l}</div>
            <div style={{ fontSize: 11, color: "#a3a3a3", marginTop: 2 }}>{o.desc}</div>
          </button>
        ))}
      </div>
    </Field>
    <Field label="Leverancier" required>
      <input placeholder="Zoek op naam of nummer..." value={q} onChange={e => { setQ(e.target.value); if (!e.target.value) setD(p => ({ ...p, leverancier_id: "" })) }} />
      {sel && !q && <div style={{ marginTop: 6, fontSize: 13, color: "#007c31", fontWeight: 600 }}>✓ {sel.bedrijfsnaam}</div>}
      {q && <div style={{ border: "1.5px solid #e5e5e5", borderRadius: 5, maxHeight: 180, overflow: "auto", marginTop: 6 }}>
        {fl.length === 0 ? <div style={{ padding: "10px 14px", fontSize: 13, color: "#a3a3a3" }}>Geen resultaten</div>
          : fl.map(l => <div key={l.id} onClick={() => { setD(p => ({ ...p, leverancier_id: l.id })); setQ("") }} style={{ padding: "10px 14px", cursor: "pointer", fontSize: 13, borderBottom: "1px solid #e5e5e5" }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(0,124,49,.04)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
            <strong>{l.bedrijfsnaam}</strong> <span style={{ color: "#a3a3a3", fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>#{l.leveranciernummer}</span>
          </div>)}
      </div>}
    </Field>
    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20, paddingTop: 16, borderTop: "1px solid #e5e5e5" }}>
      <Btn onClick={onClose}>Annuleren</Btn><Btn primary disabled={!ok} onClick={() => onSave(d)}>Aanmaken</Btn>
    </div>
  </Modal>
}
