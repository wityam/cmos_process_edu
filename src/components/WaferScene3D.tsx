import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, EyeOff, Layers, RotateCcw } from 'lucide-react';
import { MATERIALS, MaterialId, WaferState } from '../data/cmosProcess';

interface WaferScene3DProps {
  waferState: WaferState;
  explodeAmount: number;
  selectedMaterial: MaterialId | null;
  hoveredMaterial: MaterialId | null;
  onSelectMaterial: (id: MaterialId | null) => void;
  onHoverMaterial: (id: MaterialId | null) => void;
}

type CameraPreset = 'isometric' | 'cross_section' | 'top_mask' | 'gate_zoom';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  isometric: { pos: [9.5, 6.8, 10.8], target: [0, 0.2, 0] },
  cross_section: { pos: [0, 1.35, 12.6], target: [0, 0.0, 0] },
  top_mask: { pos: [0, 13.5, 0.4], target: [0, 0, 0] },
  gate_zoom: { pos: [-2.8, 2.5, 5.4], target: [-2.8, 0.25, 0.4] },
};

// Pre-allocated math helpers outside render loop (zero GC)
const _vec3 = new THREE.Vector3();
const _targetVec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _color = new THREE.Color();

function createChuckDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1024, 1024);

    const cx = 512;
    const cy = 512;

    // Subtle concentric precision chuck rings
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    for (const r of [180, 290, 380, 455, 488]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial alignment ticks
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r1 = major ? 442 : 462;
      const r2 = 485;
      ctx.strokeStyle = major ? '#64748b' : '#475569';
      ctx.lineWidth = major ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Subtle cross-hair alignment axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 460, cy);
    ctx.lineTo(cx + 460, cy);
    ctx.moveTo(cx, cy - 460);
    ctx.lineTo(cx, cy + 460);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.32)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Creates extruded Bird's Beak LOCOS Field Oxide profile along Z
function createBirdsBeakGeo(
  xStart: number,
  xEnd: number,
  leftBeak: boolean,
  rightBeak: boolean,
  depthZ: number
): THREE.ExtrudeGeometry {
  const beakLen = 0.55;
  const topY = 0.24;
  const botY = -0.22;
  const shape = new THREE.Shape();

  const innerLeft = leftBeak ? xStart + beakLen : xStart;
  const innerRight = rightBeak ? xEnd - beakLen : xEnd;

  if (leftBeak) {
    shape.moveTo(xStart, 0.01);
    shape.quadraticCurveTo(xStart + beakLen * 0.48, 0.04, innerLeft, topY);
  } else {
    shape.moveTo(xStart, topY);
  }

  shape.lineTo(innerRight, topY);

  if (rightBeak) {
    shape.quadraticCurveTo(xEnd - beakLen * 0.48, 0.04, xEnd, 0.01);
    shape.quadraticCurveTo(xEnd - beakLen * 0.48, -0.04, innerRight, botY);
  } else {
    shape.lineTo(xEnd, botY);
  }

  shape.lineTo(innerLeft, botY);

  if (leftBeak) {
    shape.quadraticCurveTo(xStart + beakLen * 0.48, -0.04, xStart, 0.01);
  } else {
    shape.lineTo(xStart, topY);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthZ,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depthZ / 2);
  return geo;
}

// Creates curved LDD sidewall spacer geometry flanking a poly gate
function createSpacerGeo(side: 'left' | 'right', depthZ: number): THREE.ExtrudeGeometry {
  const w = 0.28;
  const h = 0.58;
  const dir = side === 'left' ? -1 : 1;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(dir * w, 0);
  shape.quadraticCurveTo(dir * (w * 0.25), h * 0.42, 0, h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthZ,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depthZ / 2);
  return geo;
}

