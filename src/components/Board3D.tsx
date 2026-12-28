import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Chess, Square } from 'chess.js';
import { BOARD_THEMES, BoardThemeId, PieceColor, PieceType } from '../engine/types';

export interface InspectedPiece {
  square: string;
  color: PieceColor;
  type: PieceType;
  legalTargets: string[];
}

interface Board3DProps {
  fen: string;
  mode: 'inspect' | 'play';
  orientation?: 'white' | 'black';
  themeId?: BoardThemeId;
  reducedMotion?: boolean;
  introAnimation?: boolean;
  alwaysPlayIntro?: boolean;
  introReplayKey?: number;
  lastMove?: { from: string; to: string } | null;
  onInspectPiece?: (info: InspectedPiece | null) => void;
  onMove?: (from: string, to: string, promotion?: PieceType) => boolean | void;
  className?: string;
}

interface PieceAnimSpec {
  group: THREE.Group;
  color: PieceColor;
  type: PieceType;
  startPos: THREE.Vector3;
  midPos: THREE.Vector3;
  endPos: THREE.Vector3;
  delay: number;
  duration: number;
  arcHeight: number;
  landed: boolean;
  hasFlourish: boolean;
  flourishStart: number;
  flourishDur: number;
  flourishFrom: THREE.Vector3;
  flourishTo: THREE.Vector3;
  flourishArc: number;
  flourishLanded: boolean;
}

interface LandingRipple {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  bornAt: number;
  duration: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function sqToWorld(sq: string): { x: number; z: number } {
  const c = FILES.indexOf(sq[0]);
  const r = RANKS.indexOf(sq[1]);
  return { x: c - 3.5, z: r - 3.5 };
}

/**
 * Procedural wood grain texture for the board frame.
 */
function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2A231D';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.08) * 8 + Math.sin(y * 0.025) * 14;
    const tone = Math.floor(32 + (Math.sin((y + wave) * 0.14) + 1) * 10);
    ctx.fillStyle = `rgb(${tone + 10}, ${tone + 4}, ${tone})`;
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Procedural lathe Staunton piece builders.
 */
function buildPieceGeometry(type: PieceType): THREE.Group {
  const group = new THREE.Group();

  const makeLathe = (pts: [number, number][], segs = 22) => {
    const vecs = pts.map(([r, y]) => new THREE.Vector2(Math.max(0.004, r), y));
    return new THREE.LatheGeometry(vecs, segs);
  };

  if (type === 'p') {
    const body = new THREE.Mesh(
      makeLathe([
        [0.34, 0],
        [0.34, 0.08],
        [0.29, 0.13],
        [0.22, 0.22],
        [0.14, 0.48],
        [0.19, 0.56],
        [0.12, 0.62],
        [0.08, 0.68],
      ])
    );
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16));
    head.position.y = 0.78;
    group.add(body, head);
  } else if (type === 'r') {
    const body = new THREE.Mesh(
      makeLathe([
        [0.36, 0],
        [0.36, 0.09],
        [0.3, 0.16],
        [0.24, 0.26],
        [0.2, 0.74],
        [0.27, 0.84],
        [0.29, 0.96],
        [0.21, 0.96],
        [0.21, 0.86],
      ])
    );
    group.add(body);
    // Crenellations
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.09));
      tooth.position.set(Math.cos(a) * 0.235, 1.0, Math.sin(a) * 0.235);
      tooth.rotation.y = -a;
      group.add(tooth);
    }
  } else if (type === 'n') {
    const base = new THREE.Mesh(
      makeLathe([
        [0.36, 0],
        [0.36, 0.09],
        [0.3, 0.16],
        [0.25, 0.26],
        [0.18, 0.34],
      ])
    );
    const shape = new THREE.Shape();
    shape.moveTo(-0.18, 0.3);
    shape.lineTo(0.2, 0.3);
    shape.quadraticCurveTo(0.24, 0.56, 0.16, 0.78);
    shape.lineTo(0.26, 0.92);
    shape.lineTo(0.14, 1.08);
    shape.lineTo(0.06, 1.2);
    shape.lineTo(-0.02, 1.1);
    shape.lineTo(-0.24, 0.96);
    shape.quadraticCurveTo(-0.34, 0.88, -0.26, 0.8);
    shape.lineTo(-0.08, 0.82);
    shape.quadraticCurveTo(-0.12, 0.65, -0.18, 0.3);

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 3,
    });
    extrude.translate(0, 0, -0.11);
    const head = new THREE.Mesh(extrude);
    group.add(base, head);
  } else if (type === 'b') {
    const body = new THREE.Mesh(
      makeLathe([
        [0.36, 0],
        [0.36, 0.09],
        [0.3, 0.16],
        [0.23, 0.28],
        [0.14, 0.68],
        [0.21, 0.76],
        [0.13, 0.84],
        [0.2, 1.0],
        [0.14, 1.18],
        [0.04, 1.26],
      ])
    );
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12));
    finial.position.y = 1.32;
    group.add(body, finial);
  } else if (type === 'q') {
    const body = new THREE.Mesh(
      makeLathe([
        [0.38, 0],
        [0.38, 0.1],
        [0.32, 0.18],
        [0.25, 0.3],
        [0.16, 0.84],
        [0.24, 0.94],
        [0.16, 1.02],
        [0.26, 1.22],
        [0.12, 1.26],
      ])
    );
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14));
    dome.position.y = 1.28;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10));
    tip.position.y = 1.46;
    group.add(body, dome, tip);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8));
      bead.position.set(Math.cos(a) * 0.24, 1.28, Math.sin(a) * 0.24);
      group.add(bead);
    }
  } else {
    // King
    const body = new THREE.Mesh(
      makeLathe([
        [0.39, 0],
        [0.39, 0.1],
        [0.33, 0.18],
        [0.26, 0.32],
        [0.17, 0.92],
        [0.26, 1.02],
        [0.17, 1.12],
        [0.27, 1.34],
        [0.12, 1.42],
      ])
    );
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08));
    crossV.position.y = 1.56;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.08));
    crossH.position.y = 1.59;
    group.add(body, crossV, crossH);
  }

  return group;
}

