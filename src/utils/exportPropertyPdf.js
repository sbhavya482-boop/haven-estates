import { simulateWealth } from './wealthCalc.js';

const inr = n =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.round(n));

const esc = s =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Generates a crisp branded A4 Property Investment Brochure PDF via native print-to-PDF.
 */
export function exportPropertyBrochure(property) {
  if (!property) return false;
  const sim = simulateWealth({
    price: property.price,
    area: property.area,
    city: property.city,
    horizonYears: 10,
    includeInterior: true,
    interiorTier: 'signature',
  });
  const psf = Math.round(property.price / Math.max(1, property.area));
  const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const imgSrc = property.image?.startsWith('http') ? property.image : `${window.location.origin}${property.image}`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${esc(property.name)} — Haven Estates Brochure</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #202c29; background: #f3f3ed; padding: 24px; }
    .page { max-width: 800px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 40px rgba(0,0,0,0.1); }
    .top { background: #182923; color: #f6f3eb; padding: 26px 34px; display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #c4a269; }
    .brand { font-family: Georgia, serif; font-size: 18px; letter-spacing: 3px; font-weight: 700; color: #e6c992; }
    .hero-img { width: 100%; height: 290px; object-fit: cover; display: block; }
    .body { padding: 26px 34px; }
    h1 { font-family: Georgia, serif; font-size: 32px; font-weight: 500; margin: 0 0 4px; color: #1b2d27; }
    .loc { font-size: 13px; color: #68716c; margin-bottom: 16px; }
    .price-row { display: flex; justify-content: space-between; align-items: baseline; padding: 14px 18px; background: #f7f4eb; border: 1px solid #e4dcc6; border-radius: 10px; margin-bottom: 18px; }
    .price-row strong { font-family: Georgia, serif; font-size: 28px; color: #1d3029; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .cell { background: #faf9f4; border: 1px solid #e4e5dc; border-radius: 8px; padding: 10px; }
    .cell small { display: block; font-size: 10px; text-transform: uppercase; color: #68716c; letter-spacing: 0.6px; }
    .cell strong { display: block; font-size: 14px; color: #20332d; margin-top: 3px; }
    h2 { font-family: Georgia, serif; font-size: 19px; font-weight: 500; border-bottom: 1px solid #e5e6dc; padding-bottom: 5px; margin: 18px 0 10px; }
    .amen { display: flex; gap: 8px; flex-wrap: wrap; }
    .amen span { padding: 5px 11px; border-radius: 999px; background: #eff1ec; font-size: 12px; color: #2e3e36; font-weight: 600; }
    .roi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .roi > div { background: #1d3029; color: #f6f3eb; border-radius: 10px; padding: 14px; }
    .roi small { display: block; font-size: 10px; text-transform: uppercase; color: #b9c6bd; }
    .roi strong { display: block; font-family: Georgia, serif; font-size: 21px; color: #f0d399; margin-top: 4px; }
    .footer { background: #faf9f5; border-top: 1px solid #e2e3d9; padding: 14px 34px; display: flex; justify-content: space-between; font-size: 11px; color: #68716c; }
    .print-bar { max-width: 800px; margin: 0 auto 12px; display: flex; justify-content: flex-end; }
    .print-bar button { background: #20332d; color: #fff; border: 0; padding: 10px 18px; border-radius: 7px; font-weight: 600; cursor: pointer; }
    @media print { body { padding: 0; background: #fff; } .page { box-shadow: none; } .print-bar { display: none; } }
  </style>
</head>
<body>
  <div class="print-bar"><button onclick="window.print()">Download / Print Brochure PDF</button></div>
  <div class="page">
    <div class="top">
      <span class="brand">HAVEN ESTATES</span>
      <span style="font-size:11px;color:#cdd6cf;">Investment Fact Sheet · ${dateStr}</span>
    </div>
    <img src="${esc(imgSrc)}" alt="${esc(property.name)}" class="hero-img"/>
    <div class="body">
      <h1>${esc(property.name)}</h1>
      <div class="loc">${esc(property.location)} · ${esc(property.type)}</div>
      <div class="price-row">
        <div><small style="font-size:11px;text-transform:uppercase;color:#68716c;">Asking Price</small><br/><strong>${inr(property.price)}</strong></div>
        <div style="text-align:right;"><small style="font-size:11px;color:#68716c;">Price per sqft</small><br/><b>${inr(psf)} / sqft</b></div>
      </div>
      <div class="grid">
        <div class="cell"><small>Config</small><strong>${property.beds} BHK · ${property.baths} Bath</strong></div>
        <div class="cell"><small>Carpet Area</small><strong>${property.area.toLocaleString('en-IN')} sqft</strong></div>
        <div class="cell"><small>Furnishing</small><strong>${esc(property.furnishing || 'Standard')}</strong></div>
        <div class="cell"><small>Possession</small><strong>${esc(property.possession || 'Ready to move')}</strong></div>
      </div>
      <p style="font-size:13.5px;line-height:1.6;color:#415048;">${esc(property.description)}</p>
      <h2>Key Amenities</h2>
      <div class="amen">${(property.amenities || []).map(a => `<span>${esc(a)}</span>`).join('')}</div>
      <h2>10-Year Wealth & Interior ROI Snapshot</h2>
      <div class="roi">
        <div><small>Est. Monthly EMI (20% Down)</small><strong>${inr(sim.emi)}</strong></div>
        <div><small>2037 Projected Value</small><strong>${inr(sim.active.projectedValue)}</strong></div>
        <div><small>Est. Signature Interior</small><strong>${inr(sim.interiorCost)}</strong></div>
      </div>
      <p style="font-size:11px;color:#68716c;margin-top:14px;">Est. Stamp Duty (${(sim.market.stampDuty * 100).toFixed(1)}%): ${inr(sim.stampDuty)} · City Growth Benchmark: +${(sim.market.appreciation * 100).toFixed(1)}%/yr · Rental Yield: ${(sim.market.rentalYield * 100).toFixed(1)}%.</p>
    </div>
    <div class="footer">
      <span>Haven Estates India · Sample Listing Brochure</span>
      <span>Illustrative figures. Confirm exact details before purchase.</span>
    </div>
  </div>
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 350));</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=880,height=760');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Haven-${property.name.replace(/\s+/g, '-')}-Brochure.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}
