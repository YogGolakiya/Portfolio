import { useEffect, useReducer, useRef, useState } from 'react'
import { ArrowRight, Bell, Check, ChefHat, Clock, Leaf, Minus, Plus, ShoppingCart, Utensils } from 'lucide-react'
import './demo.css'

// Dishes and prices from the MenuVerse sample restaurant. Photo credits are on the project page.
const MENU = [
  { id: 'paneer', name: 'Paneer Tikka', group: 'Starters', price: 32, veg: true, has: ['milk'], text: 'Char-grilled cottage cheese, mint chutney', photo: 'paneer' },
  { id: 'samosa', name: 'Samosa and Mint Chutney', group: 'Starters', price: 20, veg: true, has: ['gluten'], text: 'Crisp pastry with potato and peas', photo: 'samosa' },
  { id: 'butter', name: 'Butter Chicken', group: 'Mains', price: 48, veg: false, has: ['milk'], text: 'Tandoori chicken in tomato and butter gravy', photo: 'butter' },
  { id: 'naan', name: 'Garlic Naan', group: 'Breads', price: 12, veg: true, has: ['gluten', 'milk'], text: 'Baked in the tandoor' },
  { id: 'lassi', name: 'Mango Lassi', group: 'Drinks', price: 18, veg: true, has: ['milk'], text: 'Mango and yoghurt' },
]
const dish = id => MENU.find(d => d.id === id)
const FILTERS = [['veg', 'Vegetarian', d => d.veg], ['milk', 'No milk', d => !d.has.includes('milk')], ['gluten', 'No gluten', d => !d.has.includes('gluten')]]
const TAX = 0.05
const money = v => `$${v.toFixed(2)}`

// The stages and the moves between them are those of the real API (order_events.py)
const NEXT = { confirmed: 'preparing', preparing: 'ready', ready: 'served' }
const COLUMNS = [['confirmed', 'New orders', 'Start cooking'], ['preparing', 'Preparing', 'Mark ready'], ['ready', 'Ready', 'Serve']]
const TRACK = [['confirmed', 'Confirmed', Check, 'The kitchen has your order.'], ['preparing', 'Preparing', ChefHat, 'The chef is cooking your food.'], ['ready', 'Ready', Bell, 'Your food is on its way to the table.'], ['served', 'Served', Utensils, 'Enjoy your meal.']]

const START = {
  cart: {}, mine: null, next: 1043, // the number of the guest's order, and of the next one
  orders: [
    { no: 1041, table: 2, status: 'preparing', lines: [['butter', 2], ['naan', 3]] },
    { no: 1042, table: 9, status: 'confirmed', lines: [['samosa', 1], ['lassi', 2]] },
  ],
}
function reduce(s, a) {
  switch (a.type) {
    case 'add': { const n = Math.max(0, (s.cart[a.id] ?? 0) + a.by); return { ...s, cart: { ...s.cart, [a.id]: n } } }
    case 'order': return { ...s, cart: {}, mine: s.next, next: s.next + 1, orders: [...s.orders, { no: s.next, table: 5, status: 'confirmed', mine: true, lines: Object.entries(s.cart).filter(([, n]) => n) }] }
    case 'move': return { ...s, orders: s.orders.map(o => (o.no === a.no ? { ...o, status: NEXT[o.status] } : o)) }
    case 'again': return { ...s, mine: null }
    default: return s
  }
}
const bill = lines => { const sub = lines.reduce((t, [id, n]) => t + dish(id).price * n, 0); return { sub, tax: sub * TAX, total: sub * (1 + TAX) } }

