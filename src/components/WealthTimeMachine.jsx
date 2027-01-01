import React, { useMemo, useState } from 'react';
import { TrendingUp, Sparkles, Home, Wallet, ArrowUpRight, Info } from 'lucide-react';
import { simulateWealth } from '../utils/wealthCalc.js';
import { AnimatedStat } from '../motion.jsx';

/** Crisp animated SVG chart comparing Projected Property Value, Net Equity & Cumulative Rent */
function WealthChart({ timeline, activeYr, crossoverYear, money }) {
  const W = 520;
  const H = 195;
  const padL = 48;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxVal = Math.max(
    1,
    ...timeline.map(p => Math.max(p.projectedValue, p.netEquity, p.cumulativeRent))
  );
  const xFor = yr => padL + (yr / 15) * plotW;
  const yFor = val => padT + plotH - (val / maxVal) * plotH;

  const linePath = key =>
    timeline.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.yr).toFixed(1)} ${yFor(p[key]).toFixed(1)}`).join(' ');

  const equityArea = `${linePath('netEquity')} L ${xFor(15).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const activePoint = timeline[Math.max(0, Math.min(15, activeYr))];
  const crossPoint = crossoverYear !== null ? timeline[crossoverYear] : null;

  return (
    <div className="wm-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="wm-svg" role="img" aria-label="15-year wealth projection chart">
        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map(frac => {
          const y = padT + plotH - frac * plotH;
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e7e8df" strokeWidth="1"/>
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#77807a">
                {((maxVal * frac) / 10000000).toFixed(1)}Cr
              </text>
            </g>
          );
        })}

        {/* Net equity soft area */}
        <path d={equityArea} fill="rgba(196, 162, 105, 0.16)"/>

        {/* Series lines */}
        <path d={linePath('projectedValue')} fill="none" stroke="#20332d" strokeWidth="2.5" strokeLinejoin="round"/>
        <path d={linePath('netEquity')} fill="none" stroke="#c4a269" strokeWidth="2.2" strokeLinejoin="round"/>
        <path d={linePath('cumulativeRent')} fill="none" stroke="#b9584a" strokeWidth="2" strokeDasharray="4 4" strokeLinejoin="round"/>

        {/* Active year vertical cursor */}
        <line
          x1={xFor(activePoint.yr)}
          y1={padT}
          x2={xFor(activePoint.yr)}
          y2={padT + plotH}
          stroke="#20332d"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.45"
        />
        <circle cx={xFor(activePoint.yr)} cy={yFor(activePoint.projectedValue)} r="4.5" fill="#20332d" stroke="#fff" strokeWidth="1.8"/>
        <circle cx={xFor(activePoint.yr)} cy={yFor(activePoint.netEquity)} r="4" fill="#c4a269" stroke="#fff" strokeWidth="1.6"/>
        <circle cx={xFor(activePoint.yr)} cy={yFor(activePoint.cumulativeRent)} r="3.8" fill="#b9584a" stroke="#fff" strokeWidth="1.5"/>

        {/* Crossover milestone */}
        {crossPoint && (
          <g>
            <circle cx={xFor(crossPoint.yr)} cy={yFor(crossPoint.netEquity)} r="6" fill="none" stroke="#21854c" strokeWidth="1.6"/>
            <text x={xFor(crossPoint.yr)} y={Math.max(padT + 9, yFor(crossPoint.netEquity) - 10)} textAnchor="middle" fontSize="9" fontWeight="700" fill="#21854c">
              Break-even
            </text>
          </g>
        )}

        {/* X axis year labels */}
        {[0, 5, 10, 15].map(yr => (
          <text key={yr} x={xFor(yr)} y={H - 8} textAnchor="middle" fontSize="9.5" fill="#6f7872">
            {2027 + yr}
          </text>
        ))}
      </svg>

      <div className="wm-legend">
        <span><i style={{ background: '#20332d' }}/> Property Value</span>
        <span><i style={{ background: '#c4a269' }}/> Net Equity</span>
        <span><i style={{ background: '#b9584a' }}/> Cumulative Rent</span>
      </div>
    </div>
  );
}

