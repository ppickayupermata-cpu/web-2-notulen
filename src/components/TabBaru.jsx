import { useEffect, useState } from 'react'
import { X, Maximize, Minimize, Sun, Moon, WifiOff, Check, Loader2, BookOpen } from 'lucide-react'
import Panduan from './Panduan.jsx'
import FsFab from './FsFab.jsx'
import { useUi } from '../context/UiContext.jsx'
import { useData } from '../context/DataContext.jsx'
import InputData from '../pages/InputData.jsx'
import UploadExcel from '../pages/UploadExcel.jsx'
import DeleteData from '../pages/DeleteData.jsx'
import Riwayat from '../pages/Riwayat.jsx'
import Cadangan from '../pages/Cadangan.jsx'
import { HALAMAN, tutupTab, urlMeeting } from '../utils/tabBaru.js'

// Tab "Live" dari tombol Live di Monitoring: mengambil link live meeting lalu langsung pindah ke sana (/?meeting=TOKEN).
// Tab dibuka lebih dulu (klik sungguhan), baru token diambil, jadi tidak ada pop-up yang diblokir. Link nonaktif tidak diaktifkan diam-diam.
function BukaLive() {
  const { ask } = useData()
  const [st, setSt] = useState('muat')   // muat | mati | gagal
  const coba = async (aktifkan) => {
    setSt('muat')
    const l = await ask('liveMeetingLink', aktifkan ? { enabled: true } : {}, true)
    if (!l) return setSt('gagal')
    if (!l.enabled) return setSt('mati')
    location.replace(urlMeeting(l.token))
  }
  useEffect(() => { coba(false) }, [])
  return (
    <div className="empty">
      {st === 'muat' && 'Membuka live meeting…'}
      {st === 'gagal' && <>Gagal mengambil link live meeting. <button className="btn" onClick={() => coba(false)}>Coba lagi</button></>}
      {st === 'mati' && <>Link live meeting sedang dinonaktifkan, jadi tampilannya tidak bisa dibuka.<br /><br /><button className="btn primary" onClick={() => coba(true)}>Aktifkan dan buka</button></>}
    </div>
  )
}

// Halaman kosong di TAB BARU: hanya satu fitur (Input container, Upload Excel, Hapus Data, Riwayat, atau Cadangan Data), tanpa sidebar.
// Dibuka dari Monitoring / sidebar lewat utils/tabBaru.js (alamat /?p=...&g=...). Data memakai server yang sama dengan tab Monitoring.
export default function TabBaru({ user, p, g }) {
  const { loading, error, clearError, saving, lastSaved, notice, clearNotice, groups } = useData()
  const { theme, toggleTheme, fs, toggleFs, panduan, bukaPanduan, tutupPanduan } = useUi()
  const [online, setOnline] = useState(navigator.onLine)
  const grup = p === 'input' ? groups.find((x) => x.id === g) : null
  useEffect(() => { document.title = HALAMAN[p] + (grup ? ' · Container ' + grup.container : '') + ' · Monitoring Packing List' }, [p, grup?.container])
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false), key = (e) => { if (e.key === 'F1') { e.preventDefault(); bukaPanduan() } }
    window.addEventListener('online', on); window.addEventListener('offline', off); window.addEventListener('keydown', key)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('keydown', key) }
  }, [])
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  return (
    <div className={'shell' + (fs ? ' fs' : '')}>
      <header className="shellbar">
        <b>Monitoring Packing List</b><span className="hint">· {HALAMAN[p]}</span>
        <span className="spacer" />
        {!online ? <span className="savestat off" role="status"><WifiOff size={14} /> Offline: perubahan belum tersimpan</span>
          : saving ? <span className="savestat busy" role="status"><Loader2 size={14} className="spin" /> Menyimpan…</span>
          : lastSaved ? <span className="savestat ok" role="status"><Check size={14} /> Tersimpan {lastSaved.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span> : null}
        <button className="icon-btn" onClick={() => (panduan.buka ? tutupPanduan() : bukaPanduan())} title="Panduan & cara pakai (F1)" aria-pressed={panduan.buka}><BookOpen size={18} /></button>
        <button className="icon-btn" onClick={toggleTheme} title="Tema terang / gelap"><ThemeIcon size={18} /></button>
        <button className="icon-btn" onClick={toggleFs} title="Layar penuh"><Maximize size={18} /></button>
        <span>{user.username}</span>
        {p !== 'input' && <button className="btn ghost" onClick={tutupTab} title="Tutup tab ini"><X size={15} /> Tutup tab</button>}
      </header>
      {fs && <FsFab items={[
        { key: 'tema', label: 'Tema terang / gelap', icon: <ThemeIcon size={18} />, onClick: toggleTheme, keep: true },
        { key: 'keluar', label: 'Keluar layar penuh (Esc)', icon: <Minimize size={18} />, onClick: toggleFs },
      ]} />}
      <div className="body">
        <main className="content">
          {error && <div className="banner">{error}<button onClick={clearError} title="Tutup">×</button></div>}
          {notice && <div className="banner info">{notice}<button onClick={clearNotice} title="Tutup">×</button></div>}
          {loading ? <div className="empty">Memuat data...</div> : (
            <>
              {p === 'input' && (grup ? <InputData groupId={g} onBack={tutupTab} tab /> : !error && (
                <><div className="empty">Container tidak ditemukan. Mungkin sudah dihapus, atau semua SO-nya sudah dipindahkan ke Barang Jadi.</div>
                  <div className="toolbar"><button className="btn" onClick={tutupTab}><X size={15} /> Tutup tab</button></div></>
              ))}
              {p === 'live' && <BukaLive />}
              {p === 'upload' && <UploadExcel by={user.username} />}
              {p === 'delete' && <DeleteData by={user.username} />}
              {p === 'log' && <Riwayat />}
              {p === 'cadangan' && <Cadangan />}
            </>
          )}
        </main>
      </div>
      {panduan.buka && <Panduan />}
    </div>
  )
}
