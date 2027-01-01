import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw, RotateCw, ZoomIn, ZoomOut, Play, Pause, Eye,
  Compass, Maximize2, Layers, Sparkles, Sun, ShieldCheck, Volume2, VolumeX, Sofa
} from 'lucide-react';
import { evaluateVastu, getSunState } from '../utils/sunVastu.js';
import { ambientSound, SOUND_VIBES } from '../utils/ambientSound.js';

export const WALL_OPTIONS = [
  { id: 'ivory', name: 'Chalk Ivory', hex: '#f3efe6', shade: '#e0d8c8' },
  { id: 'greige', name: 'Warm Greige', hex: '#ded7cb', shade: '#c7beae' },
  { id: 'sage', name: 'Sage Mist', hex: '#cdd7cb', shade: '#b1bea9' },
  { id: 'slate', name: 'Coastal Slate', hex: '#c8d6df', shade: '#a9bcc9' },
  { id: 'charcoal', name: 'Smoked Charcoal', hex: '#495054', shade: '#31373a' },
];

export const FLOOR_OPTIONS = [
  { id: 'oak', name: 'Oak Herringbone', bg: 'repeating-linear-gradient(45deg, #c9a77e 0 10px, #be996f 10px 20px), #c7a277' },
  { id: 'marble', name: 'Italian Marble', bg: 'linear-gradient(125deg, #f3f1ed 0%, #e5e1d8 36%, #f8f7f4 58%, #dcd7ce 100%)' },
  { id: 'walnut', name: 'Smoked Walnut', bg: 'repeating-linear-gradient(90deg, #6d5039 0 12px, #624631 12px 24px), #674b35' },
  { id: 'limestone', name: 'Limestone Matte', bg: 'repeating-linear-gradient(0deg, #e7e1d5 0 18px, #ddd6c7 18px 19px), repeating-linear-gradient(90deg, transparent 0 18px, #d8d1c2 18px 19px), #e5dfd3' },
  { id: 'terrazzo', name: 'Terrazzo Stone', bg: 'radial-gradient(circle at 22% 30%, #b39268 0 2px, transparent 3px), radial-gradient(circle at 70% 65%, #5d6f67 0 2px, transparent 3px), radial-gradient(circle at 46% 80%, #c98b6f 0 1.8px, transparent 2.8px), #edeae2' },
];

const SCALE_X = 6.2;
const SCALE_Y = 6.2;
const BOARD_W = 100 * SCALE_X;
const BOARD_H = 66 * SCALE_Y;
const WALL_H = 44;

export const ROOM_LAYOUTS = {
  living: [
    { id: 'l-sofa', label: 'L-Sofa Lounge', walkingPct: 72, deltaCost: 0 },
    { id: 'dual', label: 'Dual Sofa Formal', walkingPct: 65, deltaCost: 95000 },
    { id: 'minimal', label: 'Open Studio Flow', walkingPct: 82, deltaCost: -65000 },
  ],
  kitchen: [
    { id: 'island', label: 'Island Chef', walkingPct: 68, deltaCost: 0 },
    { id: 'parallel', label: 'Parallel Galley', walkingPct: 77, deltaCost: -85000 },
  ],
  master: [
    { id: 'king', label: 'King Suite', walkingPct: 64, deltaCost: 0 },
    { id: 'study', label: 'Queen + WFH Desk', walkingPct: 71, deltaCost: 55000 },
  ],
  bedroom: [
    { id: 'king', label: 'Guest Suite', walkingPct: 68, deltaCost: 0 },
    { id: 'study', label: 'WFH Study + Daybed', walkingPct: 76, deltaCost: -40000 },
  ],
  balcony: [
    { id: 'lounge', label: 'Planter Lounge', walkingPct: 73, deltaCost: 0 },
    { id: 'zen', label: 'Compact Zen Deck', walkingPct: 84, deltaCost: -28000 },
  ],
};

function getLayoutOptions(roomId) {
  if (ROOM_LAYOUTS[roomId]) return ROOM_LAYOUTS[roomId];
  if (String(roomId).startsWith('bedroom')) return ROOM_LAYOUTS.bedroom;
  return null;
}

