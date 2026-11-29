import { LayoutGrid, Upload, Trash2, History, Archive, ExternalLink } from 'lucide-react'
import { bukaTab } from '../utils/tabBaru.js'

// Monitoring tetap di tab ini. Upload Excel, Hapus Data, Riwayat, dan Cadangan Data dibuka di TAB BARU (halaman kosong berisi fitur itu saja).
export default function Sidebar({ page, setPage, open, onTab }) {
  const items = [
    { id: 'monitoring', Icon: LayoutGrid, text: 'Monitoring' },
    { id: 'upload', Icon: Upload, text: 'Upload Excel', tab: true },
    { id: 'delete', Icon: Trash2, text: 'Hapus Data', tab: true },
    { id: 'log', Icon: History, text: 'Riwayat', tab: true },
    { id: 'cadangan', Icon: Archive, text: 'Cadangan Data', tab: true },
  ]
  return (
    <nav className={'sidebar' + (open ? '' : ' closed')}>
      {items.map(({ id, Icon, text, tab }) => (
        <button key={id} className={page === id ? 'nav active' : 'nav'} title={tab ? text + ' (dibuka di tab baru)' : undefined}
          onClick={() => { if (tab) { bukaTab(id); onTab?.() } else setPage(id) }}>
          <Icon size={18} strokeWidth={1.9} />{text}{tab && <ExternalLink size={13} className="nav-ext" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  )
}
