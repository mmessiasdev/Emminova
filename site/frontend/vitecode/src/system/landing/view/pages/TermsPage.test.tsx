import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TermsPage from './TermsPage';

vi.mock('@landing/view/themes/LandingPageLayout', () => ({
  LandingPageLayout: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

describe('TermsPage', () => {
  it('renders the editable terms document', () => {
    render(<TermsPage />);

    expect(screen.getByRole('heading', { name: 'Termos de Uso' })).toBeInTheDocument();
    expect(screen.getByText(/aceitar estes termos/i)).toBeInTheDocument();
  });
});
