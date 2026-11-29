import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import { HALAMAN, urlTab, bacaHalaman, urlMeeting, ambilTitipan, bukaTab, tabTunda, tutupTab } from '../src/utils/tabBaru.js'

// ---- peralatan: browser tiruan (storage, window, location) ----
const simpanan = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), size: () => m.size } }
const pasang = (nama, v) => Object.defineProperty(globalThis, nama, { value: v, configurable: true, writable: true })
const SESI = JSON.stringify({ username: 'ppic', token: 'TOKEN-RAHASIA' })
const siap = (t, { buka = () => ({}) } = {}) => {
  mock.timers.reset(); mock.timers.enable({ apis: ['setTimeout'] }); t.after(() => mock.timers.reset())   // reset dulu: siap() boleh dipanggil lebih dari sekali per tes
  const ls = simpanan(), ss = simpanan(), log = { assign: [], dibuka: [] }
  ss.setItem('pl_user', SESI)
  pasang('localStorage', ls); pasang('sessionStorage', ss)
  pasang('location', { origin: 'https://app.test', pathname: '/', assign: (u) => log.assign.push(u) })
  pasang('window', { open: (u, tg) => { log.dibuka.push([u, tg]); return buka(u, tg) }, close: () => { log.tutup = (log.tutup || 0) + 1 }, closed: false })
  return { ls, ss, log }
}

test('tab baru: alamat dibentuk dan dibaca kembali (bolak-balik)', () => {
  assert.equal(urlTab('input', 'abc123', 'https://x.com', '/'), 'https://x.com/?p=input&g=abc123')
  assert.equal(urlTab('log', '', 'https://x.com', '/'), 'https://x.com/?p=log')
  for (const [p, g] of [['input', 'g-1'], ['upload', ''], ['delete', ''], ['log', ''], ['cadangan', ''], ['input', 'a b&c=d/é']])
    assert.deepEqual(bacaHalaman(new URL(urlTab(p, g, 'https://x.com', '/')).search), { p, g })
  assert.deepEqual(Object.keys(HALAMAN), ['input', 'upload', 'delete', 'log', 'cadangan'])
})

test('tab baru: alamat yang bukan halaman aplikasi dianggap tab biasa (null)', () => {
  for (const s of ['', '?', '?p=', '?p=monitoring', '?p=constructor', '?p=__proto__', '?p=toString', '?absen=1', '?live=abc', '?meeting=abc', '?P=input'])
    assert.equal(bacaHalaman(s), null, s)
  assert.deepEqual(bacaHalaman('?p=upload'), { p: 'upload', g: '' })
})

test('live meeting: alamat memakai ?meeting= dan token aman di URL', () => {
  assert.equal(urlMeeting('abc123', 'https://x.com'), 'https://x.com/?meeting=abc123')
  assert.equal(urlMeeting('a b&c', 'https://x.com'), 'https://x.com/?meeting=a%20b%26c')
})

test('bukaTab: membuka tab baru, menitipkan sesi sekali pakai', (t) => {
  const { log, ls } = siap(t)
  bukaTab('input', 'g1')
  assert.deepEqual(log.dibuka, [['https://app.test/?p=input&g=g1', '_blank']])
  assert.deepEqual(log.assign, [], 'tab ini tidak boleh berpindah')
  assert.equal(ls.size(), 1)
  assert.equal(ambilTitipan(), SESI)       // tab baru mengambil sesi
  assert.equal(ambilTitipan(), null)       // dan hanya sekali
  assert.equal(ls.size(), 0)
})

test('bukaTab: titipan sesi hilang sendiri setelah 15 detik bila tidak diambil', (t) => {
  const { ls } = siap(t)
  bukaTab('upload')
  assert.equal(ls.size(), 1)
  mock.timers.tick(14000); assert.equal(ls.size(), 1)
  mock.timers.tick(1500); assert.equal(ls.size(), 0)
})

test('bukaTab: pembersih titipan lama tidak menghapus titipan yang lebih baru', (t) => {
  const { ls } = siap(t)
  bukaTab('upload'); mock.timers.tick(10000)
  bukaTab('log')                           // titipan baru ditulis ulang pada detik ke-10
  mock.timers.tick(6000)                   // pembersih pertama berjalan (detik 16): titipan kedua masih hidup
  assert.equal(ls.size(), 1)
  mock.timers.tick(10000); assert.equal(ls.size(), 0)
})

test('bukaTab: pop-up diblokir -> halaman dibuka di tab ini', (t) => {
  const { log } = siap(t, { buka: () => null })
  bukaTab('cadangan')
  assert.deepEqual(log.assign, ['https://app.test/?p=cadangan'])
})

test('bukaTab: tanpa sesi tidak ada yang dititipkan', (t) => {
  const { ss, ls } = siap(t); ss.removeItem('pl_user')
  bukaTab('log'); assert.equal(ls.size(), 0)
})

test('ambilTitipan: kedaluwarsa, rusak, atau kosong -> null (dan dibersihkan)', (t) => {
  const { ls } = siap(t)
  ls.setItem('pl_titip', JSON.stringify({ u: SESI, t: Date.now() - 20000 })); assert.equal(ambilTitipan(), null); assert.equal(ls.size(), 0)
  ls.setItem('pl_titip', '{bukan json'); assert.equal(ambilTitipan(), null); assert.equal(ls.size(), 0)
  ls.setItem('pl_titip', JSON.stringify({ u: 123, t: Date.now() })); assert.equal(ambilTitipan(), null)
  assert.equal(ambilTitipan(), null)
})

test('tabTunda: tab dibuka dulu, alamat diisi kemudian', (t) => {
  const w = { closed: false, document: { title: '', body: { textContent: '' } }, location: { href: '' }, close() { this.closed = true } }
  const { log } = siap(t, { buka: () => w })
  const tab = tabTunda('Membuka live meeting…')
  assert.deepEqual(log.dibuka, [['', '_blank']])
  assert.equal(w.document.body.textContent, 'Membuka live meeting…')
  tab.ke('https://app.test/?meeting=tok'); assert.equal(w.location.href, 'https://app.test/?meeting=tok'); assert.deepEqual(log.assign, [])
})

test('tabTunda: batal menutup tab kosong; pop-up diblokir -> pindah di tab ini; tab sudah ditutup pengguna -> pindah di tab ini', (t) => {
  const w = { closed: false, document: { body: {} }, location: { href: '' }, close() { this.closed = true } }
  let { log } = siap(t, { buka: () => w })
  tabTunda().batal(); assert.equal(w.closed, true)
  ;({ log } = siap(t, { buka: () => null }))
  tabTunda().ke('https://app.test/?meeting=a'); assert.deepEqual(log.assign, ['https://app.test/?meeting=a'])
  const w2 = { closed: true, document: { body: {} }, location: { href: '' }, close() {} }
  ;({ log } = siap(t, { buka: () => w2 }))
  tabTunda().ke('https://app.test/?meeting=b'); assert.deepEqual(log.assign, ['https://app.test/?meeting=b']); assert.equal(w2.location.href, '')
})

test('tutupTab: menutup tab; bila browser menolak, kembali ke aplikasi', (t) => {
  let { log } = siap(t)
  tutupTab(); assert.equal(log.tutup, 1)
  mock.timers.tick(300); assert.deepEqual(log.assign, ['/'], 'window.closed masih false: kembali ke aplikasi')
  ;({ log } = siap(t)); globalThis.window.closed = true   // benar-benar tertutup
  tutupTab(); mock.timers.tick(300); assert.deepEqual(log.assign, [])
})
