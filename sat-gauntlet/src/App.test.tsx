import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App shell', () => {
  it('identifies the unofficial advanced practice app without implying an official score', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'SAT Gauntlet 11–15' })).toBeVisible();
    expect(screen.getByText(/unofficial advanced practice/i)).toBeVisible();
    expect(screen.queryByText(/official score/i)).not.toBeInTheDocument();
  });
});
