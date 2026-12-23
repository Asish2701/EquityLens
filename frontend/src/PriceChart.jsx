import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export const money = value => Number.isFinite(value)
  ? value.toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 })
  : "—";

export function dateLabel(day, year = false) {
  return new Date(day + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", ...(year && { year: "numeric" }),
  });
}

export function Change({ from, to }) {
  const change = (to / from - 1) * 100;
  const Icon = change >= 0 ? ArrowUpRight : ArrowDownRight;
  return <span className={change >= 0 ? "change up" : "change down"}>
    <Icon size={16} strokeWidth={2.4} />{change > 0 ? "+" : ""}{change.toFixed(2)}%
  </span>;
}

const ranges = { "1W": 5, "1M": 21, "3M": 63, "6M": 126, "1Y": 252 };

export default function PriceChart({ data }) {
  const [range, setRange] = useState("3M");
  const [hover, setHover] = useState(null);
  const rows = data.prices.slice(-ranges[range] - 1);
  const values = rows.map(row => row[1]);
  const last = values.length - 1;
  const low = Math.min(...values, data.prediction);
  const high = Math.max(...values, data.prediction);
  const step = Math.max(0.01, Math.ceil((high - low) * 30) / 100);
  const top = (high + low) / 2 + step * 2;
  const y = price => 100 * (top - price) / (step * 4);
  const x = i => (i / last) * 83;
  const path = values.map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v)).join(" ");
  const picked = hover === null ? null : rows[hover];
  const close = values[last];
  const ticks = [0, 1, 2, 3, 4];
  function inspect(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setHover(Math.max(0, Math.min(last, Math.round(ratio * last / 0.83))));
  }
  return <section className="panel history">
    <div className="chartHead">
      <div>
        <h2>Last closing price</h2>
        <div className="priceLine"><strong>{money(close)}</strong>
          <Change from={values[0]} to={close} /> <span style={{fontSize:12,color:"var(--muted)"}}>over {range.toLowerCase()}</span>
        </div>
      </div>
      <div className="ranges" aria-label="Price chart period">
        {Object.keys(ranges).map(r => <button key={r} aria-pressed={range === r}
          onClick={() => { setRange(r); setHover(null); }}>{r}</button>)}
      </div>
    </div>
    <div className="chartWrap">
      <div className="plot" onPointerMove={inspect} onPointerDown={inspect}
        onPointerLeave={() => setHover(null)} onPointerCancel={() => setHover(null)}
        role="img" aria-label={`Closing prices over ${range}, from ${money(values[0])} to ${money(close)}. Five-session prediction ${money(data.prediction)}.`}>
        {ticks.map(i => <div key={i} className="grid" style={{top:i*25+"%"}}>
          <span>{(top-i*step).toLocaleString("en-IN",{maximumFractionDigits:step<3?2:0})}</span>
        </div>)}
        <div className="future"/>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="priceFade" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#6b57fa" stopOpacity=".26" />
              <stop offset="1" stopColor="#6b57fa" stopOpacity=".01"/>
            </linearGradient>
          </defs>
          <path d={path + " L83 100 L0 100 Z"} fill="url(#priceFade)"/>
          <path d={path} className="line"/>
          <path d={`M83 ${y(close)} L99 ${y(data.prediction)}`} className="line dashed"/>
        </svg>
        <i className="dot" style={{left:"83%", top:y(close)+"%"}}/>
        <i className="dot hollow" style={{left:"99%", top:y(data.prediction)+"%"}}/>
        {ticks.map(i => {
          const index = Math.round(last*i/4);
          return <small key={i} style={{left:x(index)+"%"}}>{dateLabel(rows[index][0])}</small>;
        })}
        <small className="projected">+5 days</small>
        {picked && <div className="guide" style={{left:x(hover)+"%"}}>
          <i className="dot" style={{top:y(picked[1])+"%"}}/>
          <div className={hover > last*.65 ? "tip right" : "tip"}>{dateLabel(picked[0],true)}<b>{money(picked[1])}</b></div>
        </div>}
      </div>
    </div>
    <div className="legend"><span>Closing price</span><span>Model forecast</span></div>
  </section>;
}
