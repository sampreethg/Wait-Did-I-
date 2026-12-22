import * as THREE from 'three';
import type { LevelConfig, ObjectState } from '../types/game';

export interface StatefulRig {
  id: string;
  group: THREE.Group;
  focusTarget: THREE.Vector3;
  focusOffset: THREE.Vector3;
  setState: (state: ObjectState) => void;
  update: (elapsed: number, state: ObjectState) => void;
}

export interface BuiltDiorama {
  scene: THREE.Scene;
  rigs: Map<string, StatefulRig>;
  overviewCamPos: THREE.Vector3;
  overviewTarget: THREE.Vector3;
  panSpanX: number;
  panSpanY: number;
  dispose: () => void;
}

function makeMat(
  color: number | string,
  roughness = 0.7,
  metalness = 0.05,
  extra?: THREE.MeshStandardMaterialParameters,
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function box(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true,
  receiveShadow = true,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  seg: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true,
  receiveShadow = true,
) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function addPottedPlant(parent: THREE.Group, x: number, y: number, z: number, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const potMat = makeMat(0xc46b45, 0.8);
  const soilMat = makeMat(0x3a2a20, 0.95);
  const leafMat = makeMat(0x3f8a52, 0.65);
  const leafDark = makeMat(0x2c6b3d, 0.7);
  g.add(cyl(0.28, 0.2, 0.42, 12, potMat, 0, 0.21, 0));
  g.add(cyl(0.24, 0.24, 0.04, 12, soilMat, 0, 0.41, 0, false, true));
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.52, 6),
      i % 2 === 0 ? leafMat : leafDark,
    );
    leaf.position.set(Math.cos(angle) * 0.14, 0.62, Math.sin(angle) * 0.14);
    leaf.rotation.z = Math.cos(angle) * 0.55;
    leaf.rotation.x = Math.sin(angle) * 0.55;
    leaf.castShadow = true;
    g.add(leaf);
  }
  parent.add(g);
}

/* ============================================================
 * THEME 1: MORNING APARTMENT
 * ============================================================ */