export const Board3D: React.FC<Board3DProps> = ({
  fen,
  mode,
  orientation = 'white',
  themeId = 'sage',
  reducedMotion = false,
  introAnimation = false,
  alwaysPlayIntro = false,
  introReplayKey = 0,
  lastMove = null,
  onInspectPiece,
  onMove,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  const selectedRef = useRef<string | null>(null);
  const onInspectRef = useRef(onInspectPiece);
  const onMoveRef = useRef(onMove);
  const fenRef = useRef(fen);
  const modeRef = useRef(mode);
  const reducedMotionRef = useRef(reducedMotion);
  const introAnimationRef = useRef(introAnimation);
  const alwaysPlayIntroRef = useRef(alwaysPlayIntro);
  const lastMoveRef = useRef(lastMove);

  onInspectRef.current = onInspectPiece;
  onMoveRef.current = onMove;
  fenRef.current = fen;
  modeRef.current = mode;
  reducedMotionRef.current = reducedMotion;
  introAnimationRef.current = introAnimation;
  alwaysPlayIntroRef.current = alwaysPlayIntro;
  lastMoveRef.current = lastMove;

  const rebuildPiecesRef = useRef<((triggerIntro?: boolean) => void) | null>(null);
  const updateHighlightsRef = useRef<(() => void) | null>(null);
  const applyOrientationRef = useRef<((orient: 'white' | 'black') => void) | null>(null);
  const replayIntroRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.sage;
    const width = el.clientWidth || 520;
    const height = el.clientHeight || 520;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 100);
    const camDist = mode === 'inspect' ? 14.0 : 14.4;
    const camHeight = mode === 'inspect' ? 8.6 : 10.8;
    const initZ = orientation === 'black' ? -camDist * 0.78 : camDist * 0.78;
    camera.position.set(mode === 'inspect' ? 4.8 : 0, camHeight, initZ);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // Update drawing buffer only (false) so CSS keeps the canvas 100% responsive across Web & APK
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.maxWidth = '100%';
    renderer.domElement.style.display = 'block';
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    // Allow native vertical page scroll over the hero 3D board (mouse wheel & mobile touch swipe)
    controls.enableZoom = mode !== 'inspect';
    controls.minDistance = 7;
    controls.maxDistance = 21;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.25;
    controls.target.set(0, 0.25, 0);
    // Must be set AFTER new OrbitControls(...) because OrbitControls sets touchAction='none'
    renderer.domElement.style.touchAction = mode === 'inspect' ? 'pan-y' : 'none';

    // Three-point studio lighting
    const hemi = new THREE.HemisphereLight('#F7F5EE', '#282520', 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF5E4', 1.65);
    keyLight.position.set(6, 12, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    const sd = 6.2;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#A6D17A', 0.55);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    // Materials
    const woodTex = createWoodTexture();
    const frameMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#C9B16C',
      roughness: 0.35,
      metalness: 0.72,
    });
    const lightSqMat = new THREE.MeshStandardMaterial({
      color: theme.light,
      roughness: 0.58,
      metalness: 0.04,
    });
    const darkSqMat = new THREE.MeshStandardMaterial({
      color: theme.dark,
      roughness: 0.62,
      metalness: 0.05,
    });
    const whitePieceMat = new THREE.MeshStandardMaterial({
      color: '#F3EFE4',
      roughness: 0.34,
      metalness: 0.05,
    });
    const blackPieceMat = new THREE.MeshStandardMaterial({
      color: '#2B2A27',
      roughness: 0.32,
      metalness: 0.14,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#E7C955',
      emissive: '#B59626',
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    const dotMat = new THREE.MeshStandardMaterial({
      color: '#81B64C',
      emissive: '#4D7624',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.85,
    });
    const lastMoveMat = new THREE.MeshStandardMaterial({
      color: '#F4EC6B',
      emissive: '#C2B732',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.48,
    });

    // Outer wooden frame
    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.46, 9.0), frameMat);
    frame.position.y = -0.26;
    frame.receiveShadow = true;
    frame.castShadow = true;
    boardGroup.add(frame);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(8.16, 0.06, 8.16), brassMat);
    trim.position.y = -0.04;
    boardGroup.add(trim);

    // Squares
    const squareMeshes: THREE.Mesh[] = [];
    const sqGeo = new THREE.BoxGeometry(1, 0.08, 1);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        const sq = `${FILES[c]}${RANKS[r]}`;
        const mesh = new THREE.Mesh(sqGeo, isLight ? lightSqMat : darkSqMat);
        mesh.position.set(c - 3.5, -0.04, r - 3.5);
        mesh.receiveShadow = true;
        mesh.userData = { square: sq, kind: 'square' };
        boardGroup.add(mesh);
        squareMeshes.push(mesh);
      }
    }

    // Highlight layer
    const highlightGroup = new THREE.Group();
    boardGroup.add(highlightGroup);

    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
      }
    };

    const ringGeo = new THREE.RingGeometry(0.38, 0.48, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const dotGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20);
    const tileGeo = new THREE.PlaneGeometry(0.98, 0.98);
    tileGeo.rotateX(-Math.PI / 2);

    const updateHighlights = () => {
      clearGroup(highlightGroup);
      const lm = lastMoveRef.current;
      if (lm) {
        for (const s of [lm.from, lm.to]) {
          const { x, z } = sqToWorld(s);
          const m = new THREE.Mesh(tileGeo, lastMoveMat);
          m.position.set(x, 0.008, z);
          highlightGroup.add(m);
        }
      }
      const sel = selectedRef.current;
      if (!sel) return;
      const { x, z } = sqToWorld(sel);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(x, 0.015, z);
      highlightGroup.add(ring);

      try {
        const chess = new Chess(fenRef.current);
        const moves =
          modeRef.current === 'inspect'
            ? (() => {
                // Force side-to-move to piece color so any piece shows its true moves in hero inspect mode
                const p = chess.get(sel as Square);
                if (!p) return [];
                const parts = chess.fen().split(' ');
                parts[1] = p.color;
                parts[3] = '-';
                const temp = new Chess(parts.join(' '));
                return temp.moves({ square: sel as Square, verbose: true }).map((m) => m.to);
              })()
            : chess.moves({ square: sel as Square, verbose: true }).map((m) => m.to);

        for (const t of moves) {
          const pos = sqToWorld(t);
          const dot = new THREE.Mesh(dotGeo, dotMat);
          dot.position.set(pos.x, 0.022, pos.z);
          highlightGroup.add(dot);
        }
      } catch {
        // ignore invalid fen
      }
    };
    updateHighlightsRef.current = updateHighlights;

    // Landing ripple layer
    const rippleGroup = new THREE.Group();
    boardGroup.add(rippleGroup);
    const rippleGeo = new THREE.RingGeometry(0.24, 0.44, 28);
    rippleGeo.rotateX(-Math.PI / 2);
    const ripples: LandingRipple[] = [];

    const spawnRipple = (x: number, z: number, colorHex: string, nowSec: number) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set(x, 0.018, z);
      mesh.scale.set(0.45, 0.45, 0.45);
      rippleGroup.add(mesh);
      ripples.push({ mesh, mat, bornAt: nowSec, duration: 0.48 });
    };

    // Pieces layer
    const piecesGroup = new THREE.Group();
    boardGroup.add(piecesGroup);
    const pieceTargets: THREE.Object3D[] = [];
    const animSpecs: PieceAnimSpec[] = [];
    let introElapsed = 0;
    let introActive = false;
    const clock = new THREE.Clock();

    const rebuildPieces = (triggerIntro = false) => {
      clearGroup(piecesGroup);
      clearGroup(rippleGroup);
      for (const r of ripples) r.mat.dispose();
      ripples.length = 0;
      pieceTargets.length = 0;
      animSpecs.length = 0;

      const shouldAnimateIntro =
        triggerIntro &&
        introAnimationRef.current &&
        (alwaysPlayIntroRef.current || !reducedMotionRef.current);
      introActive = shouldAnimateIntro;
      introElapsed = 0;

      let chess: Chess;
      try {
        chess = new Chess(fenRef.current);
      } catch {
        chess = new Chess();
      }
      const b = chess.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = b[r][c];
          if (!p) continue;
          const sq = `${FILES[c]}${RANKS[r]}`;
          const obj = buildPieceGeometry(p.type);
          const mat = p.color === 'w' ? whitePieceMat : blackPieceMat;
          obj.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.material = mat;
              child.castShadow = true;
              child.receiveShadow = true;
              child.userData = { square: sq, color: p.color, type: p.type, kind: 'piece' };
              pieceTargets.push(child);
            }
          });

          const targetX = c - 3.5;
          const targetZ = r - 3.5;
          const baseRotY = p.type === 'n' ? (p.color === 'w' ? Math.PI / 2 : -Math.PI / 2) : 0;
          obj.rotation.y = baseRotY;
          obj.userData = { square: sq, color: p.color, type: p.type, kind: 'pieceGroup', baseRotY };

          // Flourish opening moves for the iconic HERO_FEN (e2->e4 pawn, g1->f3 knight)
          const isE4Pawn = shouldAnimateIntro && sq === 'e4' && p.color === 'w' && p.type === 'p';
          const isF3Knight = shouldAnimateIntro && sq === 'f3' && p.color === 'w' && p.type === 'n';
          const homeX = isE4Pawn ? 4 - 3.5 : isF3Knight ? 6 - 3.5 : targetX;
          const homeZ = isE4Pawn ? 6 - 3.5 : isF3Knight ? 7 - 3.5 : targetZ;
          const homeFile = isE4Pawn ? 4 : isF3Knight ? 6 : c;
          const isPawn = p.type === 'p';

          if (shouldAnimateIntro) {
            // White pieces sweep in from the RIGHT flank (+X), Black pieces from the LEFT flank (-X)
            const sideSign = p.color === 'w' ? 1 : -1;
            const spreadRank = isPawn ? (p.color === 'w' ? 0.6 : -0.6) : (p.color === 'w' ? 2.4 : -2.4);
            const distFromEdge = p.color === 'w' ? 7 - homeFile : homeFile;
            const startX = sideSign * (6.2 + distFromEdge * 0.42);
            const startZ = homeZ + spreadRank * 0.35 + (homeFile - 3.5) * 0.14;
            const startY = 1.6 + (isPawn ? 0.35 : 0.75) + (distFromEdge % 3) * 0.28;

            const startPos = new THREE.Vector3(startX, startY, startZ);
            const endPos = new THREE.Vector3(homeX, 0, homeZ);
            const midPos = new THREE.Vector3(
              (startX + homeX) * 0.5,
              Math.max(startY, 2.3) + (isPawn ? 0.25 : 0.75),
              (startZ + homeZ) * 0.5
            );

            // Staggered wave: slight 0.16s breath on load, then back rank glides in, then pawns cascade in
            const delay = isPawn
              ? 0.78 + (p.color === 'w' ? homeFile : 7 - homeFile) * 0.085
              : 0.16 + distFromEdge * 0.095;
            const duration = isPawn ? 0.72 : 0.86;

            obj.position.copy(startPos);
            obj.scale.set(0.76, 0.76, 0.76);

            animSpecs.push({
              group: obj,
              color: p.color,
              type: p.type,
              startPos,
              midPos,
              endPos,
              delay,
              duration,
              arcHeight: isPawn ? 0.55 : 0.9,
              landed: false,
              hasFlourish: isE4Pawn || isF3Knight,
              flourishStart: isE4Pawn ? 2.16 : 2.52,
              flourishDur: isE4Pawn ? 0.42 : 0.52,
              flourishFrom: new THREE.Vector3(homeX, 0, homeZ),
              flourishTo: new THREE.Vector3(targetX, 0, targetZ),
              flourishArc: isF3Knight ? 1.35 : 0.22,
              flourishLanded: false,
            });
          } else {
            obj.position.set(targetX, 0, targetZ);
          }

          piecesGroup.add(obj);
        }
      }
      updateHighlights();
    };
    rebuildPiecesRef.current = rebuildPieces;
    replayIntroRef.current = () => {
      selectedRef.current = null;
      rebuildPieces(true);
    };
    rebuildPieces(true);

    applyOrientationRef.current = (orient: 'white' | 'black') => {
      const z = orient === 'black' ? -camDist * 0.78 : camDist * 0.78;
      camera.position.set(modeRef.current === 'inspect' ? 4.2 : 0, camHeight, z);
      controls.update();
    };

    // Raycast interaction (distinguish click vs orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 7) return; // orbit drag, not click

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const pieceHits = raycaster.intersectObjects(pieceTargets, false);
      const sqHits = raycaster.intersectObjects(squareMeshes, false);

      const hitSquare =
        (pieceHits[0]?.object?.userData?.square as string | undefined) ??
        (sqHits[0]?.object?.userData?.square as string | undefined);

      if (!hitSquare) {
        selectedRef.current = null;
        updateHighlights();
        onInspectRef.current?.(null);
        return;
      }

      if (modeRef.current === 'inspect') {
        const chess = new Chess(fenRef.current);
        const piece = chess.get(hitSquare as Square);
        if (piece) {
          selectedRef.current = hitSquare;
          const parts = chess.fen().split(' ');
          parts[1] = piece.color;
          parts[3] = '-';
          let legalTargets: string[] = [];
          try {
            const temp = new Chess(parts.join(' '));
            legalTargets = temp.moves({ square: hitSquare as Square, verbose: true }).map((m) => m.to);
          } catch {
            legalTargets = [];
          }
          updateHighlights();
          onInspectRef.current?.({
            square: hitSquare,
            color: piece.color,
            type: piece.type,
            legalTargets,
          });
        } else {
          selectedRef.current = null;
          updateHighlights();
          onInspectRef.current?.(null);
        }
        return;
      }

      // Play mode
      const chess = new Chess(fenRef.current);
      if (selectedRef.current && selectedRef.current !== hitSquare) {
        const moves = chess.moves({ square: selectedRef.current as Square, verbose: true });
        const found = moves.find((m) => m.to === hitSquare);
        if (found) {
          onMoveRef.current?.(
            selectedRef.current,
            hitSquare,
            found.promotion ? 'q' : undefined
          );
          selectedRef.current = null;
          updateHighlights();
          return;
        }
      }
      const p = chess.get(hitSquare as Square);
      if (p && p.color === chess.turn()) {
        selectedRef.current = hitSquare;
      } else {
        selectedRef.current = null;
      }
      updateHighlights();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Auto-replay intro when restored from browser back/forward cache (bfcache)
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && introAnimationRef.current) {
        selectedRef.current = null;
        rebuildPieces(true);
      }
    };
    window.addEventListener('pageshow', onPageShow);

    // Resize observer
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 10 && h > 10) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }
      }
    });
    ro.observe(el);

    let raf = 0;
    const tempVec = new THREE.Vector3();
    let totalTime = 0;
    clock.getDelta();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      // Clamp dt so slow shader compile / background tab load NEVER skips the intro animation
      const dt = Math.min(clock.getDelta(), 0.05);
      totalTime += dt;
      const t = totalTime;
      if (modeRef.current === 'inspect' && !reducedMotionRef.current && !selectedRef.current) {
        boardGroup.rotation.y = Math.sin(t * 0.18) * 0.08;
      }

      // Choreographed 3D side-placement entrance animation
      if (introActive) {
        introElapsed += dt;
        const elapsed = introElapsed;
        let allDone = true;

        for (const spec of animSpecs) {
          const baseRotY = (spec.group.userData.baseRotY as number) ?? 0;

          if (elapsed < spec.delay) {
            allDone = false;
            spec.group.position.copy(spec.startPos);
            spec.group.scale.setScalar(0.72);
            spec.group.rotation.z = spec.color === 'w' ? -0.22 : 0.22;
            continue;
          }

          const rawU = (elapsed - spec.delay) / spec.duration;
          if (rawU < 1) {
            allDone = false;
            const u = easeOutCubic(rawU);
            const inv = 1 - u;
            // Quadratic Bezier arc from the flank right onto the square
            tempVec.set(
              inv * inv * spec.startPos.x + 2 * inv * u * spec.midPos.x + u * u * spec.endPos.x,
              inv * inv * spec.startPos.y + 2 * inv * u * spec.midPos.y + u * u * spec.endPos.y,
              inv * inv * spec.startPos.z + 2 * inv * u * spec.midPos.z + u * u * spec.endPos.z
            );
            // Tiny elastic settle near touchdown
            const scaleVal = 0.72 + 0.28 * easeOutCubic(Math.min(1, rawU * 1.35));
            spec.group.position.copy(tempVec);
            spec.group.scale.setScalar(scaleVal);
            // Subtle flight bank/tilt that levels out smoothly before landing
            const bank = (1 - u) * (spec.color === 'w' ? -0.24 : 0.24);
            spec.group.rotation.z = bank;
            spec.group.rotation.y = baseRotY + (1 - u) * (spec.color === 'w' ? 0.35 : -0.35);
          } else if (!spec.landed) {
            spec.landed = true;
            spec.group.position.copy(spec.endPos);
            spec.group.scale.setScalar(1);
            spec.group.rotation.z = 0;
            spec.group.rotation.y = baseRotY;
            spawnRipple(
              spec.endPos.x,
              spec.endPos.z,
              spec.color === 'w' ? '#81B64C' : '#E7C955',
              t
            );
          } else if (spec.hasFlourish) {
            if (elapsed < spec.flourishStart) {
              allDone = false;
              spec.group.position.copy(spec.flourishFrom);
            } else {
              const fu = (elapsed - spec.flourishStart) / spec.flourishDur;
              if (fu < 1) {
                allDone = false;
                const e = easeInOutCubic(fu);
                spec.group.position.lerpVectors(spec.flourishFrom, spec.flourishTo, e);
                spec.group.position.y = Math.sin(fu * Math.PI) * spec.flourishArc;
                spec.group.rotation.z = Math.sin(fu * Math.PI) * -0.1;
              } else if (!spec.flourishLanded) {
                spec.flourishLanded = true;
                spec.group.position.copy(spec.flourishTo);
                spec.group.rotation.z = 0;
                spawnRipple(spec.flourishTo.x, spec.flourishTo.z, '#E7C955', t);
              }
            }
          } else {
            // Brief subtle settle pop right after touchdown
            const sinceLand = elapsed - (spec.delay + spec.duration);
            if (sinceLand < 0.18) {
              allDone = false;
              const bounce = Math.sin((sinceLand / 0.18) * Math.PI) * 0.08;
              spec.group.position.y = bounce;
            } else {
              spec.group.position.copy(spec.endPos);
            }
          }
        }

        if (allDone) {
          introActive = false;
        }
      } else if (!reducedMotionRef.current) {
        // Subtle bounce on selected piece after entrance completes
        piecesGroup.children.forEach((grp) => {
          const isSel = grp.userData.square === selectedRef.current;
          const targetY = isSel ? 0.16 + Math.sin(t * 4) * 0.04 : 0;
          grp.position.y += (targetY - grp.position.y) * 0.16;
        });
      }

      // Animate expanding landing ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        const u = (t - rp.bornAt) / rp.duration;
        if (u >= 1) {
          rippleGroup.remove(rp.mesh);
          rp.mat.dispose();
          ripples.splice(i, 1);
        } else {
          const s = 0.45 + easeOutCubic(u) * 1.15;
          rp.mesh.scale.set(s, s, s);
          rp.mat.opacity = (1 - u) * 0.65;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pageshow', onPageShow);
      for (const rp of ripples) rp.mat.dispose();
      ripples.length = 0;
      controls.dispose();
      woodTex.dispose();
      frameMat.dispose();
      brassMat.dispose();
      lightSqMat.dispose();
      darkSqMat.dispose();
      whitePieceMat.dispose();
      blackPieceMat.dispose();
      ringMat.dispose();
      dotMat.dispose();
      lastMoveMat.dispose();
      sqGeo.dispose();
      ringGeo.dispose();
      rippleGeo.dispose();
      dotGeo.dispose();
      tileGeo.dispose();
      renderer.dispose();
    };
  }, [themeId, mode]);

  useEffect(() => {
    rebuildPiecesRef.current?.(false);
  }, [fen]);

  useEffect(() => {
    if (introReplayKey > 0) {
      replayIntroRef.current?.();
    }
  }, [introReplayKey]);

  useEffect(() => {
    updateHighlightsRef.current?.();
  }, [lastMove]);

  useEffect(() => {
    applyOrientationRef.current?.(orientation);
  }, [orientation]);

  return (
    <div className={`relative min-w-0 max-w-full ${className}`}>
      <div ref={containerRef} className="h-full w-full max-w-full cursor-grab active:cursor-grabbing" />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-ink-muted">
          Setting up the board...
        </div>
      )}
    </div>
  );
};
