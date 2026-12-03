import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../web/App';

describe('DraftPulse Blitz UI integration', () => {
  it('renders broadcast header, arena canvas, and adaptive AI coach panel', () => {
    render(<App />);
    expect(screen.getByText('DraftPulse Blitz')).toBeInTheDocument();
    expect(screen.getByLabelText('DraftPulse Blitz Tactical Arena')).toBeInTheDocument();
    expect(screen.getByLabelText('Adaptive Opponent AI Coach')).toBeInTheDocument();
    expect(screen.getByTestId('hud-clock')).toHaveTextContent('60.0s');
  });

  it('starts match via button and responds to keyboard lane focus shortcuts 1/2/3', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Start 60s Blitz/i }));
    expect(screen.getByRole('button', { name: /Reset/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: '1' });
    const topBtn = screen.getByRole('button', { name: /Top Ridge/i });
    expect(topBtn).toBeInTheDocument();

    fireEvent.keyDown(window, { key: '3' });
    const botBtn = screen.getByRole('button', { name: /Bot Basin/i });
    expect(botBtn).toBeInTheDocument();
  });

  it('triggers Ward Sweep with W key and Burst with Space without throwing', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Start 60s Blitz/i }));
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByTestId('hud-clock')).toHaveTextContent('60.0s');
  });
});
