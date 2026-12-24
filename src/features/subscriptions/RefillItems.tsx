export type RefillProps = {
  lines: { id: number; name: string; quantity: number }[]
  total: string
  label: string
  less: string
  more: string
  change: (id: number, delta: number) => void
}
export function RefillItems({ lines, total, label, more, less, change }: RefillProps) {
  return (
    <>
      {lines.map(({ id, name, quantity }) => (
        <div key={id} className="ccLine">
          <span>{name}</span>
          <div className="qty">
            <button type="button" aria-label={less + ' ' + name} onClick={() => change(id, -1)}>
              −
            </button>
            <output>{quantity}</output>
            <button
              type="button"
              aria-label={more + ' ' + name}
              disabled={quantity >= 99}
              onClick={() => change(id, 1)}
            >
              +
            </button>
          </div>
        </div>
      ))}
      <div className="ccLine">
        <span>{label}</span>
        <b>{total}</b>
      </div>
    </>
  )
}
