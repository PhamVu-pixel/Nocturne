import type { TaskItem } from '../types';

export function createSeedTasks(ownerId = 'local'): TaskItem[] {
  const baseOrder = 1765300000000;
  return [
    {
      id: 'task-review-pr-214',
      ownerId,
      title: 'Review architecture PR #214',
      notes:
        'Check database migration scripts and verify API rate-limit tests before the afternoon release window.',
      completed: false,
      reminderTime: '14:00',
      addedAtLabel: '09:15',
      subtasks: [
        { id: 'diff', title: 'Read migration diff', completed: true },
        { id: 'suite', title: 'Run local integration suite', completed: false },
        { id: 'approve', title: 'Leave approval comment', completed: false },
      ],
      sortOrder: baseOrder + 700,
    },
    {
      id: 'task-roadmap-notes',
      ownerId,
      title: 'Finalize Q4 product roadmap notes',
      notes: '',
      completed: false,
      reminderTime: '16:30',
      addedAtLabel: '09:20',
      subtasks: [],
      sortOrder: baseOrder + 600,
    },
    {
      id: 'task-espresso-beans',
      ownerId,
      title: 'Pick up espresso beans on 5th',
      notes: '',
      completed: false,
      reminderTime: '18:00',
      addedAtLabel: '10:05',
      subtasks: [],
      sortOrder: baseOrder + 500,
    },
    {
      id: 'task-evening-run',
      ownerId,
      title: '30-minute evening run',
      notes: '',
      completed: false,
      reminderTime: '',
      addedAtLabel: '10:30',
      subtasks: [],
      sortOrder: baseOrder + 400,
    },
    {
      id: 'task-studio-invoice',
      ownerId,
      title: 'Reply to studio invoice email',
      notes: '',
      completed: true,
      reminderTime: '09:30',
      addedAtLabel: '08:45',
      subtasks: [],
      sortOrder: baseOrder + 300,
    },
    {
      id: 'task-dentist-appointment',
      ownerId,
      title: 'Book dentist appointment for next week',
      notes: '',
      completed: true,
      reminderTime: '',
      addedAtLabel: '08:30',
      subtasks: [],
      sortOrder: baseOrder + 200,
    },
    {
      id: 'task-water-plants',
      ownerId,
      title: 'Water indoor plants',
      notes: '',
      completed: true,
      reminderTime: '',
      addedAtLabel: '08:15',
      subtasks: [],
      sortOrder: baseOrder + 100,
    },
  ];
}

export function generateValidId(prefix = 'task'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function formatHeaderDate(date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTitleDate(date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatCurrentTimeLabel(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
