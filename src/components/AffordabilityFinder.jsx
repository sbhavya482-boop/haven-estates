import React, { useMemo, useState } from 'react';
import { Wallet, CheckCircle2, AlertCircle, ArrowUpRight, Sparkles, ShieldCheck } from 'lucide-react';
import { calculateEMI } from '../utils/wealthCalc.js';
import { AnimatedStat } from '../motion.jsx';

/** Computes max eligible home loan given affordable monthly EMI, annual rate & tenure */
function maxLoanFromEMI(monthlyEmi, annualRatePct, tenureYears) {
  const r = annualRatePct / 12 / 100;
  const n = Math.max(12, Math.round(tenureYears * 12));
  if (monthlyEmi <= 0) return 0;
  if (r <= 0) return monthlyEmi * n;
  const pow = Math.pow(1 + r, n);
  return monthlyEmi * ((pow - 1) / (r * pow));
}

export function AffordabilityFinder({ properties, money, onOpenProperty }) {
  const [incomeLakhs, setIncomeLakhs] = useState(4.5); // ₹4.5 L/mo household income
  const [existingEmiK, setExistingEmiK] = useState(25); // ₹25K existing EMIs
  const [cashLakhs, setCashLakhs] = useState(60); // ₹60 L down payment cash
  const [tenureYears, setTenureYears] = useState(20);
  const interestRate = 8.6;

  const calc = useMemo(() => {
    const monthlyIncome = incomeLakhs * 100000;
    const existingEmi = existingEmiK * 1000;
    // Standard Indian bank safe FOIR = 45% of net income minus existing EMIs
    const safeEmi = Math.max(0, monthlyIncome * 0.45 - existingEmi);
    const maxLoan = maxLoanFromEMI(safeEmi, interestRate, tenureYears);
    const cashReady = cashLakhs * 100000;
    // Reserve ~7% for stamp duty/registration buffer
    const downPaymentUsable = cashReady * 0.88;
    const maxHomePrice = Math.round(maxLoan + downPaymentUsable);
    const stretchPrice = Math.round(maxHomePrice * 1.18);

    const ranked = [...properties]
      .map(p => {
        const loanNeeded = Math.max(0, p.price - downPaymentUsable);
        const estEmi = Math.round(calculateEMI(loanNeeded, interestRate, tenureYears));
        const ratio = p.price / Math.max(1, maxHomePrice);
        const status = p.price <= maxHomePrice ? 'fit' : p.price <= stretchPrice ? 'stretch' : 'over';
        return { p, estEmi, ratio, status };
      })
      .sort((a, b) => a.ratio - b.ratio);

    return { safeEmi: Math.round(safeEmi), maxLoan: Math.round(maxLoan), maxHomePrice, downPaymentUsable: Math.round(downPaymentUsable), ranked };
  }, [incomeLakhs, existingEmiK, cashLakhs, tenureYears, properties]);

  const fitCount = calc.ranked.filter(x => x.status === 'fit').length;

  return (
    <div className="afford-wrap">
      <div className="afford-hero-box">
        <div>
          <span className="summary-tag"><ShieldCheck size={13}/> Safe 45% FOIR Rule · 8.6% Indian Home Loan</span>
          <div className="afford-big-num">
            <AnimatedStat value={calc.maxHomePrice / 10000000} prefix="₹" suffix=" Cr" decimals={2} duration={420}/>
          </div>
          <small>Recommended maximum home budget ({fitCount} of {properties.length} homes fit comfortably)</small>
        </div>
        <div className="afford-mini-stats">
          <div><small>Safe Max EMI</small><strong>{money(calc.safeEmi)}/mo</strong></div>
          <div><small>Loan Eligibility</small><strong>{money(calc.maxLoan)}</strong></div>
          <div><small>Down Payment</small><strong>{money(calc.downPaymentUsable)}</strong></div>
        </div>
      </div>

      <div className="afford-sliders">
        <label>
          <div><span>Monthly Household Income</span><b className="tabular-nums">₹{incomeLakhs.toFixed(1)} L / mo</b></div>
          <input type="range" min="1" max="15" step="0.5" value={incomeLakhs} onChange={e => setIncomeLakhs(Number(e.target.value))}/>
        </label>
        <label>
          <div><span>Existing Monthly EMIs</span><b className="tabular-nums">₹{existingEmiK}K / mo</b></div>
          <input type="range" min="0" max="200" step="5" value={existingEmiK} onChange={e => setExistingEmiK(Number(e.target.value))}/>
        </label>
        <label>
          <div><span>Down Payment Cash Ready</span><b className="tabular-nums">₹{cashLakhs} L</b></div>
          <input type="range" min="10" max="250" step="5" value={cashLakhs} onChange={e => setCashLakhs(Number(e.target.value))}/>
        </label>
        <label>
          <div><span>Loan Tenure</span><b className="tabular-nums">{tenureYears} years</b></div>
          <input type="range" min="10" max="30" step="5" value={tenureYears} onChange={e => setTenureYears(Number(e.target.value))}/>
        </label>
      </div>

      <h3 className="afford-list-title"><Sparkles size={15}/> Homes Ranked by Your Budget</h3>
      <div className="afford-list">
        {calc.ranked.map(({ p, estEmi, status }) => (
          <button key={p.id} type="button" className={'afford-row st-' + status} onClick={() => onOpenProperty(p)}>
            <img src={p.image} alt={p.name}/>
            <div className="ar-info">
              <strong>{p.name}</strong>
              <span>{p.city} · {p.beds} BHK · {money(p.price)}</span>
            </div>
            <div className="ar-emi">
              <small>Est. EMI</small>
              <strong>{money(estEmi)}/mo</strong>
            </div>
            <span className={'ar-badge ' + status}>
              {status === 'fit' ? <><CheckCircle2 size={12}/> Comfort Fit</> : status === 'stretch' ? <><AlertCircle size={12}/> Stretch</> : 'Above Limit'}
            </span>
            <ArrowUpRight size={15} className="ar-arrow"/>
          </button>
        ))}
      </div>
    </div>
  );
}
