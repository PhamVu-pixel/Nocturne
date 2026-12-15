import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('Nocturne App integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('thêm việc mới và cập nhật bộ đếm', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('4 of 7 remaining')).toBeInTheDocument();

    await user.type(screen.getByLabelText('New task'), 'Mua sữa');
    await user.click(screen.getByRole('button', { name: 'Add task' }));

    expect(screen.getByText('Mua sữa')).toBeInTheDocument();
    expect(screen.getByText('5 of 8 remaining')).toBeInTheDocument();
  });

  it('đánh dấu hoàn thành công việc và cập nhật bộ đếm', async () => {
    const user = userEvent.setup();
    render(<App />);

    const checkbox = screen.getByRole('checkbox', { name: 'Review architecture PR #214' });
    await user.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(screen.getByText('3 of 7 remaining')).toBeInTheDocument();
  });

  it('lọc theo Active / Completed và xoá công việc đã hoàn thành', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Active' }));
    expect(screen.getByText('Review architecture PR #214')).toBeInTheDocument();
    expect(screen.queryByText('Water indoor plants')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.getByText('Water indoor plants')).toBeInTheDocument();
    expect(screen.queryByText('Review architecture PR #214')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.click(screen.getByRole('button', { name: 'Clear completed' }));

    expect(screen.queryByText('Water indoor plants')).not.toBeInTheDocument();
    expect(screen.getByText('4 of 4 remaining')).toBeInTheDocument();
  });

  it('mở trang chi tiết và cập nhật tiêu đề công việc', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: 'Open details for Review architecture PR #214' })
    );

    const titleInput = screen.getByLabelText('Task title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Review architecture PR #215');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByText('Changes saved to Today.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Return to list' }));
    expect(screen.getByText('Review architecture PR #215')).toBeInTheDocument();
  });
});
