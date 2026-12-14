import React, { useState } from 'react';
import {
  Plus,
  Clock,
  Pencil,
  Trash2,
  CalendarClock,
  AlertCircle,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VALID_DAYS } from '../utils/storage';
import { validateSession } from '../utils/validation';
import {
  Button,
  Input,
  Card,
  PageHeader,
  EmptyState,
  Modal,
  Alert,
  ConfirmDialog,
} from '../components/ui';
import './Sessions.css';

const SESSION_COLORS = [
  '#2563eb',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#dc2626',
  '#0891b2',
  '#ea580c',
  '#db2777',
];

function Sessions() {
  const { sessions, addSession, updateSession, deleteSession, notify } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editSession, setEditSession] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleSave = async (data) => {
    try {
      if (editSession) {
        await updateSession(editSession.id, data);
        notify('Session updated.', 'success');
      } else {
        await addSession(data);
        notify('Session created.', 'success');
      }
      setShowForm(false);
      setEditSession(null);
    } catch {
      // Error toast handled in AppContext
    }
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Sessions"
        subtitle="Define your daily schedule blocks and recurring time slots"
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditSession(null);
              setShowForm(true);
            }}
          >
            <Plus size={16} />
            <span>New Session</span>
          </Button>
        }
      />

      {showForm && (
        <SessionModal
          initialSession={editSession}
          existingSessions={sessions}
          onClose={() => {
            setShowForm(false);
            setEditSession(null);
          }}
          onSave={handleSave}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Session"
          message={`Are you sure you want to delete the "${deleteTarget.label}" session?`}
          confirmLabel="Delete Session"
          onConfirm={() => {
            deleteSession(deleteTarget.id);
            setDeleteTarget(null);
            notify('Session deleted.', 'info');
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {sessions.length === 0 ? (
        <EmptyState
          icon={<CalendarClock size={22} />}
          title="No sessions configured yet"
          description="Create your daily schedule blocks — such as Work from 09:00 to 15:00 or Study from 16:00 to 18:00."
          action={
            <Button variant="primary" onClick={() => setShowForm(true)}>
              <Plus size={16} />
              <span>Create First Session</span>
            </Button>
          }
        />
      ) : (
        <div className="sessions-timeline-layout">
          <div className="sessions-list">
            {sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                onEdit={() => {
                  setEditSession(session);
                  setShowForm(true);
                }}
                onDelete={() => setDeleteTarget(session)}
              />
            ))}
          </div>

          <Card className="week-grid-panel">
            <h3 className="panel-title">Weekly Overview</h3>
            <div className="week-grid">
              {VALID_DAYS.map((day) => (
                <div key={day} className="week-col">
                  <div className="week-day-label">{day}</div>
                  <div className="week-slots">
                    {sessions
                      .filter((s) => !s.days || s.days.includes(day) || s.days.length === 0)
                      .map((s) => (
                        <div
                          key={s.id}
                          className="week-slot"
                          style={{ backgroundColor: s.color || '#2563eb' }}
                          title={`${s.label}: ${(s.timeSlots || [])
                            .map((ts) => `${ts.start}–${ts.end}`)
                            .join(', ')}`}
                        >
                          <span>{s.label}</span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function SessionCard({ session, onEdit, onDelete }) {
  return (
    <Card
      className="session-card"
      style={{ '--session-color': session.color || '#2563eb' }}
    >
      <div className="session-card-header">
        <span
          className="session-color-dot"
          style={{ backgroundColor: session.color || '#2563eb' }}
        />
        <h3 className="session-label">{session.label}</h3>
        <div className="session-actions">
          <Button variant="ghost" size="sm" iconOnly onClick={onEdit} aria-label="Edit session" title="Edit">
            <Pencil size={14} />
          </Button>
          <Button variant="danger-ghost" size="sm" iconOnly onClick={onDelete} aria-label="Delete session" title="Delete">
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {session.description && <p className="session-desc">{session.description}</p>}

      <div className="session-slots">
        {(session.timeSlots || []).map((slot, i) => (
          <div key={i} className="session-slot-pill">
            <Clock size={13} color="var(--color-text-muted)" aria-hidden="true" />
            <span className="slot-time">
              {slot.start} – {slot.end}
            </span>
          </div>
        ))}
      </div>

      {session.days && session.days.length > 0 && (
        <div className="session-days">
          {VALID_DAYS.map((d) => (
            <span key={d} className={`day-chip ${session.days.includes(d) ? 'day-active' : ''}`}>
              {d}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

function SessionModal({ initialSession, existingSessions, onClose, onSave }) {
  const [label, setLabel] = useState(initialSession?.label || '');
  const [description, setDescription] = useState(initialSession?.description || '');
  const [color, setColor] = useState(initialSession?.color || '#2563eb');
  const [days, setDays] = useState(initialSession?.days || [...VALID_DAYS]);
  const [timeSlots, setTimeSlots] = useState(
    initialSession?.timeSlots?.length
      ? initialSession.timeSlots
      : [{ start: '09:00', end: '12:00' }]
  );
  const [errors, setErrors] = useState({});

  const toggleDay = (d) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
    if (errors.days) setErrors((p) => ({ ...p, days: '' }));
  };

  const addSlot = () => {
    setTimeSlots((prev) => [...prev, { start: '14:00', end: '16:00' }]);
    if (errors.timeSlots) setErrors((p) => ({ ...p, timeSlots: '' }));
  };

  const removeSlot = (i) => {
    setTimeSlots((prev) => prev.filter((_, idx) => idx !== i));
    if (errors.timeSlots) setErrors((p) => ({ ...p, timeSlots: '' }));
  };

  const updateSlot = (i, field, value) => {
    setTimeSlots((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)));
    if (errors.timeSlots) setErrors((p) => ({ ...p, timeSlots: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      label: label.trim(),
      description: description.trim(),
      color,
      days,
      timeSlots,
    };
    const res = validateSession(payload, existingSessions, initialSession?.id || null);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    onSave(payload);
  };

  return (
    <Modal
      title={initialSession ? 'Edit Session' : 'Create New Session'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="session-modal-form" variant="primary">
            {initialSession ? 'Save Changes' : 'Create Session'}
          </Button>
        </>
      }
    >
      <form id="session-modal-form" className="session-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Session Name"
          required
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (errors.label) setErrors((p) => ({ ...p, label: '' }));
          }}
          error={errors.label}
          placeholder="e.g., Deep Work, Study, Fitness"
          autoFocus
        />

        <Input
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional focus notes..."
        />

        <div className="ui-field">
          <span className="ui-label">Color Tag</span>
          <div className="color-picker">
            {SESSION_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-swatch ${color === c ? 'color-selected' : ''}`}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="ui-field">
          <span className="ui-label">Active Days</span>
          <div className="day-selector">
            {VALID_DAYS.map((d) => (
              <button
                key={d}
                type="button"
                className={`day-toggle ${days.includes(d) ? 'day-toggle-active' : ''}`}
                onClick={() => toggleDay(d)}
              >
                {d}
              </button>
            ))}
          </div>
          {errors.days && (
            <span className="ui-field-error" role="alert">
              <AlertCircle size={13} />
              <span>{errors.days}</span>
            </span>
          )}
        </div>

        <div className="ui-field">
          <div className="slots-header">
            <span className="ui-label">Time Slots</span>
            <Button variant="ghost" size="sm" onClick={addSlot}>
              <Plus size={14} />
              <span>Add Slot</span>
            </Button>
          </div>
          {timeSlots.map((slot, i) => (
            <div key={i} className="slot-row">
              <input
                type="time"
                className="ui-input time-input"
                value={slot.start}
                onChange={(e) => updateSlot(i, 'start', e.target.value)}
                aria-label={`Slot ${i + 1} start time`}
              />
              <span className="slot-dash">to</span>
              <input
                type="time"
                className="ui-input time-input"
                value={slot.end}
                onChange={(e) => updateSlot(i, 'end', e.target.value)}
                aria-label={`Slot ${i + 1} end time`}
              />
              {timeSlots.length > 1 && (
                <Button
                  variant="danger-ghost"
                  size="sm"
                  iconOnly
                  onClick={() => removeSlot(i)}
                  aria-label="Remove time slot"
                >
                  <X size={14} />
                </Button>
              )}
            </div>
          ))}
          {errors.timeSlots && (
            <Alert variant="error" icon={<AlertCircle size={16} />}>
              {errors.timeSlots}
            </Alert>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default Sessions;
