import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { calendarCells, daysUntilEvent, kaliPujaEvent, kolkataDate } from '../event-calendar';
import './festival-calendar.css';

export function FestivalCalendar() {
  const [now, setNow] = useState(() => new Date());
  const [month, setMonth] = useState(() => new Date(Date.UTC(2026, 10, 1)));
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const days = daysUntilEvent(now);
  const year = month.getUTCFullYear();
  const index = month.getUTCMonth();
  const monthLabel = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const move = (offset: number) => setMonth(new Date(Date.UTC(year, index + offset, 1)));
  return <section className="section soft" aria-labelledby="festival-calendar-heading">
    <div className="wrap">
      <div className="section-head"><div>
        <span className="eyebrow">Festivals & events · Panjika context</span>
        <h2 id="festival-calendar-heading">A date to come together.</h2>
      </div><Link className="btn-quiet" href={kaliPujaEvent.href}>View event details</Link></div>
      <div className="grid grid-2">
        <div className="story-card">
          <span className="tag">{days > 0 ? 'Nearest upcoming approved event' : days === 0 ? 'Today in Kolkata' : 'Approved event archive'}</span>
          <h3 className="serif">{kaliPujaEvent.title}</h3>
          <p><CalendarDays size={16} aria-hidden="true"/> <time dateTime={kaliPujaEvent.date}>{kaliPujaEvent.dateLabel}</time></p>
          <p className="festival-countdown" data-testid="event-countdown">{days > 0 ? `${days} calendar day${days === 1 ? '' : 's'} to go` : days === 0 ? 'Event date is today' : 'This event date has passed'}</p>
          <p className="data-note">Calendar-day countdown in Asia/Kolkata. Event start time is not confirmed. This does not indicate a live broadcast.</p>
          <p>{kaliPujaEvent.venue}</p>
          <p className="data-note">Date source: {kaliPujaEvent.source}. {kaliPujaEvent.panjika} Different Panjikas can vary. No other festival dates have been asserted.</p>
          <Link className="btn" href={kaliPujaEvent.href}>EXPLORE KALI PUJA</Link>
        </div>
        <div className="story-card festival-calendar" aria-label="Event calendar">
          <div className="calendar-controls">
            <button className="btn btn-outline" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={16}/></button>
            <h3 aria-live="polite">{monthLabel}</h3>
            <button className="btn btn-outline" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={16}/></button>
          </div>
          <div className="calendar-grid">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
            {calendarCells(year, index).map((day, i) => {
              const date = day === null ? '' : `${year}-${String(index + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              return <div className="calendar-day" key={i}>
                {date === kaliPujaEvent.date
                  ? <Link className="calendar-event" href={kaliPujaEvent.href} aria-label={`${kaliPujaEvent.dateLabel}: ${kaliPujaEvent.title}`} aria-current={date === kolkataDate(now) ? 'date' : undefined}>{day}<span>Kali Puja</span></Link>
                  : <span aria-current={date === kolkataDate(now) ? 'date' : undefined}>{day}</span>}
              </div>;
            })}
          </div>
          <button className="btn-quiet" onClick={() => setMonth(new Date(Date.UTC(2026, 10, 1)))}>Show approved event month</button>
          <p className="data-note">Only the approved event is marked. Blank dates do not mean that no festivals occur.</p>
        </div>
      </div>
    </div>
  </section>;
}
