import { useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard, ShoppingCart, Package, Tags, Warehouse,
  Truck, Users, Settings, Search, Plus, Pencil,
  Trash2, Minus, X, Save, Receipt, Printer, Banknote,
  CreditCard, History, RefreshCw, Clock, CheckCircle
} from 'lucide-react'

import {
  db,
  type Product,
  type Category,
  type Purchase,
  type PurchaseItem,
  type Supplier,
  type Customer,
  type Sale,
  type SaleItem,
  type PendingSale,
  type OperationalExpense,
  type Shift,
  type User
} from './database/db'

const menus = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Open Shift', icon: Clock },
  { name: 'Close Shift', icon: Banknote },
  { name: 'Riwayat Shift', icon: History },
  { name: 'Kasir / POS', icon: ShoppingCart },
  { name: 'Transaksi Sementara', icon: Clock },
  { name: 'Produk', icon: Package },
  { name: 'Kategori', icon: Tags },
  { name: 'Persediaan', icon: Warehouse },
  { name: 'Pembelian', icon: Truck },
  { name: 'Supplier', icon: Users },
  { name: 'Pelanggan', icon: Users },
  { name: 'Riwayat Penjualan', icon: Receipt },
  { name: 'Biaya Operasional', icon: Banknote },
  { name: 'Laporan Penjualan', icon: History },
  { name: 'Pengaturan', icon: Settings },
  { name: 'Pengaturan Pengguna', icon: Users }
]

const rupiah = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(angka)

const tanggalSekarang = () => new Date().toISOString()
const buatNomor = (prefix: string) => `${prefix}-${Date.now()}`
// HASH PIN PENGGUNA
const hashPIN = async (pin: string, salt: string) => {
  const encoder = new TextEncoder()

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  )

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    key,
    256
  )

  return Array.from(new Uint8Array(bits))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

// MEMBUAT SALT ACAK
const buatSalt = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16))

  return Array.from(bytes)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

export default function App() {
  // LOGIN DAN MANAJEMEN PENGGUNA
  const [currentUser, setCurrentUser] = useState<User | null>(null)

// PEMERIKSAAN HAK AKSES OWNER
const requireOwnerAccess = () => {
  if (currentUser?.role !== 'Owner') {
    alert('Akses ditolak! Fitur ini hanya dapat digunakan oleh Owner.');
    return false;
  }
  return true;
};
  const [users, setUsers] = useState<User[]>([])
  const [isLogin, setIsLogin] = useState(false)
  // FORM LOGIN
const [loginUsername, setLoginUsername] = useState('')
const [loginPIN, setLoginPIN] = useState('')

// FORM SETUP OWNER
const [ownerName, setOwnerName] = useState('')
const [ownerUsername, setOwnerUsername] = useState('')
const [ownerPIN, setOwnerPIN] = useState('')
const [confirmOwnerPIN, setConfirmOwnerPIN] = useState('')

// STATUS SETUP
const [isSetupComplete, setIsSetupComplete] = useState(false)

// FORM TAMBAH AKUN KASIR
const [newCashierName, setNewCashierName] = useState('')
const [newCashierUsername, setNewCashierUsername] = useState('')
const [newCashierPIN, setNewCashierPIN] = useState('')
const [confirmCashierPIN, setConfirmCashierPIN] = useState('')

  const [activeMenu, setActiveMenu] = useState('Dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [pendingSales, setPendingSales] = useState<PendingSale[]>([])
  const [operationalExpenses, setOperationalExpenses] = useState<OperationalExpense[]>([])
  
  // OPEN SHIFT / CLOSE SHIFT
const [shifts, setShifts] = useState<Shift[]>([])
const [activeShift, setActiveShift] = useState<Shift | null>(null)

const [openingCash, setOpeningCash] = useState('')
const [closingCash, setClosingCash] = useState('')
const [cashierName, setCashierName] = useState('')
const [expenseForm, setExpenseForm] = useState({
  date: new Date().toISOString().slice(0, 10),
  category: 'Listrik',
  description: '',
  amount: ''
})

const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null)

  const [search, setSearch] = useState('')
  const [cart, setCart] = useState<SaleItem[]>([])
  const [customerName, setCustomerName] = useState('Pelanggan Umum')
  const [discount, setDiscount] = useState('0')
  const [payment, setPayment] = useState('')
  const [paymentMethod, setPaymentMethod] =
    useState<'Tunai' | 'QRIS' | 'Transfer' | 'Non-Tunai'>('Tunai')

  const [activePendingId, setActivePendingId] =
    useState<number | null>(null)

  const [productForm, setProductForm] = useState({
    barcode: '',
    name: '',
    category: 'Makanan',
    buyPrice: '',
    sellPrice: '',
    stock: ''
  })

  const [categoryName, setCategoryName] = useState('')

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    phone: '',
    address: ''
  })

  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    address: ''
  })

  const [purchaseProduct, setPurchaseProduct] = useState('')
  const [purchaseQuantity, setPurchaseQuantity] = useState('1')
  const [purchaseSupplier, setPurchaseSupplier] = useState('')
  const [purchasePrice, setPurchasePrice] = useState('')

  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [message, setMessage] = useState('')
  const [showPaymentConfirmation, setShowPaymentConfirmation] =
    useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [storeSettings, setStoreSettings] = useState({ id: 1, businessName: 'MINIMARKET POS', address: '', phone: '', email: '', footer: 'Terima kasih telah berbelanja', logo: '' })


  // PESAN NOTIFIKASI
  const showMessage = (text: string) => {
    setMessage(text)
    window.setTimeout(() => setMessage(''), 3000)
  }

  // FILTER PRODUK UNTUK MENU KASIR DAN DAFTAR PRODUK
  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) return products

    return products.filter(product =>
      product.name.toLowerCase().includes(keyword) ||
      product.barcode.toLowerCase().includes(keyword) ||
      product.category.toLowerCase().includes(keyword)
    )
  }, [products, search])

  // PERHITUNGAN KERANJANG DAN PEMBAYARAN
  const subtotal = cart.reduce((total, item) => total + item.subtotal, 0)
  const diskon = Math.min(Math.max(Number(discount) || 0, 0), subtotal)
  const totalBayar = Math.max(subtotal - diskon, 0)
  const jumlahBayar = Math.max(Number(payment) || 0, 0)
  const kembalian = Math.max(jumlahBayar - totalBayar, 0)
  
const loadData = async () => {
  const [
    productData,
    categoryData,
    purchaseData,
    supplierData,
    customerData,
    salesData,
    pendingData,
    expenseData,
    shiftData
  ] = await Promise.all([
    db.products.toArray(),
    db.categories.toArray(),
    db.purchases.toArray(),
    db.suppliers.toArray(),
    db.customers.toArray(),
    db.sales.orderBy('date').reverse().toArray(),
    db.pendingSales.orderBy('date').reverse().toArray(),
    db.operationalExpenses.orderBy('date').reverse().toArray(),
    db.shifts.orderBy('openedAt').reverse().toArray()
  ])

  setProducts(productData)
  setCategories(categoryData)
  setPurchases(purchaseData)
  setSuppliers(supplierData)
  setCustomers(customerData)
  setSales(salesData)
  setPendingSales(pendingData)
  setOperationalExpenses(expenseData)
  setShifts(shiftData)

  const currentOpenShift = shiftData.find(
    shift => shift.status === 'Open'
  )

  setActiveShift(currentOpenShift || null)
  const savedSettings = await db.settings.get(1)
  if (savedSettings) setStoreSettings(savedSettings)
}

// PERIKSA SETUP OWNER DAN MUAT DATA
useEffect(() => {
  const initializeApp = async () => {
    try {
      await loadData()

      const savedUsers = await db.users.toArray()

      setUsers(savedUsers)
      setIsSetupComplete(savedUsers.length > 0)
    } catch (error) {
      console.error('Gagal memulai aplikasi:', error)
      alert('Gagal memuat data aplikasi!')
    }
  }

  void initializeApp()
}, [])

// BATASI MENU KHUSUS KASIR
useEffect(() => {
  if (
    currentUser?.role === 'Cashier' &&
    ![
      'Dashboard',
      'Open Shift',
      'Close Shift',
      'Kasir / POS',
      'Transaksi Sementara'
    ].includes(activeMenu)
  ) {
    setActiveMenu('Dashboard')
  }
}, [currentUser, activeMenu])

// SIMPAN BIAYA OPERASIONAL
const saveExpense = async () => {
  if (!requireOwnerAccess()) return;
  const amount = Number(expenseForm.amount)

  if (!expenseForm.date || !expenseForm.description.trim() || amount <= 0) {
    alert('Lengkapi tanggal, keterangan, dan nominal biaya!')
    return
  }

  const existingExpense = editingExpenseId !== null
    ? await db.operationalExpenses.get(editingExpenseId)
    : undefined

  const expenseData: OperationalExpense = {
    date: expenseForm.date,
    category: expenseForm.category,
    description: expenseForm.description.trim(),
    amount,
    shiftId: existingExpense?.shiftId ?? (
      activeShift?.status === 'Open' ? activeShift.id : undefined
    )
  }

  try {
    if (editingExpenseId !== null) {
      await db.operationalExpenses.update(editingExpenseId, expenseData)
      showMessage('Biaya operasional berhasil diperbarui!')
    } else {
      await db.operationalExpenses.add(expenseData)
      showMessage('Biaya operasional berhasil disimpan!')
    }

    setExpenseForm({
      date: new Date().toISOString().slice(0, 10),
      category: 'Listrik',
      description: '',
      amount: ''
    })

    setEditingExpenseId(null)
    await loadData()
  } catch (error) {
    console.error(error)
    alert('Gagal menyimpan biaya operasional!')
  }
}

// EDIT BIAYA OPERASIONAL
const editExpense = (expense: OperationalExpense) => {
  if (!requireOwnerAccess()) return;
  if (!expense.id) return

  setExpenseForm({
    date: expense.date,
    category: expense.category,
    description: expense.description,
    amount: String(expense.amount)
  })

  setEditingExpenseId(expense.id)
}

// HAPUS BIAYA OPERASIONAL
const deleteExpense = async (id: number) => {
    if (!requireOwnerAccess()) return;
  if (!confirm('Yakin ingin menghapus biaya operasional ini?')) return

  await db.operationalExpenses.delete(id)
  await loadData()
  showMessage('Biaya operasional berhasil dihapus!')
}
// SETUP OWNER PERTAMA
const createFirstOwner = async () => {
  if (
    !ownerName.trim() ||
    !ownerUsername.trim() ||
    !ownerPIN.trim() ||
    !confirmOwnerPIN.trim()
  ) {
    alert('Lengkapi semua data Owner!')
    return
  }

  if (!/^\d{6}$/.test(ownerPIN)) {
    alert('PIN Owner harus terdiri dari 6 angka!')
    return
  }

  if (ownerPIN !== confirmOwnerPIN) {
    alert('Konfirmasi PIN tidak sama!')
    return
  }

  try {
    const existingUsers = await db.users.toArray()

    if (existingUsers.length > 0) {
      alert('Akun Owner sudah pernah dibuat!')
      setIsSetupComplete(true)
      return
    }

    const username = ownerUsername.trim().toLowerCase()

    const salt = buatSalt()
    const hashedPIN = await hashPIN(ownerPIN, salt)

    const owner: User = {
      name: ownerName.trim(),
      username,
      pin: hashedPIN,
      salt,
      role: 'Owner',
      active: true,
      createdAt: new Date().toISOString()
    }

    await db.users.add(owner)

    setOwnerName('')
    setOwnerUsername('')
    setOwnerPIN('')
    setConfirmOwnerPIN('')

    setIsSetupComplete(true)
    setUsers(await db.users.toArray())

    alert('Akun Owner berhasil dibuat! Silakan login.')
  } catch (error) {
    console.error('Gagal membuat Owner:', error)
    alert('Gagal membuat akun Owner.')
  }
}
// LOGIN PENGGUNA
const handleLogin = async () => {
  if (!loginUsername.trim() || !loginPIN.trim()) {
    alert('Masukkan username dan PIN!')
    return
  }

  try {
    const username = loginUsername.trim().toLowerCase()

    const user = await db.users
      .where('username')
      .equals(username)
      .first()

    if (!user || !user.active) {
      alert('Username tidak ditemukan atau akun tidak aktif!')
      return
    }

    const hashedPIN = await hashPIN(loginPIN, user.salt)

    if (hashedPIN !== user.pin) {
      alert('PIN salah!')
      return
    }

    setCurrentUser(user)
    setIsLogin(true)
    setCashierName(user.name)

    setLoginUsername('')
    setLoginPIN('')

    setActiveMenu('Dashboard')

    showMessage(`Selamat datang, ${user.name}!`)
  } catch (error) {
    console.error('Login gagal:', error)
    alert('Terjadi kesalahan saat login.')
  }
}

// TAMBAH AKUN KASIR (KHUSUS OWNER)
const createCashier = async () => {
  if (currentUser?.role !== 'Owner') {
    alert('Hanya Owner yang dapat menambahkan akun kasir!')
    return
  }

  const name = newCashierName.trim()
  const username = newCashierUsername.trim().toLowerCase()

  if (!name || !username) {
    alert('Nama dan username kasir wajib diisi!')
    return
  }

  if (!/^\d{6}$/.test(newCashierPIN)) {
    alert('PIN harus terdiri dari 6 angka!')
    return
  }

  if (newCashierPIN !== confirmCashierPIN) {
    alert('Konfirmasi PIN tidak sama!')
    return
  }

  try {
    const existingUser = await db.users
      .where('username')
      .equals(username)
      .first()

    if (existingUser) {
      alert('Username sudah digunakan. Silakan pilih username lain!')
      return
    }

    const salt = buatSalt()
    const hashedPIN = await hashPIN(newCashierPIN, salt)

    const cashier: User = {
      name,
      username,
      pin: hashedPIN,
      salt,
      role: 'Cashier',
      active: true,
      createdAt: new Date().toISOString()
    }

    await db.users.add(cashier)
    setUsers(await db.users.toArray())
    setNewCashierName('')
    setNewCashierUsername('')
    setNewCashierPIN('')
    setConfirmCashierPIN('')
    showMessage('Akun kasir berhasil ditambahkan!')
  } catch (error) {
    console.error('Gagal menambahkan kasir:', error)
    alert('Gagal menambahkan akun kasir.')
  }
}

