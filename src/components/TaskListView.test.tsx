import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import { formatHeaderDate, formatTitleDate } from '../data/seedTasks';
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

  it('shows appropriate empty state messages for empty, active, and completed filters', () => {
    renderTaskListView({ tasks: [] });
    expect(screen.getByText('Nothing left for today. Add a task above.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load sample tasks' })).not.toBeInTheDocument();

    renderTaskListView({
      tasks: [{ ...sampleTasks[1] }],
    });
    const activeButtons = screen.getAllByRole('button', { name: 'Active' });
    fireEvent.click(activeButtons[activeButtons.length - 1]);
    expect(screen.getByText('All tasks for today are completed.')).toBeInTheDocument();

    renderTaskListView({
      tasks: [{ ...sampleTasks[0] }],
    });
    const completedButtons = screen.getAllByRole('button', { name: 'Completed' });
    fireEvent.click(completedButtons[completedButtons.length - 1]);
    expect(screen.getByText('No completed tasks yet.')).toBeInTheDocument();
  });

  it('shows Load sample tasks button for signed-in users with empty task list', () => {
    const mockUser = { uid: 'u1', displayName: 'Vu Pham', email: 'vu@example.com' } as User;
    const { props } = renderTaskListView({ tasks: [], user: mockUser });

    fireEvent.click(screen.getByRole('button', { name: 'Load sample tasks' }));
    expect(props.onLoadSampleTasks).toHaveBeenCalledTimes(1);
  });

  it('displays loading skeleton when loading is true', () => {
    renderTaskListView({ loading: true });
    expect(screen.getByLabelText('Loading tasks')).toBeInTheDocument();
  });

  it('handles auth controls, auth notice dismissal, and clear completed', () => {
    const { props } = renderTaskListView({ authNotice: 'Sign-in failed' });

    expect(screen.getByText('Sign-in failed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(props.onDismissNotice).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in to sync' }));
    expect(props.onSignIn).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Clear completed' }));
    expect(props.onClearCompleted).toHaveBeenCalledTimes(1);
  });

  it('disables Clear completed when there are no completed tasks', () => {
    renderTaskListView({ tasks: [sampleTasks[0]] });
    expect(screen.getByRole('button', { name: 'Clear completed' })).toBeDisabled();
  });

  it('renders header and title dates with the Times New Roman date font utility', () => {
    renderTaskListView();
    const headerDate = formatHeaderDate(new Date());
    const titleDate = formatTitleDate(new Date());

    expect(screen.getByText(headerDate)).toHaveClass('font-date');
    expect(screen.getByRole('heading', { name: titleDate })).toHaveClass('font-date');
  });
});
