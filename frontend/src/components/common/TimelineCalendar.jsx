import { Check, ChevronLeft, ChevronRight, Clock3, MapPin, Pencil, Trash2 } from 'lucide-react';
import { getCalendarWeekDates, localDateKey } from '../../lib/timelineCalendar';

export default function TimelineCalendar({ events, weekStart, weddingDate, onPrevious, onNext, onWeddingWeek, onEdit, onDelete, onToggle }) {
  const days = getCalendarWeekDates(weekStart);
  const weddingKey = localDateKey(weddingDate);
  const firstDay = days[0];
  const lastDay = days[6];
  const weekLabel = formatWeek(firstDay, lastDay);
  const isWeddingWeek = weddingKey >= localDateKey(firstDay) && weddingKey <= localDateKey(lastDay);
  const eventsByDay = new Map(days.map(day => [localDateKey(day), []]));
  events.forEach(event => {
    const key = localDateKey(event.starts_at);
    if (eventsByDay.has(key)) eventsByDay.get(key).push(event);
  });
  const weekEvents = events.filter(event => eventsByDay.has(localDateKey(event.starts_at)));

  return <section className="timeline-calendar panel" aria-label="Wedding timeline calendar">
    <div className="timeline-calendar-heading">
      <div>
        <div className="eyebrow">{isWeddingWeek ? 'YOUR WEDDING WEEK' : 'WEEKLY SCHEDULE'}</div>
        <h2>{weekLabel}</h2>
        <p>{weekEvents.length} scheduled {weekEvents.length === 1 ? 'event' : 'events'}</p>
      </div>
      <div className="timeline-calendar-navigation">
        {weddingDate && !isWeddingWeek && <button className="button button-quiet" onClick={onWeddingWeek}>Wedding week</button>}
        <button className="calendar-arrow" aria-label="Previous week" onClick={onPrevious}><ChevronLeft size={16}/></button>
        <button className="calendar-arrow" aria-label="Next week" onClick={onNext}><ChevronRight size={16}/></button>
      </div>
    </div>
    <div className="timeline-calendar-scroll">
      <div className="timeline-week-grid">
        {days.map(day => {
          const dateKey = localDateKey(day);
          const isWeddingDay = dateKey === weddingKey;
          const isToday = dateKey === localDateKey(new Date());
          const dayEvents = eventsByDay.get(dateKey);
          return <section className={`timeline-day ${isWeddingDay ? 'wedding-day' : ''} ${isToday ? 'today' : ''}`} key={dateKey} aria-label={`${day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${isWeddingDay ? ', wedding day' : ''}`}>
            <header className="timeline-day-heading">
              <span>{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
              <strong>{day.toLocaleDateString(undefined, { day: '2-digit' })}</strong>
              {isWeddingDay && <small>WEDDING</small>}
            </header>
            <div className="timeline-day-events">
              {dayEvents.length ? dayEvents.map(event => <article className={`timeline-event ${event.is_complete ? 'complete' : ''}`} key={event.id}>
                <div className="timeline-event-controls">
                  <button className={`timeline-event-check ${event.is_complete ? 'checked' : ''}`} aria-label={`${event.is_complete ? 'Reopen' : 'Complete'} ${event.title}`} onClick={() => onToggle(event)}><Check size={12}/></button>
                  <button className="timeline-event-action" aria-label={`Edit ${event.title}`} onClick={() => onEdit(event)}><Pencil size={12}/></button>
                  <button className="timeline-event-action delete" aria-label={`Delete ${event.title}`} onClick={() => onDelete(event)}><Trash2 size={12}/></button>
                </div>
                <button className="timeline-event-title" onClick={() => onEdit(event)}>{event.title}</button>
                <div className="timeline-event-meta"><Clock3 size={11}/><span>{formatTime(event.starts_at)}{event.ends_at ? ` – ${formatTime(event.ends_at)}` : ''}</span></div>
                {event.location && <div className="timeline-event-meta"><MapPin size={11}/><span>{event.location}</span></div>}
                {event.responsible_person && <div className="timeline-event-owner">{event.responsible_person}</div>}
                <span className="timeline-event-status">{event.is_complete ? 'Complete' : 'Planned'}</span>
              </article>) : <span className="timeline-day-empty">No events</span>}
            </div>
          </section>;
        })}
      </div>
    </div>
    {!weekEvents.length && <p className="timeline-calendar-empty">No events this week. Add a timeline event or choose another week.</p>}
  </section>;
}

function formatWeek(first, last) {
  const year = last.getFullYear();
  if (first.getFullYear() === year && first.getMonth() === last.getMonth()) {
    return `${first.toLocaleDateString(undefined, { month: 'long' })} ${first.getDate()}–${last.getDate()}, ${year}`;
  }
  const start = first.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(first.getFullYear() !== year ? { year: 'numeric' } : {}) });
  const end = last.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${start} – ${end}`;
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