// AKTIFKAN / NONAKTIFKAN AKUN PENGGUNA
const toggleUserActive = async (user: User) => {
  if (currentUser?.role !== 'Owner') {
    alert('Hanya Owner yang dapat mengubah status akun!')
    return
  }

  if (user.id === currentUser.id) {
    alert('Akun yang sedang digunakan tidak dapat dinonaktifkan!')
    return
  }

  if (user.role === 'Owner' && user.active) {
    const activeOwners = users.filter(
      item => item.role === 'Owner' && item.active
    )
    if (activeOwners.length <= 1) {
      alert('Minimal harus ada satu akun Owner yang aktif!')
      return
    }
  }

  const nextStatus = !user.active
  if (!confirm(`Yakin ingin ${nextStatus ? 'mengaktifkan' : 'menonaktifkan'} akun ${user.name}?`)) {
    return
  }

  try {
    await db.users.update(user.id!, { active: nextStatus })
    setUsers(await db.users.toArray())
    showMessage(`Akun ${user.name} berhasil ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}.`)
  } catch (error) {
    console.error('Gagal mengubah status pengguna:', error)
    alert('Gagal mengubah status akun pengguna.')
  }
}

// LOGOUT PENGGUNA
const handleLogout = () => {
  if (activeShift?.status === 'Open') {
    alert('Tutup shift terlebih dahulu sebelum logout!')
    return
  }

  if (!confirm('Yakin ingin logout?')) return

  setCurrentUser(null)
  setIsLogin(false)
  setCashierName('')
  setActiveMenu('Dashboard')

  showMessage('Berhasil logout.')
}
  const resetCart = () => {
    setCart([])
    setSearch('')
    setDiscount('0')
    setPayment('')
    setCustomerName('Pelanggan Umum')
    setPaymentMethod('Tunai')
    setActivePendingId(null)
  }

  const addToCart = (product: Product) => {
    if (!product.id) return

    if (product.stock <= 0) {
      alert('Stok produk habis!')
      return
    }

    const existing = cart.find(
      item => item.productId === product.id
    )

    if (existing) {
      if (existing.quantity >= product.stock) {
        alert('Jumlah melebihi stok tersedia!')
        return
      }

      setCart(cart.map(item =>
        item.productId === product.id
          ? {
              ...item,
              quantity: item.quantity + 1,
              subtotal: (item.quantity + 1) * item.sellPrice
            }
          : item
      ))
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          barcode: product.barcode,
          productName: product.name,
          quantity: 1,
          sellPrice: product.sellPrice,
          subtotal: product.sellPrice
        }
      ])
    }

    setSearch('')
  }

  const updateCartQuantity = (
    productId: number,
    change: number
  ) => {
    const product = products.find(p => p.id === productId)
    const item = cart.find(i => i.productId === productId)

    if (!product || !item) return

    const newQuantity = item.quantity + change

    if (newQuantity <= 0) {
      setCart(cart.filter(i => i.productId !== productId))
      return
    }

    if (newQuantity > product.stock) {
      alert('Jumlah melebihi stok tersedia!')
      return
    }

    setCart(cart.map(i =>
      i.productId === productId
        ? {
            ...i,
            quantity: newQuantity,
            subtotal: newQuantity * i.sellPrice
          }
        : i
    ))
  }


// OPEN SHIFT
const openShift = async () => {
  if (activeShift) {
    alert('Shift masih aktif. Silakan tutup shift terlebih dahulu!')
    return
  }

  const cash = Number(openingCash)

  if (
    !cashierName.trim() ||
    openingCash.trim() === '' ||
    !Number.isFinite(cash) ||
    cash < 0
  ) {
    alert('Masukkan nama kasir dan modal awal yang valid!')
    return
  }

  try {
    const newShift: Shift = {
      cashierUserId: currentUser?.id,
      cashierName: cashierName.trim(),
      openedAt: new Date().toISOString(),
      openingCash: cash,
      status: 'Open'
    }

    await db.shifts.add(newShift)

    const savedShifts = await db.shifts
      .orderBy('openedAt')
      .reverse()
      .toArray()

    setShifts(savedShifts)

    const currentOpenShift = savedShifts.find(
      shift => shift.status === 'Open'
    )

    setActiveShift(currentOpenShift || null)
    setOpeningCash('')

    showMessage('Shift berhasil dibuka! Selamat bekerja.')
  } catch (error) {
  console.error('Error membuka shift:', error)
  alert(
    'Gagal membuka shift: ' +
    (error instanceof Error ? error.message : String(error))
  )
}
}


