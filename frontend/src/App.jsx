import { useEffect, useRef, useState } from "react";
import { Search, Star, RefreshCw, CircleHelp, UsersRound, Sparkles, X, ChevronDown, ChartNoAxesCombined, Crosshair, ArrowRight } from "lucide-react";
import PriceChart, { money, Change, dateLabel } from "./PriceChart";

const stocks = {
  TATASTEEL: "Tata Steel", RELIANCE: "Reliance Industries", TCS: "Tata Consultancy Services",
  INFY: "Infosys", HDFCBANK: "HDFC Bank", ITC: "ITC",
};
const base = import.meta.env.VITE_API_BASE_URL ??
  (["localhost", "127.0.0.1"].includes(location.hostname) ? "http://127.0.0.1:8000" : "");

async function read(url, signal) {
  const response = await fetch(url, {signal: AbortSignal.any([signal, AbortSignal.timeout(25000)])});
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

function Header({ select, saved }) {
  const [menu, setMenu] = useState("");
  const [input, setInput] = useState("");
  const help = useRef(null);
  const text = input.trim().toUpperCase().replace(/\.NS$/, "");
  const matches = Object.keys(stocks).filter(key => key.startsWith(text) || stocks[key].toUpperCase().startsWith(text));
  const options = menu === "saved" ? saved : matches;
  function choose(stock) {
    select(stock);
    setMenu("");
    setInput("");
    document.activeElement.blur();
  }
  return <header onKeyDown={e => {if (e.key === "Escape") setMenu("");}}
    onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget)) setMenu("");}}>
    <div className="wrap nav">
      <button className="brand" onClick={() => choose("TATASTEEL")}><span><ChartNoAxesCombined size={24}/></span>EquityLens</button>
      <form className="search" onSubmit={e => {
        e.preventDefault();
        if (text) choose(matches[0] || text);
      }}>
        <Search size={19}/>
        <input placeholder="Search NSE stock or ticker" aria-label="Search NSE stock or ticker"
          value={input} onFocus={() => setMenu("search")} onChange={e => {setInput(e.target.value); setMenu("search");}} />
        <button aria-label="Search" type="submit"><ArrowRight size={17}/></button>
        {menu === "search" && <div className="menu">
          <b>{text ? "Search results" : "Popular stocks"}</b>
          {(options.length ? options : [text]).map(s => <button key={s} type="button" onClick={() => choose(s)}>{stocks[s] || "Look up ticker"}<small>{s}</small></button>)}
        </div>}
      </form>
      <div className="actions">
        <button className="watch" aria-expanded={menu === "saved"} onClick={() => setMenu(menu === "saved" ? "" : "saved")}><Star size={18}/>Watchlist</button>
        {menu === "saved" && <div className="menu saved">
          <b>Your watchlist</b>
          {!saved.length && <p>Use the star next to a stock to save it on this device.</p>}
          {saved.map(s => <button key={s} onClick={() => choose(s)}>{stocks[s] || s}<small>{s}</small></button>)}
        </div>}
        <button aria-label="How it works" onClick={() => {setMenu("");help.current.showModal();}}><CircleHelp size={21}/></button>
      </div>
    </div>
    <dialog ref={help}>
      <button className="close" aria-label="Close help" onClick={() => help.current.close()}><X size={20}/></button>
      <h1>How to read this page</h1>
      <p><b>Last close</b> is the stock’s price at the end of the dated session. The percentage beside it covers the selected chart period.</p>
      <p><b>Five trading days</b> means five market sessions after that close. The dashed line connects the close to a single estimate. It doesn’t predict the days in between.</p>
      <p><b>Model error</b> shows how far past estimates missed by on average, in rupees. Smaller is better. Future errors can be larger.</p>
      <p><b>Analyst targets</b> are separate estimates from IndianAPI. Their time horizon may differ.</p>
    </dialog>
  </header>;
}

function Forecast({data}) {
  const close = data.prices.at(-1)[1];
  const diff = data.prediction - close;
  return <section className="panel forecast">
    <svg className="waves" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({length:24},(_,i) => <path key={i} d={`M ${80+i*5} 220 C 240 ${80+i*6} 310 ${260-i*7} 420 ${15+i*4}`} />)}
    </svg>
    <h2><Sparkles size={19}/>5-day forecast</h2>
    <div className="priceLine"><strong>{money(data.prediction)}</strong>
      <Change from={close} to={data.prediction}/>
    </div>
    <p>{diff === 0 ? "Unchanged from" : money(Math.abs(diff))+(diff > 0 ? " above" : " below")} the last close</p>
    <small>Estimated close in 5 trading days</small>
  </section>;
}

