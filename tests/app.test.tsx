import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/app/App';
import { useStore } from '../src/state/store';
import type { LoadedImage } from '../src/state/store';

describe('App', () => {
  beforeEach(() => {
    useStore.getState().reset();
  });

  it('renders STLer heading and workflow steps', () => {
    render(<App />);
    expect(screen.getByText('STLer')).toBeInTheDocument();
    expect(screen.getByText('v0.5.0')).toBeInTheDocument();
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

  it('gates workflow step buttons by image and mask state', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: 'Upload' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'STL' })).toBeDisabled();

    const fakeImage = {
      id: 1,
      name: 'meeple',
      originalWidth: 10,
      originalHeight: 10,
      width: 10,
      height: 10,
      scale: 1,
      canvas: document.createElement('canvas'),
      imageData: {
        width: 10,
        height: 10,
        data: new Uint8ClampedArray(10 * 10 * 4),
      } as ImageData,
    } as LoadedImage;

    act(() => {
      useStore.getState().setImage(fakeImage);
    });

    expect(screen.getByRole('button', { name: 'Select' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'STL' })).toBeDisabled();

    const mask = new Uint8Array(10 * 10);
    mask[55] = 255;
    act(() => {
      useStore.getState().setMask(mask);
    });

    expect(screen.getByRole('button', { name: 'SVG' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'STL' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'SVG' }));
    expect(useStore.getState().step).toBe('svg');
  });

  it('opens and closes the version history popup when clicking the version pill', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Version 0.5.0 history' }));

    expect(screen.getByRole('dialog', { name: 'Version History' })).toBeInTheDocument();
    expect(screen.getByText('Initial board-game tabletop release')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Version History' })).not.toBeInTheDocument();
  });
});
