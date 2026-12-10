export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  completed: boolean;
  reminderTime: string;
  addedAtLabel: string;
  subtasks: Subtask[];
  sortOrder: number;
}

export type TaskFilter = 'all' | 'active' | 'completed';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const TASK_CONSTRAINTS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX_LENGTH: 128,
  TITLE_MIN_LENGTH: 1,
  TITLE_MAX_LENGTH: 200,
  NOTES_MAX_LENGTH: 4000,
  REMINDER_PATTERN: /^(|([01][0-9]|2[0-3]):[0-5][0-9])$/,
  REMINDER_MAX_LENGTH: 10,
  ADDED_AT_MAX_LENGTH: 16,
  MAX_SUBTASKS: 30,
  SUBTASK_ID_MAX_LENGTH: 64,
  SUBTASK_TITLE_MAX_LENGTH: 200,
} as const;

export function sanitizeTaskPayload(
  input: Pick<TaskItem, 'title' | 'notes' | 'completed' | 'reminderTime' | 'subtasks'>
): Pick<TaskItem, 'title' | 'notes' | 'completed' | 'reminderTime' | 'subtasks'> {
  const cleanTitle = input.title.trim().slice(0, TASK_CONSTRAINTS.TITLE_MAX_LENGTH);
  const cleanNotes = input.notes.slice(0, TASK_CONSTRAINTS.NOTES_MAX_LENGTH);
  const cleanReminder = TASK_CONSTRAINTS.REMINDER_PATTERN.test(input.reminderTime)
    ? input.reminderTime
    : '';
  const cleanSubtasks = input.subtasks
    .filter((s) => s.title.trim().length > 0 && TASK_CONSTRAINTS.ID_PATTERN.test(s.id))
    .slice(0, TASK_CONSTRAINTS.MAX_SUBTASKS)
    .map((s) => ({
      id: s.id.slice(0, TASK_CONSTRAINTS.SUBTASK_ID_MAX_LENGTH),
      title: s.title.trim().slice(0, TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH),
      completed: Boolean(s.completed),
    }));

  return {
    title: cleanTitle,
    notes: cleanNotes,
    completed: Boolean(input.completed),
    reminderTime: cleanReminder,
    subtasks: cleanSubtasks,
  };
}
