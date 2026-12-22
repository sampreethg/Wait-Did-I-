import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { GamePhase, LevelConfig, ObjectState, RunSnapshot } from '../types/game';
import { liveRenderStats, opengameBridge } from '../utils/opengameBridge';
import { buildDioramaForLevel, type BuiltDiorama } from './dioramaBuilder';

interface Scene3DProps {
  level: LevelConfig;
  phase: GamePhase;
  runId: number;
  objectStates: Record<string, ObjectState>;
  stressMeter: number;
  reducedMotion: boolean;
  onSnapshotCaptured?: (snapshot: RunSnapshot) => void;
  focusObjectId?: string | null;
  className?: string;
}

/**
 * Real-time Three.js 3D diorama viewport.
 * Handles:
 * - Cinematic drifting camera in OBSERVE (zero clutter, impossible to stare statically)
 * - Gentle turntable orbit in TITLE
 * - Focused interactive cutaway angle when focusObjectId is provided (Sprint Back modal)
 * - Immutable PNG snapshot capture of full scene & every stateful object close-up
 */
export function Scene3D({
  level,
  phase,
  runId,
  objectStates,
  stressMeter,
  reducedMotion,
  onSnapshotCaptured,
  focusObjectId = null,
  className = '',
}: Scene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dioramaRef = useRef<BuiltDiorama | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const phaseRef = useRef(phase);
  const statesRef = useRef(objectStates);
  const reducedRef = useRef(reducedMotion);
  const focusRef = useRef(focusObjectId);
  const dragAngleRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastDragXRef = useRef(0);
  const capturedRunRef = useRef<string>('');

  phaseRef.current = phase;
  statesRef.current = objectStates;
  reducedRef.current = reducedMotion;
  focusRef.current = focusObjectId;

  // Build renderer & scene whenever level changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 500),
      0.1,
      100,
    );

    const diorama = buildDioramaForLevel(level);
    dioramaRef.current = diorama;
    rendererRef.current = renderer;
    cameraRef.current = camera;

    // Apply initial states (default SAFE for TITLE preview with 1 lively unsafe hazard)
    const initStates: Record<string, ObjectState> = {};
    level.objects.forEach((o, i) => {
      initStates[o.id] = objectStates[o.id] ?? (i === 0 ? 'UNSAFE' : 'SAFE');
    });
    diorama.rigs.forEach((rig, id) => {
      rig.setState(initStates[id] ?? 'SAFE');
    });

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 500);
      rendererRef.current.setSize(w, h);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let rafId = 0;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let firstFrameSent = false;

    const animate = (now: number) => {
      const dtMs = Math.max(1, now - lastFrameTime);
      lastFrameTime = now;
      const elapsed = (now - startTime) / 1000;
      const curPhase = phaseRef.current;
      const curStates = statesRef.current;
      const curFocus = focusRef.current;
      const isReduced = reducedRef.current;

      // Update object animations
      diorama.rigs.forEach((rig, id) => {
        const s = curStates[id] ?? (curPhase === 'TITLE' && id === level.objects[0]?.id ? 'UNSAFE' : 'SAFE');
        rig.update(elapsed, s);
      });

      if (curFocus && diorama.rigs.has(curFocus)) {
        // Dedicated close-up inspection (Sprint Back cutaway modal)
        const rig = diorama.rigs.get(curFocus)!;
        const angle = dragAngleRef.current + (isReduced ? 0 : Math.sin(elapsed * 0.65) * 0.18);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const off = rig.focusOffset;
        const rx = off.x * cos - off.z * sin;
        const rz = off.x * sin + off.z * cos;
        camera.position.set(
          rig.focusTarget.x + rx,
          rig.focusTarget.y + off.y,
          rig.focusTarget.z + rz,
        );
        camera.lookAt(rig.focusTarget);
      } else if (curPhase === 'OBSERVE') {
        // Continuous cinematic drift across the 3D space
        const driftX = isReduced
          ? Math.sin(elapsed * 0.25) * 0.8
          : Math.sin(elapsed * 0.58) * diorama.panSpanX;
        const driftY = isReduced ? 0 : Math.sin(elapsed * 0.42) * diorama.panSpanY;
        const driftZ = isReduced ? 0 : Math.cos(elapsed * 0.36) * 0.55;
        camera.position.set(
          diorama.overviewCamPos.x + driftX,
          diorama.overviewCamPos.y + driftY,
          diorama.overviewCamPos.z + driftZ,
        );
        camera.lookAt(
          diorama.overviewTarget.x + driftX * 0.55,
          diorama.overviewTarget.y + driftY * 0.35,
          diorama.overviewTarget.z,
        );
      } else if (curPhase === 'TITLE') {
        const orbit = isReduced ? 0.12 : Math.sin(elapsed * 0.28) * 0.28;
        const base = diorama.overviewCamPos;
        const radius = base.z;
        camera.position.set(
          Math.sin(orbit) * radius,
          base.y + 0.18,
          Math.cos(orbit) * radius,
        );
        camera.lookAt(diorama.overviewTarget);
      } else {
        // Background atmospheric camera during INTERROGATE / DECIDE / DEBRIEF
        const slow = isReduced ? 0 : Math.sin(elapsed * 0.22) * 0.65;
        camera.position.set(
          diorama.overviewCamPos.x + slow,
          diorama.overviewCamPos.y + 0.3,
          diorama.overviewCamPos.z + 0.5,
        );
        camera.lookAt(diorama.overviewTarget);
      }

      renderer.render(diorama.scene, camera);

      // Update OpenGame telemetry hook stats
      liveRenderStats.fps = Math.round(Math.min(120, 1000 / dtMs));
      liveRenderStats.drawCalls = renderer.info.render.calls;
      liveRenderStats.triangles = renderer.info.render.triangles;
      liveRenderStats.entities = diorama.rigs.size;
      liveRenderStats.tick += 1;

      if (!firstFrameSent) {
        firstFrameSent = true;
        opengameBridge.firstFrameReady();
        opengameBridge.ready();
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      diorama.dispose();
      renderer.dispose();
      dioramaRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
    };
  }, [level]);

  // Apply deterministic SAFE / UNSAFE states whenever objectStates or phase updates
  useEffect(() => {
    const diorama = dioramaRef.current;
    if (!diorama) return;
    diorama.rigs.forEach((rig, id) => {
      const s =
        objectStates[id] ?? (phase === 'TITLE' && id === level.objects[0]?.id ? 'UNSAFE' : 'SAFE');
      rig.setState(s);
    });
  }, [objectStates, phase, level.objects]);

  // Capture immutable photographic 3D snapshots at the start of OBSERVE
  useEffect(() => {
    if (phase !== 'OBSERVE' || !onSnapshotCaptured) return;
    const captureKey = `${level.id}-${runId}`;
    if (capturedRunRef.current === captureKey) return;
    if (Object.keys(objectStates).length === 0) return;

    const diorama = dioramaRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!diorama || !renderer || !camera) return;

    capturedRunRef.current = captureKey;

    // Ensure every rig reflects the exact run state before snapshotting
    diorama.rigs.forEach((rig, id) => {
      rig.setState(objectStates[id] ?? 'SAFE');
    });

    // Render offscreen-style captures on a compact snapshot canvas so Debrief cards are ultra crisp & fast
    const prevSize = new THREE.Vector2();
    renderer.getSize(prevSize);
    const prevAspect = camera.aspect;

    try {
      const snapW = 560;
      const snapH = 340;
      renderer.setSize(snapW, snapH, false);
      camera.aspect = snapW / snapH;
      camera.updateProjectionMatrix();

      // Overview shot
      camera.position.copy(diorama.overviewCamPos);
      camera.lookAt(diorama.overviewTarget);
      renderer.render(diorama.scene, camera);
      const overviewDataUrl = renderer.domElement.toDataURL('image/jpeg', 0.86);

      // Per-object close-up shots
      const objectDataUrls: Record<string, string> = {};
      diorama.rigs.forEach((rig, id) => {
        camera.position.set(
          rig.focusTarget.x + rig.focusOffset.x,
          rig.focusTarget.y + rig.focusOffset.y,
          rig.focusTarget.z + rig.focusOffset.z,
        );
        camera.lookAt(rig.focusTarget);
        renderer.render(diorama.scene, camera);
        objectDataUrls[id] = renderer.domElement.toDataURL('image/jpeg', 0.88);
      });

      onSnapshotCaptured({
        levelId: level.id,
        states: { ...objectStates },
        overviewDataUrl,
        objectDataUrls,
        capturedAt: Date.now(),
      });
    } finally {
      // Restore main viewport dimensions
      renderer.setSize(prevSize.x, prevSize.y, false);
      camera.aspect = prevAspect;
      camera.updateProjectionMatrix();
    }
  }, [phase, level.id, runId, objectStates, onSnapshotCaptured]);

  // Subtle interactive drag-orbit when inspecting a single object in Sprint Back modal
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!focusObjectId) return;
    isDraggingRef.current = true;
    lastDragXRef.current = e.clientX;
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !focusObjectId) return;
    const dx = e.clientX - lastDragXRef.current;
    lastDragXRef.current = e.clientX;
    dragAngleRef.current += dx * 0.008;
    dragAngleRef.current = Math.max(-0.9, Math.min(0.9, dragAngleRef.current));
  };
  const onPointerUp = () => {
    isDraggingRef.current = false;
  };

  // Stress-reactive CSS atmosphere during INTERROGATE / DECIDE
  const isStressPhase = (phase === 'INTERROGATE' || phase === 'DECIDE') && !focusObjectId;
  const blurPx = isStressPhase ? Math.min(12, 3 + (stressMeter / 100) * 9) : 0;
  const satPct = isStressPhase ? Math.max(45, 92 - (stressMeter / 100) * 48) : 100;
  const brightPct = isStressPhase ? Math.max(50, 76 - (stressMeter / 100) * 24) : 100;

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      className={`w-full h-full select-none ${focusObjectId ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      style={{
        filter: isStressPhase
          ? `blur(${blurPx.toFixed(1)}px) saturate(${satPct.toFixed(0)}%) brightness(${brightPct.toFixed(0)}%)`
          : 'none',
        transition: 'filter 0.35s ease',
      }}
    />
  );
}
