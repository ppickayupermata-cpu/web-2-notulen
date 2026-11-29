import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import { HALAMAN, urlTab, bacaHalaman, urlMeeting, ambilTitipan, bukaTab, tutupTab } from '../src/utils/tabBaru.js'

// ---- peralatan: browser tiruan (storage, window, location) ----
const simpanan = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), size: () => m.size } }
const pasang = (nama, v) => Object.defineProperty(globalThis, nama, { value: v, configurable: true, writable: true })
const SESI = JSON.stringify({ username: 'ppic', token: 'TOKEN-RAHASIA' })
const siap = (t) => {
  mock.timers.reset(); mock.timers.enable({ apis: ['setTimeout'] }); t.after(() => mock.timers.reset())   // reset dulu: siap() boleh dipanggil lebih dari sekali per tes
  const ls = simpanan(), ss = simpanan(), log = { assign: [], dibuka: [], jangkar: 0 }
  ss.setItem('pl_user', SESI)
  pasang('localStorage', ls); pasang('sessionStorage', ss)
  pasang('location', { origin: 'https://app.test', pathname: '/', assign: (u) => log.assign.push(u) })
  pasang('document', { body: { appendChild: () => { log.jangkar++ } }, createElement: () => { const a = { style: {}, click: () => log.dibuka.push([a.href, a.target, a.rel]), remove: () => { log.jangkar-- } }; return a } })
  pasang('window', { close: () => { log.tutup = (log.tutup || 0) + 1 }, closed: false, open: () => assert.fail('window.open tidak boleh dipakai: nilai kembaliannya tidak bisa diandalkan') })
  return { ls, ss, log }
}

test('tab baru: alamat dibentuk dan dibaca kembali (bolak-balik)', () => {
  assert.equal(urlTab('input', 'abc123', 'https://x.com', '/'), 'https://x.com/?p=input&g=abc123')
  assert.equal(urlTab('log', '', 'https://x.com', '/'), 'https://x.com/?p=log')
  for (const [p, g] of [['input', 'g-1'], ['upload', ''], ['delete', ''], ['log', ''], ['cadangan', ''], ['input', 'a b&c=d/é']])
    assert.deepEqual(bacaHalaman(new URL(urlTab(p, g, 'https://x.com', '/')).search), { p, g })
  assert.deepEqual(Object.keys(HALAMAN), ['input', 'upload', 'delete', 'log', 'cadangan', 'live'])
  assert.deepEqual(bacaHalaman('?p=live'), { p: 'live', g: '' })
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
  assert.deepEqual(log.dibuka, [['https://app.test/?p=input&g=g1', '_blank', 'opener']])
  assert.equal(log.jangkar, 0, 'tautan sementara dibersihkan dari halaman')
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

test('tutupTab: menutup tab; bila browser menolak, kembali ke aplikasi', (t) => {
  let { log } = siap(t)
  tutupTab(); assert.equal(log.tutup, 1)
  mock.timers.tick(300); assert.deepEqual(log.assign, ['/'], 'window.closed masih false: kembali ke aplikasi')
  ;({ log } = siap(t)); globalThis.window.closed = true   // benar-benar tertutup
  tutupTab(); mock.timers.tick(300); assert.deepEqual(log.assign, [])
})
