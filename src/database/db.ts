import Dexie, { type Table } from 'dexie'

export interface Product {
  id?: number
  barcode: string
  name: string
  category: string
  buyPrice: number
  sellPrice: number
  stock: number
}

export interface Category {
  id?: number
  name: string
}

export interface PurchaseItem {
  productId: number
  barcode: string
  productName: string
  quantity: number
  buyPrice: number
  subtotal: number
}

export interface Purchase {
  id?: number
  invoiceNumber: string
  supplierName: string
  date: string
  total: number
  items: PurchaseItem[]
}

export interface Supplier {
  id?: number
  name: string
  phone: string
  address: string
}

export interface Customer {
  id?: number
  name: string
  phone: string
  address: string
  createdAt: string
}

export interface SaleItem {
  productId: number
  barcode: string
  productName: string
  quantity: number
  sellPrice: number
  buyPrice: number
  subtotal: number
}

export interface Sale {
  id?: number
  invoiceNumber: string
  date: string
  customerName: string
  items: SaleItem[]
  subtotal: number
  discount: number
  total: number
  payment: number
  change: number
  paymentMethod: 'Tunai' | 'QRIS' | 'Transfer' | 'Non-Tunai'
  shiftId?: number
}

export interface PendingSale {
  id?: number
  invoiceNumber: string
  date: string
  customerName: string
  items: SaleItem[]
  subtotal: number
  discount: number
  total: number
}


export interface OperationalExpense {
  id?: number
  date: string
  category: string
  description: string
  amount: number
  shiftId?: number
}

export interface Shift {
  id?: number
  cashierUserId?: number
  cashierName: string
  openedAt: string
  openingCash: number

  closedAt?: string
  closingCash?: number

  cashSales?: number
  qrisSales?: number
  transferSales?: number
  legacyNonCashSales?: number
  nonCashSales?: number
  totalSales?: number
  operationalExpenses?: number

  expectedCash?: number
  cashDifference?: number

  status: 'Open' | 'Closed'
}

export interface User {
  id?: number
  name: string
  username: string
  pin: string
  salt: string
  role: 'Owner' | 'Cashier'
  active: boolean
  createdAt: string
}

export interface StoreSettings {
  id?: number
  businessName: string
  address: string
  phone: string
  email: string
  footer: string
  logo: string
}

class MinimarketDatabase extends Dexie {
  products!: Table<Product, number>
  categories!: Table<Category, number>
  purchases!: Table<Purchase, number>
  suppliers!: Table<Supplier, number>
  customers!: Table<Customer, number>
  sales!: Table<Sale, number>
  pendingSales!: Table<PendingSale, number>
  operationalExpenses!: Table<OperationalExpense, number>
  shifts!: Table<Shift, number>
  users!: Table<User, number>
  settings!: Table<StoreSettings, number>

  constructor() {
    super('MinimarketPOS')

    this.version(1).stores({
      products: '++id, barcode, name, category'
    })

    this.version(2).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name'
    })

    this.version(3).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName'
    })

    this.version(4).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name'
    })

    this.version(5).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name',
      customers: '++id, name, phone'
    })

    this.version(6).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name',
      customers: '++id, name, phone',
      sales: '++id, &invoiceNumber, date, customerName'
    })

    this.version(7).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name',
      customers: '++id, name, phone',
      sales: '++id, &invoiceNumber, date, customerName',
      pendingSales: '++id, &invoiceNumber, date, customerName'
    })

    this.version(8).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name',
      customers: '++id, name, phone',
      sales: '++id, &invoiceNumber, date, customerName',
      pendingSales: '++id, &invoiceNumber, date, customerName',
      operationalExpenses: '++id, date, category'
    })
    this.version(9).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name',
      customers: '++id, name, phone',
      sales: '++id, &invoiceNumber, date, customerName',
      pendingSales: '++id, &invoiceNumber, date, customerName',
      operationalExpenses: '++id, date, category',
      shifts: '++id, status, openedAt, closedAt'
    })
    this.version(10).stores({
    products: '++id, barcode, name, category',
    categories: '++id, &name',
    purchases: '++id, &invoiceNumber, date, supplierName',
    suppliers: '++id, &name',
    customers: '++id, name, phone',
    sales: '++id, &invoiceNumber, date, customerName, shiftId',
    pendingSales: '++id, &invoiceNumber, date, customerName',
    operationalExpenses: '++id, date, category',
    shifts: '++id, status, openedAt, closedAt'
    })

this.version(11).stores({
  products: '++id, barcode, name, category',
  categories: '++id, &name',
  purchases: '++id, &invoiceNumber, date, supplierName',
  suppliers: '++id, &name',
  customers: '++id, name, phone',
  sales: '++id, &invoiceNumber, date, customerName, shiftId',
  pendingSales: '++id, &invoiceNumber, date, customerName',
  operationalExpenses: '++id, date, category',
  shifts: '++id, status, openedAt, closedAt',
  users: '++id, &username, role, active'
})

    this.version(12).stores({
      products: '++id, barcode, name, category',
      categories: '++id, &name',
      purchases: '++id, &invoiceNumber, date, supplierName',
      suppliers: '++id, &name',
      customers: '++id, name, phone',
      sales: '++id, &invoiceNumber, date, customerName, shiftId',
      pendingSales: '++id, &invoiceNumber, date, customerName',
      operationalExpenses: '++id, date, category',
      shifts: '++id, status, openedAt, closedAt',
      users: '++id, &username, role, active',
      settings: '++id'
    })
  }
}

export const db = new MinimarketDatabase()