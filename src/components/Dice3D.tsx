import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const FACE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

// Three.js BoxGeometry material order: [+X, -X, +Y, -Y, +Z, -Z]
const BOX_FACE_VALUES = [3, 4, 2, 5, 1, 6];

function getFaceQuaternion(value: number, tiltZRad: number): THREE.Quaternion {
  const faceEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  switch (value) {
    case 1:
      faceEuler.set(0, 0, 0);
      break;
    case 6:
      faceEuler.set(0, Math.PI, 0);
      break;
    case 3:
      faceEuler.set(0, -Math.PI / 2, 0);
      break;
    case 4:
      faceEuler.set(0, Math.PI / 2, 0);
      break;
    case 2:
      faceEuler.set(Math.PI / 2, 0, 0);
      break;
    case 5:
      faceEuler.set(-Math.PI / 2, 0, 0);
      break;
  }
  const faceQ = new THREE.Quaternion().setFromEuler(faceEuler);
  const tiltQ = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.28, -0.24, tiltZRad, 'YXZ')
  );
  return tiltQ.multiply(faceQ);
}

function randomUnitAxis(): THREE.Vector3 {
  const v = new THREE.Vector3(
    (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.8),
    (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.8),
    (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.6)
  );
  return v.normalize();
}

function createDieFaceTexture(value: number, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#fafbff');
  grad.addColorStop(1, '#eef2f8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const pips = FACE_PIPS[value] ?? FACE_PIPS[1];
  const spread = 114;
  const radius = 47;

  for (const [nx, ny] of pips) {
    const cx = size / 2 + nx * spread;
    const cy = size / 2 + ny * spread;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 3, cy - 3, radius * 0.86, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function randomTiltZ(baseSign: number): number {
  return baseSign * (0.05 + Math.random() * 0.13);
}

interface Dice3DProps {
  dice: [number, number];
  rolling?: boolean;
  size?: number | string;
  single?: boolean;
  clickable?: boolean;
  onClick?: () => void;
}

export const Dice3D: React.FC<Dice3DProps> = ({
  dice,
  rolling = false,
  size = 86,
  single = false,
  clickable = false,
  onClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    dice,
    rolling,
    animating: false,
    rollStartedAt: 0,
    landingTilt: [-0.09, 0.11] as [number, number],
    startQuat: [new THREE.Quaternion(), new THREE.Quaternion()] as [
      THREE.Quaternion,
      THREE.Quaternion
    ],
    targetQuat: [new THREE.Quaternion(), new THREE.Quaternion()] as [
      THREE.Quaternion,
      THREE.Quaternion
    ],
    spinAxis: [new THREE.Vector3(1, 1, 0.5).normalize(), new THREE.Vector3(-1, 1, -0.5).normalize()] as [
      THREE.Vector3,
      THREE.Vector3
    ],
    meshes: [] as THREE.Mesh[],
    shadows: [] as THREE.Mesh[],
  });

  useEffect(() => {
    const s = stateRef.current;
    const wasRolling = s.rolling;
    s.dice = dice;
    s.rolling = rolling;

    if (rolling && !wasRolling) {
      s.animating = true;
      s.rollStartedAt = performance.now();
      s.spinAxis = [randomUnitAxis(), randomUnitAxis()];
      s.landingTilt = [randomTiltZ(-1), randomTiltZ(1)];
      if (s.meshes[0]) s.startQuat[0].copy(s.meshes[0].quaternion);
      if (s.meshes[1]) s.startQuat[1].copy(s.meshes[1].quaternion);
      s.targetQuat[0].copy(getFaceQuaternion(dice[0], s.landingTilt[0]));
      s.targetQuat[1].copy(getFaceQuaternion(dice[1], s.landingTilt[1]));
    } else if (!rolling && !s.animating) {
      if (s.meshes[0]) s.meshes[0].quaternion.copy(getFaceQuaternion(dice[0], s.landingTilt[0]));
      if (s.meshes[1]) s.meshes[1].quaternion.copy(getFaceQuaternion(dice[1], s.landingTilt[1]));
    }
  }, [dice, rolling]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 100);
    camera.position.set(0, 0.55, single ? 5.2 : 6.6);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const resize = () => {
      const w = container.clientWidth || 160;
      const h = container.clientHeight || 80;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const ambient = new THREE.AmbientLight(0xffffff, 1.65);
    scene.add(ambient);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8edf5, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(3.5, 5.5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf8fafc, 0.55);
    rimLight.position.set(-4, -2, 4);
    scene.add(rimLight);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const geometry = new RoundedBoxGeometry(1.42, 1.42, 1.42, 5, 0.2);
    const textures = BOX_FACE_VALUES.map((val) => createDieFaceTexture(val, maxAniso));
    const materials = textures.map(
      (map) =>
        new THREE.MeshStandardMaterial({
          map,
          color: 0xffffff,
          roughness: 0.34,
          metalness: 0.0,
        })
    );

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const sgrad = sctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    sgrad.addColorStop(0, 'rgba(0,0,0,0.52)');
    sgrad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(1.65, 0.72);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });

    const count = single ? 1 : 2;
    const xOffsets = single ? [0] : [-0.96, 0.96];
    const tiltZs = single ? [stateRef.current.landingTilt[0]] : stateRef.current.landingTilt;

    const meshes: THREE.Mesh[] = [];
    const shadows: THREE.Mesh[] = [];

    for (let i = 0; i < count; i++) {
      const dieMesh = new THREE.Mesh(geometry, materials);
      dieMesh.position.set(xOffsets[i], 0.08, 0);
      dieMesh.quaternion.copy(getFaceQuaternion(stateRef.current.dice[i], tiltZs[i]));
      scene.add(dieMesh);
      meshes.push(dieMesh);

      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(xOffsets[i], -0.98, -0.2);
      shadowMesh.visible = true;
      scene.add(shadowMesh);
      shadows.push(shadowMesh);
    }

    stateRef.current.meshes = meshes;
    stateRef.current.shadows = shadows;

    let rafId = 0;
    const spinQ = new THREE.Quaternion();
    const baseQ = new THREE.Quaternion();

    const animate = (now: number) => {
      const s = stateRef.current;

      if (s.animating) {
        const t = Math.min(1, (now - s.rollStartedAt) / 800);
        const u = 1 - Math.pow(1 - t, 3);
        const spinAngle = (1 - u) * Math.PI * 5;
        // Main toss arc + subtle landing bounce
        const mainArc = t < 0.82 ? Math.sin((t / 0.82) * Math.PI) : 0;
        const bounceArc = t >= 0.82 ? Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.16 : 0;
        const arc = mainArc + bounceArc;

        for (let i = 0; i < meshes.length; i++) {
          spinQ.setFromAxisAngle(s.spinAxis[i], spinAngle);
          baseQ.copy(s.startQuat[i]).slerp(s.targetQuat[i], u);
          meshes[i].quaternion.copy(spinQ).multiply(baseQ);
          meshes[i].position.y = 0.08 + arc * 0.92;
          const sc = 1 - arc * 0.36;
          shadows[i].scale.set(sc, sc, 1);
        }

        if (t >= 1) {
          s.animating = false;
          for (let i = 0; i < meshes.length; i++) {
            meshes[i].position.y = 0.08;
            shadows[i].scale.set(1, 1, 1);
          }
        }
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      geometry.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      stateRef.current.meshes = [];
      stateRef.current.shadows = [];
    };
  }, [single]);

  const width = single
    ? size
    : typeof size === 'number'
      ? size * 2.55
      : `calc(${size} * 2.55)`;
  const height = typeof size === 'number' ? size * 1.45 : `calc(${size} * 1.45)`;

  return (
    <div
      ref={containerRef}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? 'Roll the dice' : undefined}
      onClick={clickable ? onClick : undefined}
      onKeyDown={
        clickable && onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`three-dice-canvas-wrap${clickable ? ' is-clickable' : ''}`}
      style={{
        width,
        height,
        position: 'relative',
        pointerEvents: clickable ? 'auto' : 'none',
        cursor: clickable ? 'pointer' : 'default',
        transition: 'transform 140ms ease',
      }}
    />
  );
};