function Accuracy({data}) {
  return <section className="panel accuracy">
    <h2><Crosshair size={19}/>How accurate is it?</h2>
    <p>Across {data.sessions} past forecasts, the model missed the closing price by <b>{money(data.error)}</b> on average.</p>
    {Math.abs(data.prediction - data.prices.at(-1)[1]) < data.error &&
      <p>The predicted move is smaller than the model's average error.</p>}
    <details><summary>Compare with no change <ChevronDown size={16}/></summary>
      <p>Using the last close as the forecast missed by {money(data.baseline)} on average. {data.error < data.baseline ? "The model did better." : data.error > data.baseline ? "The simpler estimate did better." : "Both estimates performed equally."}</p>
      <p>We tested a random forest on historical prices it had never seen, then retrained it on all available examples for the forecast above.</p>
    </details>
  </section>;
}

function Analysts({symbol}) {
  const [result, setResult] = useState(null);
  const [busy,setBusy] = useState(false);
  async function load() {
    setBusy(true);
    try {
      const raw = await read(base+"/api/forecast?stock_id="+encodeURIComponent(symbol), new AbortController().signal);
      const target = raw?.priceTarget ?? raw?.price_target ?? raw?.data?.priceTarget;
      const rating = raw?.recommendation ?? raw?.recommendationSummary ?? raw?.data?.recommendation;
      if (!Number.isFinite(target?.Mean) || (target.CurrencyCode && target.CurrencyCode !== "INR")) throw Error();
      setResult({target, rating});
    } catch { setResult(false); }
    finally { setBusy(false); }
  }
  return <section className="panel analyst">
    <div className="analystHead">
      <div className="groupIcon"><UsersRound size={22}/></div>
      <div><h2>Analyst targets</h2>
        <p>{result === false ? "Targets unavailable for this stock. Try again later." : "Independent estimates from IndianAPI may cover a different time period."}</p>
      </div>
      <button className="outline" disabled={busy} onClick={load}>{busy ? "Checking…" : result ? "Refresh targets" : result === false ? "Try again" : "View targets"}<ArrowRight size={16}/></button>
    </div>
    {result && <dl>
      {["Low","Mean","Median","High"].map(key => <div key={key}><dt>{key === "Mean" ? "Average" : key}</dt><dd>{money(result.target[key])}</dd></div>)}
      {Number.isFinite(result.rating?.Mean) && <div><dt>Consensus</dt><dd>{result.rating.Mean <= 2 ? "Bullish" : result.rating.Mean <= 3 ? "Neutral" : "Bearish"}</dd></div>}
    </dl>}
  </section>;
}

export default function App() {
  const [symbol,setSymbol] = useState("TATASTEEL");
  const [version, refresh] = useState(0);
  const [data,setData] = useState(null);
  const [loading,setLoading] = useState(true);
  const [saved,setSaved] = useState(() => JSON.parse(localStorage.getItem("watchlist") || "[]"));
  const starred = saved.includes(symbol);
  function select(s) { setSymbol(s); refresh(n => n+1); }
  function toggle() {
    const next = starred ? saved.filter(s => s !== symbol) : [...saved,symbol];
    localStorage.setItem("watchlist",JSON.stringify(next));
    setSaved(next);
  }
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    let received = false;
    setLoading(true);
    setData(prev => prev?.symbol === symbol ? prev : null);
    if (Object.hasOwn(stocks,symbol)) {
      read("/snapshots/"+symbol+".json",signal).then(snapshot => {
        if (!received && !signal.aborted) setData(prev => prev ?? {...snapshot,saved:true});
      }).catch(() => {});
    }
    read(base+"/api/prediction?symbol="+encodeURIComponent(symbol),signal).then(fresh => {
      if (!signal.aborted && fresh.symbol === symbol && fresh.prices?.length) {
        received = true;
        setData(fresh);
      }
    }).catch(() => {
      if (!signal.aborted) setData(prev => prev && {...prev,saved:true});
    }).finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  },[symbol, version]);

  return <>
    <Header select={select} saved={saved}/>
    <main className="wrap">
      {data?.symbol === symbol ? <>
        <div className="company">
          <div className="avatar">{symbol === "TATASTEEL" ?
            <svg viewBox="0 0 50 40" aria-hidden="true"><path d="M3 14Q25 -5 47 14Q25 8 3 14M2 17Q24 11 22 19L20 35Q-3 32 2 17M48 17Q26 11 28 19L30 35Q53 32 48 17"/></svg> : symbol.slice(0,2)}</div>
          <div><h1>{stocks[symbol] || data.name}</h1><div className="ticker">{symbol} <span>NSE</span></div></div>
          <div className="tools">
            <span>{data.saved ? loading ? "Updating" : "Saved forecast" : "Last close"} · {dateLabel(data.prices.at(-1)[0],true)}</span>
            <button className="square" title="Refresh prices" aria-label="Refresh prices" disabled={loading} onClick={() => select(symbol)}><RefreshCw className={loading ? "spin":""} size={17}/></button>
            <button className="square" aria-label="Save to watchlist" aria-pressed={starred} onClick={toggle}><Star size={19} fill={starred?"currentColor":"none"}/></button>
          </div>
        </div>
        <div className="dashboard">
          <PriceChart data={data} key={symbol}/>
          <aside><Forecast data={data}/><Accuracy data={data}/></aside>
        </div>
        <Analysts key={symbol} symbol={symbol}/>
      </> : <section className="panel empty" role="status">
        <h1>{loading ? "Checking "+symbol+"…" : "No forecast available for "+symbol}</h1>
        {!loading && <><p>Check the NSE ticker or try again when more trading history is available.</p>
          <button className="outline" onClick={() => select("TATASTEEL")}>Back to Tata Steel</button></>}
      </section>}
      <footer><span>Price history from Yahoo Finance · INR</span><span>Experimental estimates for education only.</span></footer>
    </main>
  </>;
}