function Menu({ cart, dispatch }) {
  const [on, setOn] = useState([])
  const shown = MENU.filter(d => FILTERS.every(([k, , fits]) => !on.includes(k) || fits(d)))
  const lines = Object.entries(cart).filter(([, n]) => n)
  const count = lines.reduce((t, [, n]) => t + n, 0)
  return (
    <>
      <div className="mv-scroll">
        <div className="mv-cover"><img src="/demo/kitchen.webp" alt="" /><p><b>Demo Kitchen</b>Table 5</p></div>
        <div className="mv-filters" role="group" aria-label="Diet and allergens">
          {FILTERS.map(([k, name]) => <button key={k} type="button" aria-pressed={on.includes(k)} onClick={() => setOn(x => (x.includes(k) ? x.filter(y => y !== k) : [...x, k]))}>{name}</button>)}
        </div>
        <ul className="mv-dishes">
          {shown.map(d => (
            <li key={d.id}>
              {d.photo && <img src={`/demo/${d.photo}.webp`} alt={d.name} width="720" height="405" />}
              <div>
                <p className="mv-name"><b>{d.name}</b><span>{money(d.price)}</span></p>
                <p className="mv-text">{d.text}</p>
                <div className="mv-row">
                  <p>{d.veg && <span className="mv-veg"><Leaf size={13} aria-hidden="true" /> Veg</span>}Contains {d.has.join(', ')}</p>
                  {cart[d.id] ? (
                    <span className="mv-count">
                      <button type="button" aria-label={`Remove one ${d.name}`} onClick={() => dispatch({ type: 'add', id: d.id, by: -1 })}><Minus size={16} aria-hidden="true" /></button>
                      <b aria-live="polite">{cart[d.id]}</b>
                      <button type="button" aria-label={`Add one more ${d.name}`} onClick={() => dispatch({ type: 'add', id: d.id, by: 1 })}><Plus size={16} aria-hidden="true" /></button>
                    </span>
                  ) : <button type="button" className="mv-add" aria-label={`Add ${d.name}`} onClick={() => dispatch({ type: 'add', id: d.id, by: 1 })}><Plus size={18} aria-hidden="true" /></button>}
                </div>
              </div>
            </li>
          ))}
          {!shown.length && <li className="mv-none">No dish fits all of these. Remove a filter.</li>}
        </ul>
      </div>
      <div className="mv-pay">
        <button type="button" disabled={!count} onClick={() => dispatch({ type: 'order' })}><ShoppingCart size={17} aria-hidden="true" /> {count ? `Order ${count} for ${money(bill(lines).total)}` : 'Add a dish to order'}</button>
      </div>
    </>
  )
}

function Tracking({ order, onAgain }) {
  const at = TRACK.findIndex(([k]) => k === order.status)
  const { sub, tax, total } = bill(order.lines)
  return (
    <div className="mv-scroll mv-track">
      <p>Order</p><h4>#{order.no}</h4>
      <ol>{TRACK.map(([k, name, Icon], i) => <li key={k} data-done={i <= at} aria-current={i === at ? 'step' : undefined}><i><Icon size={17} aria-hidden="true" /></i>{name}</li>)}</ol>
      <p className="mv-say" role="status">{TRACK[at][3]}</p>
      <ul>{order.lines.map(([id, n]) => <li key={id}><span>{n} × {dish(id).name}</span><span>{money(dish(id).price * n)}</span></li>)}</ul>
      <dl><div><dt>Subtotal</dt><dd>{money(sub)}</dd></div><div><dt>Tax</dt><dd>{money(tax)}</dd></div><div><dt>Total</dt><dd>{money(total)}</dd></div></dl>
      {order.status === 'served' && <button type="button" className="mv-again" onClick={onAgain}>Order again</button>}
    </div>
  )
}

export default function Demo() {
  const [s, dispatch] = useReducer(reduce, START)
  const [tab, setTab] = useState('phone') // small screens show one side at a time
  const mine = s.orders.find(o => o.no === s.mine)
  const kitchen = useRef(null)
  useEffect(() => { kitchen.current?.querySelector('[data-mine="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [s.mine, mine?.status])
  const waiting = s.orders.filter(o => o.status === 'confirmed').length

  return (
    <div className="mv" data-tab={tab}>
      <div className="mv-tabs" role="group" aria-label="Screen">
        <button type="button" aria-pressed={tab === 'phone'} onClick={() => setTab('phone')}>Guest phone</button>
        <button type="button" aria-pressed={tab === 'kitchen'} onClick={() => setTab('kitchen')}>Kitchen{waiting > 0 && ` (${waiting} new)`}</button>
      </div>

      <section className="mv-guest" aria-label="Guest phone">
        <h3>You are the guest</h3>
        <div className="mv-phone">{mine ? <Tracking order={mine} onAgain={() => dispatch({ type: 'again' })} /> : <Menu cart={s.cart} dispatch={dispatch} />}</div>
      </section>

      <section ref={kitchen} className="mv-kitchen" aria-label="Kitchen display">
        <h3>And the cook <span>{mine ? (mine.status === 'served' ? 'Your order was served.' : 'Move your order along and watch the phone.') : 'Order something on the phone and it appears here.'}</span></h3>
        <div className="mv-columns">
          {COLUMNS.map(([key, name, act]) => {
            const orders = s.orders.filter(o => o.status === key)
            return (
              <div key={key} data-stage={key}>
                <h4>{name} <span>{orders.length}</span></h4>
                {orders.map(o => (
                  <article key={o.no} data-mine={o.no === s.mine}>
                    <p><b>#{o.no}</b><span>{o.no === s.mine ? 'Your order' : `Table ${o.table}`}</span></p>
                    <ul>{o.lines.map(([id, n]) => <li key={id}><i>{n}</i>{dish(id).name}</li>)}</ul>
                    <button type="button" onClick={() => dispatch({ type: 'move', no: o.no })}>{act} <ArrowRight size={15} aria-hidden="true" /></button>
                  </article>
                ))}
                {!orders.length && <p className="mv-empty"><Clock size={15} aria-hidden="true" /> Nothing here</p>}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
