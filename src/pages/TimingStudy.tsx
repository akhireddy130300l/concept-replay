import { useState } from 'react';
import { study } from './timingSnapshot';

const labels: Record<string, string> = {
  Open: 'Opening price', Close: 'Closing price', VWAP: 'Volume-weighted price',
  RSI: 'Relative strength', Trailing: 'Trailing reversal', Technical: '10-minute reversal',
  Learned: 'Learned from prices', 'With news': 'News fallback',
};

function points(value: number) {
  return (value > 0 ? '+' : '') + value.toFixed(2);
}

export default function TimingStudy() {
  const [year, setYear] = useState('2026');
  const [side, setSide] = useState('Sell');
  const days = Object.entries(study.coverage).filter(([date]) => date.startsWith(year));
  const count = days.reduce((sum, [, [n]]) => sum + n, 0);
  const articles = days.reduce((sum, [, [, n]]) => sum + n, 0);
  const baseline = side === 'Sell' ? 'Close' : 'Open';
  const rows = study.rows.filter(([y, s]) => y === year && s === side);
  const scale = Math.max(1, ...rows.map(row => Math.abs(row[3])));
  return <section className="glass-card p-4 sm:p-6" aria-label="Timing research">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Historical study</p>
        <h2 className="mt-1 text-xl font-semibold">When to {side.toLowerCase()}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Four sampled days per year · No portfolio changes</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {([[side, ['Buy','Sell']], [year, ['2025','2026']]] as const).map(([current, options], index) =>
          <div key={index} role="group" aria-label={index ? 'Study year' : 'Trade side'} className="flex rounded-xl bg-muted p-1">
            {options.map(item => <button type="button" key={item}
              aria-pressed={item === current} onClick={() => (index ? setYear : setSide)(item)}
              className={'rounded-lg px-3 py-2 text-xs font-semibold ' + (current === item ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
              {item}
            </button>)}
          </div>)}
      </div>
    </div>
    <div className="my-5 grid gap-3 sm:grid-cols-3">
      {[[year === '2026' ? 'Holdout' : 'Validation', year],
        ['Complete stock-days', count.toLocaleString() + ' / 2,000'],
        ['With headlines', articles.toLocaleString()]].map(([title, value]) =>
        <div key={title} className="rounded-xl border border-border/60 p-3">
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="mt-1 font-semibold tabular-nums">{value}</p>
        </div>)}
    </div>
    <h3 className="font-semibold">Average improvement over the {baseline.toLowerCase()}</h3>
    <p className="my-2 text-xs leading-relaxed text-muted-foreground">
      Positive means a {side === 'Buy' ? 'lower buying' : 'higher selling'} price after simulated fees.
      One basis point (bp) is 0.01%. Better shows how often the rule beat the reference.
    </p>
    <div className="overflow-x-auto">
      <table className="w-full text-right text-xs tabular-nums sm:text-sm">
        <thead className="text-muted-foreground"><tr>
          <th className="py-3 text-left">Rule</th><th>Mean (bp)</th><th>Better</th><th className="hidden sm:table-cell">5th percentile (bp)</th>
        </tr></thead>
        <tbody>{rows.map(([, , rule, avg, wins, low]) => <tr key={rule} className="border-t border-border/60">
          <th scope="row" className="w-1/2 py-3 pr-2 text-left font-medium">{labels[rule]}
            <div className="relative mt-2 h-1 rounded-full bg-muted" aria-hidden="true">
              <span className="absolute -top-1 left-1/2 h-3 w-px bg-muted-foreground/60"/>
              <span className={'absolute h-1 rounded-full ' + (avg < 0 ? 'bg-orange-500' : 'bg-primary')}
                style={{left: (50 + Math.min(0,avg) * 50 / scale) + '%', width: Math.abs(avg) * 50 / scale + '%'}}/>
            </div>
          </th>
          <td>{points(avg)}</td><td>{rule === baseline ? '—' : wins.toFixed(1) + '%'}</td>
          <td className="hidden sm:table-cell">{points(low)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="my-4 rounded-xl bg-muted/60 p-4 text-sm">{side === 'Sell' && <><strong>Every learned sale used 3:55 PM ET.</strong> This result measures a fixed time, with no evidence of peak prediction. </>}No training headlines were returned. The news rule used the price model, so the value of news remains untested.</p>
    <details className="text-sm leading-relaxed text-muted-foreground">
      <summary className="cursor-pointer font-medium text-foreground">Dates, assumptions and limits</summary>
      <p className="mt-3">Each date shows complete stock-days out of 500. Missing or incomplete sessions are excluded.</p>
      <ul className="my-2">{days.map(([day,[n]]) => <li key={day}>{day} · {n} / 500</li>)}</ul>
      <p>The study selected 500 symbols by dollar volume on January 4, 2021. New listings such as ARM are excluded. Learned rules use 2021–2024 data. Headlines are scored with keywords and a delay. Coverage counts retrieved news even when it produces no signal.</p>
      <p className="mt-2">The replay uses five-minute SIP bars, one full bar of delay, a 15:55 ET fallback and a 0.075% fee. Opening and closing proxies can differ from auction prices. The 5th percentile shows the result near the bottom 5% of stock-days.</p>
      <p className="mt-2">This fixed snapshot measures execution prices. Four days per year cannot establish future performance. Results can be biased by missing stocks, shared market moves and historical data revisions.</p>
    </details>
  </section>;
}
