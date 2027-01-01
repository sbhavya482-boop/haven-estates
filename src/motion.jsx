import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = e => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

/**
 * Tracks continuous window scroll depth and normalized progress (0..1) via rAF.
 */
export function useScrollState() {
  const [state, setState] = useState({ y: 0, progress: 0, scrolled: false });
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setState({
        y,
        progress: Math.min(1, Math.max(0, y / max)),
        scrolled: y > 28,
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return state;
}

/**
 * Triggers scroll-based architectural reveal animations once elements enter view.
 */
export function useRevealObserver(key) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.reveal, .reveal-stagger > *, .reveal-line'));
    if (!els.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('revealed'));
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    els.forEach(el => {
      if (!el.classList.contains('revealed')) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [key]);
}

/**
 * Living architectural hero scene with slow Ken Burns drift, damped cursor parallax,
 * scroll-linked depth, subtle sunlit dust motes, sky haze, and gentle pool water caustics.
 */
export function LivingHero({ children, className = '' }) {
  const heroRef = useRef(null);
  const bgRef = useRef(null);
  const copyWrapRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const hero = heroRef.current;
    const bg = bgRef.current;
    const copyWrap = copyWrapRef.current;
    if (!hero || !bg) return;

    let raf = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let scrollY = window.scrollY || 0;
    let smoothScroll = scrollY;
    const start = performance.now();
    let active = true;

    const onPointerMove = e => {
      const rect = hero.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
    };
    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };

    const tick = now => {
      if (!active) return;
      const t = (now - start) / 1000;
      // Smooth exponential damping for natural physical weight
      mouseX += (targetMouseX - mouseX) * 0.045;
      mouseY += (targetMouseY - mouseY) * 0.045;
      smoothScroll += (scrollY - smoothScroll) * 0.1;

      const heroHeight = hero.offsetHeight || 520;
      const clampedScroll = Math.min(smoothScroll, heroHeight * 1.4);
      const scrollRatio = Math.min(1, clampedScroll / heroHeight);

      // Slow organic breathing camera glide (like a stabilized drone/gimbal hovering subtly)
      const driftX = Math.sin(t * 0.21) * 10 + Math.cos(t * 0.11) * 4;
      const driftY = Math.cos(t * 0.17) * 5 + Math.sin(t * 0.09) * 3;
      const breathScale = 1.07 + Math.sin(t * 0.14) * 0.022;

      const tx = driftX - mouseX * 16;
      const ty = driftY - mouseY * 9 + clampedScroll * 0.34;
      const sc = breathScale + scrollRatio * 0.06;

      bg.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;

      if (copyWrap) {
        const copyShift = clampedScroll * 0.14;
        const copyFade = Math.max(0, 1 - scrollRatio * 0.92);
        copyWrap.style.transform = `translate3d(${(mouseX * 5).toFixed(2)}px, ${(copyShift + mouseY * 3).toFixed(2)}px, 0)`;
        copyWrap.style.opacity = copyFade.toFixed(3);
      }

      hero.style.setProperty('--sun-x', `${(52 + mouseX * 8 + Math.sin(t * 0.18) * 10).toFixed(1)}%`);
      hero.style.setProperty('--sun-y', `${(18 + mouseY * 5 + Math.cos(t * 0.15) * 6).toFixed(1)}%`);

      raf = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!active) {
            active = true;
            raf = requestAnimationFrame(tick);
          }
        } else {
          active = false;
          if (raf) cancelAnimationFrame(raf);
        }
      },
      { threshold: 0 }
    );

    observer.observe(hero);
    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, [reduced]);

  return (
    <section ref={heroRef} className={`hero ${className}`}>
      <div className="hero-scene" aria-hidden="true">
        <div ref={bgRef} className="hero-media">
          <img src="/images/hero.jpg" alt="" className="hero-photo" />
          {/* Gentle sky haze drift across upper sky */}
          <div className="hero-clouds" />
          {/* Subtle animated sunlight caustics over the villa swimming pool region */}
          <div className="hero-pool-caustics">
            <span className="caustic c1" />
            <span className="caustic c2" />
            <span className="caustic c3" />
          </div>
          {/* Soft architectural glass reflection shimmer */}
          <div className="hero-glass-glint" />
        </div>
        {/* Editorial atmospheric grading & moving sunlight */}
        <div className="hero-sunlight" />
        <div className="hero-shade" />
        <AmbientMotes heroRef={heroRef} disabled={reduced} />
      </div>
      <div className="hero-inner" data-scroll-layer>
        {children(copyWrapRef)}
      </div>
      <button
        type="button"
        className="hero-scroll-cue"
        aria-label="Scroll to properties"
        onClick={() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' })}
      >
        <span className="cue-track"><i /></span>
      </button>
    </section>
  );
}

