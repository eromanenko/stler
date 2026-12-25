import { render, screen } from '@testing-library/react';
import App from '../src/app/App';
import { useStore } from '../src/state/store';

describe('App', () => {
  beforeEach(() => {
    useStore.getState().reset();
  });

  it('renders STLer heading and workflow steps', () => {
    render(<App />);
    expect(screen.getByText('STLer')).toBeInTheDocument();
    expect(screen.getByText('Upload')).toBeInTheDocument();
    expect(screen.getByText('Select')).toBeInTheDocument();
    expect(screen.getByText('SVG')).toBeInTheDocument();
    expect(screen.getByText('STL')).toBeInTheDocument();
  });

  it('shows the upload zone with Choose image button when no image is loaded', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: 'Choose image' })).toBeInTheDocument();
  });

  it('renders example image buttons in the upload zone', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: 'Example: Blue icon' })).toBeInTheDocument();
  });
});
