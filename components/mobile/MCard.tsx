/** Kasten wie in den Bereichen. Mit `zu` startet er zugeklappt. */
export function MCard({ label, action, zu, farbe, children }: { label: string; action?: React.ReactNode; zu?: boolean; farbe?: string; children: React.ReactNode }) {
  const stil = { '--f': farbe } as React.CSSProperties
  if (zu !== undefined) {
    return (
      <details className="g-kasten g-klapp" style={stil} open={!zu}>
        <summary>{label}</summary>
        {action && <div style={{ marginBottom: 10 }}>{action}</div>}
        {children}
      </details>
    )
  }
  return (
    <section className="g-kasten" style={stil}>
      <h2>{label}</h2>
      {action && <div style={{ marginBottom: 10 }}>{action}</div>}
      {children}
    </section>
  )
}