/**
 * Ultra-subtle sunlit dust motes / warm bokeh floating softly through the hero atmosphere,
 * gently drifting with an organic air current and pointer breeze.
 */
function AmbientMotes({ heroRef, disabled }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    let active = true;
    let breezeX = 0;
    let targetBreezeX = 0;
    let breezeY = 0;
    let targetBreezeY = 0;

    const moteCount = window.innerWidth < 640 ? 18 : 34;
    const motes = [];

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      motes.length = 0;
      for (let i = 0; i < moteCount; i++) {
        const depth = 0.35 + Math.random() * 0.9;
        motes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: (1 + Math.random() * 2.4) * depth,
          vx: (0.08 + Math.random() * 0.22) * depth,
          vy: (-0.04 - Math.random() * 0.14) * depth,
          phase: Math.random() * Math.PI * 2,
          freq: 0.3 + Math.random() * 0.6,
          alpha: (0.14 + Math.random() * 0.3) * depth,
          depth,
          warm: Math.random() > 0.3,
        });
      }
    };

    resize();
    seed();

    const onPointerMove = e => {
      const rect = hero.getBoundingClientRect();
      targetBreezeX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.6;
      targetBreezeY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.3;
    };
    const onPointerLeave = () => {
      targetBreezeX = 0;
      targetBreezeY = 0;
    };

    const start = performance.now();
    const render = now => {
      if (!active) return;
      const t = (now - start) / 1000;
      breezeX += (targetBreezeX - breezeX) * 0.03;
      breezeY += (targetBreezeY - breezeY) * 0.03;

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx + Math.sin(t * m.freq + m.phase) * 0.16 + breezeX * m.depth;
        m.y += m.vy + Math.cos(t * m.freq * 0.8 + m.phase) * 0.08 + breezeY * m.depth;

        if (m.x > width + 20) m.x = -20;
        if (m.x < -20) m.x = width + 20;
        if (m.y < -20) m.y = height + 20;
        if (m.y > height + 20) m.y = -20;

        const twinkle = 0.6 + 0.4 * Math.sin(t * (0.9 + m.freq) + m.phase);
        const a = m.alpha * twinkle;
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.6);
        if (m.warm) {
          grad.addColorStop(0, `rgba(255, 244, 214, ${a})`);
          grad.addColorStop(0.45, `rgba(232, 200, 140, ${a * 0.45})`);
          grad.addColorStop(1, 'rgba(232, 200, 140, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 255, 255, ${a * 0.85})`);
          grad.addColorStop(0.5, `rgba(220, 238, 245, ${a * 0.3})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(render);
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(hero);

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!active) {
          active = true;
          raf = requestAnimationFrame(render);
        }
      } else {
        active = false;
        if (raf) cancelAnimationFrame(raf);
      }
    });
    io.observe(hero);

    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
    raf = requestAnimationFrame(render);

    return () => {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [heroRef, disabled]);

  return <canvas ref={canvasRef} className="hero-motes" aria-hidden="true" />;
}

/**
 * Tactile 3D tilt wrapper for property cards with smooth RAF damping,
 * daylight specular sheen, and inner image counter-parallax.
 */
export function TiltCard({ children, className = '', style }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const stateRef = useRef({
    raf: 0,
    tx: 0,
    ty: 0,
    cx: 0,
    cy: 0,
    active: false,
  });

  useEffect(() => () => {
    if (stateRef.current.raf) cancelAnimationFrame(stateRef.current.raf);
  }, []);

  const animate = useCallback(() => {
    const el = ref.current;
    const s = stateRef.current;
    if (!el) return;
    s.cx += (s.tx - s.cx) * 0.14;
    s.cy += (s.ty - s.cy) * 0.14;

    const rx = (-s.cy * 4.5).toFixed(3);
    const ry = (s.cx * 5.2).toFixed(3);
    const lift = s.active ? -7 : 0;
    const imgX = (-s.cx * 9).toFixed(2);
    const imgY = (-s.cy * 6).toFixed(2);
    const glareX = (50 + s.cx * 42).toFixed(1);
    const glareY = (50 + s.cy * 42).toFixed(1);

    el.style.setProperty('--rx', `${rx}deg`);
    el.style.setProperty('--ry', `${ry}deg`);
    el.style.setProperty('--lift', `${lift}px`);
    el.style.setProperty('--img-x', `${imgX}px`);
    el.style.setProperty('--img-y', `${imgY}px`);
    el.style.setProperty('--glare-x', `${glareX}%`);
    el.style.setProperty('--glare-y', `${glareY}%`);
    el.style.setProperty('--glare-o', s.active ? '1' : '0');

    const settled = Math.abs(s.tx - s.cx) < 0.002 && Math.abs(s.ty - s.cy) < 0.002;
    if (!settled) {
      s.raf = requestAnimationFrame(animate);
    } else {
      s.raf = 0;
      if (!s.active) {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--img-x', '0px');
        el.style.setProperty('--img-y', '0px');
        el.style.setProperty('--glare-o', '0');
      }
    }
  }, []);

  const handleMove = e => {
    if (reduced || e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = stateRef.current;
    s.tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    s.ty = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    s.active = true;
    if (!s.raf) s.raf = requestAnimationFrame(animate);
  };

  const handleLeave = () => {
    const s = stateRef.current;
    s.tx = 0;
    s.ty = 0;
    s.active = false;
    if (!s.raf) s.raf = requestAnimationFrame(animate);
  };

  return (
    <article
      ref={ref}
      className={`property-card tilt-card ${className}`}
      style={style}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="card-glare" aria-hidden="true" />
      {children}
    </article>
  );
}

/**
 * Interactive Ken Burns photo viewer for property detail modals.
 * Gently pans and breathes like live architectural footage, and responds to pointer glance.
 */
export function KenBurnsImage({ src, alt, className = '' }) {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const wrap = wrapRef.current;
    const img = imgRef.current;
    if (!wrap || !img) return;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let hover = false;
    let raf = 0;
    let alive = true;

    const onMove = e => {
      const r = wrap.getBoundingClientRect();
      tx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      ty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      hover = true;
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      hover = false;
    };

    const tick = () => {
      if (!alive) return;
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (hover || Math.abs(cx) > 0.005 || Math.abs(cy) > 0.005) {
        img.style.setProperty('--pan-x', `${(-cx * 14).toFixed(2)}px`);
        img.style.setProperty('--pan-y', `${(-cy * 9).toFixed(2)}px`);
        img.style.setProperty('--pan-scale', hover ? '1.11' : '1.05');
      } else {
        img.style.setProperty('--pan-x', '0px');
        img.style.setProperty('--pan-y', '0px');
        img.style.setProperty('--pan-scale', '1.05');
      }
      raf = requestAnimationFrame(tick);
    };

    wrap.addEventListener('pointermove', onMove, { passive: true });
    wrap.addEventListener('pointerleave', onLeave, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} className={`detail-image-frame ${className}`}>
      <img ref={imgRef} className="detail-image ken-burns" src={src} alt={alt} />
      <div className="detail-image-sheen" aria-hidden="true" />
    </div>
  );
}

/**
 * Smoothly rolls numeric KPIs up when scrolled into view (cubic-out easing).
 */
export function AnimatedStat({ value, prefix = '', suffix = '', decimals = 0, duration = 1200 }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  const hasRun = useRef(false);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const run = () => {
      const start = performance.now();
      const from = hasRun.current ? display : 0;
      hasRun.current = true;
      let raf = 0;
      const step = now => {
        const p = Math.min(1, (now - start) / duration);
        // Architectural deceleration (smooth settle)
        const eased = 1 - Math.pow(1 - p, 4);
        setDisplay(from + (value - from) * eased);
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    };

    if (hasRun.current) {
      return run();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          run();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced]);

  const formatted = decimals > 0
    ? display.toFixed(decimals)
    : Math.round(display).toLocaleString('en-IN');

  return <span ref={ref} className="tabular-nums">{prefix}{formatted}{suffix}</span>;
}

/**
 * City filter bar with a fluid sliding pill indicator that measures button geometry.
 */
export function CityFilterBar({ cities, activeCity, onSelect }) {
  const containerRef = useRef(null);
  const btnRefs = useRef(new Map());
  const [indicator, setIndicator] = useState({ left: 0, top: 0, width: 0, height: 0, visible: false });

  const measure = useCallback(() => {
    const container = containerRef.current;
    const btn = activeCity ? btnRefs.current.get(activeCity) : null;
    if (!container || !btn) {
      setIndicator(old => ({ ...old, visible: false }));
      return;
    }
    const cr = container.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    setIndicator({
      left: br.left - cr.left + container.scrollLeft,
      top: br.top - cr.top + container.scrollTop,
      width: br.width,
      height: br.height,
      visible: true,
    });
  }, [activeCity]);

  useLayoutEffect(() => {
    measure();
  }, [measure, cities.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  return (
    <div ref={containerRef} className="city-filters" role="group" aria-label="Explore by city">
      <span
        className={`city-pill-indicator ${indicator.visible ? 'show' : ''}`}
        style={{
          transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
          width: `${indicator.width}px`,
          height: `${indicator.height}px`,
        }}
        aria-hidden="true"
      />
      {cities.map(city => (
        <button
          key={city}
          ref={el => {
            if (el) btnRefs.current.set(city, el);
            else btnRefs.current.delete(city);
          }}
          type="button"
          className={activeCity === city ? 'chosen' : ''}
          onClick={() => onSelect(city)}
        >
          {city}
        </button>
      ))}
    </div>
  );
}

/**
 * Subtle magnetic button feel on pointer devices (gentle 4-5px weighted attraction).
 */
export function MagneticButton({ children, className = '', onClick, type = 'button', disabled = false, ...rest }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  const onMove = e => {
    if (reduced || e.pointerType === 'touch' || disabled) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
    el.style.setProperty('--mx', `${Math.max(-6, Math.min(6, dx)).toFixed(2)}px`);
    el.style.setProperty('--my', `${Math.max(-4, Math.min(4, dy)).toFixed(2)}px`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--mx', '0px');
    el.style.setProperty('--my', '0px');
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`magnetic-btn ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * Soft parallax architectural backdrop section (for "Our approach").
 */
export function ParallaxStory({ id, children }) {
  const ref = useRef(null);
  const mediaRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const section = ref.current;
    const media = mediaRef.current;
    if (!section || !media) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (r.bottom < -100 || r.top > vh + 100) return;
      const progress = (vh - r.top) / (vh + r.height);
      const offset = (progress - 0.5) * 64;
      media.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.12)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [reduced]);

  return (
    <section ref={ref} className="story" id={id}>
      <div className="story-backdrop" aria-hidden="true">
        <img ref={mediaRef} src="/images/villa.jpg" alt="" />
        <div className="story-backdrop-overlay" />
      </div>
      {children}
    </section>
  );
}
