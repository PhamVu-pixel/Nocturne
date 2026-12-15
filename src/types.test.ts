import { describe, expect, it } from 'vitest';
import { createSeedTasks, formatCurrentTimeLabel, generateValidId } from './data/seedTasks';
import { sanitizeTaskPayload, TASK_CONSTRAINTS } from './types';

describe('sanitizeTaskPayload', () => {
  it('trims title, validates reminderTime, and keeps valid subtasks', () => {
    const result = sanitizeTaskPayload({
      title: '  Review PR  ',
      notes: 'Some notes',
      completed: true,
      reminderTime: '14:30',
      subtasks: [
        { id: 'sub-1', title: '  Check tests  ', completed: false },
        { id: 'invalid id!', title: 'Should be dropped', completed: false },
        { id: 'sub-2', title: '   ', completed: true },
      ],
    });

    expect(result).toEqual({
      title: 'Review PR',
      notes: 'Some notes',
      completed: true,
      reminderTime: '14:30',
      subtasks: [{ id: 'sub-1', title: 'Check tests', completed: false }],
    });
  });

  it('clears invalid reminder times and enforces subtask cap', () => {
    const manySubtasks = Array.from({ length: TASK_CONSTRAINTS.MAX_SUBTASKS + 5 }, (_, i) => ({
      id: `sub-${i}`,
      title: `Subtask ${i}`,
      completed: false,
    }));

    const result = sanitizeTaskPayload({
      title: 'A'.repeat(TASK_CONSTRAINTS.TITLE_MAX_LENGTH + 25),
      notes: 'B'.repeat(TASK_CONSTRAINTS.NOTES_MAX_LENGTH + 25),
      completed: false,
      reminderTime: '25:99',
      subtasks: manySubtasks,
    });

    expect(result.title).toHaveLength(TASK_CONSTRAINTS.TITLE_MAX_LENGTH);
    expect(result.notes).toHaveLength(TASK_CONSTRAINTS.NOTES_MAX_LENGTH);
    expect(result.reminderTime).toBe('');
    expect(result.subtasks).toHaveLength(TASK_CONSTRAINTS.MAX_SUBTASKS);
  });
});

describe('seedTasks helpers', () => {
  it('creates seed tasks scoped to the given ownerId', () => {
    const tasks = createSeedTasks('user-123');
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.every((t) => t.ownerId === 'user-123')).toBe(true);
  });

  it('generates valid task IDs and HH:MM time labels', () => {
    const id = generateValidId('task');
    expect(TASK_CONSTRAINTS.ID_PATTERN.test(id)).toBe(true);

    const time = formatCurrentTimeLabel(new Date(2026, 0, 1, 9, 5));
    expect(time).toBe('09:05');
  });
});
