import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Palette, Sparkles, MapPin, User, Calendar, Check } from 'lucide-react';
import { MagneticButton } from '../motion.jsx';

const STAGES = ['Concept', '3D Design', 'Execution', 'Handover'];

export function ClientPortal({ projectId, api, post, money, onHome, onOpenDash }) {
  const [state, setState] = useState({ project: null, style: null, loading: true, error: '' });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState('');

  const load = () => {
    setState(s => ({ ...s, loading: true, error: '' }));
    api('/interiors/projects/' + encodeURIComponent(projectId))
      .then(d => setState({ project: d.project, style: d.style, loading: false, error: '' }))
      .catch(e => setState({ project: null, style: null, loading: false, error: e.message }));
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [projectId]);

  const approveStage = async () => {
    if (!state.project || busy) return;
    setBusy(true);
    setBanner('');
    try {
      const res = await post('/interiors/projects/' + encodeURIComponent(projectId) + '/approve', { note });
      setState(s => ({ ...s, project: res.project }));
      setNote('');
      setBanner('Stage approved! Your lead designer & Interior Dashboard have been updated.');
    } catch (err) {
      setBanner(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (state.loading) {
    return (
      <div className="portal-page">
        <div className="content" style={{ padding: '100px 0', textAlign: 'center' }}>
          <Sparkles size={26} className="sparkle-live" style={{ color: '#c4a269' }}/>
          <p style={{ marginTop: 12 }}>Loading your live project portal…</p>
        </div>
      </div>
    );
  }

  if (state.error || !state.project) {
    return (
      <div className="portal-page">
        <div className="content" style={{ padding: '90px 0', maxWidth: 560, textAlign: 'center' }}>
          <h2>Project link not found</h2>
          <p style={{ color: 'var(--muted)', margin: '10px 0 22px' }}>{state.error || 'This interior project may have been moved or removed.'}</p>
          <button type="button" className="gold" onClick={onHome}><ArrowLeft size={16}/> Back to Haven Estates</button>
        </div>
      </div>
    );
  }

  const { project: p, style } = state;
  const stageIdx = Math.max(0, STAGES.indexOf(p.stage));
  const daysLeft = Math.max(0, Math.ceil((new Date(p.dueDate).getTime() - Date.now()) / 86400000));
  const r = 44;
  const c = 2 * Math.PI * r;
  const dash = ((p.progress || 0) / 100) * c;
  const isComplete = p.stage === 'Handover' && p.progress >= 100;

  return (
    <div className="portal-page">
      <header className="portal-topbar">
        <div className="content portal-topbar-in">
          <button type="button" className="portal-brand" onClick={onHome}>
            HAVEN<span>CLIENT PORTAL</span>
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="outline" onClick={onOpenDash}>Studio Dashboard</button>
            <button type="button" className="outline" onClick={onHome}><ArrowLeft size={14}/> Home</button>
          </div>
        </div>
      </header>

      <main className="content portal-main">
        <section className="portal-hero">
          <div className="portal-hero-copy">
            <span className="summary-tag"><Sparkles size={12}/> Live Client View · {p.id}</span>
            <h1>{p.title}</h1>
            <div className="portal-meta-line">
              <span><User size={14}/> {p.client}</span>
              <span><MapPin size={14}/> {p.city}</span>
              <span><Palette size={14}/> {style?.name || 'Custom'} · {p.tier}</span>
              <span><Calendar size={14}/> Lead: {p.designer}</span>
            </div>
          </div>

          <div className="portal-ring-box">
            <svg viewBox="0 0 110 110" aria-hidden="true">
              <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="8"/>
              <circle
                cx="55" cy="55" r={r} fill="none" stroke="#e4c58c" strokeWidth="8"
                strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
                transform="rotate(-90 55 55)"
                style={{ transition: 'stroke-dasharray .7s var(--ease-silk)' }}
              />
            </svg>
            <div className="portal-ring-text">
              <strong>{p.progress}%</strong>
              <span>{daysLeft > 0 ? `${daysLeft}d left` : 'Ready'}</span>
            </div>
          </div>
        </section>

        {banner && <div className="dash-notice" style={{ marginBottom: 20 }}>{banner}</div>}

        {/* Stage Stepper */}
        <section className="dash-panel portal-stepper-card">
          <div className="portal-stepper">
            {STAGES.map((st, idx) => {
              const done = idx < stageIdx || (isComplete && idx === stageIdx);
              const active = idx === stageIdx && !isComplete;
              return (
                <div key={st} className={'p-step ' + (done ? 'done ' : '') + (active ? 'active' : '')}>
                  <span className="p-step-dot">{done ? <Check size={14}/> : idx + 1}</span>
                  <strong>{st}</strong>
                  <small>{done ? 'Approved' : active ? 'In progress' : 'Upcoming'}</small>
                </div>
              );
            })}
          </div>
        </section>

        <div className="portal-grid">
          <section className="dash-panel">
            <h3>Approved Style & Palette</h3>
            {style && (
              <>
                <img src={style.image} alt={style.name} className="portal-style-img"/>
                <p style={{ fontSize: 13.5, color: 'var(--muted)', margin: '10px 0' }}>{style.tagline}</p>
                <div className="palette-row">
                  {style.palette.map(sw => (
                    <div key={sw.hex} className="swatch-chip">
                      <i style={{ background: sw.hex }}/>
                      <span>{sw.name}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="portal-budget-row">
              <div><small>Approved Budget</small><strong>{money(p.budget)}</strong></div>
              <div><small>Carpet Area</small><strong>{p.area.toLocaleString('en-IN')} sqft</strong></div>
              <div><small>Spaces</small><strong>{p.rooms} rooms</strong></div>
              <div><small>Target Handover</small><strong>{p.dueDate}</strong></div>
            </div>
          </section>

          <section className="dash-panel portal-approve-card">
            <h3><CheckCircle2 size={18}/> Client Stage Sign-off</h3>
            {isComplete ? (
              <div className="consult-ok">
                Project complete and signed off! Welcome home to <strong>{p.title}</strong>.
              </div>
            ) : (
              <>
                <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.55 }}>
                  Reviewing <strong>{p.stage}</strong> stage. Add any notes for {p.designer} and approve to advance your project straight into <strong>{STAGES[Math.min(3, stageIdx + 1)]}</strong>.
                </p>
                <textarea
                  rows={3}
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="Optional feedback (e.g., love the oak tone, ready for next step)…"
                  className="portal-textarea"
                />
                <MagneticButton className="gold consult-submit" onClick={approveStage} disabled={busy}>
                  <CheckCircle2 size={16}/> {busy ? 'Approving…' : `Approve ${p.stage} Stage`}
                </MagneticButton>
              </>
            )}
            {p.lastClientApproval && (
              <div className="portal-last-approval">
                <Clock size={13}/>
                <span>
                  Last approved: <strong>{p.lastClientApproval.approvedStage}</strong> on{' '}
                  {new Date(p.lastClientApproval.at).toLocaleString('en-IN')}
                  {p.lastClientApproval.note ? ` — “${p.lastClientApproval.note}”` : ''}
                </span>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
