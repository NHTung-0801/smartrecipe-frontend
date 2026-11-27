import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AddGroceryItemModal from '../AddGroceryItemModal';

vi.mock('../../ui/IngredientAutocomplete', () => ({
  default: ({ defaultValue }) => <div data-testid="ingredient">{defaultValue?.id}</div>,
}));
vi.mock('../../ui/UnitAutocomplete', () => ({
  default: () => <div />,
}));
vi.mock('../../../services/ingredientService', () => ({
  aisleService: { getAll: vi.fn().mockResolvedValue({ data: [] }) },
  ingredientService: { createQuick: vi.fn() },
}));

describe('AddGroceryItemModal', () => {
  it('keeps the nested ingredient id when editing a grocery item', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AddGroceryItemModal
        isOpen
        onClose={() => {}}
        onSubmit={() => {}}
        editingItem={{
          id: 50,
          ingredient: { id: 42, name: 'Dầu ăn', baseUnit: 'ml' },
          totalNeeded: 250,
          unit: 'ml',
        }}
        />
      </QueryClientProvider>
    );

    expect(screen.getByTestId('ingredient')).toHaveTextContent('42');
  });
});
