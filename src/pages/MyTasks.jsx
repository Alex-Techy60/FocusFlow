import React, { useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Check,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VALID_CATEGORIES, VALID_PRIORITIES } from '../utils/storage';
import { validateTask } from '../utils/validation';
import {
  Button,
  Input,
  Textarea,
  Select,
  Card,
  Badge,
  PageHeader,
  EmptyState,
  Modal,
  ConfirmDialog,
} from '../components/ui';
import './MyTasks.css';

const FILTER_CATEGORIES = ['All', ...VALID_CATEGORIES];
const FILTER_PRIORITIES = ['All', ...VALID_PRIORITIES];

const PRIORITY_BADGE = {
  High: 'danger',
  Medium: 'warning',
  Low: 'success',
};

function MyTasks() {
  const {
    masterTasks,
    dailyPlans,
    addMasterTask,
    updateMasterTask,
    deleteMasterTask,
    addTaskToDay,
    todayKey,
    notify,
  } = useApp();

  const [filterCat, setFilterCat] = useState('All');
  const [filterPri, setFilterPri] = useState('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const today = todayKey();
  const todayIds = new Set(dailyPlans[today] || []);

  const filtered = masterTasks.filter((t) => {
    const matchCat = filterCat === 'All' || t.category === filterCat;
    const matchPri = filterPri === 'All' || t.priority === filterPri;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchPri && matchSearch;
  });

  const handleAddToToday = (taskId) => {
    addTaskToDay(taskId, today);
    notify('Added task to today\'s plan.', 'success');
  };

  return (
    <div className="page-container">
      <PageHeader
        title="My Tasks"
        subtitle="Your master task library — organize and schedule tasks into any day"
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditTask(null);
              setShowForm(true);
            }}
          >
            <Plus size={16} />
            <span>New Task</span>
          </Button>
        }
      />

      {showForm && (
        <TaskLibraryModal
          initialTask={editTask}
          onClose={() => {
            setShowForm(false);
            setEditTask(null);
          }}
          onSave={async (data) => {
            try {
              if (editTask) {
                await updateMasterTask(editTask.id, data);
                notify('Task updated.', 'success');
              } else {
                await addMasterTask(data);
                notify('Task created in library.', 'success');
              }
              setShowForm(false);
              setEditTask(null);
            } catch {
              // Error toast handled in AppContext
            }
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Task"
          message={`Are you sure you want to delete "${deleteTarget.title}"? This will also remove it from all daily plans and historical records.`}
          confirmLabel="Delete Task"
          onConfirm={() => {
            deleteMasterTask(deleteTarget.id);
            setDeleteTarget(null);
            notify('Task deleted.', 'info');
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      <div className="filters-row">
        <div className="filter-search-wrap">
          <Input
            icon={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
          />
        </div>
        <div className="filter-chips" role="group" aria-label="Filter by category">
          {FILTER_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip ${filterCat === c ? 'chip-active' : ''}`}
              onClick={() => setFilterCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="filter-chips" role="group" aria-label="Filter by priority">
          {FILTER_PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              className={`chip ${filterPri === p ? 'chip-active' : ''}`}
              onClick={() => setFilterPri(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={22} />}
          title={masterTasks.length === 0 ? 'No tasks in your library yet' : 'No matching tasks'}
          description={
            masterTasks.length === 0
              ? 'Create your first reusable task to build your personal productivity library.'
              : 'Try adjusting your search query or category/priority filters.'
          }
          action={
            masterTasks.length === 0 ? (
              <Button variant="primary" onClick={() => setShowForm(true)}>
                <Plus size={16} />
                <span>Create First Task</span>
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="task-library-grid">
          {filtered.map((task) => {
            const inToday = todayIds.has(task.id);
            const pri = task.priority || 'Medium';
            return (
              <Card key={task.id} interactive className="library-task-card">
                <div className="library-task-top">
                  <span className={`priority-dot priority-dot-${pri.toLowerCase()}`} />
                  <span className="library-task-title">{task.title}</span>
                </div>

                {task.description && (
                  <p className="library-task-desc">{task.description}</p>
                )}

                <div className="library-task-footer">
                  <Badge variant="neutral">{task.category || 'General'}</Badge>
                  <Badge variant={PRIORITY_BADGE[pri] || 'warning'}>{pri}</Badge>
                  {task.createdAt && (
                    <span className="library-task-date">Created {task.createdAt}</span>
                  )}
                </div>

                <div className="library-task-actions">
                  <Button
                    variant={inToday ? 'secondary' : 'primary'}
                    size="sm"
                    className="btn-add-to-today"
                    onClick={() => handleAddToToday(task.id)}
                    disabled={inToday}
                    title={inToday ? 'Already in today\'s plan' : 'Add to today\'s plan'}
                  >
                    {inToday ? <Check size={14} /> : <Plus size={14} />}
                    <span>{inToday ? 'In Today\'s Plan' : 'Add to Today'}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    onClick={() => {
                      setEditTask(task);
                      setShowForm(true);
                    }}
                    aria-label="Edit task"
                    title="Edit task"
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    variant="danger-ghost"
                    size="sm"
                    iconOnly
                    onClick={() => setDeleteTarget(task)}
                    aria-label="Delete task"
                    title="Delete task"
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TaskLibraryModal({ initialTask, onClose, onSave }) {
  const [title, setTitle] = useState(initialTask?.title || '');
  const [description, setDescription] = useState(initialTask?.description || '');
  const [category, setCategory] = useState(initialTask?.category || 'Work');
  const [priority, setPriority] = useState(initialTask?.priority || 'Medium');
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = validateTask({ title, description, category, priority });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    onSave({ title, description, category, priority });
  };

  return (
    <Modal
      title={initialTask ? 'Edit Task' : 'Create New Task'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="task-lib-form" variant="primary">
            {initialTask ? 'Save Changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form id="task-lib-form" className="task-lib-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Task Title"
          required
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
          error={errors.title}
          placeholder="e.g., Review project proposal"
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
          placeholder="Optional details..."
          rows={3}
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
      </form>
    </Modal>
  );
}

export default MyTasks;
