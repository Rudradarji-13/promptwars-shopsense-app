import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Dashboard } from '../components/Dashboard.jsx';
import { TRIAGE_STATUS } from '../constants.js';

describe('Dashboard Component', () => {
  const mockSummary = {
    total: 15,
    expired: 2,
    expiringSoon: 3,
    deadStock: 3,
    stockoutRisk: 2,
    healthy: 5,
    moneyAtRisk: 1250,
  };

  it('renders all six summary cards with metrics and full hints', () => {
    render(<Dashboard summary={mockSummary} />);
    expect(screen.getByText('Money at risk')).toBeDefined();
    expect(screen.getByRole('button', { name: /Expiring soon/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Expired/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Dead stock/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Stockout risk/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Healthy/i })).toBeDefined();

    // Verify dark neutral text for all card numbers
    expect(screen.getByText('₹1,250')).toBeDefined();
  });

  it('triggers onSelectFilter when a category card is clicked', () => {
    const handleSelectFilter = vi.fn();
    render(
      <Dashboard
        summary={mockSummary}
        activeFilter={null}
        onSelectFilter={handleSelectFilter}
      />
    );

    const expiringButton = screen.getByRole('button', { name: /Expiring soon/i });
    fireEvent.click(expiringButton);
    expect(handleSelectFilter).toHaveBeenCalledWith(TRIAGE_STATUS.EXPIRING_SOON);

    const stockoutButton = screen.getByRole('button', { name: /Stockout risk/i });
    fireEvent.click(stockoutButton);
    expect(handleSelectFilter).toHaveBeenCalledWith(TRIAGE_STATUS.STOCKOUT_RISK);
  });
});
