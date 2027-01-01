import React, { useState } from 'react';
import { Calendar, Clock, Video, MapPin, CheckCircle2, ArrowRight } from 'lucide-react';
import { MagneticButton } from '../motion.jsx';

const TIME_SLOTS = ['10:00 AM', '12:00 PM', '2:30 PM', '4:30 PM', '6:00 PM'];

export function SiteVisitTab({ property, post }) {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [mode, setMode] = useState('In-Person');
  const [date, setDate] = useState(tomorrow);
  const [slot, setSlot] = useState('10:00 AM');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState(null);

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await post('/visits', {
        propertyId: property.id,
        name,
        email,
        phone,
        date,
        slot,
        mode,
        notes,
      });
      setTicket(res.visit);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (ticket) {
    return (
      <div className="visit-ticket">
        <div className="vt-head">
          <CheckCircle2 size={24}/>
          <div>
            <strong>Site Visit Confirmed!</strong>
            <span>Ref: {ticket.id} · Synced to Admin Dashboard</span>
          </div>
        </div>
        <div className="vt-body">
          <img src={property.image} alt={property.name}/>
          <div>
            <h3>{property.name}</h3>
            <p><MapPin size={13}/> {property.location}</p>
            <div className="vt-chips">
              <span><Calendar size={12}/> {ticket.date}</span>
              <span><Clock size={12}/> {ticket.slot}</span>
              <span>{ticket.mode === 'Video Tour' ? <Video size={12}/> : <MapPin size={12}/>} {ticket.mode}</span>
            </div>
            <small>Confirmation sent to <b>{ticket.email}</b></small>
          </div>
        </div>
        <button type="button" className="outline" onClick={() => setTicket(null)}>
          Schedule another slot
        </button>
      </div>
    );
  }

  return (
    <form className="visit-form" onSubmit={submit}>
      <div className="visit-mode-row">
        <button
          type="button"
          className={mode === 'In-Person' ? 'active' : ''}
          onClick={() => setMode('In-Person')}
        >
          <MapPin size={15}/> In-Person Walkthrough
        </button>
        <button
          type="button"
          className={mode === 'Video Tour' ? 'active' : ''}
          onClick={() => setMode('Video Tour')}
        >
          <Video size={15}/> Live Video Tour
        </button>
      </div>

      <div className="visit-date-slots">
        <label>
          <span>Preferred Date</span>
          <input type="date" min={tomorrow} required value={date} onChange={e => setDate(e.target.value)}/>
        </label>
        <div className="slot-group">
          <span>Time Slot (IST)</span>
          <div className="slot-pills">
            {TIME_SLOTS.map(s => (
              <button key={s} type="button" className={slot === s ? 'active' : ''} onClick={() => setSlot(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="consult-row">
        <input required placeholder="Full name" value={name} onChange={e => setName(e.target.value)}/>
        <input required type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)}/>
      </div>
      <div className="consult-row">
        <input placeholder="Phone / WhatsApp (optional)" value={phone} onChange={e => setPhone(e.target.value)}/>
        <input placeholder="Notes (e.g. parking, family visit)" value={notes} onChange={e => setNotes(e.target.value)}/>
      </div>

      {error && <p className="error">{error}</p>}

      <MagneticButton className="gold consult-submit" type="submit" disabled={busy}>
        <Calendar size={16}/> {busy ? 'Confirming slot…' : `Confirm ${mode}`} <ArrowRight size={16}/>
      </MagneticButton>
    </form>
  );
}