function buildApartmentDiorama(scene: THREE.Scene, rigs: Map<string, StatefulRig>) {
  scene.background = new THREE.Color('#131b2c');
  scene.fog = new THREE.Fog('#131b2c', 18, 34);

  const hemi = new THREE.HemisphereLight('#fff4e0', '#2a3752', 0.95);
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#ffe4b8', 1.65);
  key.position.set(6, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 26;
  const d = 7;
  key.shadow.camera.left = -d;
  key.shadow.camera.right = d;
  key.shadow.camera.top = d;
  key.shadow.camera.bottom = -d;
  key.shadow.bias = -0.0008;
  scene.add(key);

  const rim = new THREE.DirectionalLight('#6da6ff', 0.55);
  rim.position.set(-7, 5, -5);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);

  // Base platform / hardwood floor
  const slabMat = makeMat('#242f42', 0.85);
  root.add(box(10.6, 0.35, 6.6, slabMat, 0, -0.18, 0, false, true));

  const floorMat = makeMat('#b8895a', 0.72);
  root.add(box(10, 0.08, 6, floorMat, 0, 0.04, 0, false, true));

  // Subtle floor planks
  const plankLineMat = makeMat('#9c6f43', 0.8);
  for (let z = -2.4; z <= 2.4; z += 0.6) {
    root.add(box(9.95, 0.01, 0.03, plankLineMat, 0, 0.085, z, false, true));
  }

  // Back wall & left wall
  const wallMat = makeMat('#ece4d4', 0.88);
  const baseboardMat = makeMat('#d4cab6', 0.75);
  root.add(box(10, 4.4, 0.25, wallMat, 0, 2.24, -3.0, true, true));
  root.add(box(0.25, 4.4, 6, wallMat, -5.0, 2.24, 0, true, true));
  root.add(box(10, 0.2, 0.32, baseboardMat, 0, 0.16, -2.92, false, true));

  // Kitchen backsplash tile strip
  const tileMat = makeMat('#d3e1e4', 0.35, 0.1);
  root.add(box(5.6, 1.35, 0.06, tileMat, -1.5, 2.0, -2.85, false, true));

  // Kitchen counter
  const cabMat = makeMat('#425968', 0.68);
  const topMat = makeMat('#f5f0e6', 0.35, 0.05);
  root.add(box(5.4, 1.3, 1.45, cabMat, -1.5, 0.73, -2.15));
  root.add(box(5.6, 0.12, 1.56, topMat, -1.5, 1.44, -2.12));

  // Range hood above stove
  const hoodMat = makeMat('#7f8d9c', 0.35, 0.65);
  root.add(box(1.5, 0.55, 0.9, hoodMat, -2.0, 3.35, -2.42));
  root.add(box(0.7, 0.95, 0.55, hoodMat, -2.0, 4.0, -2.56));

  // Wall clock (decoy)
  const clockFrame = new THREE.Group();
  clockFrame.position.set(0.65, 3.35, -2.84);
  clockFrame.add(cyl(0.45, 0.45, 0.1, 20, makeMat('#2c3440', 0.4), 0, 0, 0));
  clockFrame.rotation.x = Math.PI / 2;
  const face = cyl(0.39, 0.39, 0.11, 20, makeMat('#f8f5ec', 0.7), 0, 0, 0);
  clockFrame.add(face);
  clockFrame.add(box(0.04, 0.02, 0.25, makeMat('#1f2937'), 0, 0.06, -0.09, false, false));
  clockFrame.add(box(0.18, 0.02, 0.04, makeMat('#1f2937'), 0.08, 0.06, 0, false, false));
  root.add(clockFrame);

  // Framed print (decoy)
  root.add(box(1.0, 1.25, 0.08, makeMat('#4c3828', 0.7), 1.9, 2.7, -2.84));
  root.add(box(0.84, 1.08, 0.09, makeMat('#d67f54', 0.65), 1.9, 2.7, -2.83, false, false));

  // Coffee mug decoy on counter
  const mug = cyl(0.11, 0.1, 0.22, 12, makeMat('#e9695b', 0.35), -0.15, 1.61, -1.9);
  root.add(mug);

  // Potted fern decoy
  addPottedPlant(root, -4.15, 0.08, 1.85, 1.25);

  // Keys bowl decoy on side table
  const sideTable = new THREE.Group();
  sideTable.position.set(1.75, 0.08, -2.25);
  sideTable.add(box(1.2, 1.05, 0.9, makeMat('#7a5337', 0.7), 0, 0.525, 0));
  sideTable.add(cyl(0.24, 0.16, 0.12, 12, makeMat('#d9b98c', 0.4), 0, 1.11, 0));
  root.add(sideTable);

  // Rug in foreground
  root.add(box(4.6, 0.03, 2.8, makeMat('#61788a', 0.95), -0.1, 0.095, 0.65, false, true));
  root.add(box(4.1, 0.032, 2.3, makeMat('#d9cbb4', 0.95), -0.1, 0.097, 0.65, false, true));

  // ===== 1. GAS STOVE BURNER =====
  {
    const g = new THREE.Group();
    g.position.set(-2.0, 1.5, -2.1);

    // Cooktop steel plate
    g.add(box(1.55, 0.06, 1.1, makeMat('#2c333d', 0.38, 0.7), 0, 0.03, 0));

    // 4 burner grates
    const positions = [
      [-0.4, -0.25],
      [0.4, -0.25],
      [-0.4, 0.22],
      [0.4, 0.22],
    ];
    positions.forEach(([bx, bz]) => {
      g.add(cyl(0.18, 0.2, 0.04, 14, makeMat('#171a1f', 0.6, 0.6), bx, 0.075, bz));
    });

    // Control panel & knob
    g.add(box(1.5, 0.24, 0.08, makeMat('#d5dce2', 0.3, 0.65), 0, -0.18, 0.62));
    const knobPivot = new THREE.Group();
    knobPivot.position.set(0.4, -0.18, 0.7);
    const knobBody = cyl(0.1, 0.11, 0.08, 16, makeMat('#1e293b', 0.4, 0.3), 0, 0, 0);
    knobBody.rotation.x = Math.PI / 2;
    knobPivot.add(knobBody);
    const knobMarker = box(0.035, 0.16, 0.04, makeMat('#f59e0b', 0.3, 0.1, { emissive: '#f59e0b', emissiveIntensity: 0.4 }), 0, 0.03, 0.05, false, false);
    knobPivot.add(knobMarker);
    g.add(knobPivot);

    // Flame ring (unsafe)
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0.4, 0.14, 0.22);
    const flameMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const innerMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });
    const flamePoints: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.24, 6),
        i % 3 === 0 ? innerMat : flameMat,
      );
      cone.position.set(Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14);
      flameGroup.add(cone);
      flamePoints.push(cone);
    }
    const flameLight = new THREE.PointLight('#38bdf8', 2.2, 4.5);
    flameLight.position.set(0, 0.28, 0);
    flameGroup.add(flameLight);
    g.add(flameGroup);

    // Small status pot handle/indicator ring
    const burnerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.025, 8, 20),
      makeMat('#f97316', 0.3, 0.1, { emissive: '#ea580c', emissiveIntensity: 1.5 }),
    );
    burnerGlow.rotation.x = Math.PI / 2;
    burnerGlow.position.set(0.4, 0.1, 0.22);
    g.add(burnerGlow);

    root.add(g);
    rigs.set('gas_stove', {
      id: 'gas_stove',
      group: g,
      focusTarget: new THREE.Vector3(-1.8, 1.58, -1.9),
      focusOffset: new THREE.Vector3(0.4, 1.25, 2.25),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        flameGroup.visible = unsafe;
        burnerGlow.visible = unsafe;
        knobPivot.rotation.z = unsafe ? Math.PI / 2 : 0;
        (knobMarker.material as THREE.MeshStandardMaterial).color.set(unsafe ? '#ef4444' : '#cbd5e1');
        (knobMarker.material as THREE.MeshStandardMaterial).emissive.set(unsafe ? '#ef4444' : '#000000');
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          flamePoints.forEach((f, idx) => {
            f.scale.y = 0.85 + Math.sin(elapsed * 16 + idx * 1.4) * 0.28;
          });
          flameLight.intensity = 2.0 + Math.sin(elapsed * 18) * 0.55;
        }
      },
    });
  }

  // ===== 2. FRONT DEADBOLT =====
  {
    const g = new THREE.Group();
    g.position.set(3.55, 0.08, -2.84);

    // Door frame
    const frameMat = makeMat('#f8fafc', 0.65);
    g.add(box(1.9, 3.65, 0.22, frameMat, 0, 1.825, 0));

    // Pivoting door leaf
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.82, 0, 0.02);
    const doorLeaf = box(1.64, 3.45, 0.14, makeMat('#2f6f78', 0.58), 0.82, 1.725, 0);
    doorPivot.add(doorLeaf);
    // Decorative panels
    doorPivot.add(box(1.15, 1.2, 0.16, makeMat('#265b63', 0.65), 0.82, 2.55, 0, false, false));
    doorPivot.add(box(1.15, 1.2, 0.16, makeMat('#265b63', 0.65), 0.82, 0.95, 0, false, false));

    // Brass handle
    doorPivot.add(cyl(0.08, 0.08, 0.12, 14, makeMat('#d4a84f', 0.28, 0.85), 1.38, 1.45, 0.1));

    // Deadbolt housing & thumb-turn
    doorPivot.add(box(0.24, 0.36, 0.1, makeMat('#c89d46', 0.25, 0.85), 1.38, 1.9, 0.1));
    const latchPivot = new THREE.Group();
    latchPivot.position.set(1.38, 1.9, 0.17);
    latchPivot.add(box(0.26, 0.07, 0.07, makeMat('#f5d78e', 0.22, 0.88), 0, 0, 0));
    doorPivot.add(latchPivot);

    // Status LED on deadbolt
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), ledMat);
    led.position.set(1.38, 2.16, 0.14);
    doorPivot.add(led);

    const doorLight = new THREE.PointLight('#f59e0b', 0, 3);
    doorLight.position.set(1.38, 2.16, 0.4);
    doorPivot.add(doorLight);

    g.add(doorPivot);
    root.add(g);

    rigs.set('front_deadbolt', {
      id: 'front_deadbolt',
      group: g,
      focusTarget: new THREE.Vector3(4.08, 1.92, -2.65),
      focusOffset: new THREE.Vector3(-0.35, 0.15, 1.85),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        latchPivot.rotation.z = unsafe ? 0.85 : 0; // angled unlocked vs horizontal locked
        doorPivot.rotation.y = unsafe ? -0.18 : 0; // subtly cracked open
        ledMat.color.set(unsafe ? '#f59e0b' : '#10b981');
        ledMat.emissive.set(unsafe ? '#f59e0b' : '#10b981');
        doorLight.color.set(unsafe ? '#f59e0b' : '#10b981');
        doorLight.intensity = unsafe ? 1.8 : 0.6;
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          ledMat.emissiveIntensity = 0.8 + Math.abs(Math.sin(elapsed * 5)) * 1.8;
        } else {
          ledMat.emissiveIntensity = 1.4;
        }
      },
    });
  }

  // ===== 3. KITCHEN WINDOW =====
  {
    const g = new THREE.Group();
    g.position.set(-4.84, 2.45, -0.55);

    // Frame + glowing blue sky backing
    g.add(box(0.14, 1.85, 2.1, makeMat('#f8fafc', 0.55), 0, 0, 0));
    g.add(box(0.08, 1.55, 1.8, new THREE.MeshBasicMaterial({ color: '#7dd3fc' }), -0.02, 0, 0, false, false));

    // Pivoting sash
    const sashPivot = new THREE.Group();
    sashPivot.position.set(0.04, 0, -0.88);
    sashPivot.add(
      box(0.09, 1.55, 1.78, makeMat('#ffffff', 0.4, 0.05, { transparent: true, opacity: 0.42 }), 0, 0, 0.88, false, false),
    );
    sashPivot.add(box(0.12, 0.08, 1.8, makeMat('#e2e8f0', 0.5), 0.02, 0, 0.88));
    sashPivot.add(box(0.12, 1.56, 0.08, makeMat('#e2e8f0', 0.5), 0.02, 0, 0.88));
    g.add(sashPivot);

    // Latch handle
    const latch = box(0.08, 0.24, 0.08, makeMat('#d97706', 0.3, 0.8), 0.1, -0.1, 0.72);
    g.add(latch);

    // Curtain that blows when open
    const curtainMat = makeMat('#fff7ed', 0.9, 0, { transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.75, 4, 4), curtainMat);
    curtain.rotation.y = Math.PI / 2;
    curtain.position.set(0.24, -0.08, 0.65);
    g.add(curtain);

    root.add(g);

    rigs.set('kitchen_window', {
      id: 'kitchen_window',
      group: g,
      focusTarget: new THREE.Vector3(-4.5, 2.45, -0.55),
      focusOffset: new THREE.Vector3(2.85, 0.35, 1.25),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        sashPivot.rotation.y = unsafe ? 0.48 : 0;
        latch.rotation.x = unsafe ? 1.0 : 0;
        curtain.rotation.z = unsafe ? -0.32 : 0;
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          curtain.rotation.z = -0.32 + Math.sin(elapsed * 4.5) * 0.16;
          curtain.position.x = 0.3 + Math.sin(elapsed * 4.5) * 0.08;
        } else {
          curtain.position.x = 0.18;
          curtain.rotation.z = 0;
        }
      },
    });
  }

  // ===== 4. CLOTHES IRON ON BOARD =====
  {
    const g = new THREE.Group();
    g.position.set(-0.25, 0.08, 0.85);

    // Ironing board legs
    const legMat = makeMat('#cbd5e1', 0.4, 0.7);
    const l1 = box(0.08, 1.55, 0.08, legMat, -0.5, 0.68, 0);
    l1.rotation.z = -0.45;
    const l2 = box(0.08, 1.55, 0.08, legMat, 0.5, 0.68, 0);
    l2.rotation.z = 0.45;
    g.add(l1, l2);

    // Board padded surface
    g.add(box(2.35, 0.1, 0.78, makeMat('#94a3b8', 0.88), 0, 1.25, 0));
    g.add(box(2.2, 0.04, 0.68, makeMat('#f1f5f9', 0.92), 0, 1.31, 0));

    // Iron pivot group
    const ironPivot = new THREE.Group();
    ironPivot.position.set(0.55, 1.36, 0);
    // Soleplate + body
    ironPivot.add(box(0.58, 0.07, 0.34, makeMat('#94a3b8', 0.25, 0.85), 0, 0.035, 0));
    ironPivot.add(box(0.48, 0.16, 0.3, makeMat('#3b82f6', 0.4, 0.15), -0.02, 0.14, 0));
    ironPivot.add(box(0.38, 0.1, 0.1, makeMat('#1e293b', 0.6), -0.02, 0.28, 0));

    const pilotMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), pilotMat);
    pilot.position.set(0.18, 0.22, 0.12);
    ironPivot.add(pilot);

    const scorchMat = makeMat('#451a03', 0.95, 0, { transparent: true, opacity: 0 });
    const scorch = box(0.68, 0.02, 0.42, scorchMat, 0.55, 1.335, 0, false, true);
    g.add(scorch);

    const ironLight = new THREE.PointLight('#ef4444', 0, 2.5);
    ironLight.position.set(0.2, 0.35, 0);
    ironPivot.add(ironLight);

    g.add(ironPivot);
    root.add(g);

    rigs.set('clothes_iron', {
      id: 'clothes_iron',
      group: g,
      focusTarget: new THREE.Vector3(0.3, 1.55, 0.85),
      focusOffset: new THREE.Vector3(0.4, 1.2, 2.05),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        // SAFE = upright on heel; UNSAFE = flat face-down glowing
        ironPivot.rotation.z = unsafe ? 0 : -Math.PI / 2.1;
        ironPivot.position.y = unsafe ? 1.34 : 1.6;
        pilotMat.emissiveIntensity = unsafe ? 2.6 : 0;
        pilotMat.color.set(unsafe ? '#ef4444' : '#475569');
        scorchMat.opacity = unsafe ? 0.55 : 0;
        ironLight.intensity = unsafe ? 1.9 : 0;
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          pilotMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 8) * 1.1;
        }
      },
    });
  }

  return {
    overviewCamPos: new THREE.Vector3(0.2, 4.35, 8.65),
    overviewTarget: new THREE.Vector3(0, 1.45, -1.05),
    panSpanX: 2.35,
    panSpanY: 0.42,
  };
}

