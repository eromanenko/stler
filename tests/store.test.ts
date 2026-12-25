import { useStore } from '../src/state/store';

describe('useStore', () => {
  beforeEach(() => {
    useStore.setState({ step: 'upload' });
  });

  it('starts on the upload step and updates via setStep', () => {
    expect(useStore.getState().step).toBe('upload');

    useStore.getState().setStep('select');
    expect(useStore.getState().step).toBe('select');

    useStore.getState().setStep('svg');
    expect(useStore.getState().step).toBe('svg');

    useStore.getState().setStep('stl');
    expect(useStore.getState().step).toBe('stl');
  });
});
