import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Link, Route, Routes } from 'react-router-dom';
import ScrollToTop from '../ScrollToTop';

describe('ScrollToTop', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  it('resets scroll position to top when navigating from home to a recipe detail page', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Link to="/recipes/60017">Mở công thức</Link>} />
          <Route path="/recipes/:id" element={<div>Chi tiết công thức</div>} />
        </Routes>
      </MemoryRouter>
    );

    window.scrollTo.mockClear();

    fireEvent.click(screen.getByText('Mở công thức'));

    expect(screen.getByText('Chi tiết công thức')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('resets scroll position when switching from one recipe to another', () => {
    render(
      <MemoryRouter initialEntries={['/recipes/60017']}>
        <ScrollToTop />
        <Routes>
          <Route path="/recipes/60017" element={<Link to="/recipes/60018">Món tương tự</Link>} />
          <Route path="/recipes/60018" element={<div>Công thức 60018</div>} />
        </Routes>
      </MemoryRouter>
    );

    window.scrollTo.mockClear();

    fireEvent.click(screen.getByText('Món tương tự'));

    expect(screen.getByText('Công thức 60018')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('does not override scroll when navigating to a URL hash anchor', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Link to="/recipes/60017#comments">Xem bình luận</Link>} />
          <Route path="/recipes/:id" element={<div>Chi tiết có hash</div>} />
        </Routes>
      </MemoryRouter>
    );

    window.scrollTo.mockClear();

    fireEvent.click(screen.getByText('Xem bình luận'));

    expect(screen.getByText('Chi tiết có hash')).toBeInTheDocument();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});
