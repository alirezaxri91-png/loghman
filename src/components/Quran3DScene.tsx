import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { SURAH_META, toPersianDigits } from '../data/surahLuqman';
import PWAInstallButton from './PWAInstallButton';

interface Quran3DSceneProps {
  onJumpToBook: () => void;
}

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetCamLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCoverTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Matte deep charcoal-obsidian leather matching deckerj ink
  const grad = ctx.createLinearGradient(0, 0, 768, 1024);
  grad.addColorStop(0, '#18181b');
  grad.addColorStop(0.5, '#141414');
  grad.addColorStop(1, '#0d0d0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 1024);

  // Fine tactile grain
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 768;
    const y = Math.random() * 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp metallic silver-gold & subtle indigo geometric border
  ctx.strokeStyle = '#d4c3a3';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 672, 928);
  ctx.strokeStyle = '#1F3DFF';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, 644, 900);

  // Geometric Shamsa rosette
  ctx.save();
  ctx.translate(384, 512);
  for (let ring = 0; ring < 3; ring++) {
    const r = 134 - ring * 26;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r2 = i % 2 === 0 ? r : r * 0.84;
      const px = Math.cos(a) * r2;
      const py = Math.sin(a) * r2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = ring === 1 ? '#1F3DFF' : '#d4c3a3';
    ctx.lineWidth = ring === 0 ? 2.5 : 1.5;
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPageEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(20, 20, 20, 0.12)' : 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMushafPageTexture(side: 'left' | 'right', isSurahPage: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fcfbf7';
  ctx.fillRect(0, 0, 768, 1024);

  // Subtle gutter shadow along spine
  const spineGrad =
    side === 'right'
      ? ctx.createLinearGradient(0, 0, 72, 0)
      : ctx.createLinearGradient(768, 0, 696, 0);
  spineGrad.addColorStop(0, 'rgba(20, 20, 20, 0.16)');
  spineGrad.addColorStop(1, 'rgba(20, 20, 20, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 768, 1024);

  // Minimalist frame
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 58, 660, 908);
  ctx.strokeStyle = '#1F3DFF';
  ctx.lineWidth = 1;
  ctx.strokeRect(64, 68, 640, 888);

  if (isSurahPage && side === 'right') {
    ctx.fillStyle = 'rgba(31, 61, 255, 0.06)';
    ctx.fillRect(88, 96, 592, 92);
    ctx.strokeStyle = '#1F3DFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(88, 96, 592, 92);

    ctx.fillStyle = '#141414';
    ctx.font = '600 44px "Scheherazade New", "Noto Naskh Arabic", serif';
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillText('سُورَةُ لُقْمَانَ', 384, 155);

    ctx.fillStyle = '#1F3DFF';
    ctx.font = '500 32px "Scheherazade New", "Noto Naskh Arabic", serif';
    ctx.fillText('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الٓمٓ ﴿1﴾', 384, 250);

    ctx.fillStyle = '#141414';
    ctx.font = '500 28px "Scheherazade New", "Noto Naskh Arabic", serif';
    const lines = [
      'تِلْكَ ءَايَٰتُ ٱلْكِتَٰبِ ٱلْحَكِيمِ ﴿2﴾',
      'هُدًى وَرَحْمَةً لِّلْمُحْسِنِينَ ﴿3﴾',
      'ٱلَّذِينَ يُقِيمُونَ ٱلصَّلَوٰةَ وَيُؤْتُونَ ٱلزَّكَوٰةَ',
      'وَهُم بِٱلْـَٔاخِرَةِ هُمْ يُوقِنُونَ ﴿4﴾',
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, 384, 345 + idx * 96);
    });
  } else if (isSurahPage && side === 'left') {
    ctx.fillStyle = '#141414';
    ctx.font = '500 28px "Scheherazade New", "Noto Naskh Arabic", serif';
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    const lines = [
      'أُو۟لَٰٓئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ',
      'وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ ﴿5﴾',
      'وَلَقَدْ ءَاتَيْنَا لُقْمَٰنَ ٱلْحِكْمَةَ أَنِ ٱشْكُرْ لِلَّهِ ﴿12﴾',
      'يَٰبُنَىَّ لَا تُشْرِكْ بِٱللَّهِ إِنَّ ٱلشِّرْكَ لَظُلْمٌ عَظِيمٌ ﴿13﴾',
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, 384, 240 + idx * 112);
    });
  } else {
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.08)';
    ctx.lineWidth = 1.5;
    for (let y = 140; y < 900; y += 52) {
      ctx.beginPath();
      ctx.moveTo(110, y);
      ctx.lineTo(658, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Quran3DScene({ onJumpToBook }: Quran3DSceneProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const flippedPagesCountRef = useRef(0);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = el.offsetHeight - window.innerHeight;
      if (totalScrollable <= 0) return;
      const raw = THREE.MathUtils.clamp(-rect.top / totalScrollable, 0, 1);
      progressRef.current = raw;
      setScrollProgress(raw);

      // Play ONLY realistic page-turn sounds during page turning
      if (raw >= 0.36 && raw <= 0.82) {
        const pageIdx = Math.floor(((raw - 0.36) / 0.44) * 6);
        if (pageIdx > flippedPagesCountRef.current) {
          flippedPagesCountRef.current = pageIdx;
          soundEngine.playPageTurn(0.94 + pageIdx * 0.03);
        } else if (pageIdx < flippedPagesCountRef.current) {
          flippedPagesCountRef.current = pageIdx;
        }
      } else if (raw < 0.34) {
        flippedPagesCountRef.current = 0;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container || reducedMotion) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const initialAspect = width / height;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F2F2F0');
    scene.fog = new THREE.FogExp2('#F2F2F0', 0.055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      initialAspect < 0.85 ? 46 : 38,
      initialAspect,
      0.1,
      60,
    );
    camera.position.set(0, 2.2, initialAspect < 0.85 ? 5.2 : 4.3);
    camera.lookAt(0, 0.1, 0);

    // Clean studio lighting (warm key + cool studio hemisphere fill)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8d8d4, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff9f0, 1.8);
    keyLight.position.set(2.5, 5.0, 3.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 15;
    keyLight.shadow.camera.left = -3;
    keyLight.shadow.camera.right = 3;
    keyLight.shadow.camera.top = 3;
    keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdce4ff, 0.8);
    rimLight.position.set(-2.5, 3.0, -3.0);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const coverTex = createCoverTexture();
    coverTex.anisotropy = maxAniso;
    const edgeTex = createPageEdgeTexture();
    const rightSurahTex = createMushafPageTexture('right', true);
    rightSurahTex.anisotropy = maxAniso;
    const leftSurahTex = createMushafPageTexture('left', true);
    leftSurahTex.anisotropy = maxAniso;
    const genericPageTex = createMushafPageTexture('right', false);

    // Minimalist Studio Floor (NO Rehal)
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.92, metalness: 0.02 }),
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Soft radial contact shadow directly beneath the Quran
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(128, 128, 16, 128, 128, 120);
    sGrad.addColorStop(0, 'rgba(20, 20, 20, 0.24)');
    sGrad.addColorStop(1, 'rgba(20, 20, 20, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.0),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.7 }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.005;
    scene.add(contactShadow);

    // === THREE-DIMENSIONAL HOLY QURAN (Grounded flat on studio floor, NO Rehal) ===
    const quranGroup = new THREE.Group();
    quranGroup.position.set(0, 0.04, 0);
    scene.add(quranGroup);

    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x141414,
      roughness: 0.52,
      metalness: 0.08,
    });
    const coverFaceMat = new THREE.MeshStandardMaterial({
      map: coverTex,
      roughness: 0.45,
      metalness: 0.2,
    });
    const pageEdgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      roughness: 0.85,
      metalness: 0.02,
    });

    const bookW = 0.92;
    const bookH = 1.28;
    const coverT = 0.024;
    const stackT = 0.082;

    // Spine
    const spineMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, bookH + 0.01, 16, 1, false, 0, Math.PI),
      leatherMat,
    );
    spineMesh.rotation.z = Math.PI;
    spineMesh.rotation.x = Math.PI / 2;
    spineMesh.position.set(0, -0.008, 0);
    quranGroup.add(spineMesh);

    // Right Wing (Back Cover + Right Page Block)
    const rightWing = new THREE.Group();
    rightWing.rotation.z = -0.03;
    quranGroup.add(rightWing);

    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(bookW, coverT, bookH),
      [leatherMat, leatherMat, leatherMat, coverFaceMat, leatherMat, leatherMat],
    );
    backBoard.position.set(bookW / 2 + 0.015, 0, 0);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    rightWing.add(backBoard);

    const rightStack = new THREE.Mesh(
      new THREE.BoxGeometry(bookW - 0.04, stackT, bookH - 0.05),
      [
        pageEdgeMat,
        pageEdgeMat,
        new THREE.MeshStandardMaterial({ map: rightSurahTex, roughness: 0.88, metalness: 0.02 }),
        pageEdgeMat,
        pageEdgeMat,
        pageEdgeMat,
      ],
    );
    rightStack.position.set(bookW / 2 + 0.008, coverT / 2 + stackT / 2, 0);
    rightStack.castShadow = true;
    rightStack.receiveShadow = true;
    rightWing.add(rightStack);

    // Left Wing (Front Cover + Left Page Block)
    const leftWing = new THREE.Group();
    leftWing.position.set(0, 0.018, 0);
    quranGroup.add(leftWing);

    const frontBoard = new THREE.Mesh(
      new THREE.BoxGeometry(bookW, coverT, bookH),
      [leatherMat, leatherMat, coverFaceMat, leatherMat, leatherMat, leatherMat],
    );
    frontBoard.position.set(bookW / 2 + 0.015, 0, 0);
    frontBoard.castShadow = true;
    frontBoard.receiveShadow = true;
    leftWing.add(frontBoard);

    const leftStack = new THREE.Mesh(
      new THREE.BoxGeometry(bookW - 0.04, stackT * 0.65, bookH - 0.05),
      [
        pageEdgeMat,
        pageEdgeMat,
        pageEdgeMat,
        new THREE.MeshStandardMaterial({ map: leftSurahTex, roughness: 0.88, metalness: 0.02 }),
        pageEdgeMat,
        pageEdgeMat,
      ],
    );
    leftStack.position.set(bookW / 2 + 0.008, -(coverT / 2 + (stackT * 0.65) / 2), 0);
    leftStack.castShadow = true;
    leftStack.receiveShadow = true;
    leftWing.add(leftStack);

    // 6 Curved Turning Pages pivoting around spine
    const turningPages: {
      pivot: THREE.Group;
      mesh: THREE.Mesh;
      basePos: Float32Array;
    }[] = [];

    const pageMat = new THREE.MeshStandardMaterial({
      map: genericPageTex,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < 6; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.095 + i * 0.003, 0);
      quranGroup.add(pivot);

      const pageGeo = new THREE.PlaneGeometry(bookW - 0.05, bookH - 0.06, 18, 8);
      pageGeo.rotateX(-Math.PI / 2);
      pageGeo.translate((bookW - 0.05) / 2 + 0.015, 0, 0);

      const basePos = new Float32Array(pageGeo.attributes.position.array);
      const pageMesh = new THREE.Mesh(pageGeo, pageMat);
      pageMesh.castShadow = true;
      pageMesh.receiveShadow = true;
      pivot.add(pageMesh);

      turningPages.push({ pivot, mesh: pageMesh, basePos });
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = w / h;
      camera.fov = aspect < 0.85 ? 46 : 38;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let smoothedP = 0;
    let lastTime = performance.now();

    const applyBookAndCameraState = (p: number, elapsed: number) => {
      const openT = THREE.MathUtils.smoothstep(p, 0.14, 0.38);
      const closedZ = 0.08;
      const openZ = Math.PI - 0.04;
      leftWing.rotation.z = THREE.MathUtils.lerp(closedZ, openZ, openT);
      leftWing.position.y = THREE.MathUtils.lerp(0.11, 0.02, openT);

      // Center book horizontally once opened
      quranGroup.position.x = THREE.MathUtils.lerp(-0.42, 0, openT);

      turningPages.forEach((tp, idx) => {
        const startP = 0.36 + idx * 0.068;
        const endP = startP + 0.11;
        const t = THREE.MathUtils.smoothstep(p, startP, endP);
        const activeT = openT < 0.85 ? 0 : t;
        const restingRightZ = -0.02 + 0.008 * (6 - idx);
        const restingLeftZ = Math.PI - 0.05 - 0.008 * idx;
        tp.pivot.rotation.z = THREE.MathUtils.lerp(restingRightZ, restingLeftZ, activeT);

        const curlStrength = Math.sin(activeT * Math.PI) * 0.16;
        const posAttr = tp.mesh.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let v = 0; v < arr.length; v += 3) {
          const bx = tp.basePos[v];
          const by = tp.basePos[v + 1];
          const normX = THREE.MathUtils.clamp(bx / bookW, 0, 1);
          arr[v + 1] = by + Math.sin(normX * Math.PI) * curlStrength;
        }
        posAttr.needsUpdate = true;
      });

      const distScale = camera.aspect < 0.85 ? 1.32 : 1;
      if (p < 0.25) {
        const t = p / 0.25;
        _targetCamPos.set(
          Math.sin(t * 0.35) * 0.25,
          THREE.MathUtils.lerp(2.15, 2.35, t) * (camera.aspect < 0.85 ? 1.15 : 1),
          THREE.MathUtils.lerp(3.85, 2.95, t) * distScale,
        );
        _targetCamLook.set(0, 0.08, 0);
      } else if (p < 0.78) {
        const t = (p - 0.25) / 0.53;
        _targetCamPos.set(
          0,
          THREE.MathUtils.lerp(2.35, 2.15, t) * (camera.aspect < 0.85 ? 1.15 : 1),
          THREE.MathUtils.lerp(2.95, 1.85, t) * distScale,
        );
        _targetCamLook.set(0, 0.08, 0);
      } else {
        const t = (p - 0.78) / 0.22;
        _targetCamPos.set(
          0,
          THREE.MathUtils.lerp(2.15, 1.45, t) * (camera.aspect < 0.85 ? 1.15 : 1),
          THREE.MathUtils.lerp(1.85, 0.85, t) * distScale,
        );
        _targetCamLook.set(0, 0.08, 0.04);
      }

      const swayAmp = p > 0.78 ? 0.004 : 0.018;
      _targetCamPos.x += Math.sin(elapsed * 0.45) * swayAmp;
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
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

    const startMs = performance.now();
    const tick = () => {
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const elapsed = (now - startMs) / 1000;

      smoothedP = THREE.MathUtils.damp(smoothedP, progressRef.current, 6.5, delta);
      applyBookAndCameraState(smoothedP, elapsed);

      _camPos.lerp(_targetCamPos, 1 - Math.exp(-7 * delta));
      _camLook.lerp(_targetCamLook, 1 - Math.exp(-7 * delta));
      camera.position.copy(_camPos);
      camera.lookAt(_camLook);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    _camPos.copy(camera.position);
    _camLook.set(0, 0.08, 0);
    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      coverTex.dispose();
      edgeTex.dispose();
      rightSurahTex.dispose();
      leftSurahTex.dispose();
      genericPageTex.dispose();
      shadowTex.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material?.dispose();
        }
      });

      renderer.dispose();
    };
  }, [reducedMotion]);

  const paperFadeOpacity = THREE.MathUtils.smoothstep(scrollProgress, 0.88, 0.99);

  return (
    <section
      id="hero-journey"
      ref={sectionRef}
      className="relative w-full h-[240vh] sm:h-[300vh] bg-[#F2F2F0]"
      aria-label="گشایش سه‌بعدی قرآن"
    >
      <div className="sticky top-0 w-full h-screen overflow-hidden flex flex-col justify-between">
        {/* 3D Canvas or Clean 2D Fallback */}
        {!webglUnavailable && !reducedMotion ? (
          <div ref={canvasMountRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />
        ) : (
          <div className="absolute inset-0 z-0 studio-grid-bg flex items-center justify-center px-4">
            <div className="bg-[#FFFFFF] border border-[#141414]/12 rounded-3xl px-8 sm:px-12 py-8 sm:py-10 text-center shadow-sm">
              <p className="font-quran text-4xl sm:text-5xl text-[#141414] mb-2">
                {SURAH_META.arabicTitle}
              </p>
              <p className="font-persian text-sm text-[#1F3DFF] font-medium">
                {SURAH_META.persianTitle} · {toPersianDigits(SURAH_META.verseCount)} آیه
              </p>
            </div>
          </div>
        )}

        {/* Seamless Cross-Dissolve into Open Quran Section */}
        <div
          className="pointer-events-none absolute inset-0 z-30 bg-[#FFFFFF] transition-opacity duration-150"
          style={{ opacity: paperFadeOpacity }}
        />

        {/* Clean Title Overlay on Opening */}
        <div className="relative z-20 flex-1 flex flex-col justify-between px-5 sm:px-8 md:px-12 pt-6 sm:pt-10 pb-6 pointer-events-none">
          <div
            className="max-w-lg text-right transition-all duration-300"
            style={{
              opacity: scrollProgress < 0.28 ? 1 - scrollProgress * 3.5 : 0,
              transform: `translateY(${scrollProgress * -24}px)`,
            }}
          >
            <h1 className="font-persian text-3xl sm:text-5xl font-extrabold text-[#141414] leading-tight">
              {SURAH_META.persianTitle}
            </h1>
            <p className="font-persian text-sm sm:text-base text-[#6F6F6A] mt-2">
              تلاوت و ترجمهٔ {SURAH_META.translatorName} · {toPersianDigits(34)} آیه
            </p>
            <div className="mt-5 pointer-events-auto flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onJumpToBook}
                className="min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-persian bg-[#1F3DFF] text-[#FFFFFF] font-semibold rounded-2xl hover:bg-[#1530C8] active:scale-[0.98] transition-all cursor-pointer shadow-sm"
              >
                مشاهدهٔ قرآن و پخش صوت
              </button>
              <PWAInstallButton />
            </div>
          </div>
          <div />
        </div>
      </div>
    </section>
  );
}
