import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DetailPage } from './DetailPage.js';

const tabs = [
  { id: 'overview', label: 'Example overview', content: <p>Example overview body</p> },
  { id: 'job', label: 'Example job', content: <p>Example job body</p> },
];

describe('DetailPage', () => {
  it('renders the header and the first tab by default', () => {
    render(<DetailPage header={<h1>Example header</h1>} tabs={tabs} tabsLabel="Example sections" />);
    expect(screen.getByRole('heading', { name: 'Example header' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Example overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Example overview body')).toBeInTheDocument();
  });

  it('switches tabs and keeps the aside once, in the selected panel', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DetailPage header={<h1>Example header</h1>} tabs={tabs} value="overview" onChange={onChange} aside={<p>Example aside</p>} layout="aside" />,
    );
    expect(container.querySelectorAll('.rds-detail-page__side')).toHaveLength(1);
    fireEvent.click(screen.getByRole('tab', { name: 'Example job' }));
    expect(onChange).toHaveBeenCalledWith('job');
    expect(container.querySelectorAll('.rds-detail-page__side')).toHaveLength(1);
    expect(screen.getByText('Example job body')).toBeInTheDocument();
  });

  it('defaults to the aside layout', () => {
    const { container } = render(<DetailPage header={<h1>Example header</h1>} tabs={tabs} aside={<p>Example aside</p>} />);
    expect(container.querySelector('.rds-detail-page--aside')).not.toBeNull();
    expect(container.querySelector('.rds-detail-page--stacked')).toBeNull();
  });

  it('without tabs renders children beside the aside', () => {
    render(<DetailPage header={<h1>Example header</h1>} aside={<p>Example aside</p>}>Example body</DetailPage>);
    expect(screen.getByText('Example body')).toBeInTheDocument();
    expect(screen.getByText('Example aside')).toBeInTheDocument();
  });
});
