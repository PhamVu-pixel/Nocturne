import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TaskDetailView } from './components/TaskDetailView';
import { TaskListView } from './components/TaskListView';
import { formatTitleDate } from './data/seedTasks';
import { useTasks } from './hooks/useTasks';

function NocturneApp() {
  const {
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
  } = useTasks();

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const selectedTask = selectedTaskId
    ? tasks.find((t) => t.id === selectedTaskId) ?? null
    : null;

  useEffect(() => {
    document.title = selectedTask
      ? 'Task Detail & Editor — Nocturne'
      : `${formatTitleDate(new Date())} — Nocturne`;
  }, [selectedTask]);

  if (selectedTask) {
    return (
      <TaskDetailView
        key={selectedTask.id}
        task={selectedTask}
        onBack={() => setSelectedTaskId(null)}
        onSave={updateTask}
        onDelete={deleteTask}
      />
    );
  }

  return (
    <TaskListView
      tasks={tasks}
      loading={loading}
      user={user}
      authReady={authReady}
      authNotice={authNotice}
      onDismissNotice={clearAuthNotice}
      onSignIn={signIn}
      onSignOut={signOut}
      onAddTask={addTask}
      onToggleTask={toggleTask}
      onClearCompleted={clearCompleted}
      onOpenTask={(id) => setSelectedTaskId(id)}
      onLoadSampleTasks={loadSampleTasks}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NocturneApp />
    </ErrorBoundary>
  );
}
