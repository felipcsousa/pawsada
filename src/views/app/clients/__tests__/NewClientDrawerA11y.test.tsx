import { expect, test } from '@jest/globals';
import { render, screen, fireEvent } from '@testing-library/react';
import { NewClientDrawer } from '../NewClientDrawer';

// Mock matchMedia
window.matchMedia = window.matchMedia || function() {
  return {
      matches: false,
      addListener: function() {},
      removeListener: function() {}
  };
};

jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

jest.mock('../../../../../app/(app)/(protected)/clients/actions', () => ({
  createClientAction: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

describe('NewClientDrawer A11y', () => {
  it('should associate pet form labels with inputs correctly', () => {
    render(
      <NewClientDrawer open={true} onOpenChange={() => {}} />
    );

    // Add a pet
    const addPetBtn = screen.getByRole('button', { name: /Adicionar Pet/i });
    fireEvent.click(addPetBtn);

    // Verify Name input has the correct label and aria-label
    // Use the aria-label to find the specific pet name input directly since multiple might exist
    const nameInput = screen.getByRole('textbox', { name: 'Nome do pet 1' });
    expect(nameInput).toBeInTheDocument();
    expect(nameInput).toHaveAttribute('id', 'pet-name-0');

    // Verify Notes input has the correct label and aria-label
    const notesInput = screen.getByRole('textbox', { name: 'Observações do pet 1' });
    expect(notesInput).toBeInTheDocument();
    expect(notesInput).toHaveAttribute('id', 'pet-notes-0');
  });
});