// CLOSE SHIFT
const closeShift = async () => {
  if (!activeShift || !activeShift.id) {
    alert('Tidak ada shift yang sedang aktif!')
    return
  }

  if (currentUser?.role === 'Cashier') {
    const isOwnShift = activeShift.cashierUserId !== undefined
      ? activeShift.cashierUserId === currentUser.id
      : activeShift.cashierName === currentUser.name

    if (!isOwnShift) {
      alert('Anda hanya dapat menutup shift milik Anda sendiri!')
      return
    }
  }

  if (closingCash.trim() === '') {
    alert('Masukkan jumlah uang aktual di laci kasir!')
    return
  }

  const actualCash = Number(closingCash)

  if (!Number.isFinite(actualCash) || actualCash < 0) {
    alert('Jumlah uang aktual tidak valid!')
    return
  }

  if (!confirm('Yakin ingin menutup shift kasir?')) return

  try {
    const closedAt = new Date().toISOString()

    // AMBIL PENJUALAN SHIFT
    const shiftSales = await db.sales
      .where('shiftId')
      .equals(activeShift.id)
      .toArray()

    const cashSales = shiftSales
      .filter(sale => sale.paymentMethod === 'Tunai')
      .reduce((total, sale) => total + sale.total, 0)

    const qrisSales = shiftSales
      .filter(sale => sale.paymentMethod === 'QRIS')
      .reduce((total, sale) => total + sale.total, 0)

    const transferSales = shiftSales
      .filter(sale => sale.paymentMethod === 'Transfer')
      .reduce((total, sale) => total + sale.total, 0)

    // Transaksi Non-Tunai lama tetap dihitung agar riwayat lama tidak berubah.
    const legacyNonCashSales = shiftSales
      .filter(sale => sale.paymentMethod === 'Non-Tunai')
      .reduce((total, sale) => total + sale.total, 0)

    const nonCashSales = qrisSales + transferSales + legacyNonCashSales
    const totalSales = cashSales + nonCashSales

    // HITUNG HANYA BIAYA YANG TERKAIT DENGAN SHIFT INI
    const allExpenses = await db.operationalExpenses.toArray()
    const shiftExpenses = allExpenses.filter(
      expense => expense.shiftId === activeShift.id
    )

    const totalExpenses = shiftExpenses.reduce(
      (total, expense) => total + expense.amount,
      0
    )

    // HITUNG KAS YANG SEHARUSNYA ADA
    const expectedCash =
      activeShift.openingCash + cashSales - totalExpenses

    const cashDifference = actualCash - expectedCash

    // SIMPAN HASIL TUTUP SHIFT
    await db.shifts.update(activeShift.id, {
      closedAt,
      closingCash: actualCash,
      cashSales,
      qrisSales,
      transferSales,
      legacyNonCashSales,
      nonCashSales,
      totalSales,
      operationalExpenses: totalExpenses,
      expectedCash,
      cashDifference,
      status: 'Closed'
    })

    setClosingCash('')
    await loadData()

    showMessage('Shift berhasil ditutup!')
  } catch (error) {
    console.error('Error menutup shift:', error)
    alert(
      'Gagal menutup shift: ' +
      (error instanceof Error ? error.message : String(error))
    )
  }
}

  // SIMPAN TRANSAKSI SEMENTARA
  const savePendingSale = async () => {
    if (isSaving) return

    if (cart.length === 0) {
      alert('Keranjang masih kosong!')
      return
    }

    setIsSaving(true)

    const existingPending =
      activePendingId !== null
        ? pendingSales.find(p => p.id === activePendingId)
        : undefined

    const pending: PendingSale = {
      invoiceNumber: existingPending?.invoiceNumber || buatNomor('TS'),
      date: existingPending?.date || tanggalSekarang(),
      customerName,
      items: cart.map(item => {
  const product = products.find(p => p.id === item.productId)

  return {
    ...item,
    buyPrice: product?.buyPrice ?? 0
  }
}),
      subtotal,
      discount: diskon,
      total: totalBayar
    }

    try {
      if (activePendingId !== null) {
        const existing = await db.pendingSales.get(activePendingId)

        if (!existing) {
          throw new Error(
            'Transaksi sementara tidak ditemukan. Silakan muat ulang data.'
          )
        }

        await db.pendingSales.update(activePendingId, pending)
        showMessage('Perubahan transaksi sementara berhasil disimpan!')
      } else {
        await db.pendingSales.add(pending)
        showMessage('Transaksi berhasil disimpan sementara!')
      }

      resetCart()
      await loadData()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Gagal menyimpan transaksi sementara.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  // BUKA TRANSAKSI SEMENTARA
  const resumePendingSale = (pending: PendingSale) => {
    if (pending.id === undefined) return

    if (cart.length > 0) {
      const lanjut = confirm(
        'Keranjang saat ini akan diganti dengan transaksi sementara yang dipilih. Lanjutkan?'
      )
      if (!lanjut) return
    }

    setCart(pending.items.map(item => ({ ...item })))
    setCustomerName(pending.customerName)
    setDiscount(String(pending.discount))
    setPayment('')
    setPaymentMethod('Tunai')
    setActivePendingId(pending.id)
    setActiveMenu('Kasir / POS')
    setShowPaymentConfirmation(false)

    showMessage(`Transaksi ${pending.invoiceNumber} dibuka kembali.`)
  }

  // BATALKAN / HAPUS TRANSAKSI SEMENTARA
  const deletePendingSale = async (pending: PendingSale) => {
    if (pending.id === undefined) return

    if (!confirm(
      `Batalkan transaksi ${pending.invoiceNumber}?\nTransaksi ini akan dihapus dari daftar sementara.`
    )) return

    try {
      await db.pendingSales.delete(pending.id)

      if (activePendingId === pending.id) {
        resetCart()
      }

      await loadData()
      showMessage('Transaksi sementara berhasil dibatalkan.')
    } catch {
      alert('Gagal menghapus transaksi sementara.')
    }
  }

  // BUKA KONFIRMASI PEMBAYARAN
  // Bisa digunakan untuk transaksi langsung maupun transaksi sementara.
  const confirmPayment = () => {
    if (isSaving) return

    if (cart.length === 0) {
      alert('Keranjang masih kosong!')
      return
    }

    if (jumlahBayar < totalBayar) {
      alert('Uang pembayaran masih kurang!')
      return
    }

    setShowPaymentConfirmation(true)
  }

  // FINALISASI PEMBAYARAN
  const saveSale = async () => {
  if (isSaving) return

  if (!activeShift || activeShift.status !== 'Open') {
    alert('Silakan OPEN SHIFT terlebih dahulu sebelum melakukan pembayaran!')
    return
  }

  if (
    currentUser?.role === 'Cashier' &&
    activeShift.cashierName !== currentUser.name
  ) {
    alert('Anda hanya dapat bertransaksi menggunakan shift milik Anda sendiri!')
    return
  }

    setIsSaving(true)

    // null berarti pembayaran langsung dari POS.
    // Jika tidak null, berarti berasal dari transaksi sementara.
    const pendingId = activePendingId

    const sale: Sale = {
      invoiceNumber: buatNomor('PJ'),
      date: tanggalSekarang(),
      customerName,
      items: cart.map(item => ({ ...item })),
      subtotal,
      discount: diskon,
      total: totalBayar,
      payment: jumlahBayar,
      change: kembalian,
      paymentMethod,
      shiftId: activeShift!.id
    }

    try {
      await db.transaction(
        'rw',
        db.products,
        db.sales,
        db.pendingSales,
        async () => {
          // Periksa transaksi sementara hanya jika memang berasal dari sana.
          if (pendingId !== null) {
            const pending = await db.pendingSales.get(pendingId)

            if (!pending) {
              throw new Error(
                'Transaksi sementara tidak ditemukan. Muat ulang daftar transaksi.'
              )
            }
          }

          // Periksa semua stok terbaru sebelum mengurangi stok.
          for (const item of sale.items) {
            const product = await db.products.get(item.productId)

            if (!product) {
              throw new Error(
                `Produk ${item.productName} tidak ditemukan.`
              )
            }

            if (product.stock < item.quantity) {
              throw new Error(
                `Stok ${product.name} tidak mencukupi. Stok tersedia: ${product.stock}`
              )
            }
          }

          // Kurangi stok setelah semua produk lolos pemeriksaan.
          for (const item of sale.items) {
            const product = await db.products.get(item.productId)

            if (product) {
              await db.products.update(item.productId, {
                stock: product.stock - item.quantity
              })
            }
          }

          // Simpan penjualan ke riwayat.
          await db.sales.add(sale)

          // Hapus transaksi sementara hanya jika memang ada.
          if (pendingId !== null) {
            await db.pendingSales.delete(pendingId)
          }
        }
      )

      setShowPaymentConfirmation(false)
      setSelectedSale(sale)
      resetCart()

      await loadData()
      showMessage('Pembayaran berhasil! Transaksi masuk ke riwayat penjualan.')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Pembayaran gagal disimpan.'
      )
      await loadData()
    } finally {
      setIsSaving(false)
    }
  }

  const saveProduct = async () => {
    if (!requireOwnerAccess()) return;
    const buyPrice = Number(productForm.buyPrice)
    const sellPrice = Number(productForm.sellPrice)
    const stock = Number(productForm.stock)

    if (!categories.some(category => category.name === productForm.category)) {
      alert('Pilih kategori produk yang tersedia. Tambahkan kategori terlebih dahulu jika belum ada!')
      return
    }

    if (
      !productForm.name.trim() ||
      !productForm.barcode.trim() ||
      buyPrice < 0 ||
      sellPrice <= 0 ||
      stock < 0 ||
      !Number.isFinite(buyPrice) ||
      !Number.isFinite(sellPrice) ||
      !Number.isFinite(stock)
    ) {
      alert('Lengkapi data produk dengan benar!')
      return
    }

    const duplicate = await db.products
      .where('barcode')
      .equals(productForm.barcode.trim())
      .first()

    if (duplicate) {
      alert('Barcode sudah digunakan!')
      return
    }

    await db.products.add({
      barcode: productForm.barcode.trim(),
      name: productForm.name.trim(),
      category: productForm.category,
      buyPrice,
      sellPrice,
      stock
    })

    setProductForm({
      barcode: '',
      name: '',
      category: categories[0]?.name || 'Makanan',
      buyPrice: '',
      sellPrice: '',
      stock: ''
    })

    await loadData()
    showMessage('Produk berhasil ditambahkan!')
  }

  const editProduct = async (product: Product) => {
    if (!requireOwnerAccess()) return;
    if (!product.id) return

    const name = prompt('Nama produk:', product.name)
    if (name === null) return

    const barcode = prompt('Barcode:', product.barcode)
    if (barcode === null) return

    const sellPrice = prompt('Harga jual:', String(product.sellPrice))
    if (sellPrice === null) return

    const buyPrice = prompt('Harga beli:', String(product.buyPrice))
    if (buyPrice === null) return

    const stock = prompt('Stok:', String(product.stock))
    if (stock === null) return

    const categoryNames = categories.map(item => item.name)
    const category = prompt(`Kategori produk (tersedia: ${categoryNames.join(', ')}):`, product.category)
    if (category === null) return
    if (!categoryNames.includes(category.trim())) {
      alert('Kategori tidak ditemukan. Buat kategori terlebih dahulu melalui menu Kategori.')
      return
    }

    const parsedSell = Number(sellPrice)
    const parsedBuy = Number(buyPrice)
    const parsedStock = Number(stock)

    if (
      !name.trim() ||
      !barcode.trim() ||
      parsedSell <= 0 ||
      parsedBuy < 0 ||
      parsedStock < 0 ||
      !Number.isFinite(parsedSell) ||
      !Number.isFinite(parsedBuy) ||
      !Number.isFinite(parsedStock)
    ) {
      alert('Data tidak valid!')
      return
    }

    const duplicate = await db.products
      .where('barcode')
      .equals(barcode.trim())
      .first()

    if (duplicate && duplicate.id !== product.id) {
      alert('Barcode sudah digunakan produk lain!')
      return
    }

    await db.products.update(product.id, {
      name: name.trim(),
      barcode: barcode.trim(),
      category: category.trim(),
      sellPrice: parsedSell,
      buyPrice: parsedBuy,
      stock: parsedStock
    })

    await loadData()
  }

  const deleteProduct = async (id?: number) => {
    if (!requireOwnerAccess()) return;
    if (id === undefined) return
    if (!confirm('Hapus produk ini?')) return

    await db.products.delete(id)
    await loadData()
  }

  const saveCategory = async () => {
    if (!requireOwnerAccess()) return;
    if (!categoryName.trim()) {
      alert('Nama kategori harus diisi!')
      return
    }

    try {
      await db.categories.add({ name: categoryName.trim() })
      setCategoryName('')
      await loadData()
    } catch {
      alert('Kategori sudah ada!')
    }
  }

  const editCategory = async (category: Category) => {
    if (!requireOwnerAccess()) return
    if (category.id === undefined) return
    const nextName = prompt('Ubah nama kategori:', category.name)
    if (nextName === null) return
    const trimmedName = nextName.trim()
    if (!trimmedName) {
      alert('Nama kategori tidak boleh kosong!')
      return
    }
    if (trimmedName === category.name) return
    const duplicate = await db.categories.where('name').equals(trimmedName).first()
    if (duplicate) {
      alert('Nama kategori sudah digunakan!')
      return
    }
    await db.transaction('rw', db.categories, db.products, async () => {
      await db.categories.update(category.id!, { name: trimmedName })
      const linkedProducts = await db.products.where('category').equals(category.name).toArray()
      await Promise.all(linkedProducts.map(product =>
        db.products.update(product.id!, { category: trimmedName })
      ))
    })
    await loadData()
    showMessage('Nama kategori dan produk terkait berhasil diperbarui!')
  }

  const deleteCategory = async (id?: number) => {
    if (!requireOwnerAccess()) return
    if (id === undefined) return
    const category = categories.find(item => item.id === id)
    if (!category) return
    const linkedCount = products.filter(product => product.category === category.name).length
    if (linkedCount > 0) {
      alert(`Kategori "${category.name}" masih digunakan oleh ${linkedCount} produk. Pindahkan produk ke kategori lain terlebih dahulu.`)
      return
    }
    if (!confirm(`Hapus kategori "${category.name}"?`)) return
    await db.categories.delete(id)
    await loadData()
    showMessage('Kategori berhasil dihapus!')
  }

  const saveSupplier = async () => {
    if (!requireOwnerAccess()) return;
    if (!supplierForm.name.trim()) {
      alert('Nama supplier harus diisi!')
      return
    }

    await db.suppliers.add({
      name: supplierForm.name.trim(),
      phone: supplierForm.phone,
      address: supplierForm.address
    })

    setSupplierForm({ name: '', phone: '', address: '' })
    await loadData()
  }

  const deleteSupplier = async (id?: number) => {
    if (!requireOwnerAccess()) return;
    if (id === undefined) return
    if (!confirm('Hapus supplier ini?')) return
    await db.suppliers.delete(id)
    await loadData()
  }

  const saveCustomer = async () => {
    if (!requireOwnerAccess()) return;
    if (!customerForm.name.trim()) {
      alert('Nama pelanggan harus diisi!')
      return
    }

    await db.customers.add({
      name: customerForm.name.trim(),
      phone: customerForm.phone,
      address: customerForm.address,
      createdAt: tanggalSekarang()
    })

    setCustomerForm({ name: '', phone: '', address: '' })
    await loadData()
  }

  const deleteCustomer = async (id?: number) => {
    if (!requireOwnerAccess()) return;
    if (id === undefined) return
    if (!confirm('Hapus pelanggan ini?')) return
    await db.customers.delete(id)
    await loadData()
  }

  const savePurchase = async () => {
    if (!requireOwnerAccess()) return;
    const product = products.find(
      p => p.id === Number(purchaseProduct)
    )
    const quantity = Number(purchaseQuantity)
    const price = Number(purchasePrice)

    if (
      !product ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      alert('Lengkapi data pembelian!')
      return
    }

    const item: PurchaseItem = {
      productId: product.id!,
      barcode: product.barcode,
      productName: product.name,
      quantity,
      buyPrice: price,
      subtotal: quantity * price
    }

    const purchase: Purchase = {
      invoiceNumber: buatNomor('PB'),
      supplierName: purchaseSupplier || 'Supplier Umum',
      date: tanggalSekarang(),
      total: item.subtotal,
      items: [item]
    }

    await db.transaction(
      'rw',
      db.products,
      db.purchases,
      async () => {
        await db.products.update(product.id!, {
          stock: product.stock + quantity,
          buyPrice: price
        })

        await db.purchases.add(purchase)
      }
    )

    setPurchaseProduct('')
    setPurchaseQuantity('1')
    setPurchasePrice('')
    await loadData()
    showMessage('Pembelian berhasil disimpan!')
  }

  const adjustStock = async (product: Product) => {
    if (!requireOwnerAccess()) return;
    if (!product.id) return

    const value = prompt(
      `Masukkan perubahan stok untuk ${product.name}.\nGunakan angka negatif untuk mengurangi stok.`,
      '1'
    )

    if (value === null) return

    const change = Number(value)
    const newStock = product.stock + change

    if (!Number.isInteger(change) || newStock < 0) {
      alert('Jumlah stok tidak valid!')
      return
    }

    await db.products.update(product.id, { stock: newStock })
    await loadData()
  }

  const saveStoreSettings = async () => {
    if (!requireOwnerAccess()) return
    try {
      await db.settings.put({ ...storeSettings, id: 1 })
      showMessage('Identitas usaha berhasil disimpan!')
    } catch (error) {
      console.error(error)
      alert('Gagal menyimpan identitas usaha.')
    }
  }

  const handleStoreLogo = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { alert('Pilih file gambar untuk logo.'); return }
    if (file.size > 1024 * 1024) { alert('Ukuran logo maksimal 1 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => setStoreSettings(current => ({ ...current, logo: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  const printReceipt = () => {
    const printStyle = document.createElement('style')
    printStyle.id = 'thermal-58mm-print-style'
    printStyle.textContent = `
      @page {
        size: 58mm auto;
        margin: 0;
      }
      @media print {
        html, body {
          width: 58mm !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        #receipt-print {
          display: block !important;
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 58mm !important;
          max-width: 58mm !important;
          margin: 0 !important;
          padding: 0 !important;
          box-sizing: border-box !important;
          color: #000 !important;
          background: #fff !important;
        }
        #receipt-print > div {
          width: 48mm !important;
          max-width: 48mm !important;
          margin: 0 auto !important;
          font-family: monospace !important;
          font-size: 9px !important;
          line-height: 1.2 !important;
          overflow-wrap: anywhere !important;
        }
        #receipt-print h2 {
          font-size: 12px !important;
          line-height: 1.2 !important;
          margin: 0 0 3px !important;
          text-align: center !important;
        }
        #receipt-print p {
          margin: 2px 0 !important;
          line-height: 1.2 !important;
        }
        #receipt-print img {
          display: block !important;
          margin-left: auto !important;
          margin-right: auto !important;
        }
        #receipt-print > div > div {
          gap: 0.5mm !important;
          margin: 2px 0 !important;
          font-size: 9px !important;
          flex-wrap: wrap !important;
          line-height: 1.2 !important;
          margin: 2px 0 !important;
        }
        #receipt-print > div > div span:first-child {
          min-width: 0 !important;
          flex: 1 !important;
          overflow-wrap: anywhere !important;
        }
        #receipt-print > div > div span:last-child {
          flex-shrink: 0 !important;
          text-align: right !important;
        }
      }
    `
    document.head.appendChild(printStyle)

    const cleanup = () => {
      printStyle.remove()
      window.removeEventListener('afterprint', cleanup)
    }
    window.addEventListener('afterprint', cleanup)
    window.print()
  }

  const totalPenjualan = sales.reduce(
    (total, sale) => total + sale.total,
    0
  )


  // FILTER LAPORAN PENJUALAN BERDASARKAN TANGGAL
  const [reportStart, setReportStart] = useState(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}-01`
  })

  const [reportEnd, setReportEnd] = useState(() => {
    const now = new Date()
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0')
    ].join('-')
  })

  const filteredReportSales = useMemo(() => {
    const start = reportStart
      ? new Date(`${reportStart}T00:00:00`).getTime()
      : -Infinity

    const end = reportEnd
      ? new Date(`${reportEnd}T23:59:59.999`).getTime()
      : Infinity

    return sales.filter(sale => {
      const date = new Date(sale.date).getTime()
      return date >= start && date <= end
    })
  }, [sales, reportStart, reportEnd])

  // REKAP PENJUALAN PER KASIR DAN SHIFT
  const cashierSalesReport = useMemo(() => {
    const data = new Map<number, {
      shiftId: number
      cashierName: string
      transactions: number
      cashSales: number
      qrisSales: number
      transferSales: number
      legacyNonCashSales: number
      totalSales: number
    }>()

    filteredReportSales.forEach(sale => {
      const shift = shifts.find(item => item.id === sale.shiftId)
      const key = shift?.id ?? 0
      const current = data.get(key) || {
        shiftId: key,
        cashierName: shift?.cashierName || 'Kasir tidak tercatat',
        transactions: 0,
        cashSales: 0,
        qrisSales: 0,
        transferSales: 0,
        legacyNonCashSales: 0,
        totalSales: 0
      }

      current.transactions += 1
      current.totalSales += sale.total

      if (sale.paymentMethod === 'Tunai') {
        current.cashSales += sale.total
      } else if (sale.paymentMethod === 'QRIS') {
        current.qrisSales += sale.total
      } else if (sale.paymentMethod === 'Transfer') {
        current.transferSales += sale.total
      } else {
        current.legacyNonCashSales += sale.total
      }

      data.set(key, current)
    })

    return Array.from(data.values())
      .sort((a, b) => a.cashierName.localeCompare(b.cashierName) || a.shiftId - b.shiftId)
  }, [filteredReportSales, shifts])

  // TOTAL OMZET
  const reportRevenue = filteredReportSales.reduce(
    (total, sale) => total + sale.total,
    0
  )

  // TOTAL MODAL
  const reportCapital = filteredReportSales.reduce(
    (total, sale) => total + sale.items.reduce(
      (sum, item) => sum + (item.buyPrice ?? 0) * item.quantity,
      0
    ),
    0
  )

  // KEUNTUNGAN KOTOR
  const reportProfit = reportRevenue - reportCapital


// TOTAL BIAYA OPERASIONAL SESUAI PERIODE LAPORAN
const reportOperationalExpense = operationalExpenses
  .filter(expense => {
    const expenseDate = new Date(
      `${expense.date}T00:00:00`
    ).getTime()

    const start = reportStart
      ? new Date(`${reportStart}T00:00:00`).getTime()
      : -Infinity

    const end = reportEnd
      ? new Date(`${reportEnd}T23:59:59.999`).getTime()
      : Infinity

    return expenseDate >= start && expenseDate <= end
  })
  .reduce((total, expense) => total + expense.amount, 0)

// LABA BERSIH
const reportNetProfit = reportProfit - reportOperationalExpense

  // JUMLAH TRANSAKSI
  const reportTransactionCount = filteredReportSales.length

  // JUMLAH BARANG TERJUAL
  const reportQuantity = filteredReportSales.reduce(
    (total, sale) => total + sale.items.reduce(
      (sum, item) => sum + item.quantity,
      0
    ),
    0
  )

  // 10 PRODUK TERLARIS
  const bestSellingProducts = useMemo(() => {
    const data = new Map<number, {
      name: string
      quantity: number
      revenue: number
    }>()

    filteredReportSales.forEach(sale => {
      sale.items.forEach(item => {
        const current = data.get(item.productId) || {
          name: item.productName,
          quantity: 0,
          revenue: 0
        }

        current.quantity += item.quantity
        current.revenue += item.subtotal

        data.set(item.productId, current)
      })
    })

    return Array.from(data.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
  }, [filteredReportSales])




  // REKAP PENJUALAN HARIAN + BIAYA OPERASIONAL
  const dailySalesReport = useMemo(() => {
    const data = new Map<string, {
      revenue: number
      capital: number
      profit: number
      operationalExpense: number
      netProfit: number
      transactions: number
    }>()

    const getData = (date: string) => {
      if (!data.has(date)) {
        data.set(date, {
          revenue: 0,
          capital: 0,
          profit: 0,
          operationalExpense: 0,
          netProfit: 0,
          transactions: 0
        })
      }
      return data.get(date)!
    }

    filteredReportSales.forEach(sale => {
      const date = new Date(sale.date)
      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-')

      const current = getData(key)

      const capital = sale.items.reduce(
        (sum, item) =>
          sum + (item.buyPrice ?? 0) * item.quantity,
        0
      )

      current.revenue += sale.total
      current.capital += capital
      current.profit += sale.total - capital
      current.transactions += 1
    })

    operationalExpenses.forEach(expense => {
      const expenseDate = new Date(
        `${expense.date}T00:00:00`
      ).getTime()

      const start = reportStart
        ? new Date(`${reportStart}T00:00:00`).getTime()
        : -Infinity

      const end = reportEnd
        ? new Date(`${reportEnd}T23:59:59.999`).getTime()
        : Infinity

      if (expenseDate >= start && expenseDate <= end) {
        const current = getData(expense.date)
        current.operationalExpense += expense.amount
      }
    })

    data.forEach(item => {
      item.netProfit = item.profit - item.operationalExpense
    })

    return Array.from(data.entries())
      .map(([date, values]) => ({ date, ...values }))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [filteredReportSales, operationalExpenses, reportStart, reportEnd])

  // REKAP PENJUALAN BULANAN + BIAYA OPERASIONAL
  const monthlySalesReport = useMemo(() => {
    const data = new Map<string, {
      revenue: number
      capital: number
      profit: number
      operationalExpense: number
      netProfit: number
      transactions: number
    }>()

    const getData = (month: string) => {
      if (!data.has(month)) {
        data.set(month, {
          revenue: 0,
          capital: 0,
          profit: 0,
          operationalExpense: 0,
          netProfit: 0,
          transactions: 0
        })
      }
      return data.get(month)!
    }

    filteredReportSales.forEach(sale => {
      const date = new Date(sale.date)
      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0')
      ].join('-')

      const current = getData(key)

      const capital = sale.items.reduce(
        (sum, item) =>
          sum + (item.buyPrice ?? 0) * item.quantity,
        0
      )

      current.revenue += sale.total
      current.capital += capital
      current.profit += sale.total - capital
      current.transactions += 1
    })

    operationalExpenses.forEach(expense => {
      const expenseDate = new Date(
        `${expense.date}T00:00:00`
      ).getTime()

      const start = reportStart
        ? new Date(`${reportStart}T00:00:00`).getTime()
        : -Infinity

      const end = reportEnd
        ? new Date(`${reportEnd}T23:59:59.999`).getTime()
        : Infinity

      if (expenseDate >= start && expenseDate <= end) {
        const month = expense.date.slice(0, 7)
        const current = getData(month)
        current.operationalExpense += expense.amount
      }
    })

    data.forEach(item => {
      item.netProfit = item.profit - item.operationalExpense
    })

    return Array.from(data.entries())
      .map(([month, values]) => ({ month, ...values }))
      .sort((a, b) => b.month.localeCompare(a.month))
  }, [filteredReportSales, operationalExpenses, reportStart, reportEnd])

// REKAP BIAYA OPERASIONAL HARIAN
const dailyExpenseReport = useMemo(() => {
  const data = new Map<string, number>()

  operationalExpenses.forEach(expense => {
    const current = data.get(expense.date) || 0
    data.set(expense.date, current + expense.amount)
  })

  return Array.from(data.entries())
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => b.date.localeCompare(a.date))
}, [operationalExpenses])

// REKAP BIAYA OPERASIONAL BULANAN
const monthlyExpenseReport = useMemo(() => {
  const data = new Map<string, number>()

  operationalExpenses.forEach(expense => {
    const month = expense.date.slice(0, 7)
    const current = data.get(month) || 0

    data.set(month, current + expense.amount)
  })

  return Array.from(data.entries())
    .map(([month, amount]) => ({ month, amount }))
    .sort((a, b) => b.month.localeCompare(a.month))
}, [operationalExpenses])

  const stokRendah = products.filter(
    product => product.stock <= 5
  ).length

  const formatTanggal = (date: string) =>
    new Date(date).toLocaleString('id-ID')


// CETAK LAPORAN SHIFT
const printShiftReport = (shift: Shift) => {
  const printWindow = window.open('', '_blank')

  if (!printWindow) {
    alert('Izinkan pop-up browser untuk mencetak laporan!')
    return
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Laporan Shift #${shift.id}</title>
      <style>
        @page {
          size: 58mm auto;
          margin: 0;
        }
        * { box-sizing: border-box; }
        body {
          width: 46mm;
          max-width: 46mm;
          margin: 0 0 0 7mm;
          padding: 0;
          color: #000;
          font-family: monospace;
          font-size: 9px;
          line-height: 1.2;
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        h2 {
          text-align: center;
          font-size: 14px;
          line-height: 1.4;
          margin: 0 0 10px;
        }
        p { margin: 6px 0; line-height: 1.5; overflow-wrap: anywhere; }
        hr { border: 0; border-top: 1px dashed #000; margin: 9px 0; }
        .line {
          display: block;
          width: 100%;
          padding: 2px 0;
          line-height: 1.2;
          border-bottom: 1px dashed #bbb;
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .line span {
          display: block;
          width: 100%;
          max-width: 100%;
          white-space: normal;
          overflow-wrap: anywhere;
          word-break: break-word;
          text-align: left;
        }
        .line span:last-child {
          margin-top: 2px;
          font-weight: 600;
        }
        .total { font-weight: bold; }
        .footer {
          margin-top: 18px;
          display: block;
          text-align: center;
          line-height: 1.6;
        }
        .footer > div { margin-bottom: 6px; }
        @media print { button { display: none; } }
      </style>
    </head>
    <body>
      <h2>LAPORAN SHIFT KASIR</h2>
      <p>Nomor Shift: #${shift.id}</p>
      <p>Nama Kasir: ${shift.cashierName}</p>
      <p>Waktu Buka: ${new Date(shift.openedAt).toLocaleString('id-ID')}</p>
      <p>Waktu Tutup: ${shift.closedAt ? new Date(shift.closedAt).toLocaleString('id-ID') : '-'}</p>

      <hr />

      <div class="line"><span>Modal Awal</span><span>${rupiah(shift.openingCash)}</span></div>
      <div class="line"><span>Penjualan Tunai</span><span>${rupiah(shift.cashSales || 0)}</span></div>
      <div class="line"><span>Penjualan QRIS</span><span>${rupiah(shift.qrisSales || 0)}</span></div>
      <div class="line"><span>Penjualan Transfer</span><span>${rupiah(shift.transferSales || 0)}</span></div>
      <div class="line"><span>Non-Tunai Transaksi Lama</span><span>${rupiah(shift.legacyNonCashSales || 0)}</span></div>
      <div class="line total"><span>Total Penjualan</span><span>${rupiah(shift.totalSales || 0)}</span></div>
      <div class="line"><span>Biaya Operasional</span><span>${rupiah(shift.operationalExpenses || 0)}</span></div>
      <div class="line"><span>Kas Seharusnya</span><span>${rupiah(shift.expectedCash || 0)}</span></div>
      <div class="line"><span>Uang Aktual</span><span>${rupiah(shift.closingCash || 0)}</span></div>
      <div class="line total"><span>Selisih Kas</span><span>${rupiah(shift.cashDifference || 0)}</span></div>

      <div class="footer">
        <div>Kasir<br /><br /><br />(________________)</div>
        <div>Penanggung Jawab<br /><br /><br />(________________)</div>
      </div>

      <script>
        window.onload = function() {
          window.print()
        }
      </script>
    </body>
    </html>
  `)

  printWindow.document.close()
}

