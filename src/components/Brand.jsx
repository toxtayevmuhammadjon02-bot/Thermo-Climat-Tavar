export function Mark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
      {[0, 90, 180, 270].map((a) => (
        <path
          key={a}
          transform={'rotate(' + a + ' 20 20)'}
          d="M19 18C16 10 19 2 26 2H36L30 10C23 10 21 14 19 18Z"
        />
      ))}
      <circle cx="20" cy="20" r="3.5" />
    </svg>
  )
}
export function Brand() {
  return (
    <div className="brand">
      <Mark />
      <b>Thermo Climat</b>
      <small>ERP</small>
    </div>
  )
}
