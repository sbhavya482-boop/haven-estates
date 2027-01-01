import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, Check, Sun, Sunset, Moon, Sparkles, Palette, Clock, Ruler,
  LayoutDashboard, Send, Layers, Upload, Wand2, Home, Compass, CheckCircle2,
  SlidersHorizontal, FileText, RefreshCw, Sofa, Lightbulb, BookmarkPlus,
  Download, Box
} from 'lucide-react';
import { AnimatedStat, MagneticButton } from '../motion.jsx';
import { Floorplan3D } from './Floorplan3D.jsx';
import { exportInteriorProposal } from '../utils/exportProposal.js';

const ROOM_OPTIONS = [
  { id: 'living', label: 'Living & Dining', factor: 0.24 },
  { id: 'kitchen', label: 'Modular Kitchen', factor: 0.2 },
  { id: 'master', label: 'Master Suite', factor: 0.18 },
  { id: 'bedrooms', label: 'Guest Bedrooms', factor: 0.16 },
  { id: 'bath', label: 'Bathrooms', factor: 0.1 },
  { id: 'balcony', label: 'Balcony / Deck', factor: 0.06 },
  { id: 'office', label: 'Home Office', factor: 0.06 },
];

const TIER_INFO = {
  essential: { label: 'Essential', desc: 'Clean matte laminates, factory finish & warm LEDs.' },
  signature: { label: 'Signature', desc: 'Veneer paneling, quartz counters & designer fixtures.' },
  bespoke: { label: 'Bespoke', desc: 'Italian marble, brass millwork & curated lighting.' },
};

const MOODS = [
  { id: 'day', label: 'Daylight', icon: Sun },
  { id: 'golden', label: 'Golden Hour', icon: Sunset },
  { id: 'evening', label: 'Evening Glow', icon: Moon },
];

const IDEA_CHIPS = [
  'Warm minimalist 3 BHK with wooden ceiling, pooja niche & indoor plants',
  'Luxury Italian marble living room with gold accents & home bar',
  'Airy coastal villa vibe with linen, cane & balcony deck retreat',
  'Compact smart-storage 2 BHK with WFH study nook & neutral walls',
];

const GEN_STEPS = [
  'Analyzing flat dimensions & daylight orientation…',
  'Curating material palette, stone & wood finishes…',
  'Drafting interactive 2D architectural floorplan…',
  'Calculating room-by-room BOQ & handover roadmap…',
];

/** Draggable Before / After architectural transformation slider */
function BeforeAfterSlider({ src, afterSrc, afterFilter, mood, conceptName }) {
  const [split, setSplit] = useState(58);
  const frameRef = useRef(null);
  const draggingRef = useRef(false);

  const updateFromClientX = clientX => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplit(Math.max(8, Math.min(92, pct)));
  };

  useEffect(() => {
    const onMove = e => {
      if (!draggingRef.current) return;
      updateFromClientX(e.touches ? e.touches[0].clientX : e.clientX);
    };
    const onUp = () => { draggingRef.current = false; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, []);

  const moodExtra = mood === 'day'
    ? ' brightness(1.06)'
    : mood === 'evening'
      ? ' brightness(0.76) contrast(1.12)'
      : '';

  return (
    <div
      ref={frameRef}
      className={'ba-stage mood-' + mood}
      onPointerDown={e => {
        draggingRef.current = true;
        updateFromClientX(e.clientX);
      }}
      role="slider"
      aria-label="Compare before and after AI interior design"
      aria-valuemin={8}
      aria-valuemax={92}
      aria-valuenow={Math.round(split)}
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') setSplit(s => Math.max(8, s - 4));
        if (e.key === 'ArrowRight') setSplit(s => Math.min(92, s + 4));
      }}
    >
      {/* Original / Before layer */}
      <img src={src} alt="Original flat view" className="ba-before-img" draggable={false}/>
      <span className="ba-label ba-label-left">Original Flat</span>

      {/* AI Transformed / After layer */}
      <div className="ba-after-clip" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
        <img
          src={afterSrc || src}
          alt={conceptName + ' AI render'}
          className="ba-after-img"
          style={afterSrc ? undefined : { filter: `${afterFilter}${moodExtra}` }}
          draggable={false}
        />
        <div className="mood-lighting-wash" aria-hidden="true"/>
        <span className="ba-label ba-label-right"><Sparkles size={12}/> AI Styled · {conceptName}</span>
      </div>

      {/* Tactile handle */}
      <div className="ba-divider" style={{ left: `${split}%` }} aria-hidden="true">
        <span className="ba-handle"><SlidersHorizontal size={15}/></span>
      </div>
    </div>
  );
}

