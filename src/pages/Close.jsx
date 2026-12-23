import { useState } from 'react'
import { ArrowLeft, Eye, Undo2 } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import DataTable from '../components/DataTable.jsx'
import { colsFor } from '../config.js'

// Tab Close: isi container yang sudah dipindahkan. Bisa dilihat dan dikembalikan ke Monitoring (semua atau baris terpilih).
export default function Close() {
  const { closedGroups, closedRows, openRows } = useData()
  const [viewId, setViewId] = useState(null), [busy, setBusy] = useState(false), [sel, setSel] = useState([])
  const isi = (id) => closedRows.filter((r) => r.groupId === id)
  const last = (id) => isi(id).reduce((m, r) => (String(r.closedAt) > m ? String(r.closedAt) : m), '')
  const list = [...closedGroups].sort((a, b) => last(b.id).localeCompare(last(a.id)))
  const open = async (ids) => { setBusy(true); if (await openRows(ids)) setSel([]); setBusy(false) }
  const g = closedGroups.find((x) => x.id === viewId)

  const rows = g ? isi(g.id) : []
  if (g && rows.length) {
    const picked = rows.filter((r) => sel.includes(r.id)).map((r) => r.id)
    return (
      <>
        <div className="toolbar wrap">
          <button className="btn" onClick={() => { setViewId(null); setSel([]) }}><ArrowLeft size={15} /> Kembali</button>
          <h2 style={{ margin: 0 }}>Close · Container {g.container} <small>Buyer {g.buyer || '-'} · hanya lihat</small></h2>
          <span className="spacer" />
          <button className="btn" disabled={busy || !picked.length} onClick={() => open(picked)}><Undo2 size={15} /> Buka yang dipilih ({picked.length})</button>
          <button className="btn primary" disabled={busy} onClick={() => open(rows.map((r) => r.id))}><Undo2 size={15} /> Buka semua</button>
        </div>
        <div className="count">{rows.length} baris</div>
        <DataTable fileName={`Close-${g.container}`} cols={colsFor(g)} groupId={g.id} rows={rows} selectable selected={sel}
          onToggle={(id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))}
          onToggleAll={() => setSel((s) => (rows.every((r) => s.includes(r.id)) ? [] : rows.map((r) => r.id)))} />
      </>
    )
  }
  if (!list.length) return <div className="empty">Belum ada container di Close.</div>
  return (
    <div className="tablewrap">
      <table className="grid">
        <thead><tr><th>Container</th><th>Buyer</th><th>Packing List No</th><th>Ship Date</th><th>Status</th><th>Baris</th><th>Terakhir dipindah</th><th>Aksi</th></tr></thead>
        <tbody>{list.map((x) => (
          <tr key={x.id}>
            <td>{x.container}</td><td>{x.buyer}</td><td>{x.packingListNo}</td><td>{x.shipDate}</td><td>{x.status}</td>
            <td>{isi(x.id).length}</td><td>{new Date(last(x.id)).toLocaleString('id-ID')}</td>
            <td className="actions">
              <button className="btn sm" onClick={() => setViewId(x.id)}><Eye size={14} /> Lihat isi</button>
              <button className="btn sm" disabled={busy} onClick={() => open(isi(x.id).map((r) => r.id))}><Undo2 size={14} /> Buka kembali</button>
            </td>
          </tr>))}</tbody>
      </table>
    </div>
  )
}
