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
    expect(screen.getByText('v0.7.1')).toBeInTheDocument();
    expect(screen.getByText('Upload')).toBeInTheDocument();
    expect(screen.getByText('Select')).toBeInTheDocument();
    expect(screen.getByText('SVG')).toBeInTheDocument();
    expect(screen.getByText('STL')).toBeInTheDocument();
  });

  it('shows the upload zone with Choose image and Choose SVG buttons when no image is loaded', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: 'Choose image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose SVG' })).toBeInTheDocument();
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

  it('jumps directly to SVG step when an SVG is imported and disables Select step', () => {
    render(<App />);

    const svgImage = {
      id: 99,
      name: 'token',
      originalWidth: 100,
      originalHeight: 100,
      width: 200,
      height: 200,
      scale: 1,
      canvas: document.createElement('canvas'),
      imageData: {
        width: 200,
        height: 200,
        data: new Uint8ClampedArray(0),
      } as ImageData,
    } as LoadedImage;
    const rings = [
      [
        { x: 48, y: 48 },
        { x: 148, y: 48 },
        { x: 148, y: 148 },
        { x: 48, y: 148 },
      ],
    ];

    act(() => {
      useStore.getState().setImportedSvg(svgImage, rings);
    });

    expect(useStore.getState().step).toBe('svg');
    expect(screen.getByRole('button', { name: 'Upload' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'STL' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: '← Back to selection' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Show mask')).not.toBeInTheDocument();
  });

  it('opens and closes the version history popup when clicking the version pill', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Version 0.7.1 history' }));

    const dialog = screen.getByRole('dialog', { name: 'Version History' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Beveled edges & board-game size presets')).toBeInTheDocument();
    expect(screen.getByText('Manual contour drawing')).toBeInTheDocument();
    expect(screen.getByText('SVG import, symmetry, flat base cut & rotation')).toBeInTheDocument();
    expect(screen.getByText('Initial board-game tabletop release')).toBeInTheDocument();

    const versions = Array.from(dialog.querySelectorAll('.changelog-version')).map(
      (el) => el.textContent,
    );
    expect(versions).toEqual(['v0.7.1', 'v0.7.0', 'v0.6.0', 'v0.5.0']);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Version History' })).not.toBeInTheDocument();
  });

  it('activates Draw contour with crosshair cursor when clicking Draw contour manually even with an existing mask', () => {
    render(<App />);

    const fakeImage = {
      id: 201,
      name: 'meeple',
      originalWidth: 100,
      originalHeight: 100,
      width: 100,
      height: 100,
      scale: 1,
      canvas: document.createElement('canvas'),
      imageData: {
        width: 100,
        height: 100,
        data: new Uint8ClampedArray(100 * 100 * 4),
      } as ImageData,
    } as LoadedImage;
    const mask = new Uint8Array(100 * 100);
    mask[5050] = 255;

    act(() => {
      useStore.getState().setImage(fakeImage);
      useStore.getState().setMask(mask);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Draw contour manually' }));

    expect(useStore.getState().step).toBe('svg');
    expect(screen.getByLabelText('Draw contour')).toBeChecked();
    const canvas = document.querySelector('canvas.image-canvas');
    expect(canvas).toHaveStyle({ cursor: 'crosshair' });
  });
});
