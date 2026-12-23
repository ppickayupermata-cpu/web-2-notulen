import { useEffect, useState } from 'react'

// Pilihan saat tombol Close diklik: 1 container ini saja, atau pilih beberapa (bebas satu / banyak). Hanya container upload biasa.
export default function CloseDialog({ first, groups, onMove, onClose }) {
  const [multi, setMulti] = useState(false)
  const [pick, setPick] = useState(() => new Set([first?.id]))
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [onClose])
  if (!first) return null
  const chosen = groups.filter((g) => pick.has(g.id)).map((g) => g.id)
  const toggle = (id) => setPick((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-label="Pindahkan ke Close" onClick={(e) => e.stopPropagation()}>
        <h3>Pindahkan ke Close</h3>
        {!multi ? (
          <>
            <p>Pindahkan 1 container ({first.container}) saja, atau pilih beberapa container?</p>
            <div className="modal-actions">
              <button className="btn" onClick={onClose}>Batal</button>
              <button className="btn" onClick={() => setMulti(true)}>Pilih beberapa</button>
              <button className="btn primary" autoFocus onClick={() => onMove([first.id])}>Pindahkan 1 container</button>
            </div>
          </>
        ) : (
          <>
            <div className="toolbar wrap">
              <button className="btn sm" onClick={() => setPick(new Set(groups.map((g) => g.id)))}>Pilih semua</button>
              <button className="btn sm" onClick={() => setPick(new Set())}>Kosongkan</button>
            </div>
            <div style={{ maxHeight: '45vh', overflow: 'auto', display: 'grid', gap: 8, margin: '10px 0 16px' }}>
              {groups.map((g) => (
                <label key={g.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input type="checkbox" className="chk" checked={pick.has(g.id)} onChange={() => toggle(g.id)} />
                  <span><b>{g.container}</b>{g.buyer ? ` · Buyer ${g.buyer}` : ''}</span>
                </label>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={onClose}>Batal</button>
              <button className="btn primary" disabled={!chosen.length} onClick={() => onMove(chosen)}>Pindahkan {chosen.length} container</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
