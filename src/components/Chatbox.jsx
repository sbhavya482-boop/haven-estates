import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X, Send, RotateCcw, Maximize2, Minimize2, ArrowUpRight, Heart, Palette, MessageCircle, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

const WELCOME_MSG = {
  id: 'welcome',
  role: 'assistant',
  text: 'Namaste! I’m your Haven Estates AI Concierge. Ask me to find homes across India, compare budgets, or explore interior design styles & cost estimates.',
  time: 'Just now',
  ids: [],
  styleIds: [],
  suggestions: ['3 BHK in Pune under ₹2 Cr', 'Sea-view home in Mumbai', 'Suggest interior design styles', 'Show cheapest homes'],
};

const formatTime = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

function renderFormattedText(text) {
  return String(text || '').split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={i} className="chat-line">
        {parts.map((part, j) =>
          part.startsWith('**') && part.endsWith('**')
            ? <strong key={j}>{part.slice(2, -2)}</strong>
            : <React.Fragment key={j}>{part}</React.Fragment>
        )}
      </span>
    );
  });
}

export function Chatbox({ open, setOpen, properties, styles, saved, toggleSaved, openProperty, goTo, money }) {
  const [messages, setMessages] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('haven-chat-v1') || 'null');
      if (Array.isArray(stored) && stored.length) return stored;
    } catch { /* ignore */ }
    return [WELCOME_MSG];
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceReply, setVoiceReply] = useState(false);
  const recognitionRef = useRef(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const speechSupported = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const speakText = text => {
    if (!voiceReply || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const plain = String(text || '').replace(/\*\*/g, '').replace(/[•👋😊]/g, '');
      const utt = new SpeechSynthesisUtterance(plain.slice(0, 320));
      utt.lang = 'en-IN';
      utt.rate = 1.02;
      window.speechSynthesis.speak(utt);
    } catch { /* ignore */ }
  };

  useEffect(() => () => {
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('haven-chat-v1', JSON.stringify(messages.slice(-24)));
    } catch { /* ignore */ }
  }, [messages]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 220);
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const sendMessage = async rawText => {
    const text = String(rawText ?? input).trim();
    if (!text || busy) return;
    if (text === 'Open Interior Dashboard') { goTo('/interior-dashboard'); setOpen(false); return; }
    if (text === 'Explore Interior Studio') { goTo('/interiors'); setOpen(false); return; }

    const userMsg = { id: 'u-' + Date.now(), role: 'user', text, time: formatTime() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setBusy(true);

    const streamId = 'a-' + Date.now();
    try {
      const response = await fetch('/api/concierge/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-8).map(m => ({ role: m.role, text: m.text })),
        }),
      });
      if (!response.ok || !response.body) {
        throw new Error('Stream unavailable');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let started = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const evt of events) {
          const line = evt.split('\n').find(l => l.startsWith('data: '));
          if (!line) continue;
          const packet = JSON.parse(line.slice(6));
          if (packet.type === 'delta') {
            if (!started) {
              started = true;
              setMessages(old => [
                ...old,
                { id: streamId, role: 'assistant', text: packet.text, time: formatTime(), ids: [], styleIds: [], suggestions: [] },
              ]);
            } else {
              setMessages(old => old.map(m => m.id === streamId ? { ...m, text: m.text + packet.text } : m));
            }
          } else if (packet.type === 'done' && packet.payload) {
            const data = packet.payload;
            speakText(data.message);
            setMessages(old => old.map(m => m.id === streamId ? {
              ...m,
              text: data.message,
              ids: data.ids || [],
              differences: data.differences || {},
              styleIds: data.styleIds || [],
              action: data.action || null,
              suggestions: data.suggestions || [],
              mode: data.mode || 'local',
            } : m));
          }
        }
      }
    } catch {
      try {
        const r = await fetch('/api/concierge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: nextHistory.slice(-8).map(m => ({ role: m.role, text: m.text })),
          }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Could not reach concierge.');
        setMessages(old => [
          ...old,
          {
            id: streamId,
            role: 'assistant',
            text: data.message,
            time: formatTime(),
            ids: data.ids || [],
            differences: data.differences || {},
            styleIds: data.styleIds || [],
            action: data.action || null,
            suggestions: data.suggestions || [],
            mode: data.mode || 'local',
          },
        ]);
      } catch (err) {
        setMessages(old => [
          ...old,
          {
            id: 'e-' + Date.now(),
            role: 'assistant',
            text: err.message || 'Sorry, something went wrong. Please try again.',
            time: formatTime(),
            ids: [],
            styleIds: [],
            suggestions: ['Show all cities', 'Suggest interior design styles'],
          },
        ]);
      }
    } finally {
      setBusy(false);
    }
  };

  const resetChat = () => {
    setMessages([{ ...WELCOME_MSG, time: formatTime() }]);
    try { localStorage.removeItem('haven-chat-v1'); } catch { /* ignore */ }
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (listening) {
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
      setListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = evt => {
      const transcript = evt.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setInput(transcript);
        sendMessage(transcript);
      }
    };
    recognitionRef.current = rec;
    try { rec.start(); } catch { setListening(false); }
  };

  const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant');

  return (
    <>
      {!open && (
        <button
          type="button"
          className="chat-fab"
          onClick={() => setOpen(true)}
          aria-label="Open AI Concierge chat"
        >
          <span className="chat-fab-pulse" aria-hidden="true"/>
          <MessageCircle size={22}/>
          <span className="chat-fab-label">AI Concierge</span>
        </button>
      )}

      {open && (
        <aside
          className={'chat-widget ' + (expanded ? 'expanded' : '')}
          role="dialog"
          aria-label="Haven Estates AI Concierge chat"
        >
          <div className="chat-header">
            <div className="chat-agent">
              <div className="chat-avatar">
                <Sparkles size={18}/>
                <i className="online-dot" aria-hidden="true"/>
              </div>
              <div>
                <strong>Haven AI Concierge</strong>
                <span>Online · Homes & Interiors</span>
              </div>
            </div>
            <div className="chat-header-actions">
              <button
                type="button"
                className={voiceReply ? 'voice-on' : ''}
                onClick={() => {
                  const next = !voiceReply;
                  setVoiceReply(next);
                  if (!next) try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
                }}
                title={voiceReply ? 'Mute AI voice replies' : 'Read AI replies aloud'}
                aria-label="Toggle voice replies"
              >
                {voiceReply ? <Volume2 size={16}/> : <VolumeX size={16}/>}
              </button>
              <button type="button" onClick={resetChat} title="New chat" aria-label="Reset conversation">
                <RotateCcw size={16}/>
              </button>
              <button
                type="button"
                className="chat-expand-btn"
                onClick={() => setExpanded(v => !v)}
                title={expanded ? 'Compact view' : 'Expand chat'}
                aria-label={expanded ? 'Collapse chat' : 'Expand chat'}
              >
                {expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}
              </button>
              <button type="button" onClick={() => setOpen(false)} title="Close chat" aria-label="Close chat">
                <X size={18}/>
              </button>
            </div>
          </div>

          <div className="chat-body" aria-live="polite">
            {messages.map(msg => (
              <div key={msg.id} className={'chat-msg ' + msg.role}>
                {msg.role === 'assistant' && (
                  <div className="chat-mini-avatar" aria-hidden="true"><Sparkles size={13}/></div>
                )}
                <div className="chat-bubble-wrap">
                  <div className="chat-bubble">
                    <p>{renderFormattedText(msg.text)}</p>
                  </div>

                  {!!msg.ids?.length && (
                    <div className="chat-cards">
                      {msg.ids.map(id => {
                        const p = properties.find(x => x.id === id);
                        if (!p) return null;
                        const isSaved = saved.includes(p.id);
                        return (
                          <div key={id} className="chat-prop-card" onClick={() => openProperty(p)}>
                            <img src={p.image} alt={p.name}/>
                            <div className="chat-prop-info">
                              <strong>{p.name}</strong>
                              <span>{p.city} · {p.beds} BHK</span>
                              <div className="chat-prop-meta">
                                <b>{money(p.price)}</b>
                                {msg.differences?.[id]?.length > 0 && (
                                  <em className="chat-diff">Outside {msg.differences[id].join(', ')}</em>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              className={'chat-prop-heart ' + (isSaved ? 'active' : '')}
                              aria-label={isSaved ? 'Unsave' : 'Save'}
                              onClick={e => { e.stopPropagation(); toggleSaved(p.id); }}
                            >
                              <Heart size={15} fill={isSaved ? 'currentColor' : 'none'}/>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!!msg.styleIds?.length && (
                    <div className="chat-cards">
                      {msg.styleIds.map(id => {
                        const s = styles.find(x => x.id === id);
                        if (!s) return null;
                        return (
                          <div key={id} className="chat-prop-card" onClick={() => { goTo('/interiors'); setOpen(false); }}>
                            <img src={s.image} alt={s.name}/>
                            <div className="chat-prop-info">
                              <strong><Palette size={13}/> {s.name}</strong>
                              <span>{s.tagline}</span>
                              <div className="chat-swatches">
                                {s.palette.map(sw => (
                                  <i key={sw.hex} style={{ background: sw.hex }} title={sw.name}/>
                                ))}
                                <b>₹{s.rates.essential.toLocaleString('en-IN')}+/sqft</b>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {msg.action && (
                    <button
                      type="button"
                      className="chat-action-btn"
                      onClick={() => { goTo(msg.action.route); setOpen(false); }}
                    >
                      {msg.action.label} <ArrowUpRight size={14}/>
                    </button>
                  )}

                  <span className="chat-time">{msg.time}</span>
                </div>
              </div>
            ))}

            {busy && (
              <div className="chat-msg assistant">
                <div className="chat-mini-avatar" aria-hidden="true"><Sparkles size={13}/></div>
                <div className="chat-bubble typing-bubble" aria-label="Typing">
                  <span/><span/><span/>
                </div>
              </div>
            )}
            <div ref={endRef}/>
          </div>

          {!!lastAssistant?.suggestions?.length && !busy && (
            <div className="chat-suggestions">
              {lastAssistant.suggestions.map(s => (
                <button key={s} type="button" onClick={() => sendMessage(s)}>{s}</button>
              ))}
            </div>
          )}

          <form
            className="chat-composer"
            onSubmit={e => { e.preventDefault(); sendMessage(); }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={listening ? 'Listening… speak now' : 'Ask or tap mic to speak…'}
            />
            {speechSupported && (
              <button
                type="button"
                className={'chat-mic ' + (listening ? 'listening' : '')}
                onClick={toggleVoiceInput}
                title={listening ? 'Stop listening' : 'Speak your question (English / Hinglish)'}
                aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              >
                {listening ? <MicOff size={17}/> : <Mic size={17}/>}
              </button>
            )}
            <button type="submit" className="chat-send" disabled={busy || !input.trim()} aria-label="Send message">
              <Send size={17}/>
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
