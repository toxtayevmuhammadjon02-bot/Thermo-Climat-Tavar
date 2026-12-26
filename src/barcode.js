// EAN-13 shtrix-kod (SVG) - tashqi kutubxonasiz
const L = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
]
const PARITY = [
  'LLLLLL',
  'LLGLGG',
  'LLGGLG',
  'LLGGGL',
  'LGLLGG',
  'LGGLLG',
  'LGGGLL',
  'LGLGLG',
  'LGLGGL',
  'LGGLGL',
]
const inv = (s) => [...s].map((c) => (c === '1' ? '0' : '1')).join('')

export function validEan13(code) {
  if (!/^\d{13}$/.test(code ?? '')) return false
  const sum = [...code.slice(0, 12)].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === Number(code[12])
}

export function ean13Bits(code) {
  const d = [...code].map(Number)
  const left = d
    .slice(1, 7)
    .map((n, i) => (PARITY[d[0]][i] === 'L' ? L[n] : [...inv(L[n])].reverse().join('')))
  const right = d.slice(7).map((n) => inv(L[n]))
  return '101' + left.join('') + '01010' + right.join('') + '101'
}

export function makeBarcode(n) {
  const base = '20' + String(n).padStart(10, '0').slice(-10)
  const sum = [...base].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0)
  return base + ((10 - (sum % 10)) % 10)
}