// RINGKASAN DASHBOARD HARI INI
const dashboardNow = new Date()

const dashboardDateKey = [
  dashboardNow.getFullYear(),
  String(dashboardNow.getMonth() + 1).padStart(2, '0'),
  String(dashboardNow.getDate()).padStart(2, '0')
].join('-')

const dashboardSalesToday = sales.filter(
  sale => sale.date.slice(0, 10) === dashboardDateKey
)

const dashboardExpensesToday = operationalExpenses.filter(
  expense => expense.date.slice(0, 10) === dashboardDateKey
)

const dashboardTotalSalesToday = dashboardSalesToday.reduce(
  (total, sale) => total + sale.total,
  0
)

const dashboardTotalExpensesToday = dashboardExpensesToday.reduce(
  (total, expense) => total + expense.amount,
  0
)
// HALAMAN SETUP OWNER PERTAMA
if (!isSetupComplete) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-slate-800">
          Setup Minimarket POS
        </h1>
        <p className="mb-6 text-sm text-slate-500">
          Buat akun Owner pertama untuk mengelola aplikasi.
        </p>
        <div className="space-y-4">
          <input
            value={ownerName}
            onChange={e => setOwnerName(e.target.value)}
            placeholder="Nama Owner"
            className="w-full rounded-lg border p-3"
          />
          <input
            value={ownerUsername}
            onChange={e => setOwnerUsername(e.target.value)}
            placeholder="Username Owner"
            className="w-full rounded-lg border p-3"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={ownerPIN}
            onChange={e => setOwnerPIN(e.target.value.replace(/\D/g, ''))}
            placeholder="PIN 6 angka"
            className="w-full rounded-lg border p-3"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={confirmOwnerPIN}
            onChange={e => setConfirmOwnerPIN(e.target.value.replace(/\D/g, ''))}
            placeholder="Konfirmasi PIN"
            className="w-full rounded-lg border p-3"
          />
          <button
            onClick={createFirstOwner}
            className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700"
          >
            Buat Akun Owner
          </button>
        </div>
      </div>
    </div>
  )
}

