import { expect, test } from '@playwright/test';

test('thêm, hoàn thành và lọc công việc trên trình duyệt thật', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('New task').fill('Nộp báo cáo');
  await page.getByRole('button', { name: 'Add task' }).click();

  await expect(page.getByText('Nộp báo cáo')).toBeVisible();
  await expect(page.getByText('5 of 8 remaining')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Nộp báo cáo' }).check();
  await expect(page.getByText('4 of 8 remaining')).toBeVisible();

  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await expect(page.getByText('Nộp báo cáo')).toBeHidden();

  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.getByText('Nộp báo cáo')).toBeVisible();
});

test('tải lại trang vẫn giữ nguyên dữ liệu đã thêm và trạng thái hoàn thành', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('New task').fill('Kiểm tra lưu trữ sau reload');
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('checkbox', { name: 'Kiểm tra lưu trữ sau reload' }).check();

  await expect(page.getByText('4 of 8 remaining')).toBeVisible();

  await page.reload();

  await expect(page.getByText('Kiểm tra lưu trữ sau reload')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Kiểm tra lưu trữ sau reload' })).toBeChecked();
  await expect(page.getByText('4 of 8 remaining')).toBeVisible();
});
