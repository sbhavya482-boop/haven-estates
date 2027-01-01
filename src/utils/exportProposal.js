import { WALL_OPTIONS, FLOOR_OPTIONS } from '../components/Floorplan3D.jsx';
import { evaluateVastu, getSunState } from './sunVastu.js';

const formatINR = n =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.round(n));

const escapeHtml = s =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function buildSvgFloorplan(zones) {
  const rooms = zones.map(z => `
    <g>
      <rect x="${z.x + 0.4}" y="${z.y + 0.4}" width="${z.w - 0.8}" height="${z.h - 0.8}" fill="${escapeHtml(z.accent)}24" stroke="#1d3029" stroke-width="0.45" rx="0.5"/>
      <text x="${z.x + z.w / 2}" y="${z.y + z.h / 2 - 0.2}" text-anchor="middle" font-size="${z.w < 16 ? 2.1 : 2.5}" font-weight="700" fill="#1d2f28" font-family="Arial, sans-serif">${escapeHtml(z.label)}</text>
      <text x="${z.x + z.w / 2}" y="${z.y + z.h / 2 + 2.8}" text-anchor="middle" font-size="1.9" fill="#526058" font-family="Arial, sans-serif">${z.sqft} sqft</text>
    </g>
  `).join('');

  return `<svg viewBox="0 0 100 66" style="width:100%;height:auto;background:#f7f6f0;border:1px solid #d7d9cd;border-radius:8px;display:block">
    <rect x="3.2" y="4.2" width="93.6" height="58.6" fill="#fff" stroke="#1d3029" stroke-width="0.9"/>
    ${rooms}
  </svg>`;
}

/**
 * Generates a crisp, branded, print-ready A4 Interior Design Proposal PDF
 * via the browser's native vector print-to-PDF engine (with HTML download fallback
 * if popups are blocked).
 */
