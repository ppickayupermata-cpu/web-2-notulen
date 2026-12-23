import { useEffect, useState } from 'react'
import { kunciSo } from '../utils/barangJadi.js'

// Pilihan saat tombol Close diklik: pindahkan seluruh isi container, atau pilih sebagian isinya (per SO atau per baris).
export default function CloseDialog({ group, rows, onMove, onClose }) {
  const [some, setSome] = useState(false), [q, setQ] = useState('')
  const [pick, setPick] = useState(() => new Set())
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [onClose])
  if (!group) return null
  const t = q.trim().toLowerCase()
  const shown = rows.filter((r) => !t || [r.so, r.soItem, r.po, r.productCode, r.productName, r.size].join(' ').toLowerCase().includes(t))
  const bySo = new Map(); shown.forEach((r) => bySo.set(kunciSo(r), [...(bySo.get(kunciSo(r)) || []), r]))
  const chosen = rows.filter((r) => pick.has(r.id)).map((r) => r.id)
  const set = (list, on) => setPick((s) => { const n = new Set(s); list.forEach((r) => (on ? n.add(r.id) : n.delete(r.id))); return n })
  const all = (list) => !!list.length && list.every((r) => pick.has(r.id))
  return (
    <div className="overlay" onClick={onClose}>
      <div className={'modal' + (some ? ' wide' : '')} role="alertdialog" aria-modal="true" aria-label="Pindahkan ke Close" onClick={(e) => e.stopPropagation()}>
        <h3>Pindahkan Container {group.container} ke Close</h3>
        {!some ? (
          <>
            <p>Pindahkan 1 container penuh ({rows.length} baris), atau pilih sebagian isinya saja?</p>
            <div className="modal-actions">
              <button className="btn" onClick={onClose}>Batal</button>
              <button className="btn" onClick={() => setSome(true)}>Pindahkan beberapa isi</button>
              <button className="btn primary" autoFocus onClick={() => onMove(rows.map((r) => r.id))}>Pindahkan 1 container</button>
            </div>
          </>
        ) : (
          <>
            <div className="toolbar wrap">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari SO, PO, produk…" aria-label="Cari isi container" autoFocus />
              <button className="btn sm" onClick={() => set(shown, true)}>Pilih semua</button>
              <button className="btn sm" onClick={() => setPick(new Set())}>Kosongkan</button>
              <span className="hint">{chosen.length} dari {rows.length} baris dipilih</span>
            </div>
            <div className="tablewrap" style={{ maxHeight: '50vh', overflow: 'auto', margin: '10px 0 16px' }}>
              <table className="grid">
                <thead><tr><th><input type="checkbox" className="chk" checked={all(shown)} onChange={() => set(shown, !all(shown))} aria-label="Pilih semua" /></th><th>SO</th><th>SO Item</th><th>PO</th><th>Product Name</th><th>Size</th><th>Qty</th><th>Packing</th></tr></thead>
                {[...bySo].map(([so, list]) => (
                  <tbody key={so}>
                    <tr>
                      <td><input type="checkbox" className="chk" checked={all(list)} onChange={() => set(list, !all(list))} aria-label={'Pilih SO ' + so} /></td>
                      <td colSpan={7}><b>SO {so}</b> · {list.length} baris</td>
                    </tr>
                    {list.map((r) => (
                      <tr key={r.id} className={pick.has(r.id) ? 'picked' : ''}>
                        <td><input type="checkbox" className="chk" checked={pick.has(r.id)} onChange={() => set([r], !pick.has(r.id))} aria-label={`Pilih SO ${so} item ${r.soItem}`} /></td>
                        <td>{r.so}</td><td>{r.soItem}</td><td>{r.po}</td><td>{r.productName}</td><td>{r.size}</td><td>{r.qty}</td><td>{r.packed ? '✓' : ''}</td>
                      </tr>))}
                  </tbody>))}
              </table>
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={onClose}>Batal</button>
              <button className="btn primary" disabled={!chosen.length} onClick={() => onMove(chosen)}>Pindahkan {chosen.length} baris</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
