import test from 'node:test'
import assert from 'node:assert/strict'
import { pilihContainer, segar } from '../api/_live.js'

const T0 = Date.parse('2026-11-29T10:00:00Z'), d = (s) => new Date(T0 + s * 1000).toISOString()
const baris = (g, at, act) => ({ group_id: g, editor: 'ppic', row_id: null, col: null, editing: false, draft: {}, at: d(at), act_at: act == null ? null : d(act) })

test('live: tidak ada presence dan tidak ada container terakhir -> menunggu host', () => {
  assert.deepEqual(pilihContainer([], {}, T0), { gid: null, presence: null })
  assert.deepEqual(pilihContainer([], { last_group_id: 'A', last_at: d(-5) }, T0), { gid: 'A', presence: null })
})

test('live: satu tab Input segar -> container itu, lengkap dengan kursor / isian', () => {
  const r = baris('A', -3, -3), x = pilihContainer([r], {}, T0)
  assert.equal(x.gid, 'A'); assert.equal(x.presence, r)
})

test('live: dua container terbuka -> yang AKTIVITAS terakhirnya, bukan yang denyutnya terbaru', () => {
  // host bekerja di A (aktivitas detik -2); B hanya denyut latar belakang yang lebih baru (detik -1)
  const rows = [baris('A', -4, -2), baris('B', -1, -30)]
  assert.equal(pilihContainer(rows, {}, T0).gid, 'A')
  // host pindah ke B: aktivitas B terbaru
  assert.equal(pilihContainer([baris('A', -1, -20), baris('B', -4, -2)], {}, T0).gid, 'B')
})

test('live: REGRESI "berpindah-pindah terus": denyut A dan B bergantian tiap detik, host tetap mengerjakan A', () => {
  const gid = []
  for (let t = 0; t < 60; t++) {   // tiap detik; A dan B bergantian mengirim denyut (tanpa aktivitas baru)
    const a = baris('A', t % 2 ? t : t - 1, 5), b = baris('B', t % 2 ? t - 1 : t, -40 + 0)   // act_at A = detik 5 (aktivitas terakhir host), B lebih lama
    gid.push(pilihContainer([a, b], {}, T0 + 6000 + t * 1000).gid)
  }
  assert.deepEqual([...new Set(gid)], ['A'], 'pilihan harus stabil di A')
  // versi lama (urut menurut denyut terbaru) memang bergantian:
  const lama = (rows) => [...rows].sort((x, y) => Date.parse(y.at) - Date.parse(x.at))[0].group_id
  const lamaGid = []; for (let t = 0; t < 10; t++) lamaGid.push(lama([baris('A', t % 2 ? t : t - 1), baris('B', t % 2 ? t - 1 : t)]))
  assert.ok(new Set(lamaGid).size === 2, 'logika lama memang berpindah-pindah')
})

test('live: tab baru dibuka (aktivitas = saat dibuat) lalu host kembali ke tab lama -> mengikuti tab yang terakhir dipakai', () => {
  let rows = [baris('A', -20, -20), baris('B', -1, -1)]; assert.equal(pilihContainer(rows, {}, T0).gid, 'B')   // baru membuka B
  rows = [baris('A', -1, 0), baris('B', -2, -1)]; assert.equal(pilihContainer(rows, {}, T0 + 1000).gid, 'A')       // klik di A
})

test('live: baris basi (tab ditutup tanpa pamit) kalah dari baris segar walau aktivitasnya lebih baru', () => {
  const rows = [baris('A', -300, -1), baris('B', -2, -50)]   // A tidak berdenyut lagi 5 menit
  assert.equal(segar(rows[0], T0), false)
  assert.equal(pilihContainer(rows, {}, T0).gid, 'B')
})

test('live: semua tab ditinggalkan -> tetap di container terakhir yang ditinggalkan bila lebih baru dari aktivitas', () => {
  assert.equal(pilihContainer([baris('A', -100, -100)], { last_group_id: 'B', last_at: d(-30) }, T0).gid, 'B')
  assert.equal(pilihContainer([baris('A', -100, -10)], { last_group_id: 'B', last_at: d(-30) }, T0).gid, 'A', 'aktivitas A lebih baru dari kepergian dari B')
  assert.equal(pilihContainer([baris('A', -2, -2)], { last_group_id: 'B', last_at: d(-1) }, T0).gid, 'A', 'ada tab segar: last diabaikan')
})

test('live: kursor / isian belum-Submit hanya ikut untuk baris yang segar', () => {
  assert.equal(pilihContainer([baris('A', -100, -100)], {}, T0).presence, null)
  assert.ok(pilihContainer([baris('A', -2, -2)], {}, T0).presence)
})

test('live: hasil stabil (urutan baris dari database tidak berpengaruh); tanpa aktivitas sama sekali tetap deterministik', () => {
  const r = [baris('B', -1, null), baris('A', -2, null)]
  assert.equal(pilihContainer(r, {}, T0).gid, pilihContainer([...r].reverse(), {}, T0).gid)
})
