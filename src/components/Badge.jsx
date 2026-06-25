import { STATUS_COLORS } from '../helpers.js'

export default function Badge({ children, status }) {
  const key = status || children
  const c = STATUS_COLORS[key] || { bg: "#F3F4F6", fg: "#6B7280" }
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px 3px 8px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: c.bg, color: c.fg, whiteSpace: "nowrap" }}>
    <span style={{ width: 6, height: 6, borderRadius: 99, background: c.fg, flexShrink: 0 }} />
    {key}
  </span>
}
