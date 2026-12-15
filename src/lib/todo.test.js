import { beforeEach, describe, expect, it } from 'vitest';
import {
  countRemaining,
  createTask,
  filterTasks,
  loadTasks,
  removeTask,
  toggleTask,
} from './todo';

describe('createTask', () => {
  it('từ chối tên rỗng (0 ký tự)', () => {
    expect(() => createTask('')).toThrow();
  });

  it('từ chối tên chỉ có khoảng trắng', () => {
    expect(() => createTask('   ')).toThrow();
  });

  it('chấp nhận tên đúng 1 ký tự (giá trị biên dưới)', () => {
    const task = createTask('a');
    expect(task.title).toBe('a');
    expect(task.completed).toBe(false);
    expect(task.id).toBeTruthy();
  });

  it('chấp nhận tên đúng 100 ký tự và loại bỏ khoảng trắng thừa', () => {
    const task = createTask(`  ${'a'.repeat(100)}  `);
    expect(task.title).toHaveLength(100);
  });

  it('từ chối tên 101 ký tự (vượt quá giới hạn)', () => {
    expect(() => createTask('a'.repeat(101))).toThrow();
  });
});

describe('toggleTask & removeTask', () => {
  const sample = [
    { id: '1', title: 'Task 1', completed: false },
    { id: '2', title: 'Task 2', completed: true },
  ];

  it('đảo trạng thái completed mà không sửa mảng gốc', () => {
    const next = toggleTask(sample, '1');
    expect(next[0].completed).toBe(true);
    expect(next[1].completed).toBe(true);
    expect(sample[0].completed).toBe(false);
  });

  it('xoá đúng công việc theo id', () => {
    const next = removeTask(sample, '1');
    expect(next).toHaveLength(1);
    expect(next[0].id).toBe('2');
  });
});

describe('filterTasks & countRemaining', () => {
  const sample = [
    { id: '1', title: 'A', completed: false },
    { id: '2', title: 'B', completed: true },
    { id: '3', title: 'C', completed: false },
  ];

  it('lọc đúng theo all, active, completed', () => {
    expect(filterTasks(sample, 'all')).toHaveLength(3);
    expect(filterTasks(sample, 'active').map((t) => t.id)).toEqual(['1', '3']);
    expect(filterTasks(sample, 'completed').map((t) => t.id)).toEqual(['2']);
  });

  it('đếm chính xác số công việc chưa hoàn thành', () => {
    expect(countRemaining(sample)).toBe(2);
    expect(countRemaining([])).toBe(0);
  });
});

describe('loadTasks', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('trả về mảng rỗng khi localStorage chưa có dữ liệu', () => {
    expect(loadTasks()).toEqual([]);
  });

  it('đọc và parse dữ liệu đã lưu trong localStorage', () => {
    localStorage.setItem('todos', JSON.stringify([{ id: '1', title: 'Test', completed: false }]));
    expect(loadTasks()).toEqual([{ id: '1', title: 'Test', completed: false }]);
  });

  it('ném lỗi khi dữ liệu trong localStorage không phải JSON hợp lệ', () => {
    localStorage.setItem('todos', '{invalid-json');
    expect(() => loadTasks()).toThrow();
  });
});