// HALAMAN LOGIN
if (!isLogin || !currentUser) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-slate-800">
          Minimarket POS
        </h1>
        <p className="mb-6 text-sm text-slate-500">
          Silakan login untuk melanjutkan.
        </p>
        <div className="space-y-4">
          <input
            value={loginUsername}
            onChange={e => setLoginUsername(e.target.value)}
            placeholder="Username"
            className="w-full rounded-lg border p-3"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={loginPIN}
            onChange={e => setLoginPIN(e.target.value.replace(/\D/g, ''))}
            onKeyDown={e => {
              if (e.key === 'Enter') void handleLogin()
            }}
            placeholder="PIN 6 angka"
            className="w-full rounded-lg border p-3"
          />
          <button
            onClick={handleLogin}
            className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700"
          >
            Login
          </button>
        </div>
      </div>
    </div>
  )
}

  return (
    
    <div className="h-screen overflow-hidden bg-slate-100 text-slate-800">
      
<style>{`
  @media print {
    /* MODE CETAK STRUK */
    body * {
      visibility: hidden !important;
    }

    #receipt-print,
    #receipt-print * {
      visibility: visible !important;
    }

    #receipt-print {
      display: block !important;
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      padding: 10px;
      color: #000;
      background: #fff;
    }

    body.print-report * {
      visibility: hidden !important;
    }

    /* MODE CETAK LAPORAN */
    body.print-report #sales-report,
    body.print-report #sales-report * {
      visibility: visible !important;
    }

    body.print-report #sales-report {
      display: block !important;
      position: absolute !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      padding: 15px !important;
      color: #000 !important;
      background: #fff !important;
    }

    body.print-report #receipt-print {
      display: none !important;
    }

    .no-print {
      display: none !important;
    }
  }

  #receipt-print {
    display: none;
  }
`}</style>


      <div className="flex h-full min-h-0 overflow-hidden">
        <aside className="no-print hidden h-full w-64 shrink-0 overflow-y-auto bg-slate-900 text-white md:block">
          <div className="border-b border-slate-700 p-6">
            <h1 className="text-xl font-bold">MINIMARKET POS</h1>
            <p className="mt-1 text-xs text-slate-400">
              Sistem Kasir Minimarket
            </p>
          </div>

          <nav className="space-y-1 p-3">
            {menus
              .filter(menu =>
                currentUser?.role === 'Owner' ||
                [
                  'Dashboard',
                  'Open Shift',
                  'Close Shift',
                  'Kasir / POS',
                  'Transaksi Sementara'
                ].includes(menu.name)
              )
              .map(menu => {
              const Icon = menu.icon

              return (
                <button
                  key={menu.name}
                  onClick={() => setActiveMenu(menu.name)}
                  className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm transition ${
                    activeMenu === menu.name
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon size={19} />
                  {menu.name}
                  {menu.name === 'Transaksi Sementara' &&
                    pendingSales.length > 0 && (
                      <span className="ml-auto rounded-full bg-orange-500 px-2 py-0.5 text-xs text-white">
                        {pendingSales.length}
                      </span>
                    )}
                </button>
              )
            })}
          </nav>

          <div className="mt-8 border-t border-slate-700 p-5 text-xs text-slate-400">
            Minimarket POS Offline
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="no-print flex shrink-0 items-center justify-between bg-white px-5 py-4 shadow-sm md:px-8">
            <div>
              <h2 className="text-xl font-bold">{activeMenu}</h2>
              <p className="text-xs text-slate-500">
                Sistem manajemen minimarket
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-slate-500 sm:block">
                {new Date().toLocaleDateString('id-ID')}
              </span>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">{currentUser.name}</p>
                <p className="text-xs text-slate-500">{currentUser.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
              >
                Logout
              </button>
              <div className="rounded-full bg-blue-100 p-2 text-blue-700">
                <ShoppingCart size={20} />
              </div>
            </div>
          </header>

          {message && (
            <div className="no-print mx-5 mt-4 rounded-lg bg-green-100 p-3 text-sm text-green-700 md:mx-8">
              {message}
            </div>
          )}

          <div className={activeMenu === "Kasir / POS" ? "min-h-0 flex-1 overflow-hidden p-3 md:p-4" : "min-h-0 flex-1 overflow-y-auto p-4 md:p-6"}>

            {/* DASHBOARD KASIR */}
            {activeMenu === 'Dashboard' && currentUser?.role === 'Cashier' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <h3 className="text-2xl font-bold">
                    Selamat datang, {currentUser.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">Dashboard Kasir</p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">Status Shift Anda</p>
                    <p className={`mt-2 text-xl font-bold ${activeShift?.cashierName === currentUser.name ? 'text-green-600' : 'text-orange-600'}`}>
                      {activeShift?.cashierName === currentUser.name ? 'Aktif' : 'Belum Dibuka'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {activeShift?.cashierName === currentUser.name
                        ? 'Shift sedang berjalan'
                        : 'Silakan buka shift untuk mulai bekerja'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">Transaksi Shift Ini</p>
                    <p className="mt-2 text-2xl font-bold text-blue-700">
                      {activeShift?.cashierName === currentUser.name
                        ? sales.filter(sale => sale.shiftId === activeShift.id).length
                        : 0}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h4 className="mb-3 font-semibold">Menu Cepat</h4>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => setActiveMenu('Kasir / POS')}
                      className="rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
                    >
                      Buka Kasir / POS
                    </button>
                    <button
                      onClick={() => setActiveMenu(activeShift?.cashierName === currentUser.name ? 'Close Shift' : 'Open Shift')}
                      className="rounded-lg border px-4 py-3 font-semibold hover:bg-slate-50"
                    >
                      {activeShift?.cashierName === currentUser.name ? 'Tutup Shift' : 'Buka Shift'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* DASHBOARD */}
            {activeMenu === 'Dashboard' && currentUser?.role === 'Owner' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-bold">Dashboard</h3>
                  <p className="text-sm text-slate-500">
                    Ringkasan aktivitas minimarket
                  </p>
                </div>

{/* RINGKASAN SHIFT DAN AKTIVITAS HARI INI */}
<div className="grid grid-cols-2 gap-4 lg:grid-cols-3">

  <div className="rounded-xl bg-white p-5 shadow-sm">
    <p className="text-sm text-slate-500">Status Shift</p>
    <p className={`mt-2 text-xl font-bold ${
      activeShift ? 'text-green-600' : 'text-red-600'
    }`}>
      {activeShift ? 'Aktif' : 'Belum Dibuka'}
    </p>
    <p className="mt-1 text-xs text-slate-500">
      {activeShift
        ? `Kasir: ${activeShift.cashierName}`
        : 'Silakan buka shift kasir'}
    </p>
  </div>

  <div className="rounded-xl bg-white p-5 shadow-sm">
    <p className="text-sm text-slate-500">Penjualan Hari Ini</p>
    <p className="mt-2 text-xl font-bold text-green-600">
      {rupiah(dashboardTotalSalesToday)}
    </p>
    <p className="mt-1 text-xs text-slate-500">
      {dashboardSalesToday.length} transaksi
    </p>
  </div>

  <div className="rounded-xl bg-white p-5 shadow-sm">
    <p className="text-sm text-slate-500">Biaya Operasional Hari Ini</p>
    <p className="mt-2 text-xl font-bold text-red-600">
      {rupiah(dashboardTotalExpensesToday)}
    </p>
    <p className="mt-1 text-xs text-slate-500">
      {dashboardExpensesToday.length} pengeluaran
    </p>
  </div>

</div>

{/* RINGKASAN KEUANGAN HARI INI */}
<div className="rounded-xl bg-white p-5 shadow-sm">
  <h3 className="mb-4 font-bold">
    Ringkasan Keuangan Hari Ini
  </h3>

  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

    <div className="rounded-lg bg-green-50 p-4">
      <p className="text-sm text-slate-500">
        Total Penjualan
      </p>
      <p className="mt-2 text-xl font-bold text-green-700">
        {rupiah(dashboardTotalSalesToday)}
      </p>
    </div>

    <div className="rounded-lg bg-red-50 p-4">
      <p className="text-sm text-slate-500">
        Biaya Operasional
      </p>
      <p className="mt-2 text-xl font-bold text-red-700">
        {rupiah(dashboardTotalExpensesToday)}
      </p>
    </div>

    <div className="rounded-lg bg-blue-50 p-4">
      <p className="text-sm text-slate-500">
        Selisih Penjualan dan Biaya
      </p>
      <p className="mt-2 text-xl font-bold text-blue-700">
        {rupiah(
          dashboardTotalSalesToday - dashboardTotalExpensesToday
        )}
      </p>
    </div>

  </div>
</div>

                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    { title: 'Total Produk', value: products.length, icon: Package },
                    { title: 'Total Kategori', value: categories.length, icon: Tags },
                    { title: 'Stok Menipis', value: stokRendah, icon: Warehouse },
                    { title: 'Transaksi', value: sales.length, icon: Receipt }
                  ].map(item => {
                    const Icon = item.icon
                    return (
                      <div key={item.title} className="rounded-xl bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-500">{item.title}</span>
                          <Icon className="text-blue-600" size={22} />
                        </div>
                        <p className="mt-3 text-3xl font-bold">{item.value}</p>
                      </div>
                    )
                  })}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <h3 className="font-bold">Ringkasan Penjualan</h3>
                    <p className="mt-4 text-sm text-slate-500">
                      Total seluruh transaksi tersimpan
                    </p>
                    <p className="mt-2 text-2xl font-bold text-green-600">
                      {rupiah(totalPenjualan)}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {sales.length} transaksi
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <h3 className="font-bold">Data Minimarket</h3>
                    <div className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span>Supplier</span><b>{suppliers.length}</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Pelanggan</span><b>{customers.length}</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Pembelian</span><b>{purchases.length}</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Penjualan</span><b>{sales.length}</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Transaksi Sementara</span>
                        <b className="text-orange-600">{pendingSales.length}</b>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <h3 className="mb-4 font-bold">Transaksi Terbaru</h3>
                  {sales.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Belum ada transaksi penjualan.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                          <tr>
                            <th className="p-3">Invoice</th>
                            <th className="p-3">Pelanggan</th>
                            <th className="p-3">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sales.slice(0, 5).map(sale => (
                            <tr key={sale.id} className="border-t">
                              <td className="p-3">{sale.invoiceNumber}</td>
                              <td className="p-3">{sale.customerName}</td>
                              <td className="p-3 font-semibold">
                                {rupiah(sale.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* KASIR */}
            {activeMenu === 'Kasir / POS' && (
              <div className="flex h-full min-h-0 flex-col gap-3">
                {activePendingId !== null && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm">
                    <div>
                      <b className="text-orange-800">
                        Sedang memproses transaksi sementara
                      </b>
                      <p className="text-orange-700">
                        Perubahan bisa disimpan kembali atau dilanjutkan ke pembayaran.
                      </p>
                    </div>
                    <button
                      onClick={savePendingSale}
                      disabled={isSaving || cart.length === 0}
                      className="rounded-lg border border-orange-400 px-4 py-2 font-semibold text-orange-800 hover:bg-orange-100 disabled:opacity-40"
                    >
                      <Save size={16} className="mr-2 inline" />
                      Simpan Perubahan
                    </button>
                  </div>
                )}

                <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden xl:grid-cols-5">
                  <section className="flex min-h-0 flex-col xl:col-span-3">
                    <div className="flex min-h-0 flex-1 flex-col rounded-xl bg-white p-4 shadow-sm">
                      <h3 className="mb-3 shrink-0 font-bold">Pilih Produk</h3>

                      <div className="relative">
                        <Search
                          className="absolute left-3 top-3 text-slate-400"
                          size={19}
                        />
                        <input
                          value={search}
                          onChange={event => setSearch(event.target.value)}
                          onKeyDown={event => {
                            if (event.key === 'Enter') {
                              const exact = products.find(
                                p => p.barcode === search.trim()
                              )
                              if (exact) addToCart(exact)
                              else if (filteredProducts.length === 1) {
                                addToCart(filteredProducts[0])
                              }
                            }
                          }}
                          placeholder="Scan barcode atau cari nama produk..."
                          className="w-full rounded-lg border py-3 pl-10 pr-4 outline-none focus:border-blue-500"
                          autoFocus
                        />
                      </div>

                      <div className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-lg border">
                        {filteredProducts.map(product => (
                          <button
                            key={product.id}
                            onClick={() => addToCart(product)}
                            disabled={product.stock <= 0}
                            className="flex w-full items-center justify-between gap-3 border-b px-3 py-2.5 text-left last:border-b-0 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{product.name}</p>
                              <p className="truncate text-xs text-slate-500">{product.barcode}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-4 text-sm">
                              <div className="text-right">
                                <b className="block text-blue-700">{rupiah(product.sellPrice)}</b>
                                <span className="text-xs text-slate-500">Stok: {product.stock}</span>
                              </div>
                              <Plus size={18} className="text-blue-600" />
                            </div>
                          </button>
                        ))}
                        {filteredProducts.length === 0 && (
                          <p className="py-8 text-center text-sm text-slate-500">Produk tidak ditemukan.</p>
                        )}
                      </div>
                    </div>
                  </section>

                  <section className="flex min-h-0 flex-col xl:col-span-2">
                    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-xl bg-white p-4 shadow-sm">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-bold">Keranjang Belanja</h3>
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                          {cart.length} produk
                        </span>
                      </div>

                      <label className="mb-2 block text-sm font-medium">
                        Pelanggan
                      </label>
                      <select
                        value={customerName}
                        onChange={event => setCustomerName(event.target.value)}
                        className="mb-4 w-full rounded-lg border p-3 text-sm"
                      >
                        <option value="Pelanggan Umum">Pelanggan Umum</option>
                        {customers.map(customer => (
                          <option key={customer.id} value={customer.name}>
                            {customer.name}
                          </option>
                        ))}
                      </select>

                      <div className="min-h-24 flex-1 space-y-3 overflow-y-auto">
                        {cart.length === 0 ? (
                          <div className="py-10 text-center text-slate-400">
                            <ShoppingCart className="mx-auto mb-3" size={35} />
                            <p className="text-sm">Keranjang masih kosong</p>
                          </div>
                        ) : cart.map(item => (
                          <div key={item.productId} className="border-b pb-3">
                            <div className="flex justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold">
                                  {item.productName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {rupiah(item.sellPrice)}
                                </p>
                              </div>
                              <button
                                onClick={() =>
                                  setCart(cart.filter(
                                    i => i.productId !== item.productId
                                  ))
                                }
                                className="text-red-500"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>

                            <div className="mt-2 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() =>
                                    updateCartQuantity(item.productId, -1)
                                  }
                                  className="rounded bg-slate-100 p-1"
                                >
                                  <Minus size={15} />
                                </button>
                                <span className="text-sm font-semibold">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() =>
                                    updateCartQuantity(item.productId, 1)
                                  }
                                  className="rounded bg-slate-100 p-1"
                                >
                                  <Plus size={15} />
                                </button>
                              </div>
                              <b className="text-sm">{rupiah(item.subtotal)}</b>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 shrink-0 space-y-2 border-t pt-3">
                        <div className="flex justify-between text-sm">
                          <span>Subtotal</span>
                          <b>{rupiah(subtotal)}</b>
                        </div>

                        <div>
                          <label className="mb-1 block text-sm">
                            Diskon (Rupiah)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={subtotal}
                            value={discount}
                            onChange={event => setDiscount(event.target.value)}
                            className="w-full rounded-lg border p-2"
                          />
                        </div>

                        <div className="flex justify-between border-t pt-3 text-lg font-bold">
                          <span>Total</span>
                          <span className="text-blue-700">
                            {rupiah(totalBayar)}
                          </span>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm">
                            Metode Pembayaran
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              onClick={() => setPaymentMethod('Tunai')}
                              className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-sm ${
                                paymentMethod === 'Tunai'
                                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                                  : ''
                              }`}
                            >
                              <Banknote size={18} /> Tunai
                            </button>
                            <button
                              onClick={() => setPaymentMethod('QRIS')}
                              className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-sm ${
                                paymentMethod === 'QRIS'
                                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                                  : ''
                              }`}
                            >
                              <CreditCard size={18} /> QRIS
                            </button>
                            <button
                              onClick={() => setPaymentMethod('Transfer')}
                              className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-sm ${
                                paymentMethod === 'Transfer'
                                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                                  : ''
                              }`}
                            >
                              <CreditCard size={18} /> Transfer
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-sm">
                            Jumlah Uang Dibayar
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={payment}
                            onChange={event => setPayment(event.target.value)}
                            placeholder="Masukkan jumlah pembayaran"
                            className="w-full rounded-lg border p-3"
                          />
                        </div>

                        <div className="flex justify-between rounded-lg bg-green-50 p-3">
                          <span className="text-sm font-medium">Kembalian</span>
                          <b className="text-green-700">{rupiah(kembalian)}</b>
                        </div>

                        <button
                          onClick={savePendingSale}
                          disabled={cart.length === 0 || isSaving}
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 p-3 font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Clock size={19} />
                          {activePendingId !== null
                            ? 'Simpan Perubahan Transaksi'
                            : 'Simpan Transaksi Sementara'}
                        </button>

                        <button
                          onClick={confirmPayment}
                          disabled={
                            cart.length === 0 ||
                            isSaving ||
                            jumlahBayar < totalBayar
                          }
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <CheckCircle size={19} />
                          Konfirmasi Pembayaran
                        </button>

                        <button
                          onClick={() => {
                            if (activePendingId !== null) {
                              alert(
                                'Transaksi ini sudah tersimpan sementara. Gunakan menu Transaksi Sementara untuk membatalkannya.'
                              )
                              return
                            }

                            if (confirm('Kosongkan keranjang?')) {
                              setCart([])
                              setDiscount('0')
                              setPayment('')
                            }
                          }}
                          disabled={isSaving}
                          className="w-full rounded-lg border p-3 text-sm text-red-600 hover:bg-red-50 disabled:opacity-40"
                        >
                          Kosongkan Keranjang
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* TRANSAKSI SEMENTARA */}
            {activeMenu === 'Transaksi Sementara' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-orange-50 p-5">
                  <div className="flex items-center gap-3">
                    <Clock className="text-orange-600" size={28} />
                    <div>
                      <h3 className="font-bold text-orange-900">
                        Transaksi Belum Dibayar
                      </h3>
                      <p className="text-sm text-orange-800">
                        Transaksi di sini belum mengurangi stok dan belum dihitung sebagai penjualan.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-bold">Daftar Transaksi Sementara</h3>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700">
                      {pendingSales.length} transaksi
                    </span>
                  </div>

                  {pendingSales.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                      <Clock className="mx-auto mb-3" size={40} />
                      <p className="font-medium">
                        Belum ada transaksi sementara.
                      </p>
                      <p className="mt-1 text-sm">
                        Transaksi yang disimpan dari kasir akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingSales.map(pending => (
                        <div
                          key={pending.id}
                          className="rounded-xl border p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <b>{pending.invoiceNumber}</b>
                                <span className="rounded-full bg-orange-100 px-2 py-1 text-xs font-semibold text-orange-700">
                                  Belum Dibayar
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-slate-500">
                                {formatTanggal(pending.date)}
                              </p>
                              <p className="mt-1 text-sm">
                                Pelanggan: <b>{pending.customerName}</b>
                              </p>
                            </div>

                            <div className="text-right">
                              <p className="text-xs text-slate-500">
                                Total transaksi
                              </p>
                              <p className="text-xl font-bold text-blue-700">
                                {rupiah(pending.total)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 border-t pt-3">
                            <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                              Barang dalam transaksi
                            </p>
                            <div className="space-y-1">
                              {pending.items.map((item, index) => (
                                <div
                                  key={`${pending.id}-${index}`}
                                  className="flex justify-between gap-3 text-sm"
                                >
                                  <span>
                                    {item.productName} × {item.quantity}
                                  </span>
                                  <span>{rupiah(item.subtotal)}</span>
                                </div>
                              ))}
                            </div>

                            <div className="mt-3 flex justify-between border-t pt-2 text-sm">
                              <span>Subtotal</span>
                              <b>{rupiah(pending.subtotal)}</b>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span>Diskon</span>
                              <b>{rupiah(pending.discount)}</b>
                            </div>
                            <div className="flex justify-between text-sm font-bold">
                              <span>Total</span>
                              <b>{rupiah(pending.total)}</b>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              onClick={() => resumePendingSale(pending)}
                              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                              <CreditCard size={16} />
                              Proses Pembayaran
                            </button>

                            <button
                              onClick={() => deletePendingSale(pending)}
                              className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={16} />
                              Batalkan / Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PRODUK */}
            {activeMenu === 'Produk' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-2 font-bold">Tambah Produk</h3>
                  {categories.length === 0 && (
                    <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                      Buat kategori terlebih dahulu di menu Kategori sebelum menambahkan produk.
                    </p>
                  )}
                  <div className="grid gap-3 md:grid-cols-3">
                    <input
                      placeholder="Barcode"
                      value={productForm.barcode}
                      onChange={e => setProductForm({
                        ...productForm, barcode: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      placeholder="Nama produk"
                      value={productForm.name}
                      onChange={e => setProductForm({
                        ...productForm, name: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <select
                      value={productForm.category}
                      onChange={e => setProductForm({
                        ...productForm, category: e.target.value
                      })}
                      disabled={categories.length === 0}
                      className="rounded-lg border p-3 disabled:bg-slate-100"
                    >
                      <option value="">Pilih kategori produk</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.name}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="Harga beli"
                      value={productForm.buyPrice}
                      onChange={e => setProductForm({
                        ...productForm, buyPrice: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      type="number"
                      placeholder="Harga jual"
                      value={productForm.sellPrice}
                      onChange={e => setProductForm({
                        ...productForm, sellPrice: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      type="number"
                      placeholder="Stok awal"
                      value={productForm.stock}
                      onChange={e => setProductForm({
                        ...productForm, stock: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                  </div>
                  <button
                    onClick={saveProduct}
                    className="mt-4 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-white"
                  >
                    <Plus size={18} /> Tambah Produk
                  </button>
                </div>

                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold">Daftar Produk</h3>
                    <input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Cari produk..."
                      className="rounded-lg border p-2"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="p-3">Barcode</th>
                          <th className="p-3">Nama</th>
                          <th className="p-3">Kategori</th>
                          <th className="p-3">Harga Jual</th>
                          <th className="p-3">Stok</th>
                          <th className="p-3">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map(product => (
                          <tr key={product.id} className="border-t">
                            <td className="p-3">{product.barcode}</td>
                            <td className="p-3 font-medium">{product.name}</td>
                            <td className="p-3">{product.category}</td>
                            <td className="p-3">{rupiah(product.sellPrice)}</td>
                            <td className="p-3">{product.stock}</td>
                            <td className="p-3">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => editProduct(product)}
                                  className="text-blue-600"
                                  title="Edit"
                                >
                                  <Pencil size={17} />
                                </button>
                                <button
                                  onClick={() => deleteProduct(product.id)}
                                  className="text-red-600"
                                  title="Hapus"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {products.length === 0 && (
                      <p className="py-8 text-center text-slate-500">
                        Belum ada produk.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* KATEGORI */}
            {activeMenu === 'Kategori' && (
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-bold">Kelola Kategori</h3>
                <div className="mb-5 flex gap-2">
                  <input
                    value={categoryName}
                    onChange={e => setCategoryName(e.target.value)}
                    placeholder="Nama kategori baru"
                    className="min-w-0 flex-1 rounded-lg border p-3"
                  />
                  <button
                    onClick={saveCategory}
                    className="rounded-lg bg-blue-600 px-4 text-white"
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="space-y-2">
                  {categories.map(category => {
                    const linkedCount = products.filter(product => product.category === category.name).length
                    return (
                      <div
                        key={category.id}
                        className="flex items-center justify-between rounded-lg border p-4"
                      >
                        <div>
                          <p className="font-medium">{category.name}</p>
                          <p className="text-xs text-slate-500">{linkedCount} produk terhubung</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button onClick={() => void editCategory(category)} className="text-blue-600" title="Ubah nama kategori">
                            <Pencil size={18} />
                          </button>
                          <button onClick={() => void deleteCategory(category.id)} className="text-red-600" title="Hapus kategori">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* PERSEDIAAN */}
            {activeMenu === 'Persediaan' && (
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold">Kontrol Persediaan</h3>
                  <button
                    onClick={loadData}
                    className="flex items-center gap-2 text-sm text-blue-600"
                  >
                    <RefreshCw size={16} /> Perbarui
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-3">Produk</th>
                        <th className="p-3">Barcode</th>
                        <th className="p-3">Stok</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(product => (
                        <tr key={product.id} className="border-t">
                          <td className="p-3 font-medium">{product.name}</td>
                          <td className="p-3">{product.barcode}</td>
                          <td className="p-3">{product.stock}</td>
                          <td className="p-3">
                            <span className={`rounded-full px-2 py-1 text-xs ${
                              product.stock <= 5
                                ? 'bg-red-100 text-red-700'
                                : 'bg-green-100 text-green-700'
                            }`}>
                              {product.stock <= 5 ? 'Stok Rendah' : 'Aman'}
                            </span>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => adjustStock(product)}
                              className="text-blue-600"
                            >
                              <Pencil size={17} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PEMBELIAN */}
            {activeMenu === 'Pembelian' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold">Catat Pembelian Stok</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    <select
                      value={purchaseProduct}
                      onChange={e => {
                        setPurchaseProduct(e.target.value)
                        const product = products.find(
                          p => p.id === Number(e.target.value)
                        )
                        if (product) {
                          setPurchasePrice(String(product.buyPrice))
                        }
                      }}
                      className="rounded-lg border p-3"
                    >
                      <option value="">Pilih produk</option>
                      {products.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={purchaseSupplier}
                      onChange={e => setPurchaseSupplier(e.target.value)}
                      className="rounded-lg border p-3"
                    >
                      <option value="">Supplier Umum</option>
                      {suppliers.map(supplier => (
                        <option key={supplier.id} value={supplier.name}>
                          {supplier.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={purchaseQuantity}
                      onChange={e => setPurchaseQuantity(e.target.value)}
                      placeholder="Jumlah"
                      className="rounded-lg border p-3"
                    />
                    <input
                      type="number"
                      min="0"
                      value={purchasePrice}
                      onChange={e => setPurchasePrice(e.target.value)}
                      placeholder="Harga beli satuan"
                      className="rounded-lg border p-3"
                    />
                  </div>
                  <button
                    onClick={savePurchase}
                    className="mt-4 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-white"
                  >
                    <Save size={18} /> Simpan Pembelian
                  </button>
                </div>

                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold">Riwayat Pembelian</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="p-3">Invoice</th>
                          <th className="p-3">Tanggal</th>
                          <th className="p-3">Supplier</th>
                          <th className="p-3">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchases.map(purchase => (
                          <tr key={purchase.id} className="border-t">
                            <td className="p-3">{purchase.invoiceNumber}</td>
                            <td className="p-3">{formatTanggal(purchase.date)}</td>
                            <td className="p-3">{purchase.supplierName}</td>
                            <td className="p-3">{rupiah(purchase.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SUPPLIER */}
            {activeMenu === 'Supplier' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold">Tambah Supplier</h3>
                  <div className="grid gap-3 md:grid-cols-3">
                    <input
                      placeholder="Nama supplier"
                      value={supplierForm.name}
                      onChange={e => setSupplierForm({
                        ...supplierForm, name: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      placeholder="Nomor telepon"
                      value={supplierForm.phone}
                      onChange={e => setSupplierForm({
                        ...supplierForm, phone: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      placeholder="Alamat"
                      value={supplierForm.address}
                      onChange={e => setSupplierForm({
                        ...supplierForm, address: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                  </div>
                  <button
                    onClick={saveSupplier}
                    className="mt-4 rounded-lg bg-blue-600 px-5 py-3 text-white"
                  >
                    <Plus className="mr-2 inline" size={17} />
                    Tambah Supplier
                  </button>
                </div>

                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold">Daftar Supplier</h3>
                  {suppliers.map(supplier => (
                    <div
                      key={supplier.id}
                      className="flex items-center justify-between border-b py-3"
                    >
                      <div>
                        <p className="font-semibold">{supplier.name}</p>
                        <p className="text-sm text-slate-500">
                          {supplier.phone} · {supplier.address}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteSupplier(supplier.id)}
                        className="text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PELANGGAN */}
            {activeMenu === 'Pelanggan' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold">Tambah Pelanggan</h3>
                  <div className="grid gap-3 md:grid-cols-3">
                    <input
                      placeholder="Nama pelanggan"
                      value={customerForm.name}
                      onChange={e => setCustomerForm({
                        ...customerForm, name: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      placeholder="Nomor telepon"
                      value={customerForm.phone}
                      onChange={e => setCustomerForm({
                        ...customerForm, phone: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                    <input
                      placeholder="Alamat"
                      value={customerForm.address}
                      onChange={e => setCustomerForm({
                        ...customerForm, address: e.target.value
                      })}
                      className="rounded-lg border p-3"
                    />
                  </div>
                  <button
                    onClick={saveCustomer}
                    className="mt-4 rounded-lg bg-blue-600 px-5 py-3 text-white"
                  >
                    <Plus className="mr-2 inline" size={17} />
                    Tambah Pelanggan
                  </button>
                </div>

                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold">Daftar Pelanggan</h3>
                  {customers.map(customer => (
                    <div
                      key={customer.id}
                      className="flex items-center justify-between border-b py-3"
                    >
                      <div>
                        <p className="font-semibold">{customer.name}</p>
                        <p className="text-sm text-slate-500">
                          {customer.phone} · {customer.address}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteCustomer(customer.id)}
                        className="text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* RIWAYAT PENJUALAN */}
            {activeMenu === 'Riwayat Penjualan' && (
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-bold">Riwayat Penjualan</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-3">Invoice</th>
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">Pelanggan</th>
                        <th className="p-3">Total</th>
                        <th className="p-3">Pembayaran</th>
                        <th className="p-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map(sale => (
                        <tr key={sale.id} className="border-t">
                          <td className="p-3">{sale.invoiceNumber}</td>
                          <td className="p-3">{formatTanggal(sale.date)}</td>
                          <td className="p-3">{sale.customerName}</td>
                          <td className="p-3 font-semibold">
                            {rupiah(sale.total)}
                          </td>
                          <td className="p-3">{sale.paymentMethod}</td>
                          <td className="p-3">
                            <button
                              onClick={() => setSelectedSale(sale)}
                              className="text-blue-600"
                              title="Lihat dan cetak struk"
                            >
                              <Receipt size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {sales.length === 0 && (
                    <p className="py-8 text-center text-slate-500">
                      Belum ada transaksi.
                    </p>
                  )}
                </div>
              </div>
            )}

{/* LAPORAN PENJUALAN */}
{activeMenu === 'Laporan Penjualan' && (
  <div id="sales-report" className="space-y-5">

    <div className="no-print rounded-xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">
        Filter Laporan Penjualan
      </h3>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Dari Tanggal
          </label>
          <input
            type="date"
            value={reportStart}
            onChange={e => setReportStart(e.target.value)}
            className="w-full rounded-lg border p-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Sampai Tanggal
          </label>
          <input
            type="date"
            value={reportEnd}
            onChange={e => setReportEnd(e.target.value)}
            className="w-full rounded-lg border p-2"
          />
        </div>

        <div className="flex items-end">
          <button
            onClick={() => {
            document.body.classList.add('print-report')

        const selesaiCetak = () => {
            document.body.classList.remove('print-report')
            window.removeEventListener('afterprint', selesaiCetak)
          }

            window.addEventListener('afterprint', selesaiCetak)
            window.print()
        }}
            className="w-full rounded-lg bg-blue-600 p-2.5 font-semibold text-white hover:bg-blue-700"
          >
            <Printer size={18} className="mr-2 inline" />
            Cetak Laporan
          </button>
        </div>
      </div>
    </div>

    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold">
        LAPORAN PENJUALAN
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Periode: {reportStart || 'Semua'} sampai {reportEnd || 'Semua'}
      </p>

<div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

  {/* TOTAL OMZET */}
  <div className="rounded-lg bg-blue-50 p-4">
    <p className="text-sm text-blue-700">Total Omzet</p>
    <h3 className="mt-2 text-xl font-bold text-blue-800">
      {rupiah(reportRevenue)}
    </h3>
  </div>

  {/* TOTAL MODAL */}
  <div className="rounded-lg bg-orange-50 p-4">
    <p className="text-sm text-orange-700">Total Modal</p>
    <h3 className="mt-2 text-xl font-bold text-orange-800">
      {rupiah(reportCapital)}
    </h3>
  </div>

  {/* LABA KOTOR */}
  <div className="rounded-lg bg-green-50 p-4">
    <p className="text-sm text-green-700">Keuntungan Kotor</p>
    <h3 className="mt-2 text-xl font-bold text-green-800">
      {rupiah(reportProfit)}
    </h3>
  </div>

  {/* JUMLAH TRANSAKSI */}
  <div className="rounded-lg bg-purple-50 p-4">
    <p className="text-sm text-purple-700">Jumlah Transaksi</p>
    <h3 className="mt-2 text-xl font-bold text-purple-800">
      {reportTransactionCount}
    </h3>
  </div>

</div>

{/* BIAYA OPERASIONAL DAN LABA BERSIH */}
<div className="mt-4 grid gap-4 sm:grid-cols-2">

  <div className="rounded-lg bg-orange-50 p-4">
    <p className="text-sm text-orange-700">
      Biaya Operasional
    </p>
    <h3 className="mt-2 text-xl font-bold text-orange-800">
      {rupiah(reportOperationalExpense)}
    </h3>
  </div>

  <div className="rounded-lg bg-emerald-50 p-4">
    <p className="text-sm text-emerald-700">
      LABA BERSIH
    </p>
    <h3 className="mt-2 text-xl font-bold text-emerald-800">
      {rupiah(reportNetProfit)}
    </h3>
  </div>

</div>
      <div className="mt-4 rounded-lg bg-slate-50 p-4">
        <p className="text-sm text-slate-600">
          Total Barang Terjual
        </p>
        <h3 className="text-2xl font-bold">
          {reportQuantity} barang
        </h3>
      </div>
    </div>

    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">
        10 Produk Terlaris
      </h3>

      {bestSellingProducts.length === 0 ? (
        <p className="text-sm text-slate-500">
          Belum ada data penjualan.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left">
                <th className="p-3">No</th>
                <th className="p-3">Nama Produk</th>
                <th className="p-3 text-right">Terjual</th>
                <th className="p-3 text-right">Omzet</th>
              </tr>
            </thead>
            <tbody>
              {bestSellingProducts.map((item, index) => (
                <tr key={index} className="border-b">
                  <td className="p-3">{index + 1}</td>
                  <td className="p-3 font-medium">{item.name}</td>
                  <td className="p-3 text-right">
                    {item.quantity}
                  </td>
                  <td className="p-3 text-right">
                    {rupiah(item.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

{/* REKAP PENJUALAN HARIAN */}
<div className="rounded-xl bg-white p-5 shadow-sm">
  <h3 className="mb-4 text-lg font-bold">Rekap Penjualan Harian</h3>

  {dailySalesReport.length === 0 ? (
    <p className="text-sm text-slate-500">Belum ada data penjualan atau biaya operasional.</p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-slate-50 text-left">
            <th className="p-3">Tanggal</th>
            <th className="p-3 text-right">Omzet</th>
            <th className="p-3 text-right">Modal</th>
            <th className="p-3 text-right">Laba Kotor</th>
            <th className="p-3 text-right">Biaya Operasional</th>
            <th className="p-3 text-right">Laba Bersih</th>
            <th className="p-3 text-right">Transaksi</th>
          </tr>
        </thead>
        <tbody>
          {dailySalesReport.map(item => (
            <tr key={item.date} className="border-b">
              <td className="p-3">
                {new Date(`${item.date}T00:00:00`).toLocaleDateString('id-ID')}
              </td>
              <td className="p-3 text-right">{rupiah(item.revenue)}</td>
              <td className="p-3 text-right">{rupiah(item.capital)}</td>
              <td className="p-3 text-right">{rupiah(item.profit)}</td>
              <td className="p-3 text-right text-orange-700">
                {rupiah(item.operationalExpense)}
              </td>
              <td className="p-3 text-right font-bold text-green-700">
                {rupiah(item.netProfit)}
              </td>
              <td className="p-3 text-right">{item.transactions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>


{/* REKAP BIAYA OPERASIONAL HARIAN */}
<div className="rounded-xl bg-white p-5 shadow-sm">
  <h3 className="mb-4 text-lg font-bold">
    Rekap Biaya Operasional Harian
  </h3>

  {dailyExpenseReport.length === 0 ? (
    <p className="text-sm text-slate-500">
      Belum ada data biaya operasional.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-slate-50 text-left">
            <th className="p-3">Tanggal</th>
            <th className="p-3 text-right">Total Biaya</th>
          </tr>
        </thead>
        <tbody>
          {dailyExpenseReport.map(item => (
            <tr key={item.date} className="border-b">
              <td className="p-3">
                {new Date(`${item.date}T00:00:00`).toLocaleDateString('id-ID')}
              </td>
              <td className="p-3 text-right font-semibold text-orange-700">
                {rupiah(item.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>


{/* REKAP PENJUALAN BULANAN */}
<div className="rounded-xl bg-white p-5 shadow-sm">
  <h3 className="mb-4 text-lg font-bold">Rekap Penjualan Bulanan</h3>

  {monthlySalesReport.length === 0 ? (
    <p className="text-sm text-slate-500">Belum ada data penjualan atau biaya operasional.</p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-slate-50 text-left">
            <th className="p-3">Bulan</th>
            <th className="p-3 text-right">Omzet</th>
            <th className="p-3 text-right">Modal</th>
            <th className="p-3 text-right">Laba Kotor</th>
            <th className="p-3 text-right">Biaya Operasional</th>
            <th className="p-3 text-right">Laba Bersih</th>
            <th className="p-3 text-right">Transaksi</th>
          </tr>
        </thead>
        <tbody>
          {monthlySalesReport.map(item => (
            <tr key={item.month} className="border-b">
              <td className="p-3 capitalize">
                {new Date(`${item.month}-01T00:00:00`).toLocaleDateString('id-ID', {
                  month: 'long',
                  year: 'numeric'
                })}
              </td>
              <td className="p-3 text-right">{rupiah(item.revenue)}</td>
              <td className="p-3 text-right">{rupiah(item.capital)}</td>
              <td className="p-3 text-right">{rupiah(item.profit)}</td>
              <td className="p-3 text-right text-orange-700">
                {rupiah(item.operationalExpense)}
              </td>
              <td className="p-3 text-right font-bold text-green-700">
                {rupiah(item.netProfit)}
              </td>
              <td className="p-3 text-right">{item.transactions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>

{/* REKAP BIAYA OPERASIONAL BULANAN */}
<div className="rounded-xl bg-white p-5 shadow-sm">
  <h3 className="mb-4 text-lg font-bold">
    Rekap Biaya Operasional Bulanan
  </h3>

  {monthlyExpenseReport.length === 0 ? (
    <p className="text-sm text-slate-500">
      Belum ada data biaya operasional.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-slate-50 text-left">
            <th className="p-3">Bulan</th>
            <th className="p-3 text-right">Total Biaya</th>
          </tr>
        </thead>
        <tbody>
          {monthlyExpenseReport.map(item => (
            <tr key={item.month} className="border-b">
              <td className="p-3 capitalize">
                {new Date(`${item.month}-01T00:00:00`).toLocaleDateString('id-ID', {
                  month: 'long',
                  year: 'numeric'
                })}
              </td>
              <td className="p-3 text-right font-semibold text-orange-700">
                {rupiah(item.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>

    {/* REKAP PENJUALAN PER KASIR */}
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">
        Rekap Penjualan Per Kasir
      </h3>

      {cashierSalesReport.length === 0 ? (
        <p className="text-sm text-slate-500">
          Belum ada transaksi kasir pada periode ini.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left">
                <th className="p-3">Nama Kasir</th>
                <th className="p-3">Nomor Shift</th>
                <th className="p-3 text-right">Transaksi</th>
                <th className="p-3 text-right">Tunai</th>
                <th className="p-3 text-right">QRIS</th>
                <th className="p-3 text-right">Transfer</th>
                <th className="p-3 text-right">Transaksi Lama</th>
                <th className="p-3 text-right">Total Penjualan</th>
              </tr>
            </thead>
            <tbody>
              {cashierSalesReport.map(item => (
                <tr key={item.shiftId} className="border-b">
                  <td className="p-3 font-medium">{item.cashierName}</td>
                  <td className="p-3">{item.shiftId === 0 ? '-' : `#${item.shiftId}`}</td>
                  <td className="p-3 text-right">{item.transactions}</td>
                  <td className="p-3 text-right">{rupiah(item.cashSales)}</td>
                  <td className="p-3 text-right">{rupiah(item.qrisSales)}</td>
                  <td className="p-3 text-right">{rupiah(item.transferSales)}</td>
                  <td className="p-3 text-right">{rupiah(item.legacyNonCashSales)}</td>
                  <td className="p-3 text-right font-bold">{rupiah(item.totalSales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">
        Rincian Transaksi
      </h3>

      {filteredReportSales.length === 0 ? (
        <p className="text-sm text-slate-500">
          Tidak ada transaksi pada periode ini.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left">
                <th className="p-3">Tanggal</th>
                <th className="p-3">No. Invoice</th>
                <th className="p-3">Pelanggan</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3">Pembayaran</th>
              </tr>
            </thead>
            <tbody>
              {filteredReportSales.map((sale, index) => (
                <tr key={sale.invoiceNumber || index} className="border-b">
                  <td className="p-3">
                    {new Date(sale.date).toLocaleDateString('id-ID')}
                  </td>
                  <td className="p-3">{sale.invoiceNumber}</td>
                  <td className="p-3">{sale.customerName || '-'}</td>
                  <td className="p-3 text-right font-semibold">
                    {rupiah(sale.total)}
                  </td>
                  <td className="p-3">{sale.paymentMethod}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

  </div>
)}
{/* BIAYA OPERASIONAL */}
{activeMenu === 'Biaya Operasional' && (
  <div className="space-y-5">

    {/* FORM BIAYA */}
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-bold">
        {editingExpenseId !== null
          ? 'Edit Biaya Operasional'
          : 'Tambah Biaya Operasional'}
      </h2>

      <div className="grid gap-4 md:grid-cols-2">

        <div>
          <label className="mb-1 block text-sm font-medium">
            Tanggal
          </label>
          <input
            type="date"
            value={expenseForm.date}
            onChange={e =>
              setExpenseForm({
                ...expenseForm,
                date: e.target.value
              })
            }
            className="w-full rounded-lg border p-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Kategori Biaya
          </label>
          <select
            value={expenseForm.category}
            onChange={e =>
              setExpenseForm({
                ...expenseForm,
                category: e.target.value
              })
            }
            className="w-full rounded-lg border p-2"
          >
            <option value="Listrik">Listrik</option>
            <option value="Gaji">Gaji Karyawan</option>
            <option value="Sewa">Sewa Toko</option>
            <option value="Transportasi">Transportasi</option>
            <option value="Internet">Internet</option>
            <option value="Air">Air</option>
            <option value="Perawatan">Perawatan</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Keterangan
          </label>
          <input
            type="text"
            value={expenseForm.description}
            onChange={e =>
              setExpenseForm({
                ...expenseForm,
                description: e.target.value
              })
            }
            placeholder="Contoh: Pembayaran listrik bulan ini"
            className="w-full rounded-lg border p-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Nominal Biaya
          </label>
          <input
            type="number"
            min="1"
            value={expenseForm.amount}
            onChange={e =>
              setExpenseForm({
                ...expenseForm,
                amount: e.target.value
              })
            }
            placeholder="Masukkan nominal"
            className="w-full rounded-lg border p-2"
          />
        </div>

      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={saveExpense}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
        >
          <Save size={18} className="mr-2 inline" />
          {editingExpenseId !== null ? 'Update Biaya' : 'Simpan Biaya'}
        </button>

        {editingExpenseId !== null && (
          <button
            onClick={() => {
              setEditingExpenseId(null)
              setExpenseForm({
                date: new Date().toISOString().slice(0, 10),
                category: 'Listrik',
                description: '',
                amount: ''
              })
            }}
            className="rounded-lg bg-slate-200 px-5 py-2.5 font-semibold text-slate-700"
          >
            Batal Edit
          </button>
        )}
      </div>
    </div>

    {/* DAFTAR BIAYA */}
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-bold">
        Riwayat Biaya Operasional
      </h2>

      <div className="mb-4 rounded-lg bg-orange-50 p-4">
        <p className="text-sm text-orange-700">
          Total Seluruh Biaya Operasional
        </p>
        <h3 className="mt-1 text-2xl font-bold text-orange-800">
          {rupiah(
            operationalExpenses.reduce(
              (total, expense) => total + expense.amount,
              0
            )
          )}
        </h3>
      </div>

      {operationalExpenses.length === 0 ? (
        <p className="text-sm text-slate-500">
          Belum ada biaya operasional.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left">
                <th className="p-3">Tanggal</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Keterangan</th>
                <th className="p-3 text-right">Nominal</th>
                <th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {operationalExpenses.map(expense => (
                <tr key={expense.id} className="border-b">
                  <td className="p-3">{expense.date}</td>
                  <td className="p-3">{expense.category}</td>
                  <td className="p-3">{expense.description}</td>
                  <td className="p-3 text-right font-semibold">
                    {rupiah(expense.amount)}
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => editExpense(expense)}
                        className="rounded-lg bg-blue-100 p-2 text-blue-700"
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        onClick={() =>
                          expense.id && deleteExpense(expense.id)
                        }
                        className="rounded-lg bg-red-100 p-2 text-red-700"
                        title="Hapus"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

  </div>
)}
{/* OPEN SHIFT */}
{activeMenu === 'Open Shift' && (
  <div className="space-y-5">

    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-bold">
        Buka Shift Kasir
      </h2>

      {activeShift ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="font-semibold text-green-700">
            Shift sedang aktif
          </p>

          <p className="mt-2 text-sm text-slate-600">
            Nama Kasir: {activeShift.cashierName}
          </p>

          <p className="text-sm text-slate-600">
            Modal Awal: {rupiah(activeShift.openingCash)}
          </p>

          <p className="text-sm text-slate-600">
            Dibuka: {new Date(activeShift.openedAt).toLocaleString('id-ID')}
          </p>
        </div>
      ) : (
        <div className="max-w-xl space-y-4">

          <div>
            <label className="mb-1 block text-sm font-medium">
              Nama Kasir
            </label>

            <input
              type="text"
              value={cashierName}
              readOnly
              className="w-full rounded-lg border bg-slate-100 p-3"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Modal Awal Kasir (Rp)
            </label>

            <input
              type="number"
              min="0"
              value={openingCash}
              onChange={e => setOpeningCash(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Contoh: 500000"
            />
          </div>

          <button
            onClick={openShift}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Buka Shift Sekarang
          </button>

        </div>
      )}
    </div>

  </div>
)}
{/* CLOSE SHIFT */}
{activeMenu === 'Close Shift' && (
  <div className="space-y-5">

    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-bold">
        Tutup Shift Kasir
      </h2>

      {!activeShift ? (
        <p className="text-sm text-slate-500">
          Tidak ada shift aktif. Silakan buka shift terlebih dahulu.
        </p>
      ) : (
        <div className="max-w-2xl space-y-4">

          <div className="rounded-lg border bg-slate-50 p-4">
            <p className="font-semibold">
              Informasi Shift
            </p>

            <p className="mt-2 text-sm text-slate-600">
              Kasir: {activeShift.cashierName}
            </p>

            <p className="text-sm text-slate-600">
              Waktu Buka: {new Date(activeShift.openedAt).toLocaleString('id-ID')}
            </p>

            <p className="text-sm text-slate-600">
              Modal Awal: {rupiah(activeShift.openingCash)}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Uang Aktual di Laci Kasir (Rp)
            </label>

            <input
              type="number"
              min="0"
              value={closingCash}
              onChange={e => setClosingCash(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Hitung seluruh uang tunai di laci"
            />
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-800">
              Perhatian
            </p>

            <p className="mt-1 text-sm text-amber-700">
              Pastikan seluruh uang tunai sudah dihitung sebelum menutup shift.
              Sistem akan menghitung total penjualan dan selisih kas secara otomatis.
            </p>
          </div>

          <button
            onClick={closeShift}
            className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
          >
            Tutup Shift Sekarang
          </button>

        </div>
      )}
    </div>

  </div>
)}

{/* RIWAYAT SHIFT */}
{activeMenu === 'Riwayat Shift' && (
  <div className="space-y-5">

    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-bold">
        Riwayat Shift Kasir
      </h2>

      {shifts.length === 0 ? (
        <p className="text-sm text-slate-500">
          Belum ada riwayat shift.
        </p>
      ) : (
        <div className="space-y-4">

          {shifts.map(shift => (
            <div
              key={shift.id}
              className="rounded-xl border p-4"
            >

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">
                    {shift.cashierName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Shift #{shift.id}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    shift.status === 'Open'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {shift.status === 'Open' ? 'Aktif' : 'Ditutup'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">

                <div>
                  <p className="text-slate-500">Waktu Buka</p>
                  <p className="font-medium">
                    {new Date(shift.openedAt).toLocaleString('id-ID')}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Waktu Tutup</p>
                  <p className="font-medium">
                    {shift.closedAt
                      ? new Date(shift.closedAt).toLocaleString('id-ID')
                      : 'Masih Aktif'}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Modal Awal</p>
                  <p className="font-medium">
                    {rupiah(shift.openingCash)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Penjualan Tunai</p>
                  <p className="font-medium">
                    {rupiah(shift.cashSales || 0)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Penjualan QRIS</p>
                  <p className="font-medium">
                    {rupiah(shift.qrisSales || 0)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Penjualan Transfer</p>
                  <p className="font-medium">
                    {rupiah(shift.transferSales || 0)}
                  </p>
                </div>

                {(shift.legacyNonCashSales || 0) > 0 && (
                  <div>
                    <p className="text-slate-500">Non-Tunai Transaksi Lama</p>
                    <p className="font-medium">
                      {rupiah(shift.legacyNonCashSales || 0)}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-slate-500">Total Penjualan</p>
                  <p className="font-semibold text-blue-700">
                    {rupiah(shift.totalSales || 0)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Biaya Operasional</p>
                  <p className="font-medium text-red-600">
                    {rupiah(shift.operationalExpenses || 0)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Kas Seharusnya</p>
                  <p className="font-semibold">
                    {rupiah(shift.expectedCash || 0)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Uang Aktual</p>
                  <p className="font-medium">
                    {shift.closingCash !== undefined
                      ? rupiah(shift.closingCash)
                      : '-'}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Selisih Kas</p>
                  <p className={`font-bold ${
                    (shift.cashDifference || 0) < 0
                      ? 'text-red-600'
                      : (shift.cashDifference || 0) > 0
                        ? 'text-green-600'
                        : 'text-slate-700'
                  }`}>
                    {shift.cashDifference !== undefined
                      ? rupiah(shift.cashDifference)
                      : '-'}
                  </p>
                </div>

              </div>

{shift.status === 'Closed' && (
  <button
    onClick={() => printShiftReport(shift)}
    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
  >
    Cetak Laporan Shift
  </button>
)}

            </div>
          ))}

        </div>
      )}
    </div>

  </div>
)}
            {/* PENGATURAN PENGGUNA */}
            {activeMenu === 'Pengaturan Pengguna' && currentUser.role === 'Owner' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <h3 className="mb-1 text-lg font-bold">Tambah Akun Kasir</h3>
                  <p className="mb-5 text-sm text-slate-500">
                    Buat akun agar kasir dapat login menggunakan username dan PIN masing-masing.
                  </p>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <input
                      value={newCashierName}
                      onChange={e => setNewCashierName(e.target.value)}
                      placeholder="Nama kasir"
                      className="w-full rounded-lg border p-3"
                    />
                    <input
                      value={newCashierUsername}
                      onChange={e => setNewCashierUsername(e.target.value)}
                      placeholder="Username kasir"
                      className="w-full rounded-lg border p-3"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={newCashierPIN}
                      onChange={e => setNewCashierPIN(e.target.value.replace(/\D/g, ''))}
                      placeholder="PIN 6 angka"
                      className="w-full rounded-lg border p-3"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={confirmCashierPIN}
                      onChange={e => setConfirmCashierPIN(e.target.value.replace(/\D/g, ''))}
                      placeholder="Konfirmasi PIN"
                      className="w-full rounded-lg border p-3"
                    />
                  </div>

                  <button
                    onClick={createCashier}
                    className="mt-4 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                  >
                    Tambahkan Kasir
                  </button>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <h3 className="mb-4 text-lg font-bold">Daftar Pengguna</h3>
                  {users.length === 0 ? (
                    <p className="text-sm text-slate-500">Belum ada akun pengguna.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px] text-left text-sm">
                        <thead>
                          <tr className="border-b bg-slate-50 text-slate-600">
                            <th className="p-3">Nama</th>
                            <th className="p-3">Username</th>
                            <th className="p-3">Role</th>
                            <th className="p-3">Status</th>
                            <th className="p-3">Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map(user => (
                            <tr key={user.id} className="border-b">
                              <td className="p-3 font-medium">{user.name}</td>
                              <td className="p-3">{user.username}</td>
                              <td className="p-3">{user.role}</td>
                              <td className="p-3">
                                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${user.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                  {user.active ? 'Aktif' : 'Nonaktif'}
                                </span>
                              </td>
                              <td className="p-3">
                                <button
                                  onClick={() => void toggleUserActive(user)}
                                  disabled={user.id === currentUser.id}
                                  className={`rounded-lg px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 ${user.active ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                                >
                                  {user.active ? 'Nonaktifkan' : 'Aktifkan'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PENGATURAN */}
            {activeMenu === 'Pengaturan' && currentUser.role === 'Owner' && (
              <div className="space-y-5 rounded-xl bg-white p-6 shadow-sm">
                <div><h3 className="mb-1 text-lg font-bold">Identitas Usaha & Kop Struk</h3><p className="text-sm text-slate-500">Informasi ini tampil pada struk penjualan.</p></div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <label className="text-sm font-medium">Nama usaha<input value={storeSettings.businessName} onChange={e => setStoreSettings(v => ({...v,businessName:e.target.value}))} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="text-sm font-medium">Nomor telepon<input value={storeSettings.phone} onChange={e => setStoreSettings(v => ({...v,phone:e.target.value}))} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="text-sm font-medium md:col-span-2">Alamat usaha<textarea value={storeSettings.address} onChange={e => setStoreSettings(v => ({...v,address:e.target.value}))} className="mt-1 w-full rounded-lg border p-3" rows={2} /></label>
                  <label className="text-sm font-medium">Email<input value={storeSettings.email} onChange={e => setStoreSettings(v => ({...v,email:e.target.value}))} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="text-sm font-medium">Pesan bawah struk<input value={storeSettings.footer} onChange={e => setStoreSettings(v => ({...v,footer:e.target.value}))} className="mt-1 w-full rounded-lg border p-3" /></label>
                </div>
                <div className="rounded-lg border p-4"><label className="block text-sm font-medium">Logo usaha (gambar, maksimal 1 MB)</label><input type="file" accept="image/*" onChange={e => handleStoreLogo(e.target.files?.[0])} className="mt-2 block w-full text-sm" />
                  {storeSettings.logo && <div className="mt-3 flex items-center gap-3"><img src={storeSettings.logo} alt="Logo usaha" className="h-16 w-16 rounded border object-contain p-1" /><button onClick={() => setStoreSettings(v => ({...v,logo:''}))} className="rounded-lg border px-3 py-2 text-sm">Hapus logo</button></div>}
                </div>
                <button onClick={saveStoreSettings} className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white">Simpan Identitas Usaha</button>
                <p className="text-xs text-slate-500">Data tersimpan di browser/perangkat ini. Jangan hapus data situs agar data usaha dan transaksi tetap aman.</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODAL KONFIRMASI PEMBAYARAN */}
      {showPaymentConfirmation && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                Konfirmasi Pembayaran
              </h3>
              <button
                onClick={() => setShowPaymentConfirmation(false)}
                className="text-slate-500"
                disabled={isSaving}
              >
                <X size={21} />
              </button>
            </div>

            <p className="mb-4 text-sm text-slate-500">
              Pastikan pembayaran pelanggan sudah diterima.
            </p>

            <div className="space-y-3 rounded-lg bg-slate-50 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span>Pelanggan</span>
                <b className="text-right">{customerName}</b>
              </div>
              <div className="flex justify-between">
                <span>Jumlah jenis produk</span>
                <b>{cart.length}</b>
              </div>
              <div className="flex justify-between">
                <span>Total barang</span>
                <b>
                  {cart.reduce((total, item) => total + item.quantity, 0)}
                </b>
              </div>
              <div className="flex justify-between">
                <span>Subtotal</span>
                <b>{rupiah(subtotal)}</b>
              </div>
              <div className="flex justify-between">
                <span>Diskon</span>
                <b>{rupiah(diskon)}</b>
              </div>
              <hr />
              <div className="flex justify-between text-base">
                <b>Total Belanja</b>
                <b className="text-blue-700">{rupiah(totalBayar)}</b>
              </div>
              <div className="flex justify-between">
                <span>Uang Dibayar</span>
                <b>{rupiah(jumlahBayar)}</b>
              </div>
              <div className="flex justify-between text-green-700">
                <span>Kembalian</span>
                <b>{rupiah(kembalian)}</b>
              </div>
              <div className="flex justify-between">
                <span>Metode Pembayaran</span>
                <b>{paymentMethod}</b>
              </div>
            </div>

            <p className="my-4 text-center text-xs text-slate-500">
              Setelah dikonfirmasi, stok akan berkurang dan transaksi
              masuk ke riwayat penjualan.
              {activePendingId !== null &&
                ' Transaksi sementara yang sedang diproses juga akan dihapus.'}
            </p>

            <button
              onClick={saveSale}
              disabled={isSaving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 p-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle size={18} />
              {isSaving
                ? 'Memproses Pembayaran...'
                : 'Ya, Pembayaran Diterima'}
            </button>

            <button
              onClick={() => setShowPaymentConfirmation(false)}
              disabled={isSaving}
              className="mt-2 w-full rounded-lg border p-3 text-sm hover:bg-slate-50 disabled:opacity-50"
            >
              Periksa Kembali
            </button>
          </div>
        </div>
      )}

      {/* MODAL DETAIL STRUK */}
      {selectedSale && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-bold">Detail Struk</h3>
              <button
                onClick={() => setSelectedSale(null)}
                className="text-slate-500"
              >
                <X size={21} />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-center font-bold">MINIMARKET POS</p>
              <p className="text-center text-xs text-slate-500">
                Struk Pembelian
              </p>
              <hr />
              <p>Invoice: {selectedSale.invoiceNumber}</p>
              <p>Tanggal: {formatTanggal(selectedSale.date)}</p>
              <p>Pelanggan: {selectedSale.customerName}</p>
              <hr />

              {selectedSale.items.map((item, index) => (
                <div key={index} className="flex justify-between gap-2">
                  <span>
                    {item.productName} x{item.quantity}
                  </span>
                  <span>{rupiah(item.subtotal)}</span>
                </div>
              ))}

              <hr />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <b>{rupiah(selectedSale.subtotal)}</b>
              </div>
              <div className="flex justify-between">
                <span>Diskon</span>
                <b>{rupiah(selectedSale.discount)}</b>
              </div>
              <div className="flex justify-between text-base">
                <b>Total</b>
                <b>{rupiah(selectedSale.total)}</b>
              </div>
              <div className="flex justify-between">
                <span>Bayar</span>
                <b>{rupiah(selectedSale.payment)}</b>
              </div>
              <div className="flex justify-between">
                <span>Kembalian</span>
                <b>{rupiah(selectedSale.change)}</b>
              </div>
              <p>Metode: {selectedSale.paymentMethod}</p>
              <hr />
              <p className="pt-2 text-center text-xs">
                Terima kasih telah berbelanja
              </p>
            </div>

            <button
              onClick={printReceipt}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 p-3 font-semibold text-white"
            >
              <Printer size={18} /> Cetak Struk
            </button>
          </div>
        </div>
      )}

      {/* AREA CETAK STRUK */}
      {selectedSale && (
        <div id="receipt-print">
          <div style={{
            maxWidth: '300px',
            margin: '0 auto',
            fontFamily: 'monospace',
            fontSize: '10px',
            lineHeight: 1.2,
            textAlign: 'left'
          }}>
            {storeSettings.logo && <div style={{ textAlign: 'center', marginBottom: '6px' }}><img src={storeSettings.logo} alt="Logo usaha" style={{ maxWidth: '72px', maxHeight: '40px', objectFit: 'contain' }} /></div>}
<h2 style={{ textAlign: 'center', fontSize: '12px', margin: '2px 0' }}>{storeSettings.businessName || 'MINIMARKET POS'}</h2>
{storeSettings.address && <p style={{ textAlign: 'center' }}>{storeSettings.address}</p>}
{storeSettings.phone && <p style={{ textAlign: 'center' }}>Telp: {storeSettings.phone}</p>}
{storeSettings.email && <p style={{ textAlign: 'center' }}>{storeSettings.email}</p>}
<p style={{ textAlign: 'center' }}>Struk Pembelian</p>
            <hr />
            <p>Invoice: {selectedSale.invoiceNumber}</p>
            <p>{formatTanggal(selectedSale.date)}</p>
            <p>Pelanggan: {selectedSale.customerName}</p>
            <hr />

            {selectedSale.items.map((item, index) => (
              <div key={index} style={{
                display: 'flex',
                justifyContent: 'space-between',
                margin: '2px 0'
              }}>
                <span>
                  {item.productName} x{item.quantity}
                </span>
                <span>{rupiah(item.subtotal)}</span>
              </div>
            ))}

            <hr />
            <p>Subtotal: {rupiah(selectedSale.subtotal)}</p>
            <p>Diskon: {rupiah(selectedSale.discount)}</p>
            <p>Total: {rupiah(selectedSale.total)}</p>
            <p>Bayar: {rupiah(selectedSale.payment)}</p>
            <p>Kembalian: {rupiah(selectedSale.change)}</p>
            <p>Metode: {selectedSale.paymentMethod}</p>
            <hr />
            <p style={{ textAlign: 'center' }}>
              {storeSettings.footer || 'Terima kasih telah berbelanja'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
