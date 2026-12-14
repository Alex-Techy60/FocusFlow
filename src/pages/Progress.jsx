import React from 'react';
import {
  CheckSquare,
  CalendarDays,
  BarChart3,
  Flame,
  Trophy,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatShortDate, diffCalendarDays } from '../utils/date';
import { Card, Badge, PageHeader, EmptyState } from '../components/ui';
import './Progress.css';

function Progress() {
  const { getProgressData, masterTasks } = useApp();
  const data = getProgressData();

  const totalTasks = masterTasks.length;
  const totalDays = data.length;
  const avgPct = totalDays
    ? Math.round(data.reduce((sum, d) => sum + d.pct, 0) / totalDays)
    : 0;
  const bestDay = data.length
    ? data.reduce((best, d) => (d.pct > best.pct ? d : best), data[0])
    : null;
  const streak = computeStreak(data);

  return (
    <div className="page-container">
      <PageHeader
        title="Progress"
        subtitle="Track your daily completion rate and productivity trends over time"
      />

      <div className="progress-stats-cards">
        <StatCard
          icon={<CheckSquare size={18} />}
          label="Library Tasks"
          value={totalTasks}
          sub="total saved"
          color="var(--color-brand-600)"
          bg="var(--color-brand-50)"
        />
        <StatCard
          icon={<CalendarDays size={18} />}
          label="Days Tracked"
          value={totalDays}
          sub="active days"
          color="var(--color-success-600)"
          bg="var(--color-success-50)"
        />
        <StatCard
          icon={<BarChart3 size={18} />}
          label="Avg Completion"
          value={`${avgPct}%`}
          sub="across all days"
          color="#7c3aed"
          bg="#f5f3ff"
        />
        <StatCard
          icon={<Flame size={18} />}
          label="Current Streak"
          value={streak}
          sub="consecutive days"
          color="var(--color-warning-600)"
          bg="var(--color-warning-50)"
        />
        {bestDay && (
          <StatCard
            icon={<Trophy size={18} />}
            label="Best Day"
            value={`${bestDay.pct}%`}
            sub={formatShortDate(bestDay.date)}
            color="var(--color-danger-600)"
            bg="var(--color-danger-50)"
          />
        )}
      </div>

      {data.length === 0 ? (
        <EmptyState
          icon={<TrendingUp size={22} />}
          title="No progress data yet"
          description="Add tasks to your daily plan and mark them complete to visualize your productivity trend."
        />
      ) : (
        <>
          <Card className="progress-chart-card">
            <h2 className="chart-title">Daily Completion Rate (Last 30 Active Days)</h2>
            <BarChart data={data} />
          </Card>

          <Card className="progress-history-table">
            <h2 className="chart-title">Day-by-Day Breakdown</h2>
            <div className="progress-table-wrap">
              <table className="progress-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Planned</th>
                    <th>Completed</th>
                    <th>Rate</th>
                    <th>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data].reverse().map((row) => (
                    <tr key={row.date}>
                      <td>{formatShortDate(row.date)}</td>
                      <td>{row.total}</td>
                      <td>{row.completed}</td>
                      <td>
                        <Badge variant={getRateVariant(row.pct)}>{row.pct}%</Badge>
                      </td>
                      <td>
                        <div className="table-mini-bar">
                          <div className="table-mini-fill" style={{ width: `${row.pct}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, sub, color, bg }) {
  return (
    <Card className="stat-card" style={{ '--stat-color': color }}>
      <div className="stat-icon-wrap" style={{ backgroundColor: bg, color }}>
        {icon}
      </div>
      <div className="stat-info">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        <div className="stat-sub">{sub}</div>
      </div>
    </Card>
  );
}

function BarChart({ data }) {
  const displayData = data.slice(-30);

  return (
    <div className="bar-chart">
      <div className="bar-chart-y-axis">
        {[100, 75, 50, 25, 0].map((v) => (
          <span key={v} className="y-label">{v}%</span>
        ))}
      </div>
      <div className="bar-chart-area">
        <div className="bar-chart-grid">
          {[100, 75, 50, 25, 0].map((v) => (
            <div key={v} className="grid-line" style={{ bottom: `${v}%` }} />
          ))}
        </div>
        <div className="bars-container">
          {displayData.map((d) => (
            <div key={d.date} className="bar-col">
              <div className="bar-tooltip">
                <strong>{formatShortDate(d.date)}</strong>
                <span>{d.completed}/{d.total} tasks ({d.pct}%)</span>
              </div>
              <div className="bar" style={{ height: `${d.pct}%` }}>
                <div className="bar-inner" style={{ height: '100%' }} />
              </div>
              <span className="bar-label">{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function computeStreak(data) {
  if (!data.length) return 0;
  let streak = 0;
  const sorted = [...data].sort((a, b) => b.date.localeCompare(a.date));
  let prevDate = null;

  for (const d of sorted) {
    if (d.pct <= 0) break;
    if (prevDate && diffCalendarDays(prevDate, d.date) !== 1) {
      break;
    }
    streak++;
    prevDate = d.date;
  }
  return streak;
}

function getRateVariant(pct) {
  if (pct >= 80) return 'success';
  if (pct >= 50) return 'warning';
  if (pct > 0) return 'danger';
  return 'neutral';
}

export default Progress;
