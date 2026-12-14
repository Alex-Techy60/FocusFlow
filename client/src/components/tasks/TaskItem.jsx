import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { Badge, Button } from '../ui';

const PRIORITY_BADGE = {
  High: 'danger',
  Medium: 'warning',
  Low: 'success',
};

function TaskItem({ task, onToggle, onRemove }) {
  const [expanded, setExpanded] = useState(false);
  const priority = task.priority || 'Medium';

  return (
    <div className={`task-item ${task.completed ? 'task-completed' : ''}`}>
      <div className="task-item-main-area">
        <div className="task-left">
          <input
            type="checkbox"
            id={`toggle-task-${task.id}`}
            className="toggle-checkbox"
            checked={Boolean(task.completed)}
            onChange={() => onToggle && onToggle(task.id)}
          />
          <label htmlFor={`toggle-task-${task.id}`} className="task-title">
            {task.title}
          </label>
        </div>

        <div className="task-actions">
          {task.description && (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              onClick={() => setExpanded((p) => !p)}
              aria-label={expanded ? 'Hide description' : 'Show description'}
              aria-expanded={expanded}
              title={expanded ? 'Hide details' : 'Show details'}
            >
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </Button>
          )}
          <Button
            variant="danger-ghost"
            size="sm"
            iconOnly
            onClick={() => onRemove && onRemove(task.id)}
            aria-label="Remove from today's plan"
            title="Remove from today's plan"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      {expanded && task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-item-footer">
        <Badge variant="neutral">{task.category || 'General'}</Badge>
        <Badge variant={PRIORITY_BADGE[priority] || 'warning'}>{priority}</Badge>
        {task.createdAt && (
          <span className="task-date">Added {task.createdAt}</span>
        )}
      </div>
    </div>
  );
}

export default TaskItem;
