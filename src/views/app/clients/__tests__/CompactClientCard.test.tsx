import React from 'react';
import { render } from '@testing-library/react';
import { CompactClientCard } from '../CompactClientCard';

// Mock dependencies
jest.mock('lucide-react', () => ({
  ChevronRight: () => <svg data-testid="chevron-right" />,
  Dog: () => <svg data-testid="dog-icon" />,
  Cat: () => <svg data-testid="cat-icon" />,
}));

const mockClient = {
  id: '123',
  full_name: 'Maria Silva',
  whatsapp: '11999999999',
  email: 'maria@example.com',
  notes: '',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  pets: [
    { id: '1', name: 'Rex', species: 'dog' as const },
    { id: '2', name: 'Mia', species: 'cat' as const }
  ],
};

describe('CompactClientCard Accessibility', () => {
  it('renders a button element with correct aria attributes', () => {
    const handleOpenDetails = jest.fn();
    const { getByRole } = render(
      <CompactClientCard client={mockClient} onOpenDetails={handleOpenDetails} />
    );

    const button = getByRole('button', { name: 'Ver detalhes do cliente Maria Silva, 2 pets' });
    expect(button).toBeInTheDocument();

    // Check for focus-visible classes
    expect(button).toHaveClass('focus-visible:outline-none');
    expect(button).toHaveClass('focus-visible:ring-2');
  });
});
