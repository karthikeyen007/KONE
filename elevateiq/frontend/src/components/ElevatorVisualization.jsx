import { Canvas, useFrame } from '@react-three/fiber';
import { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';

function ElevatorShaft({ floors = 10 }) {
  const shaftGeom = new THREE.BoxGeometry(1.2, floors * 0.8, 0.1);
  return (
    <>
      {/* Left rail */}
      <mesh position={[-0.5, 0, 0]}>
        <boxGeometry args={[0.05, floors * 0.8, 0.05]} />
        <meshStandardMaterial color="#1a2a4a" />
      </mesh>
      {/* Right rail */}
      <mesh position={[0.5, 0, 0]}>
        <boxGeometry args={[0.05, floors * 0.8, 0.05]} />
        <meshStandardMaterial color="#1a2a4a" />
      </mesh>
      {/* Floor markers */}
      {Array.from({ length: floors }).map((_, i) => (
        <mesh key={i} position={[0, (i - floors / 2) * 0.8, 0]}>
          <boxGeometry args={[1.1, 0.02, 0.05]} />
          <meshStandardMaterial color="#0d1627" />
        </mesh>
      ))}
    </>
  );
}

function ElevatorCar({ targetFloor, totalFloors, healthScore }) {
  const meshRef = useRef();
  const [currentY, setCurrentY] = useState(0);

  // Color based on health
  const color = healthScore < 50 ? '#ff4757' : healthScore < 75 ? '#f5a623' : '#22d989';
  const emissive = healthScore < 50 ? '#ff1a2e' : healthScore < 75 ? '#d4850a' : '#0aad5e';

  const targetY = (targetFloor - 1 - (totalFloors / 2)) * 0.8;

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const curr = meshRef.current.position.y;
    const diff = targetY - curr;
    if (Math.abs(diff) > 0.01) {
      meshRef.current.position.y += diff * delta * 3;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0.1]}>
      <boxGeometry args={[0.8, 0.6, 0.2]} />
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.3} />
    </mesh>
  );
}

export default function ElevatorVisualization({ elevator }) {
  if (!elevator) return null;
  const floors = elevator.floor_count || 10;

  return (
    <div style={{ height: 320, borderRadius: 'var(--radius)', overflow: 'hidden', background: '#070f20' }}>
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.4} />
        <pointLight position={[3, 3, 3]} intensity={0.8} color="#4f7fff" />
        <pointLight position={[-3, -3, 3]} intensity={0.5} color="#7c3aed" />

        <ElevatorShaft floors={floors} />
        <ElevatorCar
          targetFloor={elevator.current_floor || 1}
          totalFloors={floors}
          healthScore={elevator.health_score || 100}
        />
      </Canvas>

      {/* Overlay info */}
      <div style={{
        position: 'relative', marginTop: -60, padding: '8px 14px',
        display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-secondary)',
        background: 'linear-gradient(transparent, rgba(7,15,32,0.95))', borderRadius: '0 0 var(--radius) var(--radius)'
      }}>
        <span>Floor <strong style={{ color: 'var(--accent-light)' }}>{elevator.current_floor}</strong> / {floors}</span>
        <span>Door <strong style={{ color: elevator.door_status === 'open' ? 'var(--warning)' : 'var(--healthy)' }}>
          {elevator.door_status}
        </strong></span>
        <span>Speed <strong style={{ color: 'var(--text-primary)' }}>{elevator.speed_ms?.toFixed(1) || 0} m/s</strong></span>
      </div>
    </div>
  );
}
