import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AiRecipeCard from '../AiRecipeCard';

describe('AiRecipeCard', () => {
  it('hiển thị tổng thời gian từ đúng các trường của AI API', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AiRecipeCard
            data={{
              title: 'Trứng xào cà chua',
              difficulty: 'EASY',
              prepTime: 10,
              cookTime: 15,
              ingredients: [],
              steps: [],
            }}
            logId={1}
            onCancel={() => {}}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText('25 phút')).toBeInTheDocument();
  });
});
