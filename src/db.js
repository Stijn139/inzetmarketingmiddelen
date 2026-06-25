import { supabase } from './supabase.js'

const SB_URL = import.meta.env.VITE_SUPABASE_URL
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const hdrs = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" }

export const db = {
  async get(table, opts = {}) {
    let url = `${SB_URL}/rest/v1/${table}?select=${encodeURIComponent(opts.select || "*")}`
    if (opts.eq) Object.entries(opts.eq).forEach(([k, v]) => { if (v != null && v !== "") url += `&${k}=eq.${encodeURIComponent(v)}` })
    if (opts.order) url += `&order=${opts.order}`
    if (opts.limit) url += `&limit=${opts.limit}`
    const r = await fetch(url, { headers: hdrs })
    if (!r.ok) throw new Error(await r.text())
    return r.json()
  },
  async post(table, data) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}`, { method: "POST", headers: { ...hdrs, Prefer: "return=representation" }, body: JSON.stringify(data) })
    if (!r.ok) throw new Error(await r.text())
    return r.json()
  },
  async patch(table, id, data) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}?id=eq.${id}`, { method: "PATCH", headers: { ...hdrs, Prefer: "return=representation" }, body: JSON.stringify(data) })
    if (!r.ok) throw new Error(await r.text())
    return r.json()
  },
  async del(table, id) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", headers: hdrs })
    if (!r.ok) throw new Error(await r.text())
  }
}