/** Interactive SVG 2D Architectural Floorplan */
function FloorplanBlueprint({ zones, activeRoomId, onSelectRoom, totalArea }) {
  return (
    <div className="fp-canvas-wrap">
      <div className="fp-header-meta">
        <span><Compass size={14}/> N ↑ · Schematic 2D Flat Layout</span>
        <strong className="tabular-nums">{totalArea.toLocaleString('en-IN')} sqft total</strong>
      </div>
      <svg viewBox="0 0 100 66" className="fp-svg" role="img" aria-label="Interactive 2D floorplan blueprint">
        <defs>
          <pattern id="fp-grid" width="4" height="4" patternUnits="userSpaceOnUse">
            <path d="M 4 0 L 0 0 0 4" fill="none" stroke="rgba(22,42,35,0.08)" strokeWidth="0.18"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="100" height="66" fill="url(#fp-grid)"/>
        {/* Outer architectural slab border */}
        <rect x="3.2" y="4.2" width="93.6" height="58.6" fill="none" stroke="#1d3029" strokeWidth="0.9"/>

        {zones.map(z => {
          const isSelected = z.id === activeRoomId;
          return (
            <g
              key={z.id}
              className={'fp-room ' + (isSelected ? 'active' : '')}
              onClick={() => onSelectRoom(z.id)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={z.x + 0.4}
                y={z.y + 0.4}
                width={z.w - 0.8}
                height={z.h - 0.8}
                fill={isSelected ? z.accent + '42' : '#ffffff'}
                stroke={isSelected ? '#1a2e27' : '#53635b'}
                strokeWidth={isSelected ? 0.65 : 0.35}
                rx="0.6"
              />
              {/* Subtle warm lighting focal point */}
              <circle
                cx={z.x + z.w / 2}
                cy={z.y + z.h / 2 - 3.6}
                r={isSelected ? 1.5 : 0.9}
                fill={z.accent}
                opacity={isSelected ? 0.95 : 0.55}
              />
              <text
                x={z.x + z.w / 2}
                y={z.y + z.h / 2 + 0.4}
                textAnchor="middle"
                fontSize={z.w < 16 ? '2.0' : '2.45'}
                fontWeight="700"
                fill="#1d2f28"
              >
                {z.label}
              </text>
              <text
                x={z.x + z.w / 2}
                y={z.y + z.h / 2 + 3.4}
                textAnchor="middle"
                fontSize="1.95"
                fill="#5e6b64"
              >
                {z.sqft} sqft
              </text>
            </g>
          );
        })}
      </svg>
      <p className="fp-hint">Click any room on the blueprint to inspect materials, lighting & furniture estimates.</p>
    </div>
  );
}

/** Circular score gauge */
function ScoreRing({ label, value }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;
  return (
    <div className="score-ring">
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r={r} fill="none" stroke="#e5e6dc" strokeWidth="5"/>
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="#c4a269"
          strokeWidth="5"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
          transform="rotate(-90 30 30)"
        />
      </svg>
      <div>
        <strong>{value}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function InteriorStudio({ properties = [], styles = [], stylesError = '', onRetryLoad, initialFlatId = '', goTo, openChat, money }) {
  const [studioTab, setStudioTab] = useState('ai'); // 'ai' | 'gallery' | 'estimator'

  /* AI Flat Designer State */
  const [selectedFlatId, setSelectedFlatId] = useState(initialFlatId || properties[0]?.id || 'custom');
  const [customBhk, setCustomBhk] = useState(3);
  const [customArea, setCustomArea] = useState(1850);
  const [budgetCapLakhs, setBudgetCapLakhs] = useState('');
  const [tierPref, setTierPref] = useState('auto');
  const [prompt, setPrompt] = useState(IDEA_CHIPS[0]);
  const [uploadedPhoto, setUploadedPhoto] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState(0);
  const [plan, setPlan] = useState(null);
  const [planTab, setPlanTab] = useState('floorplan'); // 'floorplan' | 'visual' | 'rooms' | 'roadmap'
  const [viewMode, setViewMode] = useState('3d'); // '3d' | '2d'
  const [wallId, setWallId] = useState('ivory');
  const [floorId, setFloorId] = useState('oak');
  const [sunHour, setSunHour] = useState(9.5);
  const [northOffset, setNorthOffset] = useState(0);
  const [activeRoomId, setActiveRoomId] = useState('living');
  const [savingDash, setSavingDash] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [mood, setMood] = useState('golden');
  const [genError, setGenError] = useState('');
  const resultRef = useRef(null);

  /* Gallery & Classic Estimator State */
  const [activeStyleId, setActiveStyleId] = useState(styles[0]?.id || 'warm-minimal');
  const [estTier, setEstTier] = useState('signature');
  const [estArea, setEstArea] = useState(2100);
  const [selectedRooms, setSelectedRooms] = useState(['living', 'kitchen', 'master', 'bedrooms', 'bath']);
  const [city, setCity] = useState('Mumbai');
  const [formState, setFormState] = useState({ name: '', email: '', phone: '', notes: '' });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialFlatId) {
      setSelectedFlatId(initialFlatId);
      setStudioTab('ai');
    }
  }, [initialFlatId]);

  const linkedFlat = selectedFlatId !== 'custom'
    ? properties.find(p => p.id === selectedFlatId)
    : null;

  const activeStyle = styles.find(s => s.id === activeStyleId) || styles[0];

  const handleUpload = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadedPhoto?.url) URL.revokeObjectURL(uploadedPhoto.url);
    setUploadedPhoto({ name: file.name, url: URL.createObjectURL(file) });
  };

  const runAiArchitect = async e => {
    e?.preventDefault();
    setGenerating(true);
    setGenError('');
    setSavedNotice('');
    setGenStep(0);

    const interval = setInterval(() => {
      setGenStep(old => (old < GEN_STEPS.length - 1 ? old + 1 : old));
    }, 380);

    try {
      const response = await fetch('/api/interiors/ai-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          flatId: linkedFlat?.id || '',
          bhk: linkedFlat ? linkedFlat.beds : customBhk,
          area: linkedFlat ? linkedFlat.area : customArea,
          city: linkedFlat?.city || city,
          tier: tierPref,
          budgetCap: budgetCapLakhs ? Number(budgetCapLakhs) * 100000 : 0,
          uploadedImageName: uploadedPhoto?.name || '',
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate interior plan.');

      await new Promise(r => setTimeout(r, 1100));
      setPlan(data);
      setActiveRoomId(data.rooms?.[0]?.id || 'living');
      setWallId(data.styleId === 'architectural-dusk' ? 'charcoal' : data.styleId === 'coastal-airy' ? 'slate' : 'ivory');
      setFloorId(data.styleId === 'architectural-dusk' ? 'walnut' : data.styleId === 'coastal-airy' ? 'marble' : 'oak');
      setPlanTab('floorplan');
      setViewMode('3d');
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } catch (err) {
      setGenError(err.message);
    } finally {
      clearInterval(interval);
      setGenerating(false);
    }
  };

  const savePlanToDashboard = async () => {
    if (!plan || savingDash) return;
    setSavingDash(true);
    setSavedNotice('');
    try {
      const res = await fetch('/api/interiors/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: plan.conceptName,
          client: plan.flatName,
          city: plan.city || 'Mumbai',
          styleId: plan.styleId,
          tier: plan.tier,
          area: plan.area,
          budget: plan.totalBudget,
          stage: 'Concept',
          progress: 20,
          designer: 'AI Architect + Studio Team',
          dueDate: new Date(Date.now() + plan.timelineWeeks * 7 * 86400000).toISOString().slice(0, 10),
          rooms: plan.rooms.length,
        }),
      });
      const saved = await res.json();
      if (!res.ok) throw new Error(saved.error || 'Unable to save project.');
      setSavedNotice('Saved to your Interior Design Dashboard!');
    } catch (err) {
      setSavedNotice(err.message);
    } finally {
      setSavingDash(false);
    }
  };

  /* Classic Estimator Memo */
  const estimate = useMemo(() => {
    if (!activeStyle) return { total: 0, rate: 0, weeks: 10, breakdown: [] };
    const rate = activeStyle.rates[estTier] || 2500;
    const roomFactorSum = ROOM_OPTIONS.filter(r => selectedRooms.includes(r.id)).reduce((acc, r) => acc + r.factor, 0);
    const scopeMultiplier = Math.max(0.28, Math.min(1.08, roomFactorSum + 0.14));
    const total = Math.round(estArea * rate * scopeMultiplier);
    const weeks = Math.max(4, Math.round((activeStyle.weeks[estTier] || 10) * (0.65 + scopeMultiplier * 0.4)));
    const breakdown = ROOM_OPTIONS
      .filter(r => selectedRooms.includes(r.id))
      .map(r => ({
        ...r,
        share: Math.round((r.factor / Math.max(0.01, roomFactorSum)) * 100),
        amount: Math.round((r.factor / Math.max(0.01, roomFactorSum)) * total),
      }));
    return { total, rate, weeks, breakdown };
  }, [activeStyle, estTier, estArea, selectedRooms]);

  const toggleRoom = id => {
    setSelectedRooms(old => old.includes(id) ? (old.length > 1 ? old.filter(x => x !== id) : old) : [...old, id]);
  };

  const submitConsultation = async e => {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: '', text: '' });
    try {
      const response = await fetch('/api/interiors/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formState,
          city,
          styleId: activeStyle?.id,
          tier: estTier,
          area: estArea,
          budget: estimate.total,
          rooms: selectedRooms.map(id => ROOM_OPTIONS.find(r => r.id === id)?.label || id),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to submit request.');
      setStatus({ type: 'ok', text: 'Consultation booked! Your brief is now live inside the Interior Design Dashboard.' });
      setFormState({ name: '', email: '', phone: '', notes: '' });
    } catch (err) {
      setStatus({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const visualSrc = uploadedPhoto?.url || plan?.image || linkedFlat?.image || activeStyle?.image || '/images/residence.jpg';
  const activeRoom = plan?.rooms?.find(r => r.id === activeRoomId) || plan?.rooms?.[0];

  if (!activeStyle) {
    return (
      <div className="content" style={{ padding: '90px 0' }}>
        {stylesError ? (
          <div className="dash-notice is-error" style={{ maxWidth: 680 }}>
            <div>
              <strong>Interior Studio API not loaded</strong>
              <p style={{ margin: '4px 0 0', fontSize: 13 }}>
                {stylesError}. Your backend server on port 4000 is likely running an older version — restart <code>npm run dev</code> to load the new AI Interior Architect routes.
              </p>
            </div>
            {onRetryLoad && <button type="button" onClick={onRetryLoad}>Retry</button>}
          </div>
        ) : (
          <p>Loading AI Interior Architect…</p>
        )}
      </div>
    );
  }

  return (
    <div className="studio-page">
      {/* Studio Top Hero */}
      <section className="studio-hero ai-studio-hero">
        <div className="content studio-hero-head">
          <div>
            <div className="eyebrow light"><i/> HAVEN AI INTERIOR ARCHITECT</div>
            <h1>Design any flat<br/><em>with AI.</em></h1>
            <p>Select one of our Indian flats—or upload a photo of your own—describe your dream vibe, and instantly generate a styled transformation, interactive 2D floorplan, furniture BOQ, and execution roadmap.</p>
          </div>
          <div className="studio-hero-actions">
            <button className="studio-ghost-btn" onClick={() => goTo('/interior-dashboard')}>
              <LayoutDashboard size={17}/> Interior Dashboard
            </button>
            <button className="studio-ghost-btn" onClick={openChat}>
              <Sparkles size={17}/> Ask AI Concierge
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="content studio-mode-tabs" role="tablist" aria-label="Studio workspace">
          <button type="button" className={studioTab === 'ai' ? 'active' : ''} onClick={() => setStudioTab('ai')}>
            <Wand2 size={16}/> AI Flat Designer
          </button>
          <button type="button" className={studioTab === 'gallery' ? 'active' : ''} onClick={() => setStudioTab('gallery')}>
            <Palette size={16}/> Style & Mood Gallery
          </button>
          <button type="button" className={studioTab === 'estimator' ? 'active' : ''} onClick={() => setStudioTab('estimator')}>
            <Ruler size={16}/> Cost Estimator & Booking
          </button>
        </div>
      </section>

      {/* =========================================
          TAB 1: ADVANCED AI FLAT DESIGNER
         ========================================= */}
      {studioTab === 'ai' && (
        <section className="content ai-workspace">
          <form className="ai-builder-card" onSubmit={runAiArchitect}>
            {/* Step 1: Flat Selection / Upload */}
            <div className="ai-step">
              <div className="ai-step-head">
                <span className="step-num">01</span>
                <div>
                  <h3>Choose a flat or upload your room photo</h3>
                  <p>Pick a Haven Estates listing to auto-load its exact BHK & area, or enter a custom flat.</p>
                </div>
              </div>

              <div className="flat-picker-strip">
                {properties.slice(0, 5).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    className={'flat-chip ' + (selectedFlatId === p.id ? 'active' : '')}
                    onClick={() => { setSelectedFlatId(p.id); setUploadedPhoto(null); }}
                  >
                    <img src={p.image} alt={p.name}/>
                    <div>
                      <strong>{p.name}</strong>
                      <span>{p.beds} BHK · {p.area.toLocaleString('en-IN')} sqft</span>
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  className={'flat-chip custom ' + (selectedFlatId === 'custom' ? 'active' : '')}
                  onClick={() => setSelectedFlatId('custom')}
                >
                  <span className="flat-chip-icon"><Home size={20}/></span>
                  <div>
                    <strong>Custom Flat</strong>
                    <span>Set BHK & area</span>
                  </div>
                </button>
              </div>

              <div className="ai-config-row">
                {selectedFlatId === 'custom' && (
                  <>
                    <label>
                      <span>Flat size</span>
                      <select value={customBhk} onChange={e => setCustomBhk(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} BHK</option>)}
                      </select>
                    </label>
                    <label>
                      <span>Carpet area (sqft)</span>
                      <input type="number" min="550" max="8000" value={customArea} onChange={e => setCustomArea(Number(e.target.value))}/>
                    </label>
                  </>
                )}
                <label>
                  <span>Finish tier</span>
                  <select value={tierPref} onChange={e => setTierPref(e.target.value)}>
                    <option value="auto">Auto (AI chooses best fit)</option>
                    <option value="essential">Essential (₹1,700–₹2,100/sqft)</option>
                    <option value="signature">Signature (₹2,450–₹3,050/sqft)</option>
                    <option value="bespoke">Bespoke (₹3,600–₹4,400/sqft)</option>
                  </select>
                </label>
                <label>
                  <span>Max budget (₹ Lakhs, opt.)</span>
                  <input type="number" min="5" placeholder="e.g. 25" value={budgetCapLakhs} onChange={e => setBudgetCapLakhs(e.target.value)}/>
                </label>
                <label className="upload-flat-btn">
                  <Upload size={16}/>
                  <span>{uploadedPhoto ? uploadedPhoto.name : 'Upload your flat photo'}</span>
                  <input type="file" accept="image/*" onChange={handleUpload} hidden/>
                </label>
              </div>
            </div>

            {/* Step 2: Describe Idea */}
            <div className="ai-step">
              <div className="ai-step-head">
                <span className="step-num">02</span>
                <div>
                  <h3>Describe your interior vision</h3>
                  <p>Mention materials, colors, pooja room, study nook, wooden ceiling, plants, or lighting mood.</p>
                </div>
              </div>

              <textarea
                className="ai-prompt-box"
                rows={3}
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="e.g. Make my 3 BHK flat warm minimalist with a wooden slatted ceiling, pooja niche, smart concealed storage, and warm cove lighting…"
                required
              />

              <div className="ai-idea-chips">
                {IDEA_CHIPS.map(chip => (
                  <button key={chip} type="button" onClick={() => setPrompt(chip)}>
                    <Sparkles size={12}/> {chip}
                  </button>
                ))}
              </div>

              {genError && <p className="error">{genError}</p>}

              <div className="ai-generate-bar">
                <div className="ai-target-pill">
                  <Home size={14}/>
                  <span>
                    {linkedFlat
                      ? `${linkedFlat.name} · ${linkedFlat.beds} BHK · ${linkedFlat.area.toLocaleString('en-IN')} sqft`
                      : `Custom ${customBhk} BHK · ${customArea.toLocaleString('en-IN')} sqft`}
                    {uploadedPhoto ? ' · Custom photo attached' : ''}
                  </span>
                </div>
                <MagneticButton className="gold ai-gen-btn" type="submit" disabled={generating}>
                  <Wand2 size={18}/> {generating ? 'Designing your flat…' : 'Generate AI Interior Design'} <ArrowRight size={17}/>
                </MagneticButton>
              </div>
            </div>

            {/* Live AI Generation Progress */}
            {generating && (
              <div className="ai-generating-overlay" aria-live="polite">
                <div className="ai-scan-line"/>
                <Sparkles size={28} className="sparkle-live"/>
                <h3>AI Architect is crafting your flat…</h3>
                <p>{GEN_STEPS[genStep]}</p>
                <div className="ai-gen-track">
                  <i style={{ width: `${((genStep + 1) / GEN_STEPS.length) * 100}%` }}/>
                </div>
              </div>
            )}
          </form>

          {/* Generated Blueprint Output */}
          {plan && (
            <div ref={resultRef} className="ai-result-card">
              <div className="ai-result-header">
                <div>
                  <span className="ai-mode-badge">
                    <Sparkles size={12}/> {plan.mode === 'openai' ? 'AI Generated Blueprint' : 'Haven AI Architect Blueprint'}
                  </span>
                  <h2>{plan.conceptName}</h2>
                  <p>{plan.visionSummary}</p>
                  {plan.requestedFeatures?.length > 0 && (
                    <div className="ai-feature-tags">
                      {plan.requestedFeatures.map(f => <span key={f}><Check size={12}/> {f}</span>)}
                    </div>
                  )}
                </div>
                <div className="ai-result-kpis">
                  <div className="ai-kpi-box">
                    <small>Estimated Turnkey Cost</small>
                    <strong>{money(plan.totalBudget)}</strong>
                    <span>₹{plan.ratePerSqft.toLocaleString('en-IN')} / sqft · {plan.tier}</span>
                  </div>
                  <div className="ai-kpi-box">
                    <small>Handover Timeline</small>
                    <strong>{plan.timelineWeeks} weeks</strong>
                    <span>{plan.rooms.length} designed spaces</span>
                  </div>
                  {plan.budgetFit && (
                    <div className={'budget-fit-badge ' + plan.budgetFit.status}>
                      {plan.budgetFit.status === 'within' ? <CheckCircle2 size={14}/> : <Clock size={14}/>}
                      {plan.budgetFit.label}
                    </div>
                  )}
                </div>
              </div>

              {/* Blueprint Sub-navigation */}
              <div className="ai-blueprint-nav">
                <div className="bp-tabs">
                  <button className={planTab === 'floorplan' ? 'active' : ''} onClick={() => setPlanTab('floorplan')}>
                    <Box size={15}/> 3D Flat & Floorplan
                  </button>
                  <button className={planTab === 'visual' ? 'active' : ''} onClick={() => setPlanTab('visual')}>
                    <Sparkles size={15}/> Before / After & Vision
                  </button>
                  <button className={planTab === 'rooms' ? 'active' : ''} onClick={() => setPlanTab('rooms')}>
                    <Sofa size={15}/> Room-by-Room & Furniture
                  </button>
                  <button className={planTab === 'roadmap' ? 'active' : ''} onClick={() => setPlanTab('roadmap')}>
                    <FileText size={15}/> BOQ & Roadmap
                  </button>
                </div>

                <div className="bp-actions">
                  <button
                    type="button"
                    className="outline"
                    onClick={() => exportInteriorProposal(plan, { wallId, floorId, mood, sunHour, northOffset })}
                  >
                    <Download size={14}/> Download PDF
                  </button>
                  <button type="button" className="outline" onClick={runAiArchitect}>
                    <RefreshCw size={14}/> Regenerate
                  </button>
                  <MagneticButton className="gold" onClick={savePlanToDashboard} disabled={savingDash}>
                    <BookmarkPlus size={16}/> {savingDash ? 'Saving…' : 'Save to Design Dashboard'}
                  </MagneticButton>
                </div>
              </div>

              {savedNotice && (
                <div className="dash-notice" style={{ margin: '0 24px 16px' }}>
                  <span>{savedNotice}</span>
                  <button type="button" onClick={() => goTo('/interior-dashboard')}>Open Interior Dashboard →</button>
                </div>
              )}

              {/* Sub-tab 1: Visual Before/After & Mood + Palette */}
              {planTab === 'visual' && (
                <div className="bp-body bp-visual-grid">
                  <div>
                    <BeforeAfterSlider
                      src={visualSrc}
                      afterSrc={plan.transformedImageUrl || ''}
                      afterFilter={plan.afterFilter}
                      mood={mood}
                      conceptName={plan.styleName}
                    />
                    <div className="ba-mood-bar">
                      <span>Lighting Simulation:</span>
                      <div className="ba-mood-btns">
                        {MOODS.map(m => {
                          const Icon = m.icon;
                          return (
                            <button key={m.id} type="button" className={mood === m.id ? 'active' : ''} onClick={() => setMood(m.id)}>
                              <Icon size={13}/> {m.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="bp-side-panel">
                    <h3>Material & Color Palette</h3>
                    <div className="bp-palette">
                      {plan.palette.map(sw => (
                        <div key={sw.hex + sw.name} className="bp-swatch">
                          <i style={{ background: sw.hex }}/>
                          <div>
                            <strong>{sw.name}</strong>
                            <small>{sw.hex.toUpperCase()}</small>
                          </div>
                        </div>
                      ))}
                    </div>

                    <h3>Architectural Scores</h3>
                    <div className="score-row">
                      <ScoreRing label="Daylight" value={plan.scores.daylight}/>
                      <ScoreRing label="Sustainability" value={plan.scores.sustainability}/>
                      <ScoreRing label="Efficiency" value={plan.scores.spaceEfficiency}/>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-tab 2: Interactive 3D Dollhouse & 2D Floorplan */}
              {planTab === 'floorplan' && (
                <div className="bp-body">
                  <div className="fp-mode-bar">
                    <div className="fp-mode-toggle" role="group" aria-label="Floorplan view mode">
                      <button
                        type="button"
                        className={viewMode === '3d' ? 'active' : ''}
                        onClick={() => setViewMode('3d')}
                      >
                        <Box size={14}/> Interactive 3D Dollhouse
                      </button>
                      <button
                        type="button"
                        className={viewMode === '2d' ? 'active' : ''}
                        onClick={() => setViewMode('2d')}
                      >
                        <Compass size={14}/> 2D Schematic Blueprint
                      </button>
                    </div>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => exportInteriorProposal(plan, { wallId, floorId, mood, sunHour, northOffset })}
                    >
                      <Download size={14}/> Export Proposal PDF
                    </button>
                  </div>

                  <div className="bp-floorplan-grid">
                    {viewMode === '3d' ? (
                      <Floorplan3D
                        zones={plan.floorplan}
                        activeRoomId={activeRoom?.id}
                        onSelectRoom={setActiveRoomId}
                        totalArea={plan.area}
                        mood={mood}
                        setMood={setMood}
                        wallId={wallId}
                        setWallId={setWallId}
                        floorId={floorId}
                        setFloorId={setFloorId}
                        sunHour={sunHour}
                        setSunHour={setSunHour}
                        northOffset={northOffset}
                        setNorthOffset={setNorthOffset}
                      />
                    ) : (
                      <FloorplanBlueprint
                        zones={plan.floorplan}
                        activeRoomId={activeRoom?.id}
                        onSelectRoom={setActiveRoomId}
                        totalArea={plan.area}
                      />
                    )}

                    {activeRoom && (
                      <aside className="room-inspector">
                        <span className="summary-tag"><Lightbulb size={13}/> {activeRoom.kelvin}</span>
                        <h3>{activeRoom.name}</h3>
                        <div className="room-ins-meta">
                          <span><strong>{activeRoom.areaSqft} sqft</strong> Area</span>
                          <span><strong>{activeRoom.dimensions}</strong> Approx</span>
                          <span><strong>{money(activeRoom.budget)}</strong> Estimate</span>
                        </div>
                        <dl className="room-specs">
                          <div><dt>Wall finish</dt><dd>{activeRoom.wall}</dd></div>
                          <div><dt>Flooring</dt><dd>{activeRoom.floor}</dd></div>
                          <div><dt>Lighting plan</dt><dd>{activeRoom.lighting}</dd></div>
                        </dl>
                        <div className="room-tip">
                          <Sparkles size={14}/>
                          <p>{activeRoom.tip}</p>
                        </div>
                        <h4>Key Furniture & Scope</h4>
                        <ul className="furn-list">
                          {activeRoom.furniture.map((f, i) => (
                            <li key={i}><span>{f.item}</span><strong>{money(f.price)}</strong></li>
                          ))}
                        </ul>
                      </aside>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-tab 3: All Rooms */}
              {planTab === 'rooms' && (
                <div className="bp-body rooms-detail-grid">
                  {plan.rooms.map(room => (
                    <article key={room.id} className="room-detail-card">
                      <div className="room-detail-head">
                        <div>
                          <h3>{room.name}</h3>
                          <small>{room.areaSqft} sqft · {room.dimensions}</small>
                        </div>
                        <strong>{money(room.budget)}</strong>
                      </div>
                      <div className="room-chip-row">
                        <span>{room.kelvin}</span>
                        <span>{room.share}% of budget</span>
                      </div>
                      <p><b>Walls:</b> {room.wall}</p>
                      <p><b>Floor:</b> {room.floor}</p>
                      <ul className="furn-list">
                        {room.furniture.map((f, i) => (
                          <li key={i}><span>{f.item}</span><strong>{money(f.price)}</strong></li>
                        ))}
                      </ul>
                      <div className="room-tip compact"><Lightbulb size={13}/><p>{room.tip}</p></div>
                    </article>
                  ))}
                </div>
              )}

              {/* Sub-tab 4: BOQ & Roadmap */}
              {planTab === 'roadmap' && (
                <div className="bp-body bp-roadmap-grid">
                  <div>
                    <h3>Execution Roadmap ({plan.timelineWeeks} Weeks)</h3>
                    <div className="roadmap-timeline">
                      {plan.phasePlan.map((step, i) => (
                        <div key={step.phase} className="roadmap-item">
                          <span className="rm-dot">{i + 1}</span>
                          <div>
                            <div className="rm-head">
                              <strong>{step.phase}</strong>
                              <span>{step.weeks}</span>
                            </div>
                            <p>{step.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3>Budget Allocation by Space</h3>
                    <div className="breakdown-list" style={{ marginTop: 14 }}>
                      {plan.rooms.map(r => (
                        <div key={r.id} className="breakdown-row">
                          <div className="breakdown-labels">
                            <span>{r.name} ({r.areaSqft} sqft)</span>
                            <strong>{money(r.budget)}</strong>
                          </div>
                          <div className="breakdown-track">
                            <i style={{ width: `${Math.max(6, r.share)}%` }}/>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* =========================================
          TAB 2: STYLE & MOOD GALLERY
         ========================================= */}
      {studioTab === 'gallery' && (
        <section className="content studio-section">
          <div className="gallery-mood-stage">
            <div className={'mood-stage mood-' + mood}>
              <img src={activeStyle.image} alt={activeStyle.name} key={activeStyle.image}/>
              <div className="mood-lighting-wash" aria-hidden="true"/>
              <div className="mood-badge">
                <span>{activeStyle.name}</span>
                <small>{activeStyle.room}</small>
              </div>
              <div className="mood-controls" role="group" aria-label="Lighting mood">
                {MOODS.map(m => {
                  const Icon = m.icon;
                  return (
                    <button key={m.id} type="button" className={mood === m.id ? 'active' : ''} onClick={() => setMood(m.id)}>
                      <Icon size={14}/> {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="style-grid" style={{ marginTop: 28 }}>
            {styles.map(s => {
              const selected = s.id === activeStyleId;
              return (
                <article key={s.id} className={'style-card ' + (selected ? 'selected' : '')} onClick={() => setActiveStyleId(s.id)}>
                  <div className="style-card-img">
                    <img src={s.image} alt={s.name}/>
                    {selected && <span className="style-picked"><Check size={13}/> Selected</span>}
                  </div>
                  <div className="style-card-body">
                    <div className="style-card-top">
                      <h3>{s.name}</h3>
                      <span>₹{s.rates.essential.toLocaleString('en-IN')}+ / sqft</span>
                    </div>
                    <p>{s.tagline}</p>
                    <div className="palette-row">
                      {s.palette.map(sw => (
                        <div key={sw.hex} className="swatch-chip" title={sw.name}>
                          <i style={{ background: sw.hex }}/>
                          <span>{sw.name}</span>
                        </div>
                      ))}
                    </div>
                    <ul className="style-highlights">
                      {s.highlights.slice(0, 3).map(h => <li key={h}><Check size={13}/> {h}</li>)}
                    </ul>
                    <button
                      type="button"
                      className="outline"
                      style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                      onClick={e => {
                        e.stopPropagation();
                        setPrompt(`Design my 3 BHK flat in ${s.name} style with ${s.highlights[0].toLowerCase()}`);
                        setStudioTab('ai');
                      }}
                    >
                      <Wand2 size={14}/> Use with AI Designer
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* =========================================
          TAB 3: CLASSIC ESTIMATOR & BOOKING
         ========================================= */}
      {studioTab === 'estimator' && (
        <section className="estimator-band" id="estimator">
          <div className="content estimator-grid">
            <div className="estimator-controls">
              <div className="eyebrow"><i/> LIVE ESTIMATOR</div>
              <h2>Plan your interior budget</h2>
              <p>Adjust floor area, finish tier, and rooms to see a transparent turnkey cost estimate in Indian rupees.</p>

              <div className="est-group">
                <div className="est-label-row">
                  <span>Carpet area</span>
                  <strong className="tabular-nums">{estArea.toLocaleString('en-IN')} sqft</strong>
                </div>
                <input type="range" min="600" max="5000" step="50" value={estArea} onChange={e => setEstArea(Number(e.target.value))} className="est-slider"/>
                <div className="est-range-marks"><span>600 sqft</span><span>2,500 sqft</span><span>5,000 sqft</span></div>
              </div>

              <div className="est-group">
                <span className="est-label">Finish tier</span>
                <div className="tier-grid">
                  {Object.entries(TIER_INFO).map(([key, info]) => (
                    <button key={key} type="button" className={'tier-card ' + (estTier === key ? 'active' : '')} onClick={() => setEstTier(key)}>
                      <strong>{info.label}</strong>
                      <span>₹{activeStyle.rates[key].toLocaleString('en-IN')}/sqft</span>
                      <small>{info.desc}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="est-group">
                <span className="est-label">Rooms to design</span>
                <div className="room-chips">
                  {ROOM_OPTIONS.map(r => (
                    <button key={r.id} type="button" className={selectedRooms.includes(r.id) ? 'active' : ''} onClick={() => toggleRoom(r.id)}>
                      {selectedRooms.includes(r.id) && <Check size={13}/>} {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="estimator-summary">
              <div className="summary-top">
                <div>
                  <span className="summary-tag"><Palette size={13}/> {activeStyle.name} · {TIER_INFO[estTier].label}</span>
                  <div className="summary-price">
                    <AnimatedStat value={estimate.total / 100000} prefix="₹" suffix=" L" decimals={2} duration={650}/>
                  </div>
                  <small>Estimated turnkey cost ({money(estimate.total)})</small>
                </div>
                <div className="summary-meta">
                  <div><Clock size={15}/> <strong>{estimate.weeks} wks</strong><span>Timeline</span></div>
                  <div><Layers size={15}/> <strong>{selectedRooms.length}</strong><span>Spaces</span></div>
                </div>
              </div>

              <div className="breakdown-list">
                {estimate.breakdown.map(item => (
                  <div key={item.id} className="breakdown-row">
                    <div className="breakdown-labels">
                      <span>{item.label}</span>
                      <strong>{money(item.amount)}</strong>
                    </div>
                    <div className="breakdown-track"><i style={{ width: `${item.share}%` }}/></div>
                  </div>
                ))}
              </div>

              <form className="consult-form" onSubmit={submitConsultation}>
                <h3>Book a free design walkthrough</h3>
                <div className="consult-row">
                  <input required placeholder="Full name" value={formState.name} onChange={e => setFormState({ ...formState, name: e.target.value })}/>
                  <input required type="email" placeholder="Email address" value={formState.email} onChange={e => setFormState({ ...formState, email: e.target.value })}/>
                </div>
                <div className="consult-row">
                  <input placeholder="Phone (optional)" value={formState.phone} onChange={e => setFormState({ ...formState, phone: e.target.value })}/>
                  <select value={city} onChange={e => setCity(e.target.value)}>
                    {['Mumbai', 'Bengaluru', 'Gurugram', 'Pune', 'Hyderabad', 'Goa', 'Chennai', 'Noida'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <textarea rows={2} placeholder="Share your vision, handover date, or apartment name…" value={formState.notes} onChange={e => setFormState({ ...formState, notes: e.target.value })}/>
                {status.text && <p className={status.type === 'ok' ? 'consult-ok' : 'error'}>{status.text}</p>}
                <MagneticButton className="gold consult-submit" type="submit" disabled={submitting}>
                  <Send size={16}/> {submitting ? 'Submitting brief…' : 'Request Consultation'} <ArrowRight size={16}/>
                </MagneticButton>
              </form>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