/** Miniature 3D furniture pieces tailored per room type & live swappable layout */
function RoomFurniture({ roomId, w, h, layoutId }) {
  if (Math.min(w, h) < 58) return null;

  if (roomId === 'living') {
    if (layoutId === 'dual') {
      return (
        <div className="f3-group">
          <div className="f3-rug" style={{ left: '14%', top: '26%', width: '56%', height: '50%' }}/>
          <div className="f3-box f3-sofa" style={{ left: '16%', top: '28%', width: '40%', height: '13%', '--h': '14px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-sofa" style={{ left: '16%', top: '61%', width: '40%', height: '13%', '--h': '14px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-wood" style={{ left: '24%', top: '45%', width: '24%', height: '12%', '--h': '10px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-dining" style={{ left: '68%', top: '26%', width: '21%', height: '28%', '--h': '13px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
        </div>
      );
    }
    if (layoutId === 'minimal') {
      return (
        <div className="f3-group">
          <div className="f3-rug" style={{ left: '18%', top: '34%', width: '48%', height: '38%' }}/>
          <div className="f3-box f3-sofa" style={{ left: '20%', top: '44%', width: '32%', height: '13%', '--h': '13px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-plant" style={{ left: '72%', top: '62%', width: '12%', height: '15%', '--h': '20px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-dining" style={{ left: '66%', top: '22%', width: '20%', height: '20%', '--h': '12px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
        </div>
      );
    }
    return (
      <div className="f3-group">
        <div className="f3-rug" style={{ left: '16%', top: '34%', width: '52%', height: '42%' }}/>
        <div className="f3-box f3-sofa" style={{ left: '18%', top: '42%', width: '36%', height: '14%', '--h': '14px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-sofa-back" style={{ left: '18%', top: '40%', width: '36%', height: '5%', '--h': '22px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-wood" style={{ left: '26%', top: '60%', width: '20%', height: '11%', '--h': '9px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-dining" style={{ left: '66%', top: '26%', width: '22%', height: '28%', '--h': '13px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-dark" style={{ left: '20%', top: '84%', width: '32%', height: '7%', '--h': '10px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
      </div>
    );
  }
  if (roomId === 'kitchen') {
    if (layoutId === 'parallel') {
      return (
        <div className="f3-group">
          <div className="f3-box f3-counter" style={{ left: '8%', top: '12%', width: '84%', height: '18%', '--h': '18px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-counter" style={{ left: '8%', top: '70%', width: '84%', height: '18%', '--h': '18px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
        </div>
      );
    }
    return (
      <div className="f3-group">
        <div className="f3-box f3-counter" style={{ left: '8%', top: '10%', width: '84%', height: '18%', '--h': '18px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-counter" style={{ left: '8%', top: '28%', width: '16%', height: '52%', '--h': '18px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-island" style={{ left: '40%', top: '48%', width: '38%', height: '22%', '--h': '19px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
      </div>
    );
  }
  if (roomId === 'master' || roomId.startsWith('bedroom')) {
    if (layoutId === 'study') {
      return (
        <div className="f3-group">
          <div className="f3-rug" style={{ left: '10%', top: '22%', width: '48%', height: '50%' }}/>
          <div className="f3-box f3-bed" style={{ left: '12%', top: '24%', width: '38%', height: '44%', '--h': '13px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-pillow" style={{ left: '15%', top: '26%', width: '32%', height: '10%', '--h': '17px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          {/* WFH Study Desk */}
          <div className="f3-box f3-wood" style={{ left: '62%', top: '18%', width: '28%', height: '16%', '--h': '15px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-dark" style={{ left: '70%', top: '38%', width: '12%', height: '12%', '--h': '11px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-box f3-wardrobe" style={{ left: '64%', top: '74%', width: '28%', height: '16%', '--h': '30px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
        </div>
      );
    }
    return (
      <div className="f3-group">
        <div className="f3-rug" style={{ left: '18%', top: '22%', width: '56%', height: '54%' }}/>
        <div className="f3-box f3-bed" style={{ left: '24%', top: '24%', width: '44%', height: '48%', '--h': '13px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-pillow" style={{ left: '27%', top: '26%', width: '38%', height: '11%', '--h': '17px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-wardrobe" style={{ left: '78%', top: '12%', width: '14%', height: '72%', '--h': '32px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
      </div>
    );
  }
  if (roomId === 'balcony') {
    if (layoutId === 'zen') {
      return (
        <div className="f3-group">
          <div className="f3-box f3-plant" style={{ left: '14%', top: '18%', width: '16%', height: '16%', '--h': '14px' }}>
            <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
          </div>
          <div className="f3-rug" style={{ left: '38%', top: '30%', width: '44%', height: '40%' }}/>
        </div>
      );
    }
    return (
      <div className="f3-group">
        <div className="f3-box f3-plant" style={{ left: '12%', top: '14%', width: '18%', height: '18%', '--h': '16px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-plant" style={{ left: '70%', top: '14%', width: '18%', height: '18%', '--h': '18px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-wood" style={{ left: '34%', top: '42%', width: '32%', height: '24%', '--h': '10px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
      </div>
    );
  }
  if (roomId === 'foyer') {
    return (
      <div className="f3-group">
        <div className="f3-box f3-wood" style={{ left: '16%', top: '26%', width: '28%', height: '42%', '--h': '15px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-box f3-dark" style={{ left: '62%', top: '26%', width: '24%', height: '40%', '--h': '12px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
      </div>
    );
  }
  if (roomId === 'bath') {
    return (
      <div className="f3-group">
        <div className="f3-box f3-counter" style={{ left: '14%', top: '14%', width: '70%', height: '20%', '--h': '15px' }}>
          <i className="top"/><i className="front"/><i className="back"/><i className="left"/><i className="right"/>
        </div>
        <div className="f3-shower-zone" style={{ left: '16%', top: '52%', width: '68%', height: '36%' }}/>
      </div>
    );
  }
  return null;
}

export function Floorplan3D({
  zones,
  activeRoomId,
  onSelectRoom,
  totalArea,
  mood,
  setMood,
  wallId,
  setWallId,
  floorId,
  setFloorId,
  sunHour = 9.5,
  setSunHour,
  northOffset = 0,
  setNorthOffset,
}) {
  const stageRef = useRef(null);
  const rigRef = useRef(null);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ rx: 56, rz: -28, zoom: 0.96, tx: 0, ty: 0 });
  const currentRef = useRef({ rx: 56, rz: -28, zoom: 0.96, tx: 0, ty: 0 });

  const [autoTour, setAutoTour] = useState(false);
  const [tourIdx, setTourIdx] = useState(0);
  const [zoomLabel, setZoomLabel] = useState(96);
  const [playSun, setPlaySun] = useState(false);
  const [showVastu, setShowVastu] = useState(true);
  const [roomLayouts, setRoomLayouts] = useState({});
  const [soundMode, setSoundMode] = useState('off');
  const [volume, setVolume] = useState(0.28);

  useEffect(() => () => { ambientSound.stop(); }, []);

  const wallOpt = WALL_OPTIONS.find(w => w.id === wallId) || WALL_OPTIONS[0];
  const floorOpt = FLOOR_OPTIONS.find(f => f.id === floorId) || FLOOR_OPTIONS[0];
  const sun = useMemo(() => getSunState(sunHour), [sunHour]);
  const vastu = useMemo(() => evaluateVastu(zones, northOffset), [zones, northOffset]);
  const activeLayoutOptions = getLayoutOptions(activeRoomId);
  const activeLayoutObj = activeLayoutOptions?.find(o => o.id === roomLayouts[activeRoomId]) || activeLayoutOptions?.[0];

  const handleSound = mode => {
    const next = ambientSound.play(mode);
    setSoundMode(next);
  };

  // Sync overall lighting mood with live sun cycle
  useEffect(() => {
    if (setMood && sun.mood !== mood) setMood(sun.mood);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sun.mood]);

  // Auto-play sun trajectory (6 AM -> 8 PM smooth loop)
  useEffect(() => {
    if (!playSun || !setSunHour) return;
    let raf = 0;
    let last = performance.now();
    const tick = now => {
      const dt = (now - last) / 1000;
      last = now;
      setSunHour(prev => {
        const next = prev + dt * 1.15;
        return next > 20 ? 6 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playSun, setSunHour]);

  // Auto-fit initial zoom to viewport width
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = Math.max(0.56, Math.min(0.96, stage.clientWidth / 760));
    targetRef.current.zoom = fit;
    currentRef.current.zoom = fit;
    setZoomLabel(Math.round(fit * 100));
  }, []);

  // Smooth inertia camera loop
  useEffect(() => {
    let raf = 0;
    let alive = true;
    const tick = () => {
      if (!alive) return;
      const t = targetRef.current;
      const c = currentRef.current;
      c.rx += (t.rx - c.rx) * 0.09;
      c.rz += (t.rz - c.rz) * 0.09;
      c.zoom += (t.zoom - c.zoom) * 0.1;
      c.tx += (t.tx - c.tx) * 0.09;
      c.ty += (t.ty - c.ty) * 0.09;
      if (rigRef.current) {
        rigRef.current.style.transform =
          `translate3d(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px, 0) scale(${c.zoom.toFixed(3)}) rotateX(${c.rx.toFixed(2)}deg) rotateZ(${c.rz.toFixed(2)}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; if (raf) cancelAnimationFrame(raf); };
  }, []);

  // Auto walkthrough tour glides room to room
  useEffect(() => {
    if (!autoTour || !zones.length) return;
    const focusZone = zones[tourIdx % zones.length];
    onSelectRoom(focusZone.id);
    const cx = (focusZone.x + focusZone.w / 2 - 50) * SCALE_X;
    const cy = (focusZone.y + focusZone.h / 2 - 33) * SCALE_Y;
    targetRef.current = {
      rx: 60,
      rz: -24 + (tourIdx % 4) * 18,
      zoom: 1.24,
      tx: -cx * 0.55,
      ty: -cy * 0.35,
    };
    setZoomLabel(124);
    const timer = window.setTimeout(() => setTourIdx(i => (i + 1) % zones.length), 3200);
    return () => clearTimeout(timer);
  }, [autoTour, tourIdx, zones, onSelectRoom]);

  const setPreset = useCallback(preset => {
    setAutoTour(false);
    if (preset === 'iso') {
      targetRef.current = { rx: 56, rz: -28, zoom: 0.96, tx: 0, ty: 0 };
      setZoomLabel(96);
    } else if (preset === 'top') {
      targetRef.current = { rx: 0, rz: 0, zoom: 0.92, tx: 0, ty: 0 };
      setZoomLabel(92);
    } else if (preset === 'angle') {
      targetRef.current = { rx: 66, rz: 24, zoom: 1.02, tx: 0, ty: -10 };
      setZoomLabel(102);
    }
  }, []);

  const focusRoom = useCallback(zone => {
    setAutoTour(false);
    onSelectRoom(zone.id);
    const cx = (zone.x + zone.w / 2 - 50) * SCALE_X;
    const cy = (zone.y + zone.h / 2 - 33) * SCALE_Y;
    targetRef.current = { ...targetRef.current, zoom: 1.2, tx: -cx * 0.45, ty: -cy * 0.25 };
    setZoomLabel(120);
  }, [onSelectRoom]);

  const adjustZoom = delta => {
    const next = Math.max(0.56, Math.min(1.55, targetRef.current.zoom + delta));
    targetRef.current.zoom = next;
    setZoomLabel(Math.round(next * 100));
  };

  const rotateCompass = () => {
    if (setNorthOffset) setNorthOffset(o => (o + 45) % 360);
  };

  const onPointerDown = e => {
    if (e.target.closest('button, input, .d3-room-hit')) return;
    draggingRef.current = true;
    setAutoTour(false);
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    stageRef.current?.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = e => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    targetRef.current.rz += dx * 0.45;
    targetRef.current.rx = Math.max(0, Math.min(76, targetRef.current.rx - dy * 0.35));
  };
  const onPointerUp = () => { draggingRef.current = false; };
  const onWheel = e => {
    e.preventDefault();
    adjustZoom(e.deltaY > 0 ? -0.08 : 0.08);
  };

  return (
    <div className="d3-wrapper">
      {/* Camera + Vastu Toggle Toolbar */}
      <div className="d3-toolbar">
        <div className="d3-presets">
          <button type="button" onClick={() => setPreset('iso')}><Layers size={13}/> Isometric</button>
          <button type="button" onClick={() => setPreset('top')}><Compass size={13}/> Top View</button>
          <button type="button" onClick={() => setPreset('angle')}><Eye size={13}/> Angle</button>
          <button
            type="button"
            className={'d3-tour-btn ' + (autoTour ? 'active' : '')}
            onClick={() => setAutoTour(v => !v)}
          >
            {autoTour ? <Pause size={13}/> : <Play size={13}/>}
            {autoTour ? 'Pause Tour' : 'Tour'}
          </button>
          <button
            type="button"
            className={'d3-vastu-toggle ' + (showVastu ? 'active' : '')}
            onClick={() => setShowVastu(v => !v)}
          >
            <ShieldCheck size={13}/> Vastu {vastu.overallScore}%
          </button>
        </div>

        <div className="d3-zoom-group">
          <button type="button" onClick={() => adjustZoom(-0.12)} aria-label="Zoom out"><ZoomOut size={14}/></button>
          <span className="tabular-nums">{zoomLabel}%</span>
          <button type="button" onClick={() => adjustZoom(0.12)} aria-label="Zoom in"><ZoomIn size={14}/></button>
          <button type="button" onClick={() => setPreset('iso')} aria-label="Reset camera"><RotateCcw size={14}/></button>
        </div>
      </div>

      {/* Live 3D Dollhouse Viewport with Real-Time Solar Arc & Vastu Compass */}
      <div
        ref={stageRef}
        className={'d3-stage d3-mood-' + sun.mood}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        style={{
          '--wall-color': wallOpt.hex,
          '--wall-shade': wallOpt.shade,
          '--floor-bg': floorOpt.bg,
          '--sun-shadow-x': `${sun.shadowX}px`,
          '--sun-shadow-y': `${sun.shadowY}px`,
          background: sun.bg,
        }}
      >
        {/* Dynamic solar arc & glowing sun orb */}
        <svg className="sun-arc-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 8 68 Q 50 -20 92 68" fill="none" stroke={sun.isEvening ? 'rgba(255,255,255,0.09)' : 'rgba(184,132,52,0.28)'} strokeWidth="0.35" strokeDasharray="1.5 1.5"/>
        </svg>
        {!sun.isEvening && (
          <div
            className="d3-sun-orb"
            style={{
              left: `${sun.orbX}%`,
              top: `${sun.orbY}%`,
              background: sun.sunColor,
              boxShadow: `0 0 28px 10px ${sun.sunColor}aa, 0 0 70px 24px ${sun.sunColor}44`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Dynamic solar beam wash angled from sun position */}
        <div
          className="d3-atmosphere"
          style={{
            background: sun.isEvening
              ? 'radial-gradient(circle at 50% 55%, rgba(255, 196, 108, 0.14), transparent 68%)'
              : `radial-gradient(circle at ${sun.orbX}% ${sun.orbY}%, ${sun.sunColor}44, transparent 58%)`,
          }}
          aria-hidden="true"
        />

        <div className="d3-hud-badge">
          <Sparkles size={12}/> Drag to orbit · Click room · Scroll zoom
        </div>

        {/* Interactive Rotating Vastu Compass Rose */}
        <button
          type="button"
          className="d3-compass-widget"
          onClick={e => { e.stopPropagation(); rotateCompass(); }}
          title="Click to rotate flat orientation 45° and recalculate Vastu"
          aria-label={`Rotate flat orientation, currently ${vastu.facing} facing`}
        >
          <span className="compass-ring" style={{ transform: `rotate(${-northOffset}deg)` }}>
            <i className="compass-n">N</i>
            <i className="compass-needle"/>
          </span>
          <span className="compass-meta">
            <strong>{vastu.facing}</strong>
            <small><RotateCw size={10}/> Rotate</small>
          </span>
        </button>

        <div className="d3-camera">
          <div ref={rigRef} className="d3-rig" style={{ width: BOARD_W, height: BOARD_H }}>
            <div
              className="d3-drop-shadow"
              style={{ transform: `translate3d(${sun.shadowX}px, ${sun.shadowY}px, -24px)` }}
              aria-hidden="true"
            />
            <div className="d3-slab-side slab-front" style={{ height: 14 }}/>
            <div className="d3-slab-side slab-back" style={{ height: 14 }}/>
            <div className="d3-slab-side slab-left" style={{ height: 14 }}/>
            <div className="d3-slab-side slab-right" style={{ height: 14 }}/>
            <div className="d3-slab-top"/>

            {zones.map(z => {
              const rx = z.x * SCALE_X;
              const ry = z.y * SCALE_Y;
              const rw = z.w * SCALE_X;
              const rh = z.h * SCALE_Y;
              const selected = z.id === activeRoomId;
              const isBalcony = z.id === 'balcony';
              const wh = isBalcony ? 18 : WALL_H;
              const vRoom = vastu.rooms.find(r => r.id === z.id);

              return (
                <div
                  key={z.id}
                  className={'d3-room d3-room-hit ' + (selected ? 'selected' : '') + (isBalcony ? ' is-balcony' : '')}
                  style={{ left: rx, top: ry, width: rw, height: rh, '--wh': `${wh}px` }}
                  onClick={e => { e.stopPropagation(); focusRoom(z); }}
                >
                  <div className="d3-floor">
                    {sun.isEvening && <div className="d3-lamp-glow" aria-hidden="true"/>}
                    {showVastu && vRoom && (
                      <div className={'d3-vastu-tint vt-' + vRoom.status} aria-hidden="true"/>
                    )}
                    {selected && <div className="d3-select-ring" aria-hidden="true"/>}
                  </div>

                  <div className="d3-wall wall-north"/>
                  <div className="d3-wall wall-south"/>
                  <div className="d3-wall wall-west"/>
                  <div className="d3-wall wall-east"/>

                  <RoomFurniture roomId={z.id} w={rw} h={rh} layoutId={roomLayouts[z.id]}/>

                  <div className="d3-label">
                    <strong>{z.label}</strong>
                    <span>
                      {z.sqft} sqft
                      {showVastu && vRoom ? ` · ${vRoom.quadrant}` : ''}
                    </span>
                    {showVastu && vRoom && (
                      <em className={'vastu-dot-pill vs-' + vRoom.status}>
                        {vRoom.status === 'ideal' ? 'Ideal Vastu' : vRoom.status === 'good' ? 'Good' : 'Tip'}
                      </em>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="d3-area-chip tabular-nums">
          <Maximize2 size={12}/> {totalArea.toLocaleString('en-IN')} sqft
        </div>
      </div>

      {/* Interactive 3D Furniture Swap & Ambient Soundscape Controls */}
      <div className="d3-feature-strip">
        {activeLayoutOptions && (
          <div className="swap-card">
            <div className="swap-head">
              <span><Sofa size={14}/> Furniture Swap · <strong>{zones.find(z => z.id === activeRoomId)?.label}</strong></span>
              <span className="swap-meta">
                Walking space: <b>{activeLayoutObj.walkingPct}%</b>
                {activeLayoutObj.deltaCost !== 0 && (
                  <em className={activeLayoutObj.deltaCost > 0 ? 'pos' : 'neg'}>
                    {activeLayoutObj.deltaCost > 0 ? '+' : ''}₹{(activeLayoutObj.deltaCost / 1000).toFixed(0)}K
                  </em>
                )}
              </span>
            </div>
            <div className="swap-btns">
              {activeLayoutOptions.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className={activeLayoutObj.id === opt.id ? 'active' : ''}
                  onClick={() => setRoomLayouts(old => ({ ...old, [activeRoomId]: opt.id }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sound-card">
          <div className="swap-head">
            <span>{soundMode === 'off' ? <VolumeX size={14}/> : <Volume2 size={14}/>} Ambient Room Sound & Vibe</span>
            {soundMode !== 'off' && (
              <input
                type="range"
                min="0.05"
                max="0.7"
                step="0.05"
                value={volume}
                onChange={e => { const v = Number(e.target.value); setVolume(v); ambientSound.setVolume(v); }}
                className="sound-vol"
                aria-label="Ambient sound volume"
              />
            )}
          </div>
          <div className="swap-btns">
            {SOUND_VIBES.map(v => (
              <button
                key={v.id}
                type="button"
                className={soundMode === v.id ? 'active' : ''}
                onClick={() => handleSound(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Sun Path Slider (6:00 AM -> 8:00 PM) */}
      <div className="sun-path-bar">
        <button
          type="button"
          className={'sun-play-btn ' + (playSun ? 'active' : '')}
          onClick={() => setPlaySun(p => !p)}
          aria-label={playSun ? 'Pause sun cycle' : 'Play sun cycle'}
        >
          {playSun ? <Pause size={14}/> : <Play size={14}/>}
        </button>
        <div className="sun-slider-wrap">
          <div className="sun-slider-meta">
            <span><Sun size={13}/> Live Sun Path · <strong>{sun.timeLabel}</strong></span>
            <em>{sun.phase}</em>
          </div>
          <input
            type="range"
            min="6"
            max="20"
            step="0.1"
            value={sunHour}
            onChange={e => { setPlaySun(false); setSunHour?.(Number(e.target.value)); }}
            className="sun-slider"
            aria-label="Time of day sun position"
          />
          <div className="sun-ticks">
            <span>6 AM (E)</span>
            <span>9 AM</span>
            <span>12 PM (S)</span>
            <span>3 PM</span>
            <span>6 PM (W)</span>
            <span>8 PM</span>
          </div>
        </div>
      </div>

      {/* Wall & Floor Material Customizer */}
      <div className="d3-customizer">
        <div className="d3-cust-group">
          <span>Wall Finish</span>
          <div className="d3-swatches">
            {WALL_OPTIONS.map(w => (
              <button key={w.id} type="button" className={wallId === w.id ? 'active' : ''} onClick={() => setWallId(w.id)} title={w.name}>
                <i style={{ background: w.hex }}/><span>{w.name.split(' ')[1] || w.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="d3-cust-group">
          <span>Flooring</span>
          <div className="d3-swatches">
            {FLOOR_OPTIONS.map(f => (
              <button key={f.id} type="button" className={floorId === f.id ? 'active' : ''} onClick={() => setFloorId(f.id)} title={f.name}>
                <i style={{ background: f.bg }}/><span>{f.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Vastu Scorecard Panel */}
      {showVastu && (
        <div className="vastu-card">
          <div className="vastu-card-head">
            <div className="vastu-score-pill">
              <strong>{vastu.overallScore}%</strong>
              <div>
                <span>{vastu.grade}</span>
                <small>{vastu.facing}-facing orientation · {vastu.idealCount} ideal · {vastu.remedyCount} remedies</small>
              </div>
            </div>
            <div className="vastu-orient-btns">
              {[{ l: 'N', d: 0 }, { l: 'E', d: 270 }, { l: 'S', d: 180 }, { l: 'W', d: 90 }].map(o => (
                <button
                  key={o.l}
                  type="button"
                  className={northOffset === o.d ? 'active' : ''}
                  onClick={() => setNorthOffset?.(o.d)}
                >
                  {o.l}
                </button>
              ))}
            </div>
          </div>
          <div className="vastu-room-list">
            {vastu.rooms.map(r => (
              <button
                key={r.id}
                type="button"
                className={'vastu-room-row ' + (r.id === activeRoomId ? 'active' : '')}
                onClick={() => {
                  const z = zones.find(x => x.id === r.id);
                  if (z) focusRoom(z);
                }}
              >
                <div className="vr-left">
                  <span className={'vr-badge vs-' + r.status}>{r.quadrant}</span>
                  <div>
                    <strong>{r.name}</strong>
                    <small>{r.tip}</small>
                  </div>
                </div>
                <span className="vr-ideal">Best: {r.idealLabel}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
