import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../components/Badge.jsx';
import { TRIAGE_STATUS } from '../constants.js';

describe('Badge Component', () => {
  it('renders both text and icon for EXPIRED (non-color visual indicator)', () => {
    render(<Badge status={TRIAGE_STATUS.EXPIRED} />);
    const badge = screen.getByRole('status');
    expect(badge.textContent).toContain('Expired');
    expect(badge.textContent).toContain('⛔');
  });

  it('renders both text and icon for EXPIRING_SOON', () => {
    render(<Badge status={TRIAGE_STATUS.EXPIRING_SOON} />);
    const badge = screen.getByRole('status');
    expect(badge.textContent).toContain('Expiring Soon');
    expect(badge.textContent).toContain('⚠️');
  });

  it('renders both text and icon for DEAD_STOCK', () => {
    render(<Badge status={TRIAGE_STATUS.DEAD_STOCK} />);
    const badge = screen.getByRole('status');
    expect(badge.textContent).toContain('Dead Stock');
    expect(badge.textContent).toContain('📦');
  });

  it('renders both text and icon for STOCKOUT_RISK', () => {
    render(<Badge status={TRIAGE_STATUS.STOCKOUT_RISK} />);
    const badge = screen.getByRole('status');
    expect(badge.textContent).toContain('Stockout Risk');
    expect(badge.textContent).toContain('🔻');
  });

  it('renders both text and icon for HEALTHY', () => {
    render(<Badge status={TRIAGE_STATUS.HEALTHY} />);
    const badge = screen.getByRole('status');
    expect(badge.textContent).toContain('Healthy');
    expect(badge.textContent).toContain('✅');
  });
});
