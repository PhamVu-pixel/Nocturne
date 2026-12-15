import { act, renderHook, waitFor } from '@testing-library/react';
import type { User } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  let authCallback: ((user: User | null) => void) | null = null;
  let snapshotCallback: ((snap: { docs: Array<{ id: string; data: () => Record<string, unknown> }> }) => void) | null = null;
  let snapshotErrorCallback: ((err: Error) => void) | null = null;

  const batchDelete = vi.fn();
  const batchSet = vi.fn();
  const batchCommit = vi.fn().mockResolvedValue(undefined);

  return {
    setAuthCallback: (cb: ((user: User | null) => void) | null) => {
      authCallback = cb;
    },
    emitAuth: (user: User | null) => {
      authCallback?.(user);
    },
    setSnapshotCallbacks: (
      onNext: typeof snapshotCallback,
      onError: typeof snapshotErrorCallback
    ) => {
      snapshotCallback = onNext;
      snapshotErrorCallback = onError;
    },
    emitSnapshot: (docs: Array<{ id: string; data: () => Record<string, unknown> }>) => {
      snapshotCallback?.({ docs });
    },
    emitSnapshotError: (err: Error) => {
      snapshotErrorCallback?.(err);
    },
    signInWithGoogle: vi.fn().mockResolvedValue(undefined),
    signOutUser: vi.fn().mockResolvedValue(undefined),
    setDoc: vi.fn().mockResolvedValue(undefined),
    updateDoc: vi.fn().mockResolvedValue(undefined),
    deleteDoc: vi.fn().mockResolvedValue(undefined),
    batchDelete,
    batchSet,
    batchCommit,
  };
});

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth, cb: (user: User | null) => void) => {
    mocks.setAuthCallback(cb);
    cb(null);
    return vi.fn();
  }),
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, path: string) => ({ path })),
  doc: vi.fn((_db, col: string, id: string) => ({ path: `${col}/${id}`, id })),
  where: vi.fn(() => ({})),
  limit: vi.fn(() => ({})),
  query: vi.fn(() => ({})),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
  onSnapshot: vi.fn((_q, onNext, onError) => {
    mocks.setSnapshotCallbacks(onNext, onError);
    return vi.fn();
  }),
  setDoc: (...args: unknown[]) => mocks.setDoc(...args),
  updateDoc: (...args: unknown[]) => mocks.updateDoc(...args),
  deleteDoc: (...args: unknown[]) => mocks.deleteDoc(...args),
  writeBatch: vi.fn(() => ({
    delete: mocks.batchDelete,
    set: mocks.batchSet,
    commit: mocks.batchCommit,
  })),
}));

vi.mock('../firebase', () => ({
  auth: { currentUser: null },
  db: {},
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: (err: unknown, op: string, path: string | null) => {
    throw new Error(
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
        operationType: op,
        path,
      })
    );
  },
  signInWithGoogle: () => mocks.signInWithGoogle(),
  signOutUser: () => mocks.signOutUser(),
}));

import { useTasks } from './useTasks';

describe('useTasks', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('seeds local tasks on first load and recovers from corrupted localStorage', () => {
    localStorage.setItem('nocturne_tasks_v1', '{broken-json');
    const { result } = renderHook(() => useTasks());

    expect(result.current.authReady).toBe(true);
    expect(result.current.tasks).toHaveLength(7);
    expect(JSON.parse(localStorage.getItem('nocturne_tasks_v1')!)).toHaveLength(7);
  });

  it('supports local CRUD operations and persists to localStorage', async () => {
    const { result } = renderHook(() => useTasks());
    const initialCount = result.current.tasks.length;

    await act(async () => {
      await result.current.addTask('   ');
    });
    expect(result.current.tasks).toHaveLength(initialCount);

    await act(async () => {
      await result.current.addTask('New local task');
    });
    expect(result.current.tasks).toHaveLength(initialCount + 1);
    const added = result.current.tasks[0];
    expect(added.title).toBe('New local task');

    await act(async () => {
      await result.current.toggleTask(added.id);
    });
    expect(result.current.tasks[0].completed).toBe(true);

    await act(async () => {
      await result.current.updateTask(added.id, {
        title: 'Edited local task',
        notes: 'Notes here',
        completed: false,
        reminderTime: '18:00',
        subtasks: [{ id: 's1', title: 'Sub 1', completed: true }],
      });
    });
    expect(result.current.tasks[0]).toMatchObject({
      title: 'Edited local task',
      notes: 'Notes here',
      completed: false,
      reminderTime: '18:00',
    });

    await act(async () => {
      await result.current.deleteTask(added.id);
    });
    expect(result.current.tasks).toHaveLength(initialCount);

    await act(async () => {
      await result.current.clearCompleted();
    });
    expect(result.current.tasks.every((t) => !t.completed)).toBe(true);

    await act(async () => {
      await result.current.loadSampleTasks();
    });
    expect(result.current.tasks).toHaveLength(7);
  });

  it('handles sign-in and sign-out notices cleanly', async () => {
    const { result } = renderHook(() => useTasks());

    mocks.signInWithGoogle.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' });
    await act(async () => {
      await result.current.signIn();
    });
    expect(result.current.authNotice).toBeNull();

    mocks.signInWithGoogle.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
    await act(async () => {
      await result.current.signIn();
    });
    expect(result.current.authNotice).toBe('Sign-in could not be completed. Please try again.');

    act(() => {
      result.current.clearAuthNotice();
    });
    expect(result.current.authNotice).toBeNull();

    mocks.signOutUser.mockRejectedValueOnce(new Error('signOut failed'));
    await act(async () => {
      await result.current.signOut();
    });
    expect(result.current.authNotice).toBe('Unable to sign out right now.');
  });

  it('syncs and sorts Firestore tasks when authenticated', async () => {
    const { result } = renderHook(() => useTasks());
    const fakeUser = { uid: 'user-42', email: 'test@example.com' } as User;

    act(() => {
      mocks.emitAuth(fakeUser);
    });
    expect(result.current.loading).toBe(true);

    act(() => {
      mocks.emitSnapshot([
        {
          id: 'doc-1',
          data: () => ({
            ownerId: 'user-42',
            title: 'Older task',
            notes: '',
            completed: false,
            reminderTime: '',
            addedAtLabel: '08:00',
            subtasks: [],
            sortOrder: 100,
          }),
        },
        {
          id: 'doc-2',
          data: () => ({
            ownerId: 'user-42',
            title: 'Newer task',
            notes: '',
            completed: true,
            reminderTime: '12:30',
            addedAtLabel: '10:00',
            subtasks: [],
            sortOrder: 200,
          }),
        },
      ]);
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.tasks.map((t) => t.id)).toEqual(['doc-2', 'doc-1']);

    await act(async () => {
      await result.current.addTask('Cloud task');
      await result.current.toggleTask('doc-1');
      await result.current.deleteTask('doc-1');
      await result.current.clearCompleted();
    });

    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    expect(mocks.updateDoc).toHaveBeenCalledWith(
      { path: 'tasks/doc-1', id: 'doc-1' },
      expect.objectContaining({ completed: true })
    );
    expect(mocks.deleteDoc).toHaveBeenCalledWith({ path: 'tasks/doc-1', id: 'doc-1' });
    expect(mocks.batchDelete).toHaveBeenCalledWith({ path: 'tasks/doc-2', id: 'doc-2' });
    expect(mocks.batchCommit).toHaveBeenCalledTimes(1);
  });
});
