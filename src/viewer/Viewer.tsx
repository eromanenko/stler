import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Component, useRef, useState } from 'react';
import type { ComponentRef, ErrorInfo, ReactNode } from 'react';
import type * as THREE from 'three';
import { computeCameraFraming } from './camera';

export interface ViewerProps {
  geometry: THREE.BufferGeometry;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ViewerErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is handled by displaying the fallback message so users can still download STL.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="viewer-fallback" role="alert">
          3D preview unavailable in this browser — you can still download the STL.
        </div>
      );
    }
    return this.props.children;
  }
}

export function Viewer({ geometry, widthMm, heightMm, thicknessMm }: ViewerProps) {
  const [wireframe, setWireframe] = useState(false);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);

  const framing = computeCameraFraming(widthMm, heightMm, thicknessMm);

  const handleResetView = () => {
    controlsRef.current?.reset();
  };

  return (
    <div className="viewer-container">
      <ViewerErrorBoundary>
        <Canvas
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          camera={{ position: framing.position, fov: 40, near: 0.1, far: framing.far }}
          dpr={[1, 2]}
        >
          <color attach="background" args={['#12151d']} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[60, 100, 80]} intensity={1.1} />
          <directionalLight position={[-60, -40, -60]} intensity={0.45} />
          <Grid
            position={[0, -0.02, 0]}
            args={[200, 200]}
            cellSize={1}
            cellThickness={0.5}
            cellColor="#2b3242"
            sectionSize={10}
            sectionThickness={1}
            sectionColor="#475569"
            fadeDistance={framing.fadeDistance}
            fadeStrength={1.5}
            infiniteGrid
          />
          <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
            <meshStandardMaterial
              color="#3b82f6"
              roughness={0.45}
              metalness={0.08}
              wireframe={wireframe}
            />
          </mesh>
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.08}
            target={framing.target}
          />
        </Canvas>
      </ViewerErrorBoundary>

      <div className="viewer-overlay-controls">
        <button
          type="button"
          className={wireframe ? 'btn btn-primary btn-sm' : 'btn btn-sm'}
          aria-pressed={wireframe}
          onClick={() => setWireframe((prev) => !prev)}
        >
          Wireframe
        </button>
        <button type="button" className="btn btn-sm" onClick={handleResetView}>
          Reset view
        </button>
      </div>

      <p className="viewer-legend">
        Grid: 1 mm / 10 mm · Drag to orbit · Scroll to zoom · Right-drag to pan
      </p>
    </div>
  );
}

export default Viewer;