export const WaferScene3D: React.FC<WaferScene3DProps> = ({
  waferState,
  explodeAmount,
  selectedMaterial,
  hoveredMaterial,
  onSelectMaterial,
  onHoverMaterial,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    waferState,
    explodeAmount,
    selectedMaterial,
    hoveredMaterial,
  });
  stateRef.current = { waferState, explodeAmount, selectedMaterial, hoveredMaterial };

  const callbacksRef = useRef({ onSelectMaterial, onHoverMaterial });
  callbacksRef.current = { onSelectMaterial, onHoverMaterial };

  const cameraTargetRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.isometric.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.isometric.target),
  });

  const [activePreset, setActivePreset] = useState<CameraPreset>('isometric');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const handlePresetClick = (preset: CameraPreset) => {
    setActivePreset(preset);
    const p = CAMERA_PRESETS[preset];
    cameraTargetRef.current.pos.set(p.pos[0], p.pos[1], p.pos[2]);
    cameraTargetRef.current.target.set(p.target[0], p.target[1], p.target[2]);
    cameraTargetRef.current.active = true;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Software WebGL guard
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height, false);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');
    scene.fog = new THREE.FogExp2('#0f172a', 0.022);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.isometric.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...CAMERA_PRESETS.isometric.target);
    controls.addEventListener('start', () => {
      cameraTargetRef.current.active = false;
    });

    // Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#bae6fd', '#1e293b', 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
    keyLight.position.set(8, 13, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    // Dynamic process light (UV / Thermal / Plasma)
    const processLight = new THREE.PointLight('#fb923c', 0, 18, 1.5);
    processLight.position.set(0, 4.5, 1.5);
    scene.add(processLight);

    // --- 1. CLEANROOM ELECTROSTATIC WAFER CHUCK PEDESTAL (Multi-Part Grounded Base) ---
    const chuckGroup = new THREE.Group();
    const dialTex = createChuckDialTexture();
    dialTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const shadowTex = createContactShadowTexture();
    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      })
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = -3.35;
    chuckGroup.add(contactShadowPlane);

    const chuckBaseMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.35,
      metalness: 0.85,
    });
    const chuckPlatenMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.25,
      metalness: 0.65,
    });
    const chuckRingMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.18,
      metalness: 0.92,
    });

    const basePedestal = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 0.52, 64), chuckBaseMat);
    basePedestal.position.y = -3.08;
    basePedestal.receiveShadow = true;
    chuckGroup.add(basePedestal);

    const chuckNeck = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 8.4, 0.22, 64), chuckRingMat);
    chuckNeck.position.y = -2.72;
    chuckGroup.add(chuckNeck);

    const chuckPlaten = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.1, 0.16, 64), chuckPlatenMat);
    chuckPlaten.position.y = -2.54;
    chuckPlaten.receiveShadow = true;
    chuckGroup.add(chuckPlaten);

    // Subtle rim bevel ring on chuck
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(8.08, 0.055, 12, 72), chuckRingMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -2.46;
    chuckGroup.add(rimRing);

    scene.add(chuckGroup);

    // --- 2. WAFER DIE ASSEMBLY (Rotating/Exploding Layer Hierarchy) ---
    const dieRoot = new THREE.Group();
    scene.add(dieRoot);

    const depthZ = 5.2;
    const halfZ = depthZ / 2;

    // Helper to build PBR materials mapped to MaterialId
    const matMap: Record<MaterialId, THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = {} as Record<
      MaterialId,
      THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial
    >;

    const clickableMeshes: THREE.Mesh[] = [];

    const makeMaterial = (id: MaterialId, extra?: Partial<THREE.MeshStandardMaterialParameters>) => {
      const spec = MATERIALS[id];
      const m = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: spec.roughness,
        metalness: spec.metalness,
        transparent: spec.opacity < 1,
        opacity: spec.opacity,
        depthWrite: spec.opacity >= 0.85,
        ...extra,
      });
      m.userData.baseColor = new THREE.Color(spec.color);
      m.userData.baseEmissive = new THREE.Color('#000000');
      matMap[id] = m;
      return m;
    };

    const regMesh = (mesh: THREE.Mesh, matId: MaterialId, baseY: number, explodeWeight: number) => {
      mesh.userData.materialId = matId;
      mesh.userData.baseY = baseY;
      mesh.userData.explodeWeight = explodeWeight;
      mesh.layers.enable(1);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      clickableMeshes.push(mesh);
      return mesh;
    };

    // Layer 0: P-Type Silicon Substrate (<100>)
    const subMat = makeMaterial('p_sub');
    const subGroup = new THREE.Group();
    // Main silicon block underneath wells/active
    const pSubMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 2.4, depthZ), subMat),
      'p_sub',
      -1.2,
      0
    );
    pSubMesh.position.y = -1.2;
    subGroup.add(pSubMesh);
    dieRoot.add(subGroup);

    // Layer 0b: P-Well (Left) & N-Well (Right) visible in front cutaway & top active
    const pWellMat = makeMaterial('p_well', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const nWellMat = makeMaterial('n_well', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

    const pWellMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(5.88, 1.55, depthZ + 0.025), pWellMat),
      'p_well',
      -0.78,
      0
    );
    pWellMesh.position.set(-2.98, -0.78, 0);
    dieRoot.add(pWellMesh);

    const nWellMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(5.88, 1.55, depthZ + 0.025), nWellMat),
      'n_well',
      -0.78,
      0
    );
    nWellMesh.position.set(2.98, -0.78, 0);
    dieRoot.add(nWellMesh);

    // Layer 1: LDD Shallow Extensions (NMOS & PMOS)
    const nLddMat = makeMaterial('n_ldd', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pLddMat = makeMaterial('p_ldd', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

    const lddGeo = new THREE.BoxGeometry(0.95, 0.2, depthZ + 0.04);
    const nLddLeft = regMesh(new THREE.Mesh(lddGeo, nLddMat), 'n_ldd', -0.09, 0.08);
    nLddLeft.position.set(-3.45, -0.09, 0);
    const nLddRight = regMesh(new THREE.Mesh(lddGeo, nLddMat), 'n_ldd', -0.09, 0.08);
    nLddRight.position.set(-2.15, -0.09, 0);
    const pLddLeft = regMesh(new THREE.Mesh(lddGeo, pLddMat), 'p_ldd', -0.09, 0.08);
    pLddLeft.position.set(2.15, -0.09, 0);
    const pLddRight = regMesh(new THREE.Mesh(lddGeo, pLddMat), 'p_ldd', -0.09, 0.08);
    pLddRight.position.set(3.45, -0.09, 0);
    dieRoot.add(nLddLeft, nLddRight, pLddLeft, pLddRight);

    // Layer 2: Heavy N+ & P+ Source/Drain Junctions
    const nPlusMat = makeMaterial('n_plus', { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const pPlusMat = makeMaterial('p_plus', { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

    const sdGeo = new THREE.BoxGeometry(1.02, 0.42, depthZ + 0.05);
    const nPlusSrc = regMesh(new THREE.Mesh(sdGeo, nPlusMat), 'n_plus', -0.2, 0.14);
    nPlusSrc.position.set(-3.88, -0.2, 0);
    const nPlusDrn = regMesh(new THREE.Mesh(sdGeo, nPlusMat), 'n_plus', -0.2, 0.14);
    nPlusDrn.position.set(-1.72, -0.2, 0);
    const pPlusDrn = regMesh(new THREE.Mesh(sdGeo, pPlusMat), 'p_plus', -0.2, 0.14);
    pPlusDrn.position.set(1.72, -0.2, 0);
    const pPlusSrc = regMesh(new THREE.Mesh(sdGeo, pPlusMat), 'p_plus', -0.2, 0.14);
    pPlusSrc.position.set(3.88, -0.2, 0);
    dieRoot.add(nPlusSrc, nPlusDrn, pPlusDrn, pPlusSrc);

    // Layer 3: Pad Oxide & Nitride Oxidation Mask
    const padOxMat = makeMaterial('pad_oxide');
    const padOxBlanket = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.07, depthZ), padOxMat),
      'pad_oxide',
      0.035,
      0.32
    );
    const padOxLeftActive = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, depthZ), padOxMat),
      'pad_oxide',
      0.035,
      0.32
    );
    padOxLeftActive.position.x = -2.8;
    const padOxRightActive = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, depthZ), padOxMat),
      'pad_oxide',
      0.035,
      0.32
    );
    padOxRightActive.position.x = 2.8;
    dieRoot.add(padOxBlanket, padOxLeftActive, padOxRightActive);

    const nitrideMat = makeMaterial('nitride');
    const nitrideBlanket = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, depthZ), nitrideMat),
      'nitride',
      0.15,
      0.62
    );
    const nitrideLeftPad = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, depthZ), nitrideMat),
      'nitride',
      0.15,
      0.62
    );
    nitrideLeftPad.position.x = -2.8;
    const nitrideRightPad = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, depthZ), nitrideMat),
      'nitride',
      0.15,
      0.62
    );
    nitrideRightPad.position.x = 2.8;
    dieRoot.add(nitrideBlanket, nitrideLeftPad, nitrideRightPad);

    // Layer 4: LOCOS Field Oxide with Bird's Beak geometry
    const foxMat = makeMaterial('field_oxide');
    const foxLeft = regMesh(
      new THREE.Mesh(createBirdsBeakGeo(-6.0, -4.25, false, true, depthZ), foxMat),
      'field_oxide',
      0,
      0.45
    );
    const foxCenter = regMesh(
      new THREE.Mesh(createBirdsBeakGeo(-1.35, 1.35, true, true, depthZ), foxMat),
      'field_oxide',
      0,
      0.45
    );
    const foxRight = regMesh(
      new THREE.Mesh(createBirdsBeakGeo(4.25, 6.0, true, false, depthZ), foxMat),
      'field_oxide',
      0,
      0.45
    );
    dieRoot.add(foxLeft, foxCenter, foxRight);

    // Layer 5: Ultra-Thin Dry Gate Oxide
    const gateOxMat = makeMaterial('gate_oxide');
    const gateOxLeft = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.055, depthZ), gateOxMat),
      'gate_oxide',
      0.028,
      0.65
    );
    gateOxLeft.position.x = -2.8;
    const gateOxRight = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.055, depthZ), gateOxMat),
      'gate_oxide',
      0.028,
      0.65
    );
    gateOxRight.position.x = 2.8;
    dieRoot.add(gateOxLeft, gateOxRight);

    // Layer 6: Polysilicon Gate (Blanket -> Patterned NMOS & PMOS Gates + Rear Inverter Bridge!)
    const polyMat = makeMaterial('poly_gate');
    const polyBlanketMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.62, depthZ), polyMat),
      'poly_gate',
      0.36,
      0.95
    );
    const polyLeftGate = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, depthZ), polyMat),
      'poly_gate',
      0.36,
      0.95
    );
    polyLeftGate.position.x = -2.8;
    const polyRightGate = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, depthZ), polyMat),
      'poly_gate',
      0.36,
      0.95
    );
    polyRightGate.position.x = 2.8;
    // Authentic CMOS Inverter Shared Gate Bus Bridge along rear edge (z = -1.95)
    const polyBridge = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.56, 0.68), polyMat),
      'poly_gate',
      0.34,
      0.95
    );
    polyBridge.position.set(0, 0.34, -1.95);
    dieRoot.add(polyBlanketMesh, polyLeftGate, polyRightGate, polyBridge);

    // Layer 7: Nitride Sidewall Spacers (Curved ExtrudeGeometry)
    const spacerMat = makeMaterial('spacer');
    const spacerBlanketMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.24, depthZ - 0.04), spacerMat),
      'spacer',
      0.16,
      1.15
    );
    const spNMOS_L = regMesh(
      new THREE.Mesh(createSpacerGeo('left', depthZ), spacerMat),
      'spacer',
      0.05,
      1.15
    );
    spNMOS_L.position.x = -3.23;
    const spNMOS_R = regMesh(
      new THREE.Mesh(createSpacerGeo('right', depthZ), spacerMat),
      'spacer',
      0.05,
      1.15
    );
    spNMOS_R.position.x = -2.37;
    const spPMOS_L = regMesh(
      new THREE.Mesh(createSpacerGeo('left', depthZ), spacerMat),
      'spacer',
      0.05,
      1.15
    );
    spPMOS_L.position.x = 2.37;
    const spPMOS_R = regMesh(
      new THREE.Mesh(createSpacerGeo('right', depthZ), spacerMat),
      'spacer',
      0.05,
      1.15
    );
    spPMOS_R.position.x = 3.23;
    dieRoot.add(spacerBlanketMesh, spNMOS_L, spNMOS_R, spPMOS_L, spPMOS_R);

    // Layer 8: Interlayer Dielectric (ILD BPSG) with Contact Via Openings
    const ildMat = makeMaterial('ild');
    const ildGroup = new THREE.Group();
    // Full blanket ILD before via etch
    const ildSolidMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 1.38, depthZ), ildMat),
      'ild',
      0.72,
      1.45
    );
    ildGroup.add(ildSolidMesh);

    // Segmented ILD slabs leaving clean contact via trenches open when etched
    const ildSegments: Array<{ x: number; w: number }> = [
      { x: -5.1, w: 1.8 },
      { x: -2.8, w: 1.72 },
      { x: 0.0, w: 2.95 },
      { x: 2.8, w: 1.72 },
      { x: 5.1, w: 1.8 },
    ];
    const ildEtchedMeshes: THREE.Mesh[] = [];
    for (const seg of ildSegments) {
      const m = regMesh(
        new THREE.Mesh(new THREE.BoxGeometry(seg.w, 1.38, depthZ), ildMat),
        'ild',
        0.72,
        1.45
      );
      m.position.x = seg.x;
      ildEtchedMeshes.push(m);
      ildGroup.add(m);
    }
    dieRoot.add(ildGroup);

    // Layer 9: Metal 1 (Al-Cu) Contact Plugs + CMOS Inverter Routing Rails
    const metalMat = makeMaterial('metal1');
    const metalBlanketMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.42, depthZ), metalMat),
      'metal1',
      1.62,
      1.95
    );

    const metalGroup = new THREE.Group();
    const viaGeo = new THREE.BoxGeometry(0.48, 1.42, 0.9);
    const viaPositions = [-3.94, -1.7, 1.7, 3.94];
    for (const vx of viaPositions) {
      const plug = regMesh(new THREE.Mesh(viaGeo, metalMat), 'metal1', 0.72, 1.85);
      plug.position.set(vx, 0.72, 0.35);
      metalGroup.add(plug);
    }
    // Gate Vin via plug down to rear poly bridge
    const gateVia = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.96, 0.55), metalMat),
      'metal1',
      0.95,
      1.85
    );
    gateVia.position.set(0, 0.95, -1.95);
    metalGroup.add(gateVia);

    // Top Metal 1 Rails: VSS (left), Vin (rear), Vout (center bridge), VDD (right)
    const railVSS = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, depthZ * 0.86), metalMat),
      'metal1',
      1.59,
      1.95
    );
    railVSS.position.set(-4.35, 1.59, 0.25);

    const railVout = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.36, 1.35), metalMat),
      'metal1',
      1.59,
      1.95
    );
    railVout.position.set(0, 1.59, 0.45);

    const railVin = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, 1.1), metalMat),
      'metal1',
      1.59,
      1.95
    );
    railVin.position.set(0, 1.59, -1.95);

    const railVDD = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, depthZ * 0.86), metalMat),
      'metal1',
      1.59,
      1.95
    );
    railVDD.position.set(4.35, 1.59, 0.25);

    metalGroup.add(railVSS, railVout, railVin, railVDD);
    dieRoot.add(metalBlanketMesh, metalGroup);

    // Layer 10: Final Passivation Overcoat
    const passMat = makeMaterial('passivation');
    const passMesh = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.38, depthZ), passMat),
      'passivation',
      1.98,
      2.35
    );
    dieRoot.add(passMesh);

    // Layer 11: Dynamic Photoresist Masks
    const prMat = makeMaterial('photoresist');
    const prGroup = new THREE.Group();
    const prLeftHalf = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.46, depthZ + 0.02), prMat),
      'photoresist',
      0.52,
      1.3
    );
    prLeftHalf.position.x = -3.02;
    const prRightHalf = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.46, depthZ + 0.02), prMat),
      'photoresist',
      0.52,
      1.3
    );
    prRightHalf.position.x = 3.02;
    const prPolyLeft = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, depthZ + 0.02), prMat),
      'photoresist',
      0.9,
      1.35
    );
    prPolyLeft.position.x = -2.8;
    const prPolyRight = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, depthZ + 0.02), prMat),
      'photoresist',
      0.9,
      1.35
    );
    prPolyRight.position.x = 2.8;
    const prFull = regMesh(
      new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.46, depthZ + 0.02), prMat),
      'photoresist',
      0.52,
      1.3
    );
    prGroup.add(prLeftHalf, prRightHalf, prPolyLeft, prPolyRight, prFull);
    dieRoot.add(prGroup);

    // --- 3. OVERHEAD LITHOGRAPHY PHOTOMASK & UV PROJECTION CONES ---
    const maskGroup = new THREE.Group();
    maskGroup.position.y = 3.8;
    const quartzMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.2,
      metalness: 0.9,
    });
    const quartzPlate = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.14, 5.8), quartzMat);
    maskGroup.add(quartzPlate);

    const chromeLeft = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.17, 5.4), chromeMat);
    chromeLeft.position.x = -3.0;
    const chromeRight = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.17, 5.4), chromeMat);
    chromeRight.position.x = 3.0;
    maskGroup.add(chromeLeft, chromeRight);

    const uvBeamMat = new THREE.MeshBasicMaterial({
      color: '#818cf8',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const uvBeamLeft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 5.0), uvBeamMat);
    uvBeamLeft.position.set(-3.0, -1.7, 0);
    const uvBeamRight = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 5.0), uvBeamMat);
    uvBeamRight.position.set(3.0, -1.7, 0);
    maskGroup.add(uvBeamLeft, uvBeamRight);
    scene.add(maskGroup);

    // --- 4. CMOS INVERSION CHANNELS & CARRIER FLOW (Step 14) ---
    const channelMatNMOS = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const channelNMOS = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, depthZ + 0.06), channelMatNMOS);
    channelNMOS.position.set(-2.8, -0.04, 0);

    const channelMatPMOS = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const channelPMOS = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, depthZ + 0.06), channelMatPMOS);
    channelPMOS.position.set(2.8, -0.04, 0);
    dieRoot.add(channelNMOS, channelPMOS);

    // --- 5. INSTANCED PROCESS PARTICLES (Ions, Oxidants, Plasma, Deposition, Carriers) ---
    const PARTICLE_COUNT = 260;
    const particleGeo = new THREE.SphereGeometry(0.068, 8, 8);
    const particleMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    particleMesh.frustumCulled = false;
    scene.add(particleMesh);

    const pData = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: (Math.random() - 0.5) * 11.4,
      y: Math.random() * 4.5,
      z: (Math.random() - 0.5) * (depthZ - 0.4),
      speed: 1.8 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    }));

    // --- 6. RAYCASTING FOR SYNCHRONIZED 3D <-> 2D LAYER INSPECTION ---
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastMove = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMove < 50) return;
      lastMove = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false).filter((h) => h.object.visible);
      if (hits.length > 0) {
        const matId = hits[0].object.userData.materialId as MaterialId;
        renderer.domElement.style.cursor = 'pointer';
        callbacksRef.current.onHoverMaterial(matId);
      } else {
        renderer.domElement.style.cursor = 'grab';
        callbacksRef.current.onHoverMaterial(null);
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 5) return; // Ignore orbit drags
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false).filter((h) => h.object.visible);
      if (hits.length > 0) {
        const matId = hits[0].object.userData.materialId as MaterialId;
        callbacksRef.current.onSelectMaterial(matId);
      } else {
        callbacksRef.current.onSelectMaterial(null);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Pre-compile shaders on hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer (deferred to rAF + updateStyle=false to prevent ResizeObserver loop)
    let resizeRaf = 0;
    let lastW = width;
    let lastH = height;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const w = Math.max(100, Math.round(entry.contentRect.width));
      const h = Math.max(100, Math.round(entry.contentRect.height));
      if (w === lastW && h === lastH) return;
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (disposed) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    });
    resizeObserver.observe(container);

    // Animation & software-WebGL pacing loop
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let smoothedExplode = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyStateToScene(dt: number, elapsed: number) {
      const { waferState: ws, explodeAmount: expTarget, selectedMaterial: sel, hoveredMaterial: hov } = stateRef.current;

      // Smooth exponential damping for exploded layer view
      smoothedExplode = THREE.MathUtils.damp(smoothedExplode, expTarget, 7, dt);

      // Smooth camera preset transitions
      if (cameraTargetRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraTargetRef.current.pos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraTargetRef.current.pos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraTargetRef.current.pos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraTargetRef.current.target.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraTargetRef.current.target.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraTargetRef.current.target.z, 6, dt);

        if (camera.position.distanceTo(cameraTargetRef.current.pos) < 0.03) {
          cameraTargetRef.current.active = false;
        }
      }
      controls.update();

      // Spin wafer gently during spin-coat sub-phase
      if (ws.spinCoatActive) {
        dieRoot.rotation.y += dt * 2.2;
      } else {
        dieRoot.rotation.y = THREE.MathUtils.damp(dieRoot.rotation.y, 0, 5, dt);
      }

      // Highlight hovered or selected material cleanly
      const activeId = hov || sel;
      (Object.keys(matMap) as MaterialId[]).forEach((id) => {
        const m = matMap[id];
        if (id === activeId) {
          m.emissive.copy(m.userData.baseColor).multiplyScalar(0.45);
        } else {
          m.emissive.setHex(0x000000);
        }
      });

      // RTA thermal flash
      if (ws.rtaFlash > 0.01) {
        matMap.p_sub.emissive.set('#fb923c').multiplyScalar(ws.rtaFlash * 0.45);
        matMap.p_plus.emissive.set('#fb923c').multiplyScalar(ws.rtaFlash * 0.7);
      }

      // Update layer visibility & scales from WaferState
      pWellMesh.visible = ws.pWellDepth > 0.02;
      pWellMesh.scale.y = Math.max(0.05, ws.pWellDepth);
      pWellMesh.position.y = -0.78 * pWellMesh.scale.y;

      nWellMesh.visible = ws.nWellDepth > 0.02;
      nWellMesh.scale.y = Math.max(0.05, ws.nWellDepth);
      nWellMesh.position.y = -0.78 * nWellMesh.scale.y;

      // LDD & S/D
      const showLdd = ws.lddGrowth > 0.02;
      [nLddLeft, nLddRight, pLddLeft, pLddRight].forEach((m) => {
        m.visible = showLdd;
        m.scale.y = Math.max(0.1, ws.lddGrowth);
      });

      const showNPlus = ws.nPlusDepth > 0.02;
      [nPlusSrc, nPlusDrn].forEach((m) => {
        m.visible = showNPlus;
        m.scale.y = Math.max(0.1, ws.nPlusDepth);
        m.position.y = -0.2 * m.scale.y + smoothedExplode * 0.14;
      });

      const showPPlus = ws.pPlusDepth > 0.02;
      [pPlusDrn, pPlusSrc].forEach((m) => {
        m.visible = showPPlus;
        m.scale.y = Math.max(0.1, ws.pPlusDepth);
        m.position.y = -0.2 * m.scale.y + smoothedExplode * 0.14;
      });

      // Pad oxide & Nitride
      padOxBlanket.visible = ws.hasPadOxide && !ws.nitridePatterned;
      padOxBlanket.scale.y = Math.max(0.1, ws.padOxideThickness);
      padOxLeftActive.visible = ws.hasPadOxide && ws.nitridePatterned;
      padOxRightActive.visible = ws.hasPadOxide && ws.nitridePatterned;

      nitrideBlanket.visible = ws.hasNitrideMask && !ws.nitridePatterned;
      nitrideBlanket.scale.y = Math.max(0.1, ws.nitrideThickness);
      nitrideLeftPad.visible = ws.hasNitrideMask && ws.nitridePatterned;
      nitrideLeftPad.scale.y = Math.max(0.1, ws.nitrideThickness);
      nitrideRightPad.visible = ws.hasNitrideMask && ws.nitridePatterned;
      nitrideRightPad.scale.y = Math.max(0.1, ws.nitrideThickness);

      // LOCOS Field Oxide
      const showFox = ws.fieldOxideGrowth > 0.02;
      [foxLeft, foxCenter, foxRight].forEach((m) => {
        m.visible = showFox;
        m.scale.y = Math.max(0.08, ws.fieldOxideGrowth);
      });

      // Gate Oxide
      const showGateOx = ws.gateOxideGrowth > 0.02;
      gateOxLeft.visible = showGateOx;
      gateOxRight.visible = showGateOx;
      gateOxLeft.scale.y = Math.max(0.1, ws.gateOxideGrowth);
      gateOxRight.scale.y = Math.max(0.1, ws.gateOxideGrowth);

      // Polysilicon Gate
      const polyEtching = ws.polyBlanket > 0.02 && ws.polyEtchProgress < 0.99;
      polyBlanketMesh.visible = polyEtching && ws.polyEtchProgress < 0.5;
      polyBlanketMesh.scale.y = Math.max(0.1, ws.polyBlanket * (1 - ws.polyEtchProgress * 0.9));

      const showGates = ws.polyEtchProgress >= 0.35;
      polyLeftGate.visible = showGates;
      polyRightGate.visible = showGates;
      polyBridge.visible = showGates;
      // Taper subtle gate profile from anisotropy slider
      const gateTapering = 1 + ws.polySidewallSlope * 0.18;
      polyLeftGate.scale.x = gateTapering;
      polyRightGate.scale.x = gateTapering;

      // Sidewall Spacers
      spacerBlanketMesh.visible = ws.spacerBlanket > 0.02 && ws.spacerEtchProgress < 0.65;
      spacerBlanketMesh.scale.y = Math.max(0.1, ws.spacerBlanket * (1 - ws.spacerEtchProgress));
      const showSpacers = ws.spacerEtchProgress > 0.25;
      [spNMOS_L, spNMOS_R, spPMOS_L, spPMOS_R].forEach((m) => {
        m.visible = showSpacers;
        m.scale.setScalar(Math.min(1, ws.spacerEtchProgress * 1.15));
        m.scale.z = 1;
      });

      // ILD & Contact Vias
      const showIld = ws.ildGrowth > 0.02;
      ildSolidMesh.visible = showIld && ws.ildViaEtch < 0.45;
      ildSolidMesh.scale.y = Math.max(0.05, ws.ildGrowth);
      const showEtchedIld = showIld && ws.ildViaEtch >= 0.45;
      ildEtchedMeshes.forEach((m) => {
        m.visible = showEtchedIld;
        m.scale.y = Math.max(0.05, ws.ildGrowth);
      });

      // Metal 1
      const showMetalBlanket = ws.metalBlanket > 0.02 && ws.metalPatternEtch < 0.5;
      metalBlanketMesh.visible = showMetalBlanket;
      metalBlanketMesh.scale.y = Math.max(0.1, ws.metalBlanket);

      const showMetalLines = ws.metalPatternEtch >= 0.5;
      metalGroup.visible = showMetalLines;

      // Passivation
      passMesh.visible = ws.passivationGrowth > 0.02;
      passMesh.scale.y = Math.max(0.08, ws.passivationGrowth);

      // Photoresist mask visibility
      prGroup.visible = ws.resistMode !== 'none';
      if (ws.resistMode === 'nwell_open' || ws.resistMode === 'nmos_open') {
        prFull.visible = ws.resistProgress < 0.22;
        prLeftHalf.visible = ws.resistProgress >= 0.22;
        prRightHalf.visible = false;
        prPolyLeft.visible = false;
        prPolyRight.visible = false;
      } else if (ws.resistMode === 'pwell_open' || ws.resistMode === 'pmos_open') {
        prFull.visible = ws.resistProgress < 0.22;
        prLeftHalf.visible = false;
        prRightHalf.visible = ws.resistProgress >= 0.22;
        prPolyLeft.visible = false;
        prPolyRight.visible = false;
      } else if (ws.resistMode === 'poly_gates') {
        prFull.visible = ws.resistProgress < 0.25;
        prLeftHalf.visible = false;
        prRightHalf.visible = false;
        prPolyLeft.visible = ws.resistProgress >= 0.25;
        prPolyRight.visible = ws.resistProgress >= 0.25;
      } else {
        prFull.visible = ws.resistProgress < 0.35;
        prLeftHalf.visible = false;
        prRightHalf.visible = false;
        prPolyLeft.visible = false;
        prPolyRight.visible = false;
      }

      // Apply smooth vertical Exploded View separation
      for (const m of clickableMeshes) {
        if (m.userData.baseY !== undefined && m.userData.explodeWeight !== undefined) {
          m.position.y = m.userData.baseY + smoothedExplode * m.userData.explodeWeight * 1.45;
        }
      }

      // Overhead Photomask & UV Beam visibility
      maskGroup.visible = ws.uvExposeActive;
      if (ws.uvExposeActive) {
        const showRightWindow = ws.resistMode === 'nwell_open' || ws.resistMode === 'nmos_open';
        const showLeftWindow = ws.resistMode === 'pwell_open' || ws.resistMode === 'pmos_open';
        chromeLeft.visible = showRightWindow || ws.resistMode === 'poly_gates';
        chromeRight.visible = showLeftWindow || ws.resistMode === 'poly_gates';
        uvBeamRight.visible = showRightWindow || !showLeftWindow;
        uvBeamLeft.visible = showLeftWindow || !showRightWindow;
        uvBeamMat.opacity = 0.16 + 0.08 * Math.sin(elapsed * 8);
      }

      // Process Light color & intensity
      if (ws.uvExposeActive) {
        processLight.color.set('#818cf8');
        processLight.intensity = 4.5;
      } else if (ws.oxidationActive || ws.annealActive) {
        processLight.color.set('#fb923c');
        processLight.intensity = ws.rtaFlash > 0.1 ? 12 * ws.rtaFlash : 3.2;
      } else if (ws.plasmaEtchActive) {
        processLight.color.set('#c084fc');
        processLight.intensity = 4.2;
      } else if (ws.ionBeamTarget !== 'none') {
        processLight.color.set('#38bdf8');
        processLight.intensity = 3.0;
      } else {
        processLight.intensity = 0;
      }

      // CMOS Test Channel Glow (Step 14)
      if (ws.cmosTestActive) {
        channelMatNMOS.opacity = ws.vinHigh ? 0.85 : 0.05;
        channelMatPMOS.opacity = ws.vinHigh ? 0.05 : 0.85;
      } else {
        channelMatNMOS.opacity = 0;
        channelMatPMOS.opacity = 0;
      }

      // Animate Instanced Process Particles
      const particlesActive =
        ws.ionBeamTarget !== 'none' ||
        ws.plasmaEtchActive ||
        ws.oxidationActive ||
        ws.depositionActive ||
        ws.cmosTestActive;

      particleMesh.visible = particlesActive;
      if (particlesActive) {
        let pColorHex = '#38bdf8';
        if (ws.ionBeamTarget === 'nwell' || ws.ionBeamTarget === 'nplus' || ws.ionBeamTarget === 'ldd') {
          pColorHex = '#38bdf8';
        } else if (ws.ionBeamTarget === 'pwell' || ws.ionBeamTarget === 'pplus' || ws.ionBeamTarget === 'vt') {
          pColorHex = '#fbbf24';
        } else if (ws.plasmaEtchActive) {
          pColorHex = '#c084fc';
        } else if (ws.oxidationActive) {
          pColorHex = '#fb923c';
        } else if (ws.depositionActive) {
          pColorHex = '#94a3b8';
        } else if (ws.cmosTestActive) {
          pColorHex = ws.vinHigh ? '#38bdf8' : '#fbbf24';
        }
        _color.set(pColorHex);
        particleMat.color.copy(_color);

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const pd = pData[i];
          let px = pd.x;
          let py = pd.y;
          let pz = pd.z;
          let scale = 1;

          if (ws.cmosTestActive) {
            // Animated electrons/holes flowing through active channel + Vout
            const t = (elapsed * 0.75 + pd.phase) % 1;
            if (ws.vinHigh) {
              // NMOS conducting: VSS (-4.3) -> NMOS channel (-2.8) -> Vout (-1.7 -> 0)
              px = THREE.MathUtils.lerp(-4.1, -1.7, t);
              py = t < 0.25 || t > 0.75 ? THREE.MathUtils.lerp(1.55, 0.02, Math.sin(t * Math.PI)) : 0.04;
              pz = Math.sin(pd.phase * 3) * 1.4;
            } else {
              // PMOS conducting: VDD (+4.3) -> PMOS channel (+2.8) -> Vout (+1.7 -> 0)
              px = THREE.MathUtils.lerp(4.1, 1.7, t);
              py = t < 0.25 || t > 0.75 ? THREE.MathUtils.lerp(1.55, 0.02, Math.sin(t * Math.PI)) : 0.04;
              pz = Math.sin(pd.phase * 3) * 1.4;
            }
            scale = 1.15;
          } else if (ws.ionBeamTarget !== 'none') {
            // Directional downward ion shower
            pd.y -= dt * pd.speed * 2.2;
            if (pd.y < -0.2) pd.y = 4.5 + Math.random() * 1.2;
            py = pd.y;

            // Mask left/right depending on target
            if ((ws.ionBeamTarget === 'nwell' || ws.ionBeamTarget === 'nplus') && px < 0 && py < 0.75) {
              scale = 0.01; // Blocked by photoresist!
            } else if ((ws.ionBeamTarget === 'pwell' || ws.ionBeamTarget === 'pplus') && px > 0 && py < 0.75) {
              scale = 0.01;
            }
            // Self-aligned gate blocking
            if (
              (ws.ionBeamTarget === 'nplus' || ws.ionBeamTarget === 'pplus' || ws.ionBeamTarget === 'ldd') &&
              (Math.abs(px + 2.8) < 0.45 || Math.abs(px - 2.8) < 0.45) &&
              py < 0.65
            ) {
              scale = 0.01;
            }
            _scaleVec.set(0.55, 2.2 * scale, 0.55);
          } else if (ws.plasmaEtchActive) {
            pd.y -= dt * pd.speed * 1.8;
            if (pd.y < 0.15) pd.y = 4.0 + Math.random();
            py = pd.y;
            px = pd.x + Math.sin(elapsed * 5 + pd.phase) * 0.08;
            _scaleVec.set(0.85, 1.4, 0.85);
          } else if (ws.oxidationActive) {
            // Diffusing oxygen/steam molecules hovering & entering surface
            pd.y -= dt * pd.speed * 0.7;
            if (pd.y < -0.1) pd.y = 3.4 + Math.random();
            py = pd.y;
            px = pd.x + Math.sin(elapsed * 2.5 + pd.phase) * 0.35;
            pz = pd.z + Math.cos(elapsed * 2.2 + pd.phase) * 0.25;
            _scaleVec.set(1, 1, 1);
          } else {
            // Vapor deposition settling gently
            pd.y -= dt * pd.speed * 0.9;
            if (pd.y < 0.2) pd.y = 3.8 + Math.random();
            py = pd.y;
            _scaleVec.set(0.9, 0.9, 0.9);
          }

          if (ws.cmosTestActive) {
            _scaleVec.set(scale, scale, scale);
          }

          _vec3.set(px, py, pz);
          _quat.identity();
          _mat4.compose(_vec3, _quat, _scaleVec);
          particleMesh.setMatrixAt(i, _mat4);
        }
        particleMesh.instanceMatrix.needsUpdate = true;
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      applyStateToScene(dt, elapsed);
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRaf);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envTex.dispose();
      dialTex.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-200 p-6 text-center">
        <p className="text-sm font-medium">3D WebGL viewport unavailable in this browser context.</p>
        <p className="text-xs text-slate-400 mt-1">
          Switch to the 2D Cross-Section view above to inspect all planar CMOS layers.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-slate-900 overflow-hidden select-none">
      {/* Isolated WebGL mount container */}
      <div ref={containerRef} className="relative w-full h-full" />

      {/* Quiet top-left spatial orientation label (no pill enclosing clutter) */}
      <div className="pointer-events-none absolute top-3.5 left-4 z-10 flex items-center gap-2.5 text-xs text-slate-300 font-mono">
        <span className="font-semibold text-white">3D Die Cutaway</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>NMOS (Left) · PMOS (Right)</span>
      </div>

      {/* Collapsible Bottom Control Dock (Zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[95%]">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="mb-1.5 px-3 py-1 rounded-md text-[11px] font-medium text-slate-200 bg-slate-900/90 border border-slate-700/80 hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          {hudCollapsed ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{hudCollapsed ? 'Show Camera Controls' : 'Hide Camera Controls'}</span>
        </button>

        {!hudCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700/80 shadow-lg">
            {(
              [
                ['isometric', 'Isometric'],
                ['cross_section', 'Front Cutaway'],
                ['top_mask', 'Top Layout'],
                ['gate_zoom', 'Gate Detail'],
              ] as Array<[CameraPreset, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handlePresetClick(key)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePreset === key
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}

            <span className="h-4 w-px bg-slate-700 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => handlePresetClick('isometric')}
              className="px-2.5 py-1 rounded text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              title="Reset camera angle"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset View</span>
            </button>

            {explodeAmount > 0.01 && (
              <span className="px-2 py-0.5 text-[11px] font-mono text-sky-300 flex items-center gap-1 whitespace-nowrap">
                <Layers className="w-3 h-3" />
                Explode {Math.round(explodeAmount * 100)}%
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
