import { logo } from './brand'

// Receipts, posters and labels must also work from the offline POS.
export function BrandSeal({ size }: { size: number }) {
  return (
    <img
      className="brandSeal"
      src={logo}
      alt=""
      width={size}
      height={size}
      style={{
        display: 'block',
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'contain',
        marginInline: 'auto',
      }}
    />
  )
}
