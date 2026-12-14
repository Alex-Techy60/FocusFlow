import React, { useState } from 'react';
import { CheckCircle2, ClipboardList } from 'lucide-react';
import TaskList from './TaskList';
import './Task.css';

function TaskSection({ tasks = [], onToggle, onRemove }) {
  const [status, setStatus] = useState('pending');

  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);

  const filteredTasks =
    status === 'pending'
      ? pendingTasks
      : status === 'completed'
      ? completedTasks
      : tasks;

  const tabs = [
    { id: 'pending', label: 'Pending', count: pendingTasks.length },
    { id: 'completed', label: 'Completed', count: completedTasks.length },
    { id: 'all', label: 'All', count: tasks.length },
  ];

  return (
    <section className="task-section">
      <div className="task-section-header">
        <div className="task-tabs" role="tablist" aria-label="Task status filter">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={status === tab.id}
              className={`task-tab ${status === tab.id ? 'active' : ''}`}
              onClick={() => setStatus(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="task-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="task-list-empty">
          {status === 'pending' && tasks.length > 0 ? (
            <>
              <CheckCircle2 size={22} color="var(--color-success-600)" aria-hidden="true" />
              <span>All tasks completed for today.</span>
            </>
          ) : status === 'completed' && tasks.length > 0 ? (
            <>
              <ClipboardList size={22} color="var(--color-text-subtle)" aria-hidden="true" />
              <span>No completed tasks yet.</span>
            </>
          ) : (
            <>
              <ClipboardList size={22} color="var(--color-text-subtle)" aria-hidden="true" />
              <span>No tasks in today&apos;s plan yet. Add a task or pick from your library.</span>
            </>
          )}
        </div>
      ) : (
        <TaskList tasks={filteredTasks} onToggle={onToggle} onRemove={onRemove} />
      )}
    </section>
  );
}

export default TaskSection;
