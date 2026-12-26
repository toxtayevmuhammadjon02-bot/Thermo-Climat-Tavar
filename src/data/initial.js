// Faqat mashq uchun namunaviy hisoblar. Bunda serverga so‘rov ketmaydi.
export const accounts = [
  { id: 1, role: 'admin', username: 'admin', password: 'admin123' },
  { id: 2, role: 'seller', username: 'sotuvchi', password: 'savdo123' },
]
export function emptyStore() {
  return {
    version: 1,
    revision: 0,
    rate: 12800,
    products: [],
    customers: [],
    suppliers: [],
    sales: [],
    receipts: [],
    expenses: [],
    moves: [],
    payments: [],
  }
}
