'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';

function InteractiveSphere() {
  const groupRef = useRef();
  const { mouse, viewport } = useThree();

  const particlesCount = 300;
  const positions = useMemo(() => {
    const positions = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount; i++) {
      const phi = Math.acos(-1 + (2 * i) / particlesCount);
      const theta = Math.sqrt(particlesCount * Math.PI) * phi;
      const r = 2.5;
      positions[i * 3] = r * Math.cos(theta) * Math.sin(phi);
      positions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    return positions;
  }, []);

  const lines = useMemo(() => {
    const lines = [];
    const threshold = 1.0;
    for (let i = 0; i < particlesCount; i++) {
      for (let j = i + 1; j < particlesCount; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < threshold) {
          lines.push(
            positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
            positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]
          );
        }
      }
    }
    return new Float32Array(lines);
  }, [positions]);

  useFrame(() => {
    if (!groupRef.current) return;
    const targetX = (mouse.x * viewport.width) / 10;
    const targetY = (mouse.y * viewport.height) / 10;

    groupRef.current.rotation.y += 0.002;
    groupRef.current.rotation.x += 0.001;
    groupRef.current.rotation.x += (targetY - groupRef.current.rotation.x) * 0.05;
    groupRef.current.rotation.y += (targetX - groupRef.current.rotation.y) * 0.05;
  });

  return (
    <group ref={groupRef}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={particlesCount} array={positions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.08} color="#a855f7" transparent opacity={0.8} />
      </points>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={lines.length / 3} array={lines} itemSize={3} />
        </bufferGeometry>
        <lineBasicMaterial color="#d8b4fe" transparent opacity={0.15} />
      </lineSegments>
    </group>
  );
}

export default function NetworkSphere({ compact = false }) {
  const [mounted, setMounted] = useState(false);
  const height = compact ? '400px' : '600px';

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className={`network-sphere ${compact ? 'network-sphere-compact' : ''}`} style={{ height, width: '100%', cursor: 'pointer', zIndex: 10, position: 'relative' }}>
      {mounted && (
        <Canvas camera={{ position: [0, 0, 6], fov: 60 }} gl={{ alpha: true }}>
          <ambientLight intensity={0.5} />
          <InteractiveSphere />
        </Canvas>
      )}
    </div>
  );
}
