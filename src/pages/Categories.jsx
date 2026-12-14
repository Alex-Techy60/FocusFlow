import React, { useState } from 'react';
import {
  Briefcase,
  BookOpen,
  Star,
  HeartPulse,
  Bookmark,
  ChevronRight,
  Plus,
  Check,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VALID_PRIORITIES } from '../utils/storage';
import { validateTask } from '../utils/validation';
import {
  Button,
  Input,
  Select,
  Card,
  PageHeader,
  ConfirmDialog,
} from '../components/ui';
import './Categories.css';

const CATEGORY_META = {
  Work: { icon: Briefcase, color: '#2563eb', bg: '#eff6ff' },
  Study: { icon: BookOpen, color: '#7c3aed', bg: '#f5f3ff' },
  Personal: { icon: Star, color: '#d97706', bg: '#fffbeb' },
  Health: { icon: HeartPulse, color: '#059669', bg: '#ecfdf5' },
  General: { icon: Bookmark, color: '#475569', bg: '#f1f5f9' },
};

function Categories() {
  const {
    masterTasks,
    dailyPlans,
    dailyProgress,
    addMasterTask,
    deleteMasterTask,
    addTaskToDay,
    todayKey,
    notify,
  } = useApp();

  const [expandedCat, setExpandedCat] = useState(null);
  const [addingTo, setAddingTo] = useState(null);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState('Medium');
  const [titleError, setTitleError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const today = todayKey();
  const todayIds = new Set(dailyPlans[today] || []);
  const todayProgress = dailyProgress[today] || {};

  const grouped = Object.keys(CATEGORY_META).reduce((acc, cat) => {
    acc[cat] = masterTasks.filter((t) => (t.category || 'General') === cat);
    return acc;
  }, {});

  const handleQuickAdd = (cat) => {
    const res = validateTask({ title: newTitle, category: cat, priority: newPriority });
    if (!res.valid) {
      setTitleError(res.errors.title || 'Invalid task');
      return;
    }
    addMasterTask({
      title: newTitle,
      description: '',
      category: cat,
      priority: newPriority,
    });
    setNewTitle('');
    setTitleError('');
    setAddingTo(null);
    notify(`Task added to ${cat}.`, 'success');
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Categories"
        subtitle="Browse and manage your task library organized by category"
      />

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Task"
          message={`Delete "${deleteTarget.title}" from your library and all daily plans?`}
          confirmLabel="Delete"
          onConfirm={() => {
            deleteMasterTask(deleteTarget.id);
            setDeleteTarget(null);
            notify('Task deleted.', 'info');
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      <div className="categories-grid">
        {Object.entries(CATEGORY_META).map(([cat, meta]) => {
          const Icon = meta.icon;
          const tasks = grouped[cat] || [];
          const isOpen = expandedCat === cat;
          const completedToday = tasks.filter((t) => Boolean(todayProgress[t.id])).length;
          const pct = tasks.length ? Math.round((completedToday / tasks.length) * 100) : 0;

          return (
            <Card
              key={cat}
              padded={false}
              className="category-card"
              style={{ '--cat-color': meta.color, '--cat-bg': meta.bg }}
            >
              <button
                type="button"
                className="category-card-header"
                onClick={() => setExpandedCat(isOpen ? null : cat)}
                aria-expanded={isOpen}
              >
                <div className="category-icon-wrap" style={{ backgroundColor: meta.bg, color: meta.color }}>
                  <Icon size={20} aria-hidden="true" />
                </div>
                <div className="category-info">
                  <h2 className="category-name">{cat}</h2>
                  <span className="category-count">
                    {tasks.length} task{tasks.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="category-mini-progress">
                  <div className="mini-progress-bar">
                    <div
                      className="mini-progress-fill"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                  <span className="mini-progress-text" style={{ color: meta.color }}>
                    {tasks.length ? `${pct}%` : '—'}
                  </span>
                </div>
                <ChevronRight
                  size={18}
                  className={`expand-arrow ${isOpen ? 'expanded' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div className="category-task-list">
                  {tasks.length === 0 ? (
                    <div className="cat-empty">No tasks in this category yet.</div>
                  ) : (
                    tasks.map((task) => {
                      const inToday = todayIds.has(task.id);
                      return (
                        <div key={task.id} className="cat-task-row">
                          <span
                            className={`priority-dot priority-dot-${(task.priority || 'medium').toLowerCase()}`}
                          />
                          <span className="cat-task-title">{task.title}</span>
                          <div className="cat-task-actions">
                            <Button
                              variant={inToday ? 'secondary' : 'ghost'}
                              size="sm"
                              disabled={inToday}
                              onClick={() => {
                                addTaskToDay(task.id, today);
                                notify('Added to today\'s plan.', 'success');
                              }}
                              title={inToday ? 'Already in today\'s plan' : 'Add to today\'s plan'}
                            >
                              {inToday ? <Check size={13} /> : <Plus size={13} />}
                              <span>{inToday ? 'Today' : 'Add'}</span>
                            </Button>
                            <Button
                              variant="danger-ghost"
                              size="sm"
                              iconOnly
                              onClick={() => setDeleteTarget(task)}
                              aria-label={`Delete ${task.title}`}
                              title="Delete task"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {addingTo === cat ? (
                    <div className="cat-quick-add">
                      <Input
                        value={newTitle}
                        onChange={(e) => {
                          setNewTitle(e.target.value);
                          if (titleError) setTitleError('');
                        }}
                        error={titleError}
                        placeholder="Task title..."
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickAdd(cat);
                          }
                          if (e.key === 'Escape') {
                            setAddingTo(null);
                            setTitleError('');
                          }
                        }}
                      />
                      <div className="cat-quick-add-row">
                        <Select
                          value={newPriority}
                          onChange={(e) => setNewPriority(e.target.value)}
                          aria-label="Priority"
                        >
                          {VALID_PRIORITIES.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </Select>
                        <div className="cat-quick-add-actions">
                          <Button variant="primary" size="sm" onClick={() => handleQuickAdd(cat)}>
                            Add
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setAddingTo(null);
                              setTitleError('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="cat-add-btn"
                      onClick={() => {
                        setAddingTo(cat);
                        setNewTitle('');
                        setTitleError('');
                      }}
                    >
                      <Plus size={15} />
                      <span>Add task to {cat}</span>
                    </button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default Categories;
