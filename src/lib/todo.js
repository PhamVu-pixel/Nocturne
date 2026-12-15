export const MAX_TITLE_LENGTH = 100;

/**
 * Pure task factory enforcing 1..100 character boundary after trimming.
 * @param {string} title
 */
export function createTask(title) {
  if (typeof title !== 'string') {
    throw new Error('Task title must be a string');
  }
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new Error('Task title cannot be empty');
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw new Error(`Task title cannot exceed ${MAX_TITLE_LENGTH} characters`);
  }

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 8);

  return {
    id: `task-${Date.now()}-${rand}`,
    ownerId: 'local',
    title: trimmed,
    notes: '',
    completed: false,
    reminderTime: '',
    addedAtLabel: `${hh}:${mm}`,
    subtasks: [],
    sortOrder: Date.now(),
  };
}

/**
 * @template {{ id: string, completed: boolean }} T
 * @param {T[]} tasks
 * @param {string} id
 * @returns {T[]}
 */
export function toggleTask(tasks, id) {
  return tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
}

/**
 * @template {{ id: string }} T
 * @param {T[]} tasks
 * @param {string} id
 * @returns {T[]}
 */
export function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

/**
 * @template {{ completed: boolean }} T
 * @param {T[]} tasks
 * @param {'all' | 'active' | 'completed'} filter
 * @returns {T[]}
 */
export function filterTasks(tasks, filter) {
  if (filter === 'active') {
    return tasks.filter((task) => !task.completed);
  }
  if (filter === 'completed') {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

/**
 * @template {{ completed: boolean }} T
 * @param {T[]} tasks
 * @returns {number}
 */
export function countRemaining(tasks) {
  return tasks.filter((task) => !task.completed).length;
}

export function loadTasks() {
  return JSON.parse(localStorage.getItem('todos') ?? '[]');
}
