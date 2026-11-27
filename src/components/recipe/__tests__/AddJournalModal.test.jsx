import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddJournalModal from '../AddJournalModal';
import { recipeService } from '../../../services/recipeService';

vi.mock('../../../services/recipeService', () => ({
  recipeService: { search: vi.fn() },
}));
vi.mock('../../../services/journalService', () => ({
  journalService: { create: vi.fn(), update: vi.fn() },
}));

function renderModal() {
  return render(
    <AddJournalModal isOpen onClose={() => {}} onSuccess={() => {}} />
  );
}

describe('AddJournalModal recipe search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays recipes from the unwrapped Page response', async () => {
    recipeService.search.mockResolvedValue({
      content: [{ id: 12, title: 'Canh chua cá', imageUrl: null, baseServings: 2 }],
    });

    renderModal();
    await userEvent.type(screen.getByPlaceholderText('Gõ tên công thức...'), 'canh');

    await waitFor(() => expect(screen.getByText('Canh chua cá')).toBeInTheDocument());
  });
});
