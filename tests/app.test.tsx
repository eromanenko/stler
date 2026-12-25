import { render, screen } from '@testing-library/react';
import App from '../src/app/App';

describe('App', () => {
  it('renders STLer heading and workflow steps', () => {
    render(<App />);
    expect(screen.getByText('STLer')).toBeInTheDocument();
    expect(screen.getByText('Upload')).toBeInTheDocument();
    expect(screen.getByText('Select')).toBeInTheDocument();
    expect(screen.getByText('SVG')).toBeInTheDocument();
    expect(screen.getByText('STL')).toBeInTheDocument();
  });
});