/* ============================================================
 * THEME 2: MIDDAY STREET GLARE
 * ============================================================ */
function buildStreetDiorama(scene: THREE.Scene, rigs: Map<string, StatefulRig>) {
  scene.background = new THREE.Color('#274363');
  scene.fog = new THREE.Fog('#274363', 20, 38);

  const hemi = new THREE.HemisphereLight('#d9eeff', '#4b5563', 1.1);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff6db', 2.0);
  sun.position.set(8, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const d = 8;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const root = new THREE.Group();
  scene.add(root);

  // Ground slab: lawn + driveway + street
  root.add(box(12, 0.35, 7.6, makeMat('#334155', 0.9), 0, -0.18, 0, false, true));
  root.add(box(11.4, 0.08, 7.0, makeMat('#5a8f49', 0.9), 0, 0.04, 0, false, true));
  // Concrete driveway
  root.add(box(5.4, 0.09, 5.2, makeMat('#cbd5e1', 0.85), -1.6, 0.05, 0.5, false, true));
  // Asphalt road strip at front
  root.add(box(11.4, 0.09, 1.45, makeMat('#374151', 0.92), 0, 0.05, 2.75, false, true));

  // Garage house facade
  const houseMat = makeMat('#efe8d8', 0.85);
  const roofMat = makeMat('#475569', 0.82);
  root.add(box(6.2, 4.1, 2.4, houseMat, -1.7, 2.1, -2.15));
  root.add(box(6.8, 0.4, 3.0, roofMat, -1.7, 4.28, -2.1));
  // Dark garage interior recess
  root.add(box(3.8, 2.65, 0.4, makeMat('#0f172a', 0.95), -2.2, 1.4, -0.95, false, false));

  // Warm interior light glow when garage is open
  const garageGlow = new THREE.PointLight('#fbbf24', 0, 5);
  garageGlow.position.set(-2.2, 1.8, -0.6);
  root.add(garageGlow);

  // Side wooden fence
  const fenceMat = makeMat('#9a6d45', 0.88);
  root.add(box(4.8, 2.35, 0.18, fenceMat, 3.4, 1.25, -2.6));
  for (let x = 1.4; x <= 5.4; x += 0.65) {
    root.add(box(0.08, 2.45, 0.24, makeMat('#785231', 0.9), x, 1.28, -2.55));
  }

  // Decoys: mailbox, traffic cone, lamp post, recycling bin
  root.add(box(0.14, 1.25, 0.14, makeMat('#785231'), -4.65, 0.66, 1.7));
  root.add(box(0.36, 0.28, 0.62, makeMat('#2563eb', 0.45), -4.65, 1.38, 1.7));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 10), makeMat('#f97316', 0.55));
  cone.position.set(1.25, 0.36, 2.05);
  cone.castShadow = true;
  root.add(cone);
  // Recycling bin
  root.add(box(0.62, 0.95, 0.58, makeMat('#0284c7', 0.55), -4.45, 0.54, -0.3));
  // Planter
  addPottedPlant(root, 0.95, 0.08, -1.6, 1.15);
  // Street lamp
  root.add(cyl(0.08, 0.11, 3.8, 10, makeMat('#1f2937', 0.5, 0.6), 4.95, 1.95, 1.65));
  root.add(box(0.42, 0.18, 0.3, makeMat('#fef08a', 0.2, 0, { emissive: '#fef08a', emissiveIntensity: 0.7 }), 4.78, 3.85, 1.65));

  // ===== 1. GARAGE ROLL DOOR =====
  {
    const g = new THREE.Group();
    g.position.set(-2.2, 0.08, -0.9);
    const doorPanel = new THREE.Group();
    doorPanel.add(box(3.85, 2.6, 0.14, makeMat('#f8fafc', 0.55), 0, 1.3, 0));
    for (let y = 0.45; y <= 2.3; y += 0.45) {
      doorPanel.add(box(3.7, 0.06, 0.18, makeMat('#cbd5e1', 0.6), 0, y, 0.01));
    }
    // Red pull handle
    doorPanel.add(box(0.5, 0.08, 0.1, makeMat('#dc2626', 0.4), 0, 0.22, 0.12));
    g.add(doorPanel);
    root.add(g);

    rigs.set('garage_door', {
      id: 'garage_door',
      group: g,
      focusTarget: new THREE.Vector3(-2.2, 1.15, -0.85),
      focusOffset: new THREE.Vector3(0.45, 0.6, 3.6),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        doorPanel.position.y = unsafe ? 1.18 : 0;
        garageGlow.intensity = unsafe ? 3.2 : 0;
      },
      update: () => {},
    });
  }

  // ===== 2. SEDAN HEADLIGHTS =====
  {
    const g = new THREE.Group();
    g.position.set(-1.3, 0.1, 1.15);

    // Body
    const bodyMat = makeMat('#0f766e', 0.3, 0.45);
    g.add(box(1.9, 0.68, 3.25, bodyMat, 0, 0.62, 0));
    g.add(box(1.62, 0.58, 1.7, bodyMat, 0, 1.18, -0.22));
    // Glass cabin
    g.add(box(1.66, 0.42, 1.5, makeMat('#1e293b', 0.15, 0.7), 0, 1.16, -0.22, false, false));

    // Wheels
    const wheelMat = makeMat('#111827', 0.85);
    [
      [-0.95, 0.34, 1.0],
      [0.95, 0.34, 1.0],
      [-0.95, 0.34, -1.0],
      [0.95, 0.34, -1.0],
    ].forEach(([wx, wy, wz]) => {
      const w = cyl(0.34, 0.34, 0.24, 16, wheelMat, wx, wy, wz);
      w.rotation.z = Math.PI / 2;
      g.add(w);
    });

    // Headlight lenses
    const hlMat = makeMat('#fef9c3', 0.2, 0.1, { emissive: '#fef08a', emissiveIntensity: 0 });
    g.add(box(0.42, 0.18, 0.08, hlMat, -0.62, 0.66, 1.62));
    g.add(box(0.42, 0.18, 0.08, hlMat, 0.62, 0.66, 1.62));

    // Light cones
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const beamL = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 12, 1, true), beamMat);
    beamL.rotation.x = -Math.PI / 2;
    beamL.position.set(-0.62, 0.56, 2.7);
    const beamR = beamL.clone();
    beamR.position.set(0.62, 0.56, 2.7);
    const hlLight = new THREE.PointLight('#fef08a', 0, 5);
    hlLight.position.set(0, 0.7, 2.2);
    g.add(beamL, beamR, hlLight);

    root.add(g);

    rigs.set('car_headlights', {
      id: 'car_headlights',
      group: g,
      focusTarget: new THREE.Vector3(-1.3, 0.75, 2.45),
      focusOffset: new THREE.Vector3(1.5, 0.85, 2.8),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        hlMat.emissiveIntensity = unsafe ? 3.2 : 0;
        beamL.visible = unsafe;
        beamR.visible = unsafe;
        hlLight.intensity = unsafe ? 3.5 : 0;
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          hlMat.emissiveIntensity = 2.8 + Math.sin(elapsed * 5) * 0.4;
        }
      },
    });
  }

  // ===== 3. DRIVEWAY BIKE LOCK =====
  {
    const g = new THREE.Group();
    g.position.set(2.35, 0.08, -1.6);

    const frameMat = makeMat('#3b82f6', 0.35, 0.6);
    const wheelMat = makeMat('#1f2937', 0.85);
    [-0.62, 0.62].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 22), wheelMat);
      wheel.position.set(wx, 0.45, 0);
      g.add(wheel);
    });
    g.add(box(1.15, 0.07, 0.07, frameMat, 0, 0.86, 0));
    const seatPost = box(0.07, 0.65, 0.07, frameMat, -0.22, 0.72, 0);
    seatPost.rotation.z = 0.22;
    g.add(seatPost);

    // Red U-lock
    const uLock = new THREE.Group();
    uLock.position.set(0.28, 0.72, 0.14);
    const shackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.04, 8, 18, Math.PI),
      makeMat('#ef4444', 0.3, 0.4, { emissive: '#991b1b', emissiveIntensity: 0.25 }),
    );
    shackle.position.set(0, 0.02, 0);
    uLock.add(shackle);
    const bar = box(0.44, 0.1, 0.1, makeMat('#111827', 0.4, 0.6), 0, -0.02, 0);
    uLock.add(bar);
    g.add(uLock);

    root.add(g);

    rigs.set('bike_lock', {
      id: 'bike_lock',
      group: g,
      focusTarget: new THREE.Vector3(2.6, 0.82, -1.45),
      focusOffset: new THREE.Vector3(0.4, 0.65, 1.95),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        shackle.rotation.z = unsafe ? 0.95 : 0;
        shackle.position.y = unsafe ? 0.18 : 0.02;
        uLock.position.y = unsafe ? 0.62 : 0.72;
      },
      update: () => {},
    });
  }

  // ===== 4. SIDE YARD SPIGOT =====
  {
    const g = new THREE.Group();
    g.position.set(4.15, 0.08, -2.35);

    g.add(cyl(0.06, 0.06, 0.65, 10, makeMat('#64748b', 0.4, 0.7), 0, 0.34, 0));
    g.add(box(0.08, 0.08, 0.35, makeMat('#94a3b8', 0.35, 0.8), 0, 0.68, 0.14));
    const handle = box(0.28, 0.06, 0.06, makeMat('#dc2626', 0.35), 0, 0.82, 0.06);
    g.add(handle);

    const stream = cyl(0.03, 0.045, 0.65, 8, new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85 }), 0, 0.34, 0.28, false, false);
    const puddle = cyl(0.75, 0.75, 0.025, 20, new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.72 }), 0, 0.03, 0.52, false, false);
    g.add(stream, puddle);

    root.add(g);

    rigs.set('garden_hose', {
      id: 'garden_hose',
      group: g,
      focusTarget: new THREE.Vector3(4.15, 0.55, -2.0),
      focusOffset: new THREE.Vector3(-0.35, 0.85, 2.2),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        stream.visible = unsafe;
        puddle.visible = unsafe;
        handle.rotation.y = unsafe ? Math.PI / 2 : 0;
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          const s = 0.92 + Math.sin(elapsed * 6) * 0.08;
          puddle.scale.set(s, 1, s);
        }
      },
    });
  }

  // ===== 5. PORCH DELIVERY BOX =====
  {
    const g = new THREE.Group();
    g.position.set(0.55, 0.08, -0.4);

    // Deck lockbox
    g.add(box(1.1, 0.68, 0.78, makeMat('#475569', 0.75), 0, 0.34, 0));
    const lid = box(1.14, 0.09, 0.82, makeMat('#334155', 0.7), 0, 0.72, 0);
    g.add(lid);

    // Cardboard parcel
    const parcel = new THREE.Group();
    parcel.add(box(0.58, 0.44, 0.5, makeMat('#d4a373', 0.85), 0, 0.22, 0));
    parcel.add(box(0.14, 0.46, 0.52, makeMat('#f59e0b', 0.65), 0, 0.22, 0, false, false));
    g.add(parcel);

    root.add(g);

    rigs.set('porch_parcel', {
      id: 'porch_parcel',
      group: g,
      focusTarget: new THREE.Vector3(0.55, 0.7, 0.05),
      focusOffset: new THREE.Vector3(0.4, 0.95, 2.3),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        parcel.visible = unsafe;
        parcel.position.set(0.05, 0, 0.88);
        lid.rotation.x = unsafe ? -0.35 : 0;
      },
      update: () => {},
    });
  }

  return {
    overviewCamPos: new THREE.Vector3(0.5, 4.9, 9.3),
    overviewTarget: new THREE.Vector3(0.2, 1.35, -0.8),
    panSpanX: 2.8,
    panSpanY: 0.48,
  };
}