export function exportInteriorProposal(plan, { wallId = 'ivory', floorId = 'oak', mood = 'golden', sunHour = 9.5, northOffset = 0 } = {}) {
  if (!plan) return false;
  const wall = WALL_OPTIONS.find(w => w.id === wallId) || WALL_OPTIONS[0];
  const floor = FLOOR_OPTIONS.find(f => f.id === floorId) || FLOOR_OPTIONS[0];
  const vastu = evaluateVastu(plan.floorplan, northOffset);
  const sun = getSunState(sunHour);
  const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const refId = `HE-INT-${String(Date.now()).slice(-6)}`;

  const swatchesHtml = plan.palette.map(sw => `
    <div style="display:flex;align-items:center;gap:10px;border:1px solid #e0e1d7;border-radius:8px;padding:8px 12px;background:#faf9f5;">
      <span style="width:28px;height:28px;border-radius:6px;background:${escapeHtml(sw.hex)};border:1px solid rgba(0,0,0,0.14);display:inline-block;"></span>
      <div><strong style="display:block;font-size:12px;">${escapeHtml(sw.name)}</strong><span style="font-size:10px;color:#68716c;">${escapeHtml(sw.hex.toUpperCase())}</span></div>
    </div>
  `).join('');

  const roomsHtml = plan.rooms.map(r => {
    const items = r.furniture.map(f => `
      <tr>
        <td style="padding:5px 8px;border-bottom:1px dashed #e5e6dd;">${escapeHtml(f.item)}</td>
        <td style="padding:5px 8px;border-bottom:1px dashed #e5e6dd;text-align:right;font-variant-numeric:tabular-nums;">${formatINR(f.price)}</td>
      </tr>
    `).join('');
    return `
      <div style="border:1px solid #dddfd4;border-radius:10px;padding:14px;margin-bottom:12px;break-inside:avoid;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #ecece3;padding-bottom:6px;margin-bottom:8px;">
          <div>
            <strong style="font-size:15px;color:#1c2e28;">${escapeHtml(r.name)}</strong>
            <span style="font-size:11px;color:#68716c;margin-left:8px;">${r.areaSqft} sqft · ${escapeHtml(r.dimensions)} · ${escapeHtml(r.kelvin)}</span>
          </div>
          <strong style="font-size:14px;color:#8e6b32;font-variant-numeric:tabular-nums;">${formatINR(r.budget)}</strong>
        </div>
        <div style="font-size:11.5px;color:#415048;margin-bottom:8px;line-height:1.5;">
          <b>Walls:</b> ${escapeHtml(r.wall)} &nbsp;|&nbsp; <b>Floor:</b> ${escapeHtml(r.floor)}<br/>
          <b>Lighting:</b> ${escapeHtml(r.lighting)}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;color:#27342e;">
          ${items}
        </table>
      </div>
    `;
  }).join('');

  const roadmapHtml = plan.phasePlan.map((step, i) => `
    <tr>
      <td style="padding:8px 10px;border-bottom:1px solid #e6e7de;font-weight:700;color:#8e6b32;width:36px;">0${i + 1}</td>
      <td style="padding:8px 10px;border-bottom:1px solid #e6e7de;"><strong>${escapeHtml(step.phase)}</strong><div style="font-size:11px;color:#68716c;">${escapeHtml(step.detail)}</div></td>
      <td style="padding:8px 10px;border-bottom:1px solid #e6e7de;text-align:right;font-weight:700;white-space:nowrap;color:#1c2e28;">${escapeHtml(step.weeks)}</td>
    </tr>
  `).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Haven Estates Proposal — ${escapeHtml(plan.conceptName)}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #202c29; background: #f3f3ed; padding: 24px; }
    .page { max-width: 820px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 40px rgba(0,0,0,0.1); }
    .hero { background: #182923; color: #f6f3eb; padding: 34px 38px; border-bottom: 4px solid #c4a269; }
    .brand { font-family: Georgia, serif; font-size: 18px; letter-spacing: 3px; font-weight: 700; color: #e6c992; }
    .hero h1 { font-family: Georgia, serif; font-size: 32px; font-weight: 500; margin: 14px 0 8px; }
    .hero p { font-size: 13.5px; color: #d1d9d3; line-height: 1.55; max-width: 620px; margin: 0; }
    .meta-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 22px; }
    .meta-box { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 10px 12px; }
    .meta-box small { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.7px; color: #b9c5bd; }
    .meta-box strong { display: block; font-size: 16px; color: #f2d79d; margin-top: 3px; font-variant-numeric: tabular-nums; }
    .body { padding: 28px 38px; }
    h2 { font-family: Georgia, serif; font-size: 20px; font-weight: 500; color: #1b2d27; margin: 22px 0 10px; border-bottom: 1.5px solid #e5e6dc; padding-bottom: 6px; }
    h2:first-child { margin-top: 0; }
    .swatches { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .cust-banner { display: flex; gap: 16px; background: #f8f5ec; border: 1px solid #e4dcc6; border-radius: 8px; padding: 10px 14px; font-size: 12px; margin-top: 12px; }
    .scores { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
    .score-box { background: #faf9f4; border: 1px solid #e4e5dc; border-radius: 8px; padding: 10px; text-align: center; }
    .score-box strong { display: block; font-size: 19px; color: #20332d; }
    .score-box span { font-size: 11px; color: #68716c; }
    .total-bar { display: flex; justify-content: space-between; align-items: center; background: #1d3029; color: #f6f3eb; padding: 16px 20px; border-radius: 10px; margin-top: 14px; }
    .total-bar strong { font-family: Georgia, serif; font-size: 24px; color: #e8cb92; font-variant-numeric: tabular-nums; }
    .footer { background: #faf9f5; border-top: 1px solid #e2e3d9; padding: 16px 38px; display: flex; justify-content: space-between; font-size: 11px; color: #68716c; }
    .print-bar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 10px; }
    .print-bar button { background: #20332d; color: #fff; border: 0; padding: 10px 18px; border-radius: 7px; font-weight: 600; cursor: pointer; font-size: 13px; }
    @media print {
      body { padding: 0; background: #fff; }
      .page { box-shadow: none; border-radius: 0; max-width: 100%; }
      .print-bar { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button onclick="window.print()">Download / Print PDF</button>
  </div>
  <div class="page">
    <div class="hero">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="brand">HAVEN ESTATES</span>
        <span style="font-size:11px;color:#c9d3cc;">Ref: ${refId} · ${dateStr}</span>
      </div>
      <h1>${escapeHtml(plan.conceptName)}</h1>
      <p>${escapeHtml(plan.visionSummary)}</p>
      <div class="meta-strip">
        <div class="meta-box"><small>Residence</small><strong>${escapeHtml(plan.flatName)}</strong></div>
        <div class="meta-box"><small>Area / Config</small><strong>${plan.bhk} BHK · ${plan.area.toLocaleString('en-IN')} sqft</strong></div>
        <div class="meta-box"><small>Estimated Cost</small><strong>${formatINR(plan.totalBudget)}</strong></div>
        <div class="meta-box"><small>Handover</small><strong>${plan.timelineWeeks} Weeks</strong></div>
      </div>
    </div>

    <div class="body">
      <h2>Design Palette & 3D Material Selection</h2>
      <div class="swatches">${swatchesHtml}</div>
      <div class="cust-banner">
        <span><b>Selected 3D Wall Finish:</b> ${escapeHtml(wall.name)} (${escapeHtml(wall.hex)})</span>
        <span><b>Flooring:</b> ${escapeHtml(floor.name)}</span>
        <span><b>Lighting Mood:</b> ${escapeHtml(mood)}</span>
      </div>
      <div class="scores">
        <div class="score-box"><strong>${plan.scores.daylight}%</strong><span>Daylight Score</span></div>
        <div class="score-box"><strong>${plan.scores.sustainability}%</strong><span>Sustainability</span></div>
        <div class="score-box"><strong>${plan.scores.spaceEfficiency}%</strong><span>Space Efficiency</span></div>
      </div>

      <h2>Sun Path & Vastu Alignment (${vastu.overallScore}% · ${escapeHtml(vastu.grade)})</h2>
      <div class="cust-banner" style="margin-bottom:12px;">
        <span><b>Flat Orientation:</b> ${escapeHtml(vastu.facing)}-facing</span>
        <span><b>Simulated Sun:</b> ${escapeHtml(sun.timeLabel)} (${escapeHtml(sun.phase)})</span>
        <span><b>Ideal Zones:</b> ${vastu.idealCount} of ${vastu.rooms.length}</span>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:14px;">
        ${vastu.rooms.map(r => `
          <tr>
            <td style="padding:6px 8px;border-bottom:1px solid #e6e7de;font-weight:700;width:130px;">${escapeHtml(r.name)} (${escapeHtml(r.quadrant)})</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6e7de;color:#415048;">${escapeHtml(r.tip)}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6e7de;text-align:right;white-space:nowrap;font-weight:700;color:${r.status === 'ideal' ? '#217a48' : r.status === 'good' ? '#8c6c39' : '#a14a40'};">${r.status === 'ideal' ? 'Ideal' : r.status === 'good' ? 'Good' : 'Remedy'}</td>
          </tr>
        `).join('')}
      </table>

      <h2>Schematic 2D Flat Layout</h2>
      ${buildSvgFloorplan(plan.floorplan)}

      <h2 style="page-break-before:auto;">Room-by-Room Specs & Furniture BOQ</h2>
      ${roomsHtml}
      <div class="total-bar">
        <span>Total Estimated Turnkey Budget (${escapeHtml(plan.tier)} · ₹${plan.ratePerSqft.toLocaleString('en-IN')}/sqft)</span>
        <strong>${formatINR(plan.totalBudget)}</strong>
      </div>

      <h2>Execution Roadmap (${plan.timelineWeeks} Weeks)</h2>
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        ${roadmapHtml}
      </table>
    </div>

    <div class="footer">
      <span>Haven Estates India · AI Interior Architect Proposal</span>
      <span>Illustrative estimate. Confirm final site measurements & GST with design team.</span>
    </div>
  </div>
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 350));</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=780');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  // Fallback if browser blocks popups: download the proposal file directly
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Haven-Proposal-${plan.flatName.replace(/\s+/g, '-')}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}