export function WealthTimeMachine({ property, money, onOpenInteriors }) {
  const [horizon, setHorizon] = useState(10);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.6);
  const [includeInterior, setIncludeInterior] = useState(true);
  const [interiorTier, setInteriorTier] = useState('signature');

  const result = useMemo(
    () =>
      simulateWealth({
        price: property.price,
        area: property.area,
        city: property.city,
        horizonYears: horizon,
        downPaymentPct,
        interestRate,
        includeInterior,
        interiorTier,
      }),
    [property, horizon, downPaymentPct, interestRate, includeInterior, interiorTier]
  );

  const a = result.active;

  return (
    <div className="wm-container">
      <div className="wm-top-banner">
        <div>
          <span className="summary-tag"><TrendingUp size={13}/> {property.city} Appreciation ~{(result.market.appreciation * 100).toFixed(1)}%/yr</span>
          <p>{result.market.note}</p>
        </div>
        {result.crossoverCalendarYear && (
          <span className="wm-breakeven-pill">
            Buying beats renting in <strong>{result.crossoverCalendarYear}</strong>
          </span>
        )}
      </div>

      {/* Future Time Slider */}
      <div className="wm-slider-box">
        <div className="wm-slider-head">
          <span><Home size={14}/> Future Time Machine</span>
          <strong className="tabular-nums">{a.year} <em>({horizon === 0 ? 'Today' : `+${horizon} years`})</em></strong>
        </div>
        <input
          type="range"
          min="0"
          max="15"
          step="1"
          value={horizon}
          onChange={e => setHorizon(Number(e.target.value))}
          className="wm-slider"
          aria-label="Projection years from 2027 to 2042"
        />
        <div className="wm-ticks">
          <span>2027</span><span>2032 (+5y)</span><span>2037 (+10y)</span><span>2042 (+15y)</span>
        </div>
      </div>

      {/* AI Interior Upgrade Toggle */}
      <div className="wm-interior-row">
        <button
          type="button"
          className={'wm-toggle ' + (includeInterior ? 'active' : '')}
          onClick={() => setIncludeInterior(v => !v)}
        >
          <Sparkles size={14}/>
          <span>{includeInterior ? 'AI Interior Upgrade Included' : 'Include AI Interior Upgrade'}</span>
        </button>

        {includeInterior && (
          <div className="wm-tier-pills">
            {['essential', 'signature', 'bespoke'].map(t => (
              <button
                key={t}
                type="button"
                className={interiorTier === t ? 'active' : ''}
                onClick={() => setInteriorTier(t)}
              >
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="wm-kpi-grid">
        <div className="wm-kpi dark">
          <small>Projected Value ({a.year})</small>
          <strong><AnimatedStat value={a.projectedValue / 10000000} prefix="₹" suffix=" Cr" decimals={2} duration={420}/></strong>
          <span>{includeInterior ? `+${money(a.bonusValue)} AI design uplift` : 'Bare shell estimate'}</span>
        </div>
        <div className="wm-kpi">
          <small>Net Equity Built</small>
          <strong><AnimatedStat value={a.netEquity / 10000000} prefix="₹" suffix=" Cr" decimals={2} duration={420}/></strong>
          <span>Loan left: {money(a.loanRemaining)}</span>
        </div>
        <div className="wm-kpi">
          <small>Monthly Home Loan EMI</small>
          <strong>{money(result.emi)}</strong>
          <span>{downPaymentPct}% down ({money(result.downPayment)})</span>
        </div>
        <div className="wm-kpi">
          <small>Est. Cumulative Rent</small>
          <strong>{money(a.cumulativeRent)}</strong>
          <span>Starts ~{money(result.startingMonthlyRent)}/mo</span>
        </div>
      </div>

      {/* Interactive Chart */}
      <WealthChart
        timeline={result.timeline}
        activeYr={horizon}
        crossoverYear={result.crossoverYear}
        money={money}
      />

      {/* True All-In Indian Ownership Cost Breakdown */}
      {(() => {
        const isReady = (property.possession || 'Ready to move').toLowerCase().includes('ready');
        const gst = isReady ? 0 : Math.round(property.price * 0.05);
        const legalReg = Math.round(Math.min(180000, property.price * 0.006));
        const maintYr1 = Math.round(property.area * 6 * 12); // ~₹6/sqft/mo Year 1 reserve
        const trueTotal = property.price + result.stampDuty + gst + legalReg + result.interiorCost + maintYr1;
        const parts = [
          { label: 'Base Price', value: property.price, color: '#20332d' },
          { label: `Stamp Duty (${(result.market.stampDuty * 100).toFixed(1)}%)`, value: result.stampDuty, color: '#c4a269' },
          ...(gst > 0 ? [{ label: 'GST (5%)', value: gst, color: '#b9584a' }] : []),
          { label: 'Reg. & Legal', value: legalReg, color: '#6b8578' },
          ...(result.interiorCost > 0 ? [{ label: `AI Interior (${interiorTier})`, value: result.interiorCost, color: '#3b7a68' }] : []),
          { label: 'Yr-1 Maintenance', value: maintYr1, color: '#9aa49e' },
        ];
        return (
          <div className="true-cost-box">
            <div className="tc-head">
              <div>
                <strong>True All-In Ownership Cost ({property.city})</strong>
                <small>{isReady ? '0% GST (Ready to move)' : 'Includes 5% under-construction GST'} · Incl. stamp duty, legal & reserves</small>
              </div>
              <b className="tabular-nums">{money(trueTotal)}</b>
            </div>
            <div className="tc-bar" aria-label="True ownership cost stacked bar">
              {parts.map(pt => (
                <span
                  key={pt.label}
                  style={{ width: `${Math.max(1.5, (pt.value / trueTotal) * 100)}%`, background: pt.color }}
                  title={`${pt.label}: ${money(pt.value)}`}
                />
              ))}
            </div>
            <div className="tc-legend">
              {parts.map(pt => (
                <span key={pt.label}>
                  <i style={{ background: pt.color }}/>
                  {pt.label}: <b>{money(pt.value)}</b>
                </span>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Compact Loan Controls */}
      <div className="wm-loan-controls">
        <label>
          <span>Down payment: <b>{downPaymentPct}%</b></span>
          <input type="range" min="10" max="60" step="5" value={downPaymentPct} onChange={e => setDownPaymentPct(Number(e.target.value))}/>
        </label>
        <label>
          <span>Loan rate: <b>{interestRate.toFixed(1)}%</b></span>
          <input type="range" min="7.0" max="11.5" step="0.1" value={interestRate} onChange={e => setInterestRate(Number(e.target.value))}/>
        </label>
      </div>

      <div className="wm-foot">
        <small><Info size={12}/> Illustrative simulation incl. {(result.market.stampDuty * 100).toFixed(1)}% est. stamp duty ({money(result.stampDuty)}){includeInterior ? ` & ${money(result.interiorCost)} AI interior` : ''}.</small>
        {onOpenInteriors && (
          <button type="button" className="text-link" onClick={onOpenInteriors}>
            Design this flat in 3D <ArrowUpRight size={13}/>
          </button>
        )}
      </div>
    </div>
  );
}
