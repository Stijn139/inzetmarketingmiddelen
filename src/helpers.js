// ─── STATUS KLEUREN ─────────────────────────────────────────
export const STATUS_COLORS = {
  // Planner statuses
  Concept: { bg: "#DBEAFE", fg: "#1E40AF" },
  Voorstel: { bg: "#E0E7FF", fg: "#3730A3" },
  Ingediend: { bg: "#FFF7ED", fg: "#9A3412" },
  Actief: { bg: "#E6F5ED", fg: "#007A36" },
  Afgerond: { bg: "#F3E5F5", fg: "#7B1FA2" },
  Geannuleerd: { bg: "#FEE2E2", fg: "#991B1B" },
  // Middel statuses
  Gepland: { bg: "#FAEEDA", fg: "#BA7517" },
  "Content aangevraagd": { bg: "#FEF3C7", fg: "#92400E" },
  "Content ontvangen": { bg: "#E0F2FE", fg: "#0369A1" },
  "In uitvoering": { bg: "#E6F5ED", fg: "#007A36" },
  "Te factureren": { bg: "#FFF7ED", fg: "#C2410C" },
  Gefactureerd: { bg: "#F1F5F9", fg: "#475569" },
}

export const TYPE_COLORS = {
  "Introductie / Assortiment": { bg: "#E8F5E9", fg: "#2E7D32" },
  "Introductie /  Assortiment": { bg: "#E8F5E9", fg: "#2E7D32" },
  "Introductie": { bg: "#E8F5E9", fg: "#2E7D32" },
  "Thema: inspelen op actualiteiten": { bg: "#FFF3E0", fg: "#E65100" },
  "Thema: inspelen op actualiteiten en trends": { bg: "#FFF3E0", fg: "#E65100" },
  "Actie": { bg: "#E3F2FD", fg: "#1565C0" },
  "Actie / Sparen": { bg: "#E0F7FA", fg: "#00838F" },
  "Assortiment / Conversie": { bg: "#F3E5F5", fg: "#7B1FA2" },
}

// ─── PLANNER STATUS LIJST ───────────────────────────────────
export const PLANNER_STATUSES = ["Concept", "Voorstel", "Ingediend", "Actief", "Afgerond", "Geannuleerd"]
export const MIDDEL_STATUSES = ["Gepland", "Content aangevraagd", "Content ontvangen", "In uitvoering", "Te factureren", "Gefactureerd", "Geannuleerd"]

// ─── FORMATTERS ─────────────────────────────────────────────
export const fmt = n => Number(n || 0).toLocaleString("nl-NL", { style: "currency", currency: "EUR", minimumFractionDigits: 0 })
export const fmtN = n => Number(n || 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fmtDate = d => { if (!d) return "—"; return new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" }) }
export const fmtD = d => { if (!d) return null; const p = d.split("-"); return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : d }
export const fmtTs = ts => { if (!ts) return ""; const d = new Date(ts); return d.toLocaleDateString("nl-NL", { day: "2-digit", month: "short" }) + " " + d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }) }
export const isOverdue = d => d && new Date(d) < new Date()
export const daysUntil = d => { if (!d) return null; return Math.ceil((new Date(d) - new Date()) / 86400000) }

export function dlColor(d) {
  if (!d) return null
  const days = daysUntil(d)
  if (days < 0) return { bg: "#FCEBEB", fg: "#A32D2D", label: fmtD(d) + " !" }
  if (days < 30) return { bg: "#FAEEDA", fg: "#BA7517", label: fmtD(d) }
  return { bg: "#E1F5EE", fg: "#0F6E56", label: fmtD(d) }
}
