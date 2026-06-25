export default function Btn({ children, primary, danger, small, ghost, disabled, onClick, style: sx = {} }) {
  const base = { display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "Arial,sans-serif", fontWeight: 600, cursor: disabled ? "default" : "pointer", border: "none", transition: "all .15s", borderRadius: small ? 5 : 6, padding: small ? "6px 12px" : "9px 18px", fontSize: small ? 13 : 14, opacity: disabled ? 0.45 : 1 }
  const v = primary ? { background: "#007c31", color: "#fff", boxShadow: "0 1px 3px rgba(0,132,61,.2)" }
    : danger ? { background: "transparent", color: "#ef4444", border: "1.5px solid #ef4444" }
    : ghost ? { background: "transparent", color: "#a3a3a3", border: "none", padding: small ? "4px 8px" : "7px 14px" }
    : { background: "#fff", color: "#525252", border: "1.5px solid #e5e5e5", boxShadow: "0 1px 2px rgba(0,0,0,.05)" }
  return <button style={{ ...base, ...v, ...sx }} disabled={disabled} onClick={onClick}>{children}</button>
}
