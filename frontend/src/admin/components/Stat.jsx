export function Stat({ label, value, hint }) {
  return <div className="stat"><small>{label}</small><b>{value}</b>{hint && <span>{hint}</span>}</div>;
}
