import React, { useState } from 'react';
import {
  Plus,
  Library,
  Search,
  Calendar,
  CheckSquare,
  BarChart3,
  CalendarDays,
  Clock,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFullDate } from '../utils/date';
import { VALID_CATEGORIES, VALID_PRIORITIES } from '../utils/storage';
import { validateTask } from '../utils/validation';
import {
  Button,
  Input,
  Textarea,
  Select,
  Badge,
  Card,
  PageHeader,
} from '../components/ui';
import ProgressBar from '../components/progress/ProgressBar';
import TaskSection from '../components/tasks/TaskSection';
import './Dashboard.css';

function Dashboard() {
  const {
    getTasksForDay,
    addNewTaskToDay,
    toggleTaskForDay,
    removeTaskFromDay,
    addTaskToDay,
    masterTasks,
    todayKey,
    setActivePage,
    notify,
  } = useApp();

  const today = todayKey();
  const tasks = getTasksForDay(today);
  const completed = tasks.filter((t) => t.completed).length;

  const [showForm, setShowForm] = useState(false);
  const [showPickFromLibrary, setShowPickFromLibrary] = useState(false);

  const handleToggle = (id) => {
    toggleTaskForDay(id, today);
  };

  const handleRemove = (id) => {
    removeTaskFromDay(id, today);
    notify('Removed task from today\'s plan.', 'info');
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Today's Plan"
        subtitle={
          <span className="dashboard-date-line">
            <Calendar size={14} aria-hidden="true" />
            <span>{formatFullDate(today)}</span>
          </span>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setShowPickFromLibrary((p) => !p);
                setShowForm(false);
              }}
            >
              <Library size={16} />
              <span>From Library</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setShowForm((p) => !p);
                setShowPickFromLibrary(false);
              }}
            >
              {showForm ? <X size={16} /> : <Plus size={16} />}
              <span>{showForm ? 'Close' : 'Add Task'}</span>
            </Button>
          </>
        }
      />

      <div className="dashboard-grid">
        <div className="dashboard-main-column">
          {showForm && (
            <QuickAddForm
              onAdd={async (data) => {
                try {
                  await addNewTaskToDay(data, today);
                  setShowForm(false);
                  notify('Task added to today\'s plan.', 'success');
                } catch {
                  // Error toast handled in AppContext
                }
              }}
              onClose={() => setShowForm(false)}
            />
          )}

          {showPickFromLibrary && (
            <PickFromLibrary
              masterTasks={masterTasks}
              todayTasks={tasks}
              onPick={(id) => {
                addTaskToDay(id, today);
                notify('Added task to today\'s plan.', 'success');
              }}
              onClose={() => setShowPickFromLibrary(false)}
            />
          )}

          <TaskSection
            tasks={tasks}
            onToggle={handleToggle}
            onRemove={handleRemove}
          />
        </div>

        <aside className="dashboard-side-column" aria-label="Daily summary">
          <ProgressBar total={tasks.length} completed={completed} />

          <div className="dashboard-quick-stats">
            <Card padded={false} className="quick-stat">
              <span className="quick-stat-num">{tasks.length}</span>
              <span className="quick-stat-label">Planned</span>
            </Card>
            <Card padded={false} className="quick-stat">
              <span className="quick-stat-num quick-stat-done">{completed}</span>
              <span className="quick-stat-label">Done</span>
            </Card>
            <Card padded={false} className="quick-stat">
              <span className="quick-stat-num quick-stat-rem">{tasks.length - completed}</span>
              <span className="quick-stat-label">Remaining</span>
            </Card>
          </div>

          <Card className="dashboard-nav-shortcuts">
            <h3 className="shortcuts-title">Quick Navigation</h3>
            <button type="button" className="shortcut-btn" onClick={() => setActivePage('My Tasks')}>
              <CheckSquare size={16} />
              <span>All My Tasks</span>
            </button>
            <button type="button" className="shortcut-btn" onClick={() => setActivePage('Progress')}>
              <BarChart3 size={16} />
              <span>View Progress</span>
            </button>
            <button type="button" className="shortcut-btn" onClick={() => setActivePage('History')}>
              <CalendarDays size={16} />
              <span>Browse History</span>
            </button>
            <button type="button" className="shortcut-btn" onClick={() => setActivePage('Sessions')}>
              <Clock size={16} />
              <span>My Sessions</span>
            </button>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function QuickAddForm({ onAdd, onClose }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Work');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = validateTask({ title, description, category, priority });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    onAdd({ title, description, category, priority });
  };

  return (
    <Card className="dashboard-panel-card">
      <form className="dashboard-quick-form" onSubmit={handleSubmit} noValidate>
        <div className="dqf-header">
          <h3>Add Task to Today</h3>
          <Button variant="ghost" size="sm" iconOnly onClick={onClose} aria-label="Close form">
            <X size={16} />
          </Button>
        </div>

        <Input
          label="Task Title"
          required
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
          error={errors.title}
          placeholder="e.g., Finalize quarterly roadmap"
          autoFocus
        />

        <Textarea
          label="Description"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) setErrors((p) => ({ ...p, description: '' }));
          }}
          error={errors.description}
          placeholder="Optional notes or links..."
          rows={2}
        />

        <div className="form-row">
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {VALID_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
            {VALID_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </div>

        <div className="form-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Add to Today</Button>
        </div>
      </form>
    </Card>
  );
}

function PickFromLibrary({ masterTasks, todayTasks, onPick, onClose }) {
  const [search, setSearch] = useState('');
  const todayIds = new Set(todayTasks.map((t) => t.id));
  const available = masterTasks.filter(
    (t) => !todayIds.has(t.id) && t.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Card className="dashboard-panel-card">
      <div className="pick-library-panel">
        <div className="dqf-header">
          <h3>Pick from Task Library</h3>
          <Button variant="ghost" size="sm" iconOnly onClick={onClose} aria-label="Close library picker">
            <X size={16} />
          </Button>
        </div>

        <Input
          icon={<Search size={15} />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks in library..."
          autoFocus
        />

        {available.length === 0 ? (
          <p className="pick-empty">
            {masterTasks.length === 0
              ? 'Your task library is empty. Create tasks in My Tasks first.'
              : 'All matching library tasks are already in today\'s plan.'}
          </p>
        ) : (
          <ul className="pick-list">
            {available.map((t) => (
              <li key={t.id} className="pick-item">
                <div className="pick-item-info">
                  <span className={`priority-dot priority-dot-${(t.priority || 'medium').toLowerCase()}`} />
                  <span className="pick-item-title">{t.title}</span>
                  <Badge variant="neutral">{t.category}</Badge>
                </div>
                <Button variant="primary" size="sm" onClick={() => onPick(t.id)}>
                  <Plus size={14} />
                  <span>Add</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export default Dashboard;
