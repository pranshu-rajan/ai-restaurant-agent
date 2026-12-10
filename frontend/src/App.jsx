import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const PRESETS = [
  { label: '2 pizzas (standard)', messages: ['I want 2 pizzas'] },
  { label: '5 burgers -> accept 3', messages: ['I want 5 burgers', 'yes, give me 3'] },
  { label: 'Pasta (sold out) -> 1 dosa', messages: ['2 pasta', 'give me 1 dosa instead'] },
]

const STAGES = ['user_input', 'order_confirm', 'cook', 'serve', 'done']

export default function App() {
  const [menu, setMenu] = useState({})
  const [orders, setOrders] = useState([])
  const [turnInput, setTurnInput] = useState('')
  const [turns, setTurns] = useState(['I want 2 pizzas'])
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function refreshData() {
    const [mRes, oRes] = await Promise.all([
      fetch(`${API_URL}/menu`),
      fetch(`${API_URL}/orders`),
    ])
    if (mRes.ok) setMenu((await mRes.json()).menu || {})
    if (oRes.ok) setOrders((await oRes.json()).orders || [])
  }

  useEffect(() => {
    refreshData().catch(() => {})
  }, [])

  async function executeOrder(messagesList) {
    if (!messagesList.length) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API_URL}/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messagesList }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Order failed')
      setResult(data)
      await refreshData()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function addTurn(e) {
    e.preventDefault()
    if (!turnInput.trim()) return
    setTurns((prev) => [...prev, turnInput.trim()])
    setTurnInput('')
  }

  return (
    <div className="shell">
      <div className="panel">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem' }}>Restaurant LangGraph Agent</h1>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Cyclic StateGraph with stock validation, retry budgets & Neon PostgreSQL persistence
            </p>
          </div>
        </div>

        <div className="row" style={{ margin: '0.75rem 0' }}>
          {Object.entries(menu).map(([dish, qty]) => (
            <span key={dish} className={`pill ${qty === 0 ? 'soldout' : ''}`}>
              {dish}: {qty > 0 ? qty : '0 (sold out)'}
            </span>
          ))}
        </div>

        <div className="row" style={{ marginBottom: '0.75rem' }}>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="ghost"
              onClick={() => {
                setTurns(p.messages)
                executeOrder(p.messages)
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={addTurn} className="row">
          <input
            value={turnInput}
            onChange={(e) => setTurnInput(e.target.value)}
            placeholder="Add a customer turn (e.g. 'I want 5 burgers' or 'yes')..."
          />
          <button type="submit" className="ghost">Add Turn</button>
          <button
            type="button"
            disabled={loading || turns.length === 0}
            onClick={() => executeOrder(turns)}
          >
            {loading ? 'Running Graph...' : `Run (${turns.length} turns)`}
          </button>
        </form>

        <div className="row" style={{ marginTop: '0.6rem' }}>
          {turns.map((t, i) => (
            <span key={i} className="pill">
              #{i + 1}: {t}{' '}
              <span
                style={{ cursor: 'pointer', marginLeft: 4, color: '#f87171' }}
                onClick={() => setTurns((prev) => prev.filter((_, idx) => idx !== i))}
              >
                ×
              </span>
            </span>
          ))}
        </div>
        {error && <p style={{ color: '#f87171', margin: '0.75rem 0 0' }}>{error}</p>}
      </div>

      <div className="grid">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Execution Trace</h3>
          {result ? (
            <>
              <div className="stage-bar">
                {STAGES.map((s) => (
                  <span key={s} className={`stage ${result.status === s ? 'active' : ''}`}>
                    {s}
                  </span>
                ))}
              </div>
              <p style={{ fontWeight: 600, margin: '0.4rem 0 0.8rem' }}>
                {result.final_result}
              </p>
              {result.transcript?.map((m, i) => (
                <div key={i} className={`msg ${m.role === 'human' ? 'human' : 'ai'}`}>
                  <strong style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>{m.role}: </strong>
                  {m.content}
                </div>
              ))}
            </>
          ) : (
            <p className="muted">Run an order or select a preset to inspect the LangGraph trace.</p>
          )}
        </div>

        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Order History ({orders.length})</h3>
          {orders.length === 0 ? (
            <p className="muted">No orders persisted yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} style={{ padding: '0.55rem 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  {o.dish_name || 'unrecognized'} × {o.required_quantity}
                </div>
                <div className="muted">{o.final_result}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
