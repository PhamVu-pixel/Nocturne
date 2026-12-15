import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Footer } from './Footer';

describe('Footer', () => {
  it('renders designer attribution and current year copyright', () => {
    const currentYear = new Date().getFullYear();
    render(<Footer />);

    expect(screen.getByText('Design by Pham Vu - 24522040')).toBeInTheDocument();
    expect(screen.getByText(`© ${currentYear} Nocturne. All rights reserved.`)).toBeInTheDocument();
  });
});
