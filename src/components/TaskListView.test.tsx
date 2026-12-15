import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TaskListView } from './TaskListView';
import type { TaskItem } from '../types';

const sampleTasks: TaskItem[] = [
  {
    id: 'task-1',
    ownerId: 'local',
    title: 'Write unit tests',
    notes: '',
    completed: false,
    reminderTime: '14:00',
    addedAtLabel: '09:00',
    subtasks: [],
    sortOrder: 200,
  },
  {
    id: 'task-2',
    ownerId: 'local',
    title: 'Install dependencies',
    notes: '',
    completed: true,
    reminderTime: '',
    addedAtLabel: '08:30',
    subtasks: [],
    sortOrder: 100,
  },
];

function renderTaskListView(overrides: Partial<Parameters<typeof TaskListView>[0]> = {}) {
  const props: Parameters<typeof TaskListView>[0] = {
    tasks: sampleTasks,
    loading: false,
    user: null,
    authReady: true,
    authNotice: null,
    onDismissNotice: vi.fn(),
    onSignIn: vi.fn().mockResolvedValue(undefined),
    onSignOut: vi.fn().mockResolvedValue(undefined),
    onAddTask: vi.fn().mockResolvedValue(undefined),
    onToggleTask: vi.fn().mockResolvedValue(undefined),
    onClearCompleted: vi.fn().mockResolvedValue(undefined),
    onOpenTask: vi.fn(),
    onLoadSampleTasks: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };

  return { props, ...render(<TaskListView {...props} />) };
}

describe('TaskListView', () => {
  it('renders remaining count and filters tasks by status', () => {
    renderTaskListView();

    expect(screen.getByText('1 of 2 remaining')).toBeInTheDocument();
    expect(screen.getByText('Write unit tests')).toBeInTheDocument();
    expect(screen.getByText('Install dependencies')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Active' }));
    expect(screen.getByText('Write unit tests')).toBeInTheDocument();
    expect(screen.queryByText('Install dependencies')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.queryByText('Write unit tests')).not.toBeInTheDocument();
    expect(screen.getByText('Install dependencies')).toBeInTheDocument();
  });

  it('submits a new trimmed task title and clears the input', async () => {
    const { props } = renderTaskListView();
    const input = screen.getByPlaceholderText('Add a task for today...');

    fireEvent.change(input, { target: { value: '  Deploy app  ' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(props.onAddTask).toHaveBeenCalledWith('Deploy app');
    });
    expect(input).toHaveValue('');
  });
});
