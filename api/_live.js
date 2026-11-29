// Memilih container yang diikuti LIVE MEETING. Fungsi murni (tanpa database) agar bisa dites.
// Aturan: yang diikuti adalah container yang TERAKHIR DIKERJAKAN host (aktivitas nyata: klik, ketik, pindah sel, tab dibuka / difokuskan),
// BUKAN yang denyutnya paling baru. Denyut berkala (tiap 6 detik) dari semua tab Input yang terbuka hanya menjaga isian "belum di-Submit"
// tetap terlihat; kalau denyut dipakai memilih, dua tab Input akan saling menyalip dan tampilan live berpindah-pindah terus.
export const SEGAR_MS = 20000
const ms = (v) => (v ? new Date(v).getTime() : 0)
export const segar = (r, now = Date.now()) => now - ms(r.at) <= SEGAR_MS
// waktu aktivitas nyata (act_at). Sengaja TIDAK jatuh ke waktu denyut bila kosong: denyut berkala tidak boleh ikut menentukan pilihan
export const aktivitas = (r) => ms(r.act_at)

// rows: baris live_presence ({ group_id, at, act_at, ... }); lg: { last_group_id, last_at } dari live_global
// hasil: { gid, presence } — presence = baris kursor / isian admin untuk gid (hanya bila masih segar), selain itu null
export function pilihContainer(rows, lg = {}, now = Date.now()) {
  const urut = [...(rows || [])].sort((a, b) =>
    (segar(b, now) - segar(a, now)) || (aktivitas(b) - aktivitas(a)) || String(a.group_id).localeCompare(String(b.group_id)))
  const p = urut[0] || null
  let gid = p ? p.group_id : null
  // semua tab Input sudah ditinggalkan: tetap di container terakhir yang ditinggalkan host bila itu lebih baru dari aktivitas terakhir
  if ((!p || !segar(p, now)) && lg?.last_group_id && (!p || ms(lg.last_at) > aktivitas(p))) gid = lg.last_group_id
  return { gid, presence: p && gid === p.group_id && segar(p, now) ? p : null }
}
