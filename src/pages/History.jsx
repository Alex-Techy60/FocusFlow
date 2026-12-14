import React from 'react';
import { Calendar, Inbox, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFullDate } from '../utils/date';
import {
  Button,
  Input,
  Card,
  Badge,
  PageHeader,
  EmptyState,
} from '../components/ui';
import './History.css';

const PRIORITY_BADGE = {
  High: 'danger',
  Medium: 'warning',
  Low: 'success',
};

function getDatesWithActivity(dailyPlans, masterTaskIds) {
  return Object.keys(dailyPlans)
    .filter((d) => (dailyPlans[d] || []).some((id) => masterTaskIds.has(id)))
    .sort((a, b) => b.localeCompare(a));
}

function History() {
  const {
    masterTasks,
    dailyPlans,
    getTasksForDay,
    toggleTaskForDay,
    historyDate,
    setHistoryDate,
    setActivePage,
    todayKey,
  } = useApp();

  const today = todayKey();
  const masterTaskIds = new Set(masterTasks.map((t) => t.id));
  const activeDates = getDatesWithActivity(dailyPlans, masterTaskIds);
  const selectedTasks = getTasksForDay(historyDate);
  const isToday = historyDate === today;

  const completed = selectedTasks.filter((t) => t.completed).length;
  const pct = selectedTasks.length
    ? Math.round((completed / selectedTasks.length) * 100)
    : 0;

  return (
    <div className="page-container">
      <PageHeader
        title="History"
        subtitle="Browse any calendar date to inspect or update that day's task list"
      />

      <div className="history-layout">
        <Card className="history-date-panel">
          <Input
            label="Select Date"
            type="date"
            value={historyDate}
            onChange={(e) => setHistoryDate(e.target.value)}
            max={today}
          />

          {activeDates.length > 0 && (
            <div className="history-active-dates">
              <h3 className="active-dates-title">Days with activity</h3>
              <ul className="active-dates-list">
                {activeDates.map((date) => {
                  const count = (dailyPlans[date] || []).filter((id) =>
                    masterTaskIds.has(id)
                  ).length;
                  return (
                    <li key={date}>
                      <button
                        type="button"
                        className={`active-date-btn ${historyDate === date ? 'active-date-active' : ''}`}
                        onClick={() => setHistoryDate(date)}
                      >
                        <span className="active-date-label">
                          <Calendar size={13} aria-hidden="true" />
                          <span>{date === today ? 'Today' : date}</span>
                        </span>
                        <span className="active-date-count">
                          {count} task{count !== 1 ? 's' : ''}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>

        <div className="history-detail-panel">
          <div className="history-day-header">
            <div>
              <h2 className="history-day-title">
                {isToday ? `Today — ${formatFullDate(historyDate)}` : formatFullDate(historyDate)}
              </h2>
              {selectedTasks.length > 0 && (
                <p className="history-day-summary">
                  {completed} of {selectedTasks.length} tasks completed
                </p>
              )}
            </div>
            {selectedTasks.length > 0 && (
              <Badge variant={pct >= 80 ? 'success' : pct >= 50 ? 'warning' : 'danger'}>
                {pct}% complete
              </Badge>
            )}
          </div>

          {selectedTasks.length === 0 ? (
            <EmptyState
              icon={<Inbox size={22} />}
              title="No tasks for this date"
              description={
                isToday
                  ? 'Add tasks from your Dashboard to start planning today.'
                  : 'No tasks were scheduled on this date.'
              }
              action={
                isToday ? (
                  <Button variant="primary" onClick={() => setActivePage('Dashboard')}>
                    <span>Go to Dashboard</span>
                    <ArrowRight size={15} />
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="history-tasks">
              <div className="history-progress-bar-wrap">
                <div className="history-progress-bar">
                  <div className="history-progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="history-progress-label">{pct}%</span>
              </div>

              <div className="history-task-list">
                {selectedTasks.map((task) => {
                  const pri = task.priority || 'Medium';
                  return (
                    <div
                      key={task.id}
                      className={`history-task-item ${task.completed ? 'history-task-done' : ''}`}
                    >
                      <label className="history-task-check-label">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => toggleTaskForDay(task.id, historyDate)}
                          className="toggle-checkbox"
                        />
                        <div className="history-task-info">
                          <span className="history-task-title">{task.title}</span>
                          {task.description && (
                            <span className="history-task-desc">{task.description}</span>
                          )}
                        </div>
                      </label>
                      <div className="history-task-badges">
                        <Badge variant="neutral">{task.category || 'General'}</Badge>
                        <Badge variant={PRIORITY_BADGE[pri] || 'warning'}>{pri}</Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default History;
