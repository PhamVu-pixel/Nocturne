import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  createSeedTasks,
  formatCurrentTimeLabel,
  generateValidId,
} from '../data/seedTasks';
import { sanitizeTaskPayload, type TaskItem } from '../types';

const LOCAL_STORAGE_KEY = 'nocturne_tasks_v1';

function readLocalTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedTasks('local');
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as TaskItem[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fall back to seed tasks if localStorage is corrupted
  }
  const fallback = createSeedTasks('local');
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fallback));
  } catch {
    // Ignore storage quota errors
  }
  return fallback;
}

function writeLocalTasks(tasks: TaskItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
}

export interface UseTasksResult {
  tasks: TaskItem[];
  loading: boolean;
  authReady: boolean;
  user: User | null;
  authNotice: string | null;
  clearAuthNotice: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  addTask: (title: string) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  updateTask: (
    taskId: string,
    updates: Pick<TaskItem, 'title' | 'notes' | 'completed' | 'reminderTime' | 'subtasks'>
  ) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  clearCompleted: () => Promise<void>;
  loadSampleTasks: () => Promise<void>;
}

export function useTasks(): UseTasksResult {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>(() => readLocalTasks());
  const [loading, setLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setTasks(readLocalTasks());
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user?.uid) return;

    setLoading(true);
    const tasksPath = 'tasks';
    const q = query(
      collection(db, tasksPath),
      where('ownerId', '==', user.uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs: TaskItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? user.uid),
            title: String(data.title ?? ''),
            notes: String(data.notes ?? ''),
            completed: Boolean(data.completed),
            reminderTime: String(data.reminderTime ?? ''),
            addedAtLabel: String(data.addedAtLabel ?? '09:00'),
            subtasks: Array.isArray(data.subtasks)
              ? data.subtasks.map((st: Record<string, unknown>) => ({
                  id: String(st.id ?? ''),
                  title: String(st.title ?? ''),
                  completed: Boolean(st.completed),
                }))
              : [],
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
          };
        });
        docs.sort((a, b) => b.sortOrder - a.sortOrder);
        setTasks(docs);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, tasksPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, user?.uid]);

  const signIn = useCallback(async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setAuthNotice('Sign-in could not be completed. Please try again.');
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthNotice(null);
    try {
      await signOutUser();
    } catch {
      setAuthNotice('Unable to sign out right now.');
    }
  }, []);

  const addTask = useCallback(
    async (rawTitle: string) => {
      const title = rawTitle.trim();
      if (!title) return;

      const sanitized = sanitizeTaskPayload({
        title,
        notes: '',
        completed: false,
        reminderTime: '',
        subtasks: [],
      });
      if (!sanitized.title) return;

      const newId = generateValidId('task');
      const addedAtLabel = formatCurrentTimeLabel();
      const sortOrder = Date.now();

      if (!user) {
        const nextTask: TaskItem = {
          id: newId,
          ownerId: 'local',
          title: sanitized.title,
          notes: '',
          completed: false,
          reminderTime: '',
          addedAtLabel,
          subtasks: [],
          sortOrder,
        };
        setTasks((prev) => {
          const updated = [nextTask, ...prev];
          writeLocalTasks(updated);
          return updated;
        });
        return;
      }

      const path = `tasks/${newId}`;
      try {
        await setDoc(doc(db, 'tasks', newId), {
          ownerId: user.uid,
          title: sanitized.title,
          notes: '',
          completed: false,
          reminderTime: '',
          addedAtLabel,
          subtasks: [],
          sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, path);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
    [user]
  );

  const toggleTask = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextCompleted = !target.completed;

      if (!user) {
        setTasks((prev) => {
          const updated = prev.map((t) =>
            t.id === taskId ? { ...t, completed: nextCompleted } : t
          );
          writeLocalTasks(updated);
          return updated;
        });
        return;
      }

      const path = `tasks/${taskId}`;
      try {
        await updateDoc(doc(db, 'tasks', taskId), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, path);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
    [tasks, user]
  );

  const updateTask = useCallback(
    async (
      taskId: string,
      updates: Pick<TaskItem, 'title' | 'notes' | 'completed' | 'reminderTime' | 'subtasks'>
    ) => {
      const sanitized = sanitizeTaskPayload(updates);
      if (!sanitized.title) return;

      if (!user) {
        setTasks((prev) => {
          const updated = prev.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  title: sanitized.title,
                  notes: sanitized.notes,
                  completed: sanitized.completed,
                  reminderTime: sanitized.reminderTime,
                  subtasks: sanitized.subtasks,
                }
              : t
          );
          writeLocalTasks(updated);
          return updated;
        });
        return;
      }

      const path = `tasks/${taskId}`;
      try {
        await updateDoc(doc(db, 'tasks', taskId), {
          title: sanitized.title,
          notes: sanitized.notes,
          completed: sanitized.completed,
          reminderTime: sanitized.reminderTime,
          subtasks: sanitized.subtasks,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, path);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
    [user]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) {
        setTasks((prev) => {
          const updated = prev.filter((t) => t.id !== taskId);
          writeLocalTasks(updated);
          return updated;
        });
        return;
      }

      const path = `tasks/${taskId}`;
      try {
        await deleteDoc(doc(db, 'tasks', taskId));
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.DELETE, path);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
    [user]
  );

  const clearCompleted = useCallback(async () => {
    const completedIds = tasks.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0) return;

    if (!user) {
      setTasks((prev) => {
        const updated = prev.filter((t) => !t.completed);
        writeLocalTasks(updated);
        return updated;
      });
      return;
    }

    const batch = writeBatch(db);
    completedIds.forEach((id) => {
      batch.delete(doc(db, 'tasks', id));
    });
    try {
      await batch.commit();
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, 'tasks');
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  }, [tasks, user]);

  const loadSampleTasks = useCallback(async () => {
    if (!user) {
      const seeded = createSeedTasks('local');
      writeLocalTasks(seeded);
      setTasks(seeded);
      return;
    }

    const seeded = createSeedTasks(user.uid);
    const batch = writeBatch(db);
    seeded.forEach((task) => {
      const docId = generateValidId(task.id);
      batch.set(doc(db, 'tasks', docId), {
        ownerId: user.uid,
        title: task.title,
        notes: task.notes,
        completed: task.completed,
        reminderTime: task.reminderTime,
        addedAtLabel: task.addedAtLabel,
        subtasks: task.subtasks,
        sortOrder: task.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, 'tasks');
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  }, [user]);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  return {
    tasks,
    loading,
    authReady,
    user,
    authNotice,
    clearAuthNotice,
    signIn,
    signOut,
    addTask,
    toggleTask,
    updateTask,
    deleteTask,
    clearCompleted,
    loadSampleTasks,
  };
}
