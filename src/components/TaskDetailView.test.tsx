import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TASK_CONSTRAINTS, type TaskItem } from '../types';
import { TaskDetailView } from './TaskDetailView';

function createSampleTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: 'task-1',
    ownerId: 'local',
    title: 'Review architecture PR',
    notes: 'Check migrations',
    completed: false,
    reminderTime: '14:00',
    addedAtLabel: '09:15',
    subtasks: [
      { id: 'sub-1', title: 'Read diff', completed: true },
      { id: 'sub-2', title: 'Run tests', completed: false },
    ],
    sortOrder: 100,
    ...overrides,
  };
}

function renderTaskDetail(taskOverrides: Partial<TaskItem> = {}) {
  const onBack = vi.fn();
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onDelete = vi.fn().mockResolvedValue(undefined);
  const task = createSampleTask(taskOverrides);

  render(
    <TaskDetailView task={task} onBack={onBack} onSave={onSave} onDelete={onDelete} />
  );

  return { task, onBack, onSave, onDelete };
}

describe('TaskDetailView', () => {
  it('validates that task title cannot be empty when saving', async () => {
    const user = userEvent.setup();
    const { onSave } = renderTaskDetail();

    const titleInput = screen.getByLabelText('Task title');
    await user.clear(titleInput);
    await user.type(titleInput, '   ');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByText('Task title cannot be empty.')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('updates title, notes, completion status, and shows save confirmation', async () => {
    const user = userEvent.setup();
    const { onSave, onBack } = renderTaskDetail();

    expect(screen.getByText('Active')).toBeInTheDocument();

    await user.click(screen.getByLabelText('Mark as completed'));
    expect(screen.getByText('Completed', { selector: '#status-pill' })).toBeInTheDocument();

    const titleInput = screen.getByLabelText('Task title');
    await user.clear(titleInput);
    await user.type(titleInput, '  Updated PR Review  ');

    const notesInput = screen.getByLabelText('Notes');
    await user.clear(notesInput);
    await user.type(notesInput, 'Verified locally');

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('task-1', {
        title: 'Updated PR Review',
        notes: 'Verified locally',
        completed: true,
        reminderTime: '14:00',
        subtasks: [
          { id: 'sub-1', title: 'Read diff', completed: true },
          { id: 'sub-2', title: 'Run tests', completed: false },
        ],
      });
    });

    expect(screen.getByText('Changes saved to Today.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Return to list' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('sets, changes, and removes reminder time', async () => {
    const user = userEvent.setup();
    const { onSave } = renderTaskDetail({ reminderTime: '' });

    await user.click(screen.getByRole('button', { name: 'Set time' }));
    await user.click(screen.getByRole('button', { name: '16:30' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getByText('Today, 16:30')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove reminder Today, 16:30' }));
    expect(screen.queryByText('Today, 16:30')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        'task-1',
        expect.objectContaining({ reminderTime: '' })
      );
    });
  });

  it('adds, toggles, and removes subtasks and respects MAX_SUBTASKS', async () => {
    const user = userEvent.setup();
    const { onSave } = renderTaskDetail();

    await user.click(screen.getByRole('checkbox', { name: 'Run tests' }));
    await user.click(screen.getByRole('button', { name: 'Remove subtask Read diff' }));

    const subtaskInput = screen.getByLabelText('New subtask title');
    await user.type(subtaskInput, 'Deploy staging{Enter}');
    expect(screen.getByText('Deploy staging')).toBeInTheDocument();

    await user.type(subtaskInput, 'Notify team');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByText('Notify team')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const savedSubtasks = onSave.mock.calls[0][1].subtasks;
    expect(savedSubtasks).toHaveLength(3);
    expect(savedSubtasks.map((s: { title: string; completed: boolean }) => ({
      title: s.title,
      completed: s.completed,
    }))).toEqual([
      { title: 'Run tests', completed: true },
      { title: 'Deploy staging', completed: false },
      { title: 'Notify team', completed: false },
    ]);
  });

  it('hides new subtask input when MAX_SUBTASKS is reached', () => {
    const maxedSubtasks = Array.from({ length: TASK_CONSTRAINTS.MAX_SUBTASKS }, (_, i) => ({
      id: `sub-${i}`,
      title: `Subtask ${i}`,
      completed: false,
    }));
    renderTaskDetail({ subtasks: maxedSubtasks });

    expect(screen.queryByLabelText('New subtask title')).not.toBeInTheDocument();
  });

  it('requires two-step confirmation before deleting a task', async () => {
    const user = userEvent.setup();
    const { onDelete, onBack } = renderTaskDetail();

    await user.click(screen.getByRole('button', { name: 'Delete task' }));
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Keep task' }));
    expect(screen.getByRole('button', { name: 'Delete task' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete task' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));

    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledWith('task-1');
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  it('navigates back via header Back to Today and Cancel buttons', () => {
    const { onBack } = renderTaskDetail();

    fireEvent.click(screen.getByRole('button', { name: 'Back to Today' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });
});
