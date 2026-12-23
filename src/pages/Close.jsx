import { useState } from 'react'
import { ArrowLeft, Eye, Undo2 } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import DataTable from '../components/DataTable.jsx'
import { colsFor } from '../config.js'

// Tab Close: container yang sudah ditutup. Bisa dilihat isinya (hanya lihat) dan dibuka kembali ke Monitoring.
export default function Close() {
  const { closedGroups, closedRows, openGroups } = useData()
  const [viewId, setViewId] = useState(null), [busy, setBusy] = useState(false)
  const list = [...closedGroups].sort((a, b) => String(b.closedAt).localeCompare(String(a.closedAt)))
  const open = async (id) => { setBusy(true); if (await openGroups([id])) setViewId(null); setBusy(false) }
  const g = closedGroups.find((x) => x.id === viewId)

  if (g) {
    const rows = closedRows.filter((r) => r.groupId === g.id)
    return (
      <>
        <div className="toolbar wrap">
          <button className="btn" onClick={() => setViewId(null)}><ArrowLeft size={15} /> Kembali</button>
          <h2 style={{ margin: 0 }}>Close · Container {g.container} <small>Buyer {g.buyer || '-'} · hanya lihat</small></h2>
          <span className="spacer" />
          <button className="btn primary" disabled={busy} onClick={() => open(g.id)}><Undo2 size={15} /> Buka kembali</button>
        </div>
        <div className="count">{rows.length} baris</div>
        <DataTable fileName={`Close-${g.container}`} cols={colsFor(g)} groupId={g.id} rows={rows} />
      </>
    )
  }
  if (!list.length) return <div className="empty">Belum ada container di Close.</div>
  return (
    <div className="tablewrap">
      <table className="grid">
        <thead><tr><th>Container</th><th>Buyer</th><th>Packing List No</th><th>Ship Date</th><th>Status</th><th>Baris</th><th>Ditutup</th><th>Aksi</th></tr></thead>
        <tbody>{list.map((x) => (
          <tr key={x.id}>
            <td>{x.container}</td><td>{x.buyer}</td><td>{x.packingListNo}</td><td>{x.shipDate}</td><td>{x.status}</td>
            <td>{closedRows.filter((r) => r.groupId === x.id).length}</td><td>{new Date(x.closedAt).toLocaleString('id-ID')}</td>
            <td className="actions">
              <button className="btn sm" onClick={() => setViewId(x.id)}><Eye size={14} /> Lihat isi</button>
              <button className="btn sm" disabled={busy} onClick={() => open(x.id)}><Undo2 size={14} /> Buka kembali</button>
            </td>
          </tr>))}</tbody>
      </table>
    </div>
  )
}