/* ============================================================
 * THEME 3: CLOSING TIME CAFÉ
 * ============================================================ */
function buildCafeDiorama(scene: THREE.Scene, rigs: Map<string, StatefulRig>) {
  scene.background = new THREE.Color('#140f17');
  scene.fog = new THREE.Fog('#140f17', 18, 34);

  const hemi = new THREE.HemisphereLight('#ffdcb3', '#231b2b', 0.78);
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#ffcf91', 1.45);
  key.position.set(5, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const d = 7.5;
  key.shadow.camera.left = -d;
  key.shadow.camera.right = d;
  key.shadow.camera.top = d;
  key.shadow.camera.bottom = -d;
  key.shadow.bias = -0.0008;
  scene.add(key);

  const coolRim = new THREE.DirectionalLight('#818cf8', 0.6);
  coolRim.position.set(-7, 5, -4);
  scene.add(coolRim);

  const root = new THREE.Group();
  scene.add(root);

  // Dark walnut floor
  root.add(box(11.4, 0.35, 6.8, makeMat('#1e1924', 0.88), 0, -0.18, 0, false, true));
  root.add(box(10.8, 0.08, 6.2, makeMat('#4c3224', 0.78), 0, 0.04, 0, false, true));

  // Warm brick back wall
  root.add(box(10.8, 4.4, 0.28, makeMat('#6e3b30', 0.9), 0, 2.24, -2.95, true, true));

  // Service counter
  root.add(box(5.8, 1.25, 1.5, makeMat('#3a251a', 0.65), 0.1, 0.7, -0.95));
  root.add(box(6.0, 0.12, 1.65, makeMat('#e7dfd3', 0.35), 0.1, 1.38, -0.95));

  // Hanging Edison bulbs (decoy)
  [-1.6, 0.1, 1.8].forEach((bx) => {
    root.add(cyl(0.02, 0.02, 1.1, 6, makeMat('#111827'), bx, 3.85, -0.95, false, false));
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      makeMat('#fde68a', 0.2, 0, { emissive: '#f59e0b', emissiveIntensity: 1.5 }),
    );
    bulb.position.set(bx, 3.25, -0.95);
    root.add(bulb);
  });

  // Chalkboard menu (decoy)
  root.add(box(2.1, 1.25, 0.1, makeMat('#1e293b', 0.9), -1.8, 3.1, -2.76));
  root.add(box(2.26, 1.4, 0.07, makeMat('#5c3d2e', 0.75), -1.8, 3.1, -2.79));

  // Bar stools (decoys)
  [-0.8, 1.0].forEach((sx) => {
    root.add(cyl(0.06, 0.08, 0.88, 10, makeMat('#1e293b', 0.5, 0.7), sx, 0.5, 0.75));
    root.add(cyl(0.32, 0.3, 0.1, 14, makeMat('#b45309', 0.6), sx, 0.95, 0.75));
  });

  // Stacked cups decoy
  for (let i = 0; i < 3; i++) {
    root.add(cyl(0.12, 0.09, 0.16, 10, makeMat('#f8fafc', 0.4), -0.4, 1.52 + i * 0.16, -1.25));
  }

  // ===== 1. ESPRESSO STEAM WAND =====
  {
    const g = new THREE.Group();
    g.position.set(-1.3, 1.44, -1.05);

    g.add(box(1.15, 0.72, 0.75, makeMat('#94a3b8', 0.25, 0.88), 0, 0.36, 0));
    g.add(box(1.22, 0.1, 0.82, makeMat('#334155', 0.4, 0.7), 0, 0.76, 0));
    // Wand pipe
    const wand = cyl(0.025, 0.025, 0.42, 8, makeMat('#cbd5e1', 0.2, 0.95), 0.42, 0.28, 0.42);
    wand.rotation.x = 0.38;
    g.add(wand);

    // Pressure LED
    const ledMat = makeMat('#ef4444', 0.2, 0, { emissive: '#ef4444', emissiveIntensity: 0 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), ledMat);
    led.position.set(-0.32, 0.52, 0.39);
    g.add(led);

    // Steam puffs
    const steamPuffs: THREE.Mesh[] = [];
    const steamMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.72 });
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.1 + i * 0.03, 10, 10), steamMat);
      puff.position.set(0.42, 0.1 + i * 0.25, 0.55);
      g.add(puff);
      steamPuffs.push(puff);
    }

    root.add(g);

    rigs.set('espresso_steam', {
      id: 'espresso_steam',
      group: g,
      focusTarget: new THREE.Vector3(-1.1, 1.85, -0.7),
      focusOffset: new THREE.Vector3(0.4, 0.75, 2.2),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        steamPuffs.forEach((p) => (p.visible = unsafe));
        ledMat.emissiveIntensity = unsafe ? 2.8 : 0;
        ledMat.color.set(unsafe ? '#ef4444' : '#334155');
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          steamPuffs.forEach((p, i) => {
            const t = (elapsed * 1.4 + i * 0.2) % 1;
            p.position.y = 0.15 + t * 1.15;
            p.position.x = 0.42 + Math.sin(elapsed * 4 + i) * 0.09;
            p.scale.setScalar(0.5 + t * 1.35);
          });
        }
      },
    });
  }

  // ===== 2. CASH REGISTER DRAWER =====
  {
    const g = new THREE.Group();
    g.position.set(1.3, 1.44, -0.95);

    g.add(box(0.88, 0.24, 0.78, makeMat('#1f2937', 0.45, 0.5), 0, 0.12, 0));
    g.add(box(0.62, 0.42, 0.42, makeMat('#374151', 0.4, 0.45), 0, 0.44, -0.14));

    const drawer = new THREE.Group();
    drawer.add(box(0.8, 0.18, 0.7, makeMat('#111827', 0.5), 0, 0.11, 0));
    // Green bills
    drawer.add(box(0.28, 0.08, 0.22, makeMat('#22c55e', 0.7), -0.18, 0.18, 0.18));
    drawer.add(box(0.28, 0.08, 0.22, makeMat('#16a34a', 0.7), 0.18, 0.18, 0.18));
    g.add(drawer);

    root.add(g);

    rigs.set('cash_register', {
      id: 'cash_register',
      group: g,
      focusTarget: new THREE.Vector3(1.3, 1.65, -0.65),
      focusOffset: new THREE.Vector3(0.45, 0.9, 1.95),
      setState: (state) => {
        drawer.position.z = state === 'UNSAFE' ? 0.46 : 0.02;
      },
      update: () => {},
    });
  }

  // ===== 3. STANDING PATIO HEATER =====
  {
    const g = new THREE.Group();
    g.position.set(-4.05, 0.08, -1.6);

    g.add(cyl(0.46, 0.5, 0.95, 14, makeMat('#334155', 0.4, 0.7), 0, 0.48, 0));
    g.add(cyl(0.08, 0.08, 1.65, 10, makeMat('#94a3b8', 0.25, 0.88), 0, 1.75, 0));
    const meshMat = makeMat('#64748b', 0.4, 0.7, { emissive: '#f97316', emissiveIntensity: 0 });
    g.add(cyl(0.24, 0.24, 0.55, 14, meshMat, 0, 2.7, 0));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.34, 18), makeMat('#cbd5e1', 0.25, 0.9)));
    g.children[g.children.length - 1].position.set(0, 3.12, 0);

    const glow = new THREE.PointLight('#f97316', 0, 5.5);
    glow.position.set(0, 2.7, 0.3);
    g.add(glow);

    root.add(g);

    rigs.set('patio_heater', {
      id: 'patio_heater',
      group: g,
      focusTarget: new THREE.Vector3(-4.05, 2.55, -1.5),
      focusOffset: new THREE.Vector3(1.5, 0.45, 2.75),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        meshMat.emissiveIntensity = unsafe ? 2.6 : 0;
        glow.intensity = unsafe ? 4.2 : 0;
      },
      update: (elapsed, state) => {
        if (state === 'UNSAFE') {
          meshMat.emissiveIntensity = 2.2 + Math.sin(elapsed * 7) * 0.45;
          glow.intensity = 3.8 + Math.sin(elapsed * 7) * 0.6;
        }
      },
    });
  }

  // ===== 4. GLASS PASTRY CASE =====
  {
    const g = new THREE.Group();
    g.position.set(0.05, 1.44, -0.75);

    g.add(box(1.4, 0.68, 0.85, makeMat('#e0f2fe', 0.15, 0.2, { transparent: true, opacity: 0.28 }), 0, 0.34, 0, false, false));
    // Croissant trays inside
    g.add(box(0.5, 0.08, 0.42, makeMat('#d97706', 0.8), -0.32, 0.16, 0));
    g.add(box(0.5, 0.08, 0.42, makeMat('#b45309', 0.8), 0.32, 0.16, 0));

    const slidingDoor = new THREE.Group();
    slidingDoor.add(box(0.68, 0.62, 0.06, makeMat('#bae6fd', 0.15, 0.2, { transparent: true, opacity: 0.62 }), 0, 0.32, 0.44, false, false));
    slidingDoor.add(box(0.08, 0.62, 0.08, makeMat('#ef4444', 0.4), -0.31, 0.32, 0.45, false, false));
    g.add(slidingDoor);

    root.add(g);

    rigs.set('pastry_case', {
      id: 'pastry_case',
      group: g,
      focusTarget: new THREE.Vector3(0.05, 1.78, -0.3),
      focusOffset: new THREE.Vector3(0.3, 0.65, 2.2),
      setState: (state) => {
        slidingDoor.position.x = state === 'UNSAFE' ? 0.56 : -0.32;
      },
      update: () => {},
    });
  }

  // ===== 5. ALLEY EXIT DOOR =====
  {
    const g = new THREE.Group();
    g.position.set(4.15, 0.08, -2.76);

    // Light shaft plane behind door
    const alleyGlow = box(1.55, 3.25, 0.12, new THREE.MeshBasicMaterial({ color: '#60a5fa' }), 0, 1.65, -0.08, false, false);
    g.add(alleyGlow);

    // EXIT sign above
    g.add(box(0.75, 0.26, 0.14, makeMat('#ef4444', 0.3, 0, { emissive: '#ef4444', emissiveIntensity: 1.8 }), 0, 3.55, 0.12));

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.75, 0, 0.02);
    doorPivot.add(box(1.5, 3.2, 0.14, makeMat('#334155', 0.55, 0.4), 0.75, 1.6, 0));
    const lockLedMat = makeMat('#10b981', 0.2, 0, { emissive: '#10b981', emissiveIntensity: 1.5 });
    const lockLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), lockLedMat);
    lockLed.position.set(1.26, 1.7, 0.11);
    doorPivot.add(lockLed);
    g.add(doorPivot);

    root.add(g);

    rigs.set('back_door', {
      id: 'back_door',
      group: g,
      focusTarget: new THREE.Vector3(4.15, 1.75, -2.65),
      focusOffset: new THREE.Vector3(-0.6, 0.3, 2.75),
      setState: (state) => {
        const unsafe = state === 'UNSAFE';
        doorPivot.rotation.y = unsafe ? -0.45 : 0;
        alleyGlow.visible = unsafe;
        lockLedMat.color.set(unsafe ? '#ef4444' : '#10b981');
        lockLedMat.emissive.set(unsafe ? '#ef4444' : '#10b981');
      },
      update: () => {},
    });
  }

  // ===== 6. TIP JAR =====
  {
    const g = new THREE.Group();
    g.position.set(2.35, 1.44, -0.58);

    const jar = new THREE.Group();
    jar.add(cyl(0.18, 0.18, 0.38, 12, makeMat('#e0f2fe', 0.15, 0.1, { transparent: true, opacity: 0.6 }), 0, 0.19, 0));
    // Overflowing cash bills
    for (let i = 0; i < 4; i++) {
      const bill = box(0.12, 0.28, 0.03, makeMat('#22c55e', 0.7), (i - 1.5) * 0.06, 0.36, 0, false, false);
      bill.rotation.z = (i - 1.5) * 0.28;
      jar.add(bill);
    }
    g.add(jar);
    root.add(g);

    rigs.set('tip_jar', {
      id: 'tip_jar',
      group: g,
      focusTarget: new THREE.Vector3(2.35, 1.68, -0.58),
      focusOffset: new THREE.Vector3(0.25, 0.75, 1.65),
      setState: (state) => {
        jar.visible = state === 'UNSAFE';
      },
      update: () => {},
    });
  }

  return {
    overviewCamPos: new THREE.Vector3(0.2, 4.5, 8.95),
    overviewTarget: new THREE.Vector3(0.0, 1.55, -1.05),
    panSpanX: 2.6,
    panSpanY: 0.45,
  };
}

export function buildDioramaForLevel(level: LevelConfig): BuiltDiorama {
  const scene = new THREE.Scene();
  const rigs = new Map<string, StatefulRig>();

  let meta: {
    overviewCamPos: THREE.Vector3;
    overviewTarget: THREE.Vector3;
    panSpanX: number;
    panSpanY: number;
  };

  if (level.visualTheme === 'street_glare') {
    meta = buildStreetDiorama(scene, rigs);
  } else if (level.visualTheme === 'cafe') {
    meta = buildCafeDiorama(scene, rigs);
  } else {
    meta = buildApartmentDiorama(scene, rigs);
  }

  const dispose = () => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  };

  return {
    scene,
    rigs,
    ...meta,
    dispose,
  };
}
