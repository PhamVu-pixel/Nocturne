import { useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { formatHeaderDate, formatTitleDate } from '../data/seedTasks';
import { TASK_CONSTRAINTS, type TaskFilter, type TaskItem } from '../types';
import { Footer } from './Footer';

interface TaskListViewProps {
  tasks: TaskItem[];
  loading: boolean;
  user: User | null;
  authReady: boolean;
  authNotice: string | null;
  onDismissNotice: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddTask: (title: string) => Promise<void>;
  onToggleTask: (taskId: string) => Promise<void>;
  onClearCompleted: () => Promise<void>;
  onOpenTask: (taskId: string) => void;
  onLoadSampleTasks: () => Promise<void>;
}

export function TaskListView({
  tasks,
  loading,
  user,
  authReady,
  authNotice,
  onDismissNotice,
  onSignIn,
  onSignOut,
  onAddTask,
  onToggleTask,
  onClearCompleted,
  onOpenTask,
  onLoadSampleTasks,
}: TaskListViewProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const headerDate = useMemo(() => formatHeaderDate(new Date()), []);
  const titleDate = useMemo(() => formatTitleDate(new Date()), []);

  const totalCount = tasks.length;
  const completedCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );
  const remainingCount = totalCount - completedCount;
  const progressPct = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const visibleTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onAddTask(trimmed);
      setNewTaskTitle('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* App Shell Header */}
      <header className="border-b border-outline-variant bg-surface">
        <div className="max-w-3xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="inline-flex items-center gap-gutter-sm text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-primary text-on-primary">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                check
              </span>
            </span>
            <span className="font-title text-title-md text-primary whitespace-nowrap shrink-0">
              Nocturne
            </span>
          </button>

          <div className="flex items-center gap-gutter-md shrink-0">
            <span className="font-mono text-mono-md text-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
              {headerDate}
            </span>

            {authReady && (
              user ? (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  title={user.email ?? 'Signed in'}
                  className="inline-flex items-center gap-gutter-xs text-on-surface-variant hover:text-primary px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-container-low hover:bg-surface-container font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="max-w-28 truncate">
                    {user.displayName?.split(' ')[0] || 'Account'}
                  </span>
                  <span className="text-outline" aria-hidden="true">·</span>
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center justify-center text-on-surface-variant hover:text-primary px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-container-low hover:bg-surface-container font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Sign in to sync
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        {authNotice && (
          <div
            role="status"
            className="border border-outline-variant bg-surface-container rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
          >
            <span className="font-body text-body-md text-on-surface">{authNotice}</span>
            <button
              type="button"
              onClick={onDismissNotice}
              className="font-label text-label-md text-on-surface-variant hover:text-primary whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Page Title & Progress */}
        <section className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h1 className="font-display text-display-md-mobile md:text-display-md text-primary">
              {titleDate}
            </h1>
            <span
              id="task-counter"
              className="font-mono text-mono-md text-on-surface-variant tabular-nums"
            >
              {remainingCount} of {totalCount} remaining
            </span>
          </div>
          <div
            className="w-full h-1 bg-surface-container-high rounded-full overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={Math.max(totalCount, 1)}
            aria-valuenow={completedCount}
            aria-label="Daily task completion"
          >
            <div
              id="progress-fill"
              className="h-full bg-primary rounded-full transition-all duration-surface-enter ease-surface-enter"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>

        {/* Quick Add Form */}
        <form
          id="quick-add-form"
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm"
        >
          <label className="flex-1 relative flex items-center">
            <span className="sr-only font-label text-label-md">New task</span>
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 pointer-events-none"
            >
              add_task
            </span>
            <input
              id="new-task-input"
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              maxLength={TASK_CONSTRAINTS.TITLE_MAX_LENGTH}
              placeholder="Add a task for today..."
              className="w-full bg-surface-container-low text-primary placeholder:text-outline border border-outline-variant rounded pl-10 pr-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting || newTaskTitle.trim().length === 0}
            className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-primary-container disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span>Add task</span>
          </button>
        </form>

        {/* Filter & Clear Bar */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter tasks">
            {(['all', 'active', 'completed'] as const).map((filterKey) => {
              const active = filter === filterKey;
              const label =
                filterKey === 'all' ? 'All' : filterKey === 'active' ? 'Active' : 'Completed';
              return (
                <button
                  key={filterKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(filterKey)}
                  className={
                    active
                      ? 'inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                      : 'inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-surface-container text-on-surface-variant border border-outline-variant hover:text-primary hover:border-outline font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            id="clear-completed-btn"
            type="button"
            disabled={completedCount === 0}
            onClick={() => void onClearCompleted()}
            className="inline-flex items-center justify-center text-on-surface-variant px-gutter-sm py-gutter-xs rounded font-label text-label-md hover:text-primary hover:bg-surface-container-low disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
          >
            Clear completed
          </button>
        </section>

        {/* Loading State */}
        {loading ? (
          <section aria-label="Loading tasks" className="flex flex-col gap-gutter-sm">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[58px] bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-gutter-md flex items-center justify-between animate-pulse"
              >
                <div className="flex items-center gap-gutter-md">
                  <div className="h-5 w-5 rounded-sm bg-surface-container-high" />
                  <div className="h-4 w-56 rounded bg-surface-container-high" />
                </div>
                <div className="h-4 w-10 rounded bg-surface-container-high" />
              </div>
            ))}
          </section>
        ) : visibleTasks.length > 0 ? (
          /* Task List */
          <section aria-label="Daily checklist" className="flex flex-col gap-gutter-sm" id="task-list">
            {visibleTasks.map((task) => {
              const isDone = task.completed;
              return (
                <div
                  key={task.id}
                  data-completed={isDone ? 'true' : 'false'}
                  className={
                    isDone
                      ? 'task-row bg-surface-container-lowest border border-outline-variant rounded-md px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md transition-colors duration-state-change ease-state-change'
                      : 'task-row bg-surface-container-low hover:bg-surface-container border border-outline-variant rounded-md px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md transition-colors duration-state-change ease-state-change'
                  }
                >
                  <label className="inline-flex items-center gap-gutter-md cursor-pointer select-none flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => void onToggleTask(task.id)}
                      className="nocturne-checkbox h-5 w-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    />
                    <span
                      className={
                        isDone
                          ? 'task-title font-body text-body-lg text-outline line-through truncate'
                          : 'task-title font-body text-body-lg text-primary truncate'
                      }
                    >
                      {task.title}
                    </span>
                  </label>

                  <div className="flex items-center gap-gutter-sm shrink-0">
                    {task.reminderTime && (
                      <span
                        className={
                          isDone
                            ? 'font-mono text-mono-md text-outline tabular-nums'
                            : 'font-mono text-mono-md text-on-surface-variant tabular-nums'
                        }
                      >
                        {task.reminderTime}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenTask(task.id)}
                      aria-label={`Open details for ${task.title}`}
                      className={
                        isDone
                          ? 'inline-flex items-center justify-center w-9 h-9 rounded text-outline hover:text-primary hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change'
                          : 'inline-flex items-center justify-center w-9 h-9 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change'
                      }
                    >
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        ) : (
          /* Empty State */
          <div
            id="empty-state"
            className="border border-outline-variant rounded-md bg-surface-container-lowest px-gutter-lg py-section text-center flex flex-col items-center gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-headline-md text-outline" aria-hidden="true">
              check_circle
            </span>
            <p className="font-body text-body-md text-on-surface-variant">
              {totalCount === 0
                ? 'Nothing left for today. Add a task above.'
                : filter === 'active'
                  ? 'All tasks for today are completed.'
                  : 'No completed tasks yet.'}
            </p>
            {totalCount === 0 && user && (
              <button
                type="button"
                onClick={() => void onLoadSampleTasks()}
                className="mt-gutter-xs inline-flex items-center justify-center bg-surface-container-high text-primary border border-outline-variant px-gutter-md py-gutter-xs rounded font-label text-label-md hover:bg-surface-bright transition-colors duration-state-change ease-state-change whitespace-nowrap"
              >
                Load sample tasks
              </button>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
