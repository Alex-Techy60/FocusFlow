import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, Input, Modal } from '../components/ui';
import TaskSection from '../components/tasks/TaskSection';

describe('UI primitives', () => {
  it('renders Input with label, required star, and accessible error alert', () => {
    render(<Input label="Task Title" required error="Title is required" />);
    const input = screen.getByLabelText(/Task Title/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
  });

  it('disables Button when loading', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button', { name: /Save/i })).toBeDisabled();
  });

  it('closes Modal on Escape key', () => {
    const onClose = vi.fn();
    render(
      <Modal title="Test Modal" onClose={onClose}>
        <p>Body</p>
      </Modal>
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('TaskSection interaction', () => {
  const sampleTasks = [
    { id: 't1', title: 'Pending task', category: 'Work', priority: 'High', completed: false },
    { id: 't2', title: 'Done task', category: 'Study', priority: 'Low', completed: true },
  ];

  it('filters between Pending, Completed, and All tabs', () => {
    render(<TaskSection tasks={sampleTasks} onToggle={vi.fn()} onRemove={vi.fn()} />);

    // Default tab is Pending
    expect(screen.getByText('Pending task')).toBeInTheDocument();
    expect(screen.queryByText('Done task')).not.toBeInTheDocument();

    // Switch to Completed
    fireEvent.click(screen.getByRole('tab', { name: /Completed/i }));
    expect(screen.getByText('Done task')).toBeInTheDocument();
    expect(screen.queryByText('Pending task')).not.toBeInTheDocument();

    // Switch to All
    fireEvent.click(screen.getByRole('tab', { name: /All/i }));
    expect(screen.getByText('Pending task')).toBeInTheDocument();
    expect(screen.getByText('Done task')).toBeInTheDocument();
  });

  it('invokes onToggle and onRemove for a task', () => {
    const onToggle = vi.fn();
    const onRemove = vi.fn();
    render(<TaskSection tasks={sampleTasks} onToggle={onToggle} onRemove={onRemove} />);

    fireEvent.click(screen.getByLabelText('Pending task'));
    expect(onToggle).toHaveBeenCalledWith('t1');

    fireEvent.click(screen.getByRole('button', { name: /Remove from today's plan/i }));
    expect(onRemove).toHaveBeenCalledWith('t1');
  });
});
