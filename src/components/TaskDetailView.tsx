import { useState, type FormEvent } from 'react';
import { generateValidId } from '../data/seedTasks';
import { TASK_CONSTRAINTS, type Subtask, type TaskItem } from '../types';
import { Footer } from './Footer';

interface TaskDetailViewProps {
  task: TaskItem;
  onBack: () => void;
  onSave: (
    taskId: string,
    updates: Pick<TaskItem, 'title' | 'notes' | 'completed' | 'reminderTime' | 'subtasks'>
  ) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
}

const TIME_PRESETS = ['09:00', '12:30', '14:00', '16:30', '18:00', '20:00'];

export function TaskDetailView({ task, onBack, onSave, onDelete }: TaskDetailViewProps) {
  const [completed, setCompleted] = useState(task.completed);
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [reminderTime, setReminderTime] = useState(task.reminderTime);
  const [subtasks, setSubtasks] = useState<Subtask[]>(task.subtasks);

  const [isEditingTime, setIsEditingTime] = useState(false);
  const [draftTime, setDraftTime] = useState(task.reminderTime || '14:00');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedBannerVisible, setSavedBannerVisible] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleToggleSubtask = (subtaskId: string) => {
    setSavedBannerVisible(false);
    setSubtasks((prev) =>
      prev.map((st) => (st.id === subtaskId ? { ...st, completed: !st.completed } : st))
    );
  };

  const handleRemoveSubtask = (subtaskId: string) => {
    setSavedBannerVisible(false);
    setSubtasks((prev) => prev.filter((st) => st.id !== subtaskId));
  };

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed || subtasks.length >= TASK_CONSTRAINTS.MAX_SUBTASKS) return;
    setSavedBannerVisible(false);
    setSubtasks((prev) => [
      ...prev,
      {
        id: generateValidId('sub'),
        title: trimmed.slice(0, TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH),
        completed: false,
      },
    ]);
    setNewSubtaskTitle('');
  };

  const handleApplyTime = () => {
    if (TASK_CONSTRAINTS.REMINDER_PATTERN.test(draftTime)) {
      setReminderTime(draftTime);
      setSavedBannerVisible(false);
    }
    setIsEditingTime(false);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Task title cannot be empty.');
      return;
    }
    setValidationError(null);
    setIsSaving(true);
    try {
      await onSave(task.id, {
        title: trimmedTitle,
        notes,
        completed,
        reminderTime,
        subtasks,
      });
      setSavedBannerVisible(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    await onDelete(task.id);
    onBack();
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Contextual Task Flow Header */}
      <header className="border-b border-outline-variant bg-surface">
        <div className="max-w-3xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-gutter-sm text-on-surface-variant hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded py-gutter-xs transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-label-lg">Back to Today</span>
          </button>
          <span className="font-mono text-mono-md text-outline tabular-nums whitespace-nowrap shrink-0">
            Added {task.addedAtLabel}
          </span>
        </div>
      </header>

      {/* Main Editor Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        <form
          id="task-editor-form"
          onSubmit={handleSubmit}
          className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg"
        >
          {/* Status & Completion Row */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
              <input
                id="editor-completed"
                type="checkbox"
                checked={completed}
                onChange={(e) => {
                  setCompleted(e.target.checked);
                  setSavedBannerVisible(false);
                }}
                className="nocturne-checkbox h-5 w-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              <span id="status-label" className="font-label text-label-lg text-primary">
                {completed ? 'Completed' : 'Mark as completed'}
              </span>
            </label>

            <span
              id="status-pill"
              className={
                completed
                  ? 'inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md transition-colors duration-state-change ease-state-change'
                  : 'inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-surface-container-high text-primary font-label text-label-md transition-colors duration-state-change ease-state-change'
              }
            >
              {completed ? 'Completed' : 'Active'}
            </span>
          </div>

          {/* Task Title Field */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-on-surface-variant">Task title</span>
            <input
              id="editor-title"
              type="text"
              value={title}
              maxLength={TASK_CONSTRAINTS.TITLE_MAX_LENGTH}
              onChange={(e) => {
                setTitle(e.target.value);
                setValidationError(null);
                setSavedBannerVisible(false);
              }}
              placeholder="What needs to be done?"
              className="w-full bg-surface-container-lowest text-primary placeholder:text-outline border border-outline-variant rounded px-gutter-md py-gutter-sm font-headline text-title-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            />
            {validationError && (
              <span className="font-body text-body-md text-error">{validationError}</span>
            )}
          </label>

          {/* Notes Field */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-on-surface-variant">Notes</span>
            <textarea
              id="editor-notes"
              rows={4}
              value={notes}
              maxLength={TASK_CONSTRAINTS.NOTES_MAX_LENGTH}
              onChange={(e) => {
                setNotes(e.target.value);
                setSavedBannerVisible(false);
              }}
              placeholder="Add context, links, or details..."
              className="w-full bg-surface-container-lowest text-on-surface placeholder:text-outline border border-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change resize-y"
            />
          </label>

          {/* Reminder & Schedule Chips */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">Reminder</span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {reminderTime && (
                <span
                  id="reminder-chip"
                  className="inline-flex items-center gap-gutter-xs pl-gutter-md pr-gutter-sm py-gutter-xs rounded-full bg-surface-container-high text-primary border border-outline-variant font-mono text-mono-md tabular-nums"
                >
                  <span>Today, {reminderTime}</span>
                  <button
                    id="remove-reminder-btn"
                    type="button"
                    onClick={() => {
                      setReminderTime('');
                      setSavedBannerVisible(false);
                    }}
                    aria-label={`Remove reminder Today, ${reminderTime}`}
                    className="inline-flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                </span>
              )}

              <button
                id="set-time-btn"
                type="button"
                onClick={() => {
                  setDraftTime(reminderTime || '14:00');
                  setIsEditingTime((prev) => !prev);
                }}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
              >
                <span
                  className="material-symbols-outlined text-body-md text-on-surface-variant"
                  aria-hidden="true"
                >
                  schedule
                </span>
                <span>{reminderTime ? 'Change time' : 'Set time'}</span>
              </button>
            </div>

            {isEditingTime && (
              <div className="mt-gutter-xs p-gutter-md rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <input
                    type="time"
                    value={draftTime}
                    onChange={(e) => setDraftTime(e.target.value)}
                    aria-label="Select reminder time"
                    className="bg-surface-container-low text-primary border border-outline-variant rounded px-gutter-sm py-gutter-xs font-mono text-mono-md tabular-nums focus:border-primary focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {TIME_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraftTime(preset)}
                        className={
                          draftTime === preset
                            ? 'px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-mono text-mono-md tabular-nums'
                            : 'px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface-variant border border-outline-variant hover:text-primary font-mono text-mono-md tabular-nums'
                        }
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={handleApplyTime}
                    className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change ease-state-change"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingTime(false)}
                    className="px-gutter-sm py-gutter-xs rounded text-on-surface-variant hover:text-primary font-label text-label-md"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Subtasks Checklist */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <fieldset className="flex flex-col gap-gutter-sm" id="subtask-list">
              <legend className="font-label text-label-md text-on-surface-variant mb-gutter-xs">
                Subtasks
              </legend>

              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-gutter-sm group">
                  <label className="inline-flex items-center gap-gutter-sm cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={st.completed}
                      onChange={() => handleToggleSubtask(st.id)}
                      className="nocturne-checkbox h-4 w-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    />
                    <span
                      className={
                        st.completed
                          ? 'subtask-text font-body text-body-md text-outline line-through truncate'
                          : 'subtask-text font-body text-body-md text-on-surface truncate'
                      }
                    >
                      {st.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveSubtask(st.id)}
                    aria-label={`Remove subtask ${st.title}`}
                    className="inline-flex items-center justify-center w-7 h-7 rounded text-outline hover:text-primary hover:bg-surface-container-high opacity-75 group-hover:opacity-100 transition-colors duration-state-change ease-state-change shrink-0"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              ))}

              {subtasks.length < TASK_CONSTRAINTS.MAX_SUBTASKS && (
                <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                  <input
                    type="text"
                    value={newSubtaskTitle}
                    maxLength={TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubtask();
                      }
                    }}
                    placeholder="Add a subtask..."
                    aria-label="New subtask title"
                    className="flex-1 bg-surface-container-lowest text-on-surface placeholder:text-outline border border-outline-variant rounded px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    disabled={newSubtaskTitle.trim().length === 0}
                    className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-primary border border-outline-variant hover:bg-surface-bright disabled:opacity-40 font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
                  >
                    Add
                  </button>
                </div>
              )}
            </fieldset>
          </div>

          {/* Action Footer */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-gutter-md pt-gutter-md border-t border-outline-variant">
            {confirmingDelete ? (
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex items-center justify-center bg-error-container text-on-error-container px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error transition-opacity duration-state-change ease-state-change whitespace-nowrap"
                >
                  Confirm delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="inline-flex items-center justify-center text-on-surface-variant hover:text-primary px-gutter-sm py-gutter-sm rounded font-label text-label-md whitespace-nowrap"
                >
                  Keep task
                </button>
              </div>
            ) : (
              <button
                id="delete-task-btn"
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center justify-center bg-error-container text-on-error-container px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error transition-opacity duration-state-change ease-state-change whitespace-nowrap"
              >
                Delete task
              </button>
            )}

            <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center justify-center bg-surface-container-high text-primary border border-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-surface-bright focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
              >
                Cancel
              </button>

              <button
                id="save-task-btn"
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-primary-container disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
              >
                {isSaving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </form>

        {/* Save Confirmation Banner */}
        {savedBannerVisible && (
          <div
            id="save-feedback"
            role="status"
            className="border border-outline-variant bg-surface-container rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
          >
            <span className="font-body text-body-md text-primary">Changes saved to Today.</span>
            <button
              type="button"
              onClick={onBack}
              className="font-label text-label-md text-on-surface-variant hover:text-primary underline whitespace-nowrap shrink-0"
            >
              Return to list
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
