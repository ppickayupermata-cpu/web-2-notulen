// Halaman yang dibuka di TAB BARU (halaman kosong berisi hanya fitur itu, tanpa sidebar).
// Alamat: /?p=<halaman>[&g=<id container>]  (p = input | upload | delete | log | cadangan).
// Tab baru dibuat dari klik (window.open), jadi tidak ada yang memuat ulang atau meninggalkan tab Monitoring.
export const HALAMAN = { input: 'Input Data', upload: 'Upload Excel', delete: 'Hapus Data', log: 'Riwayat', cadangan: 'Cadangan Data' }

const TITIP = 'pl_titip', TTL = 15000
const ada = (o, k) => Object.prototype.hasOwnProperty.call(o, k)

// Alamat tab baru, mis. https://domain/?p=input&g=abc123
export const urlTab = (p, g = '', origin = location.origin, path = location.pathname) => {
  const q = new URLSearchParams({ p }); if (g) q.set('g', g)
  return `${origin}${path}?${q}`
}
// Halaman yang diminta alamat saat ini ({ p, g }) atau null bila ini tab biasa
export const bacaHalaman = (search = location.search) => {
  const q = new URLSearchParams(search), p = q.get('p')
  return p && ada(HALAMAN, p) ? { p, g: q.get('g') || '' } : null
}
// Alamat live meeting (otomatis mengikuti container yang sedang dibuka host)
export const urlMeeting = (token, origin = location.origin) => `${origin}/?meeting=${encodeURIComponent(token)}`

// Sesi login disimpan per tab (sessionStorage). Agar tab baru langsung masuk tanpa login ulang (juga bila dibuka dengan cara yang
// tidak menyalin sesi), sesi dititipkan sebentar di localStorage: dibaca SEKALI oleh tab baru lalu dihapus, kedaluwarsa 15 detik.
export function ambilTitipan() {
  try {
    const raw = localStorage.getItem(TITIP); localStorage.removeItem(TITIP)   // dihapus lebih dulu: titipan rusak pun tidak tertinggal
    const o = JSON.parse(raw)
    if (o && typeof o.u === 'string' && Date.now() - o.t < TTL) return o.u
  } catch { /* abaikan */ }
  return null
}
const titipkan = () => {
  try {
    const u = sessionStorage.getItem('pl_user'); if (!u) return
    const t = Date.now(), id = t + '-' + Math.random().toString(36).slice(2)   // id unik: pembersih hanya menghapus titipannya sendiri
    localStorage.setItem(TITIP, JSON.stringify({ u, t, id }))
    setTimeout(() => { try { const o = JSON.parse(localStorage.getItem(TITIP)); if (o?.id === id) localStorage.removeItem(TITIP) } catch { /* abaikan */ } }, TTL)
  } catch { /* mode privat */ }
}

// Buka halaman di tab baru. Bila pop-up diblokir browser, halaman dibuka di tab ini saja.
export function bukaTab(p, g = '') {
  const url = urlTab(p, g)
  titipkan()
  if (!window.open(url, '_blank')) location.assign(url)
}

// Tab baru yang tujuannya baru diketahui setelah menunggu server (mis. token live meeting). Tab dibuka SEKARANG, selagi masih
// dalam klik, supaya tidak diblokir pop-up; alamatnya diisi kemudian lewat ke(url), atau ditutup lewat batal().
export function tabTunda(teks = 'Membuka…') {
  const w = window.open('', '_blank')
  try { if (w) { w.document.title = teks; w.document.body.textContent = teks } } catch { /* abaikan */ }
  return {
    ke: (url) => { if (w && !w.closed) w.location.href = url; else location.assign(url) },
    batal: () => { try { w?.close() } catch { /* abaikan */ } },
  }
}

// Menutup tab ini. Tab yang dibuka dari klik bisa ditutup; bila browser menolak (mis. halaman dibuka langsung dari alamat), kembali ke aplikasi.
export function tutupTab() {
  window.close()
  setTimeout(() => { if (!window.closed) location.assign(location.pathname) }, 200)
}
