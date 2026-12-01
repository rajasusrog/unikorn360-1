import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createEarthTextures,
  createRadialGlowTexture,
  lonLatToSpherePosition
} from './universeTextures';

export interface ThreeDUniverseProps {
  activeScene: number;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  heroSectionRef?: React.RefObject<HTMLElement | null>;
  onUnavailable?: () => void;
}

// Reusable scratch vectors (module-level to prevent GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecMid = new THREE.Vector3();
const _vecSample = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

interface OrbitRingSpec {
  radius: number;
  tube: number;
  tiltX: number;
  tiltZ: number;
  speed: number;
  color: number;
  emissive: number;
  nodeCount: number;
  nodeSpeed: number;
  dashed?: boolean;
  sceneGroup: number; // 0 = brand, 1 = services, 2 = products
}

interface TravelingNode {
  mesh: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  haloMat: THREE.SpriteMaterial;
  ringIndex: number;
  baseAngle: number;
  speed: number;
  radius: number;
  sceneGroup: number;
}

interface DynamicArc {
  line: THREE.Line;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  fromObj: THREE.Object3D;
  toObj: THREE.Object3D;
  lift: number;
  sceneAffinity: number;
}

interface FloatingSolid {
  group: THREE.Group;
  baseRadius: number;
  baseAngle: number;
  baseY: number;
  orbitSpeed: number;
  bobSpeed: number;
  bobAmp: number;
  spinX: number;
  spinY: number;
}

const ARC_SEGMENTS = 28;

interface WebGLProfile {
  supported: boolean;
  isSoftware: boolean;
}

function detectWebGLProfile(): WebGLProfile {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, isSoftware: false };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      supported: true,
      isSoftware: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
    };
  } catch {
    return { supported: false, isSoftware: false };
  }
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh & THREE.Line & THREE.Points & THREE.Sprite;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const m of mats) {
        const stdMat = m as THREE.MeshStandardMaterial;
        stdMat.map?.dispose();
        stdMat.bumpMap?.dispose();
        stdMat.roughnessMap?.dispose();
        stdMat.emissiveMap?.dispose();
        stdMat.alphaMap?.dispose();
        m.dispose();
      }
    }
  });
}

export const ThreeDUniverse: React.FC<ThreeDUniverseProps> = ({
  activeScene,
  pointerRef,
  heroSectionRef,
  onUnavailable
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneIndexRef = useRef<number>(activeScene);
  const onUnavailableRef = useRef(onUnavailable);
  const requestSingleFrameRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  }, [onUnavailable]);

  useEffect(() => {
    sceneIndexRef.current = activeScene;
    requestSingleFrameRef.current?.();
  }, [activeScene]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    const webglProfile = detectWebGLProfile();
    if (!webglProfile.supported) {
      onUnavailableRef.current?.();
      return;
    }

    const isSoftwareGl = webglProfile.isSoftware;
    const initialWidth = Math.max(container.clientWidth, 320);
    const initialHeight = Math.max(container.clientHeight, 320);
    const isNarrowViewport = initialWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isNarrowViewport ? 'default' : 'high-performance'
      });
    } catch {
      onUnavailableRef.current?.();
      return;
    }

    let disposed = false;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    renderer.setSize(initialWidth, initialHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) {
        onUnavailableRef.current?.();
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07111f, 0.042);

    const camera = new THREE.PerspectiveCamera(
      38,
      initialWidth / initialHeight,
      0.1,
      60
    );
    camera.position.set(0, 0.12, 6.25);

    // Procedural Studio Environment Reflection for metallic gold rings & accents on hardware GPUs
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    }

    // 3-Point Enterprise Studio Lighting
    const hemiLight = new THREE.HemisphereLight(
      0x5c94e8,
      0x050c17,
      isSoftwareGl ? 1.35 : 1.05
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      0xfff1d4,
      isSoftwareGl ? 2.5 : 2.2
    );
    keyLight.position.set(-4.5, 3.2, 4.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      0xd9b65d,
      isSoftwareGl ? 1.85 : 1.55
    );
    rimLight.position.set(4.8, -1.6, -3.5);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0x3b82f6, 1.25, 16, 1.6);
    accentPoint.position.set(2.2, 1.8, 2.5);
    scene.add(accentPoint);

    // Master universe group (handles viewport-responsive offset & pointer parallax)
    const universeRoot = new THREE.Group();
    scene.add(universeRoot);

    const earthRadius = 1.34;
    const qualityScale: 1 | 2 = isNarrowViewport || isSoftwareGl ? 1 : 2;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const earthTextures = createEarthTextures(qualityScale, maxAniso);
    const glowSpriteTexture = createRadialGlowTexture();

    // 1. EARTH GROUP (Rotating core, graticule veil, atmospheric shader glow, surface hubs)
    const earthGroup = new THREE.Group();
    earthGroup.rotation.z = 0.28; // realistic 16 deg showcase tilt
    earthGroup.rotation.x = 0.12;
    universeRoot.add(earthGroup);

    const sphereSegsW = isSoftwareGl ? 36 : isNarrowViewport ? 42 : 64;
    const sphereSegsH = isSoftwareGl ? 26 : isNarrowViewport ? 30 : 48;

    const earthGeometry = new THREE.SphereGeometry(
      earthRadius,
      sphereSegsW,
      sphereSegsH
    );
    const earthMaterial = new THREE.MeshStandardMaterial({
      map: earthTextures.albedoMap,
      bumpMap: earthTextures.bumpMap,
      bumpScale: 0.025,
      roughnessMap: earthTextures.roughnessMap,
      roughness: 0.92,
      metalness: 0.14,
      emissive: new THREE.Color(0xd9b65d),
      emissiveMap: earthTextures.emissiveMap,
      emissiveIntensity: 0.85
    });
    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    // Initial rotation orienting Asia/India/Europe/Africa corridor cleanly toward the viewer
    earthMesh.rotation.y = -2.15;
    earthGroup.add(earthMesh);

    // Subtle upper meridian shimmer shell rotating at a mild differential speed
    const veilGeo = new THREE.SphereGeometry(earthRadius * 1.016, 32, 22);
    const veilMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      transparent: true,
      opacity: 0.055,
      depthWrite: false
    });
    const veilMesh = new THREE.Mesh(veilGeo, veilMat);
    earthGroup.add(veilMesh);

    // Outer Blue & Gold Atmospheric Glow Shader (Fresnel limb scattering)
    const atmoOuterGeo = new THREE.SphereGeometry(earthRadius * 1.135, 44, 32);
    const atmoOuterMat = new THREE.ShaderMaterial({
      uniforms: {
        uBlueColor: { value: new THREE.Color(0x3b82f6) },
        uGoldColor: { value: new THREE.Color(0xd9b65d) },
        uAccentMix: { value: 0.25 }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uBlueColor;
        uniform vec3 uGoldColor;
        uniform float uAccentMix;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float ndotv = max(0.0, dot(normalize(vNormal), viewDir));
          float haloBand = pow(ndotv, 2.0) * pow(clamp(1.0 - ndotv, 0.0, 1.0), 1.35) * 5.2;
          float goldSweep = smoothstep(-0.25, 0.85, vNormal.x * 0.65 + vNormal.y * 0.5);
          vec3 glowColor = mix(uBlueColor, uGoldColor, clamp(goldSweep * 0.48 + uAccentMix * 0.28, 0.0, 0.8));
          gl_FragColor = vec4(glowColor, clamp(haloBand, 0.0, 0.72));
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const atmoOuterMesh = new THREE.Mesh(atmoOuterGeo, atmoOuterMat);
    earthGroup.add(atmoOuterMesh);

    // Inner subtle sunlit surface rim Fresnel
    const atmoInnerGeo = new THREE.SphereGeometry(earthRadius * 1.007, 44, 32);
    const atmoInnerMat = new THREE.ShaderMaterial({
      uniforms: {
        uBlueColor: { value: new THREE.Color(0x60a5fa) },
        uGoldColor: { value: new THREE.Color(0xe5c77b) }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uBlueColor;
        uniform vec3 uGoldColor;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 3.2);
          float sideFactor = smoothstep(-0.2, 0.8, vNormal.x + vNormal.y * 0.4);
          vec3 col = mix(uBlueColor, uGoldColor, sideFactor * 0.55);
          gl_FragColor = vec4(col, fresnel * 0.62);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const atmoInnerMesh = new THREE.Mesh(atmoInnerGeo, atmoInnerMat);
    earthGroup.add(atmoInnerMesh);

    // Surface hubs rotating synchronously with Earth sphere (arc anchors)
    const surfaceCoords: ReadonlyArray<[number, number]> = [
      [78.6, 12.6],  // South India / UNIKORN360 hub
      [55.3, 25.2],  // Middle East
      [103.8, 1.3],  // Singapore
      [-0.1, 51.5],  // London
      [-74.0, 40.7], // New York
      [139.7, 35.7]  // Tokyo
    ];
    const surfaceAnchors: THREE.Object3D[] = [];
    const anchorDotGeo = new THREE.SphereGeometry(0.026, 10, 10);
    const anchorDotMat = new THREE.MeshBasicMaterial({ color: 0xf4d47c });

    for (const [lon, lat] of surfaceCoords) {
      const anchor = new THREE.Object3D();
      lonLatToSpherePosition(lon, lat, earthRadius * 1.015, anchor.position);
      const dot = new THREE.Mesh(anchorDotGeo, anchorDotMat);
      anchor.add(dot);
      earthMesh.add(anchor);
      surfaceAnchors.push(anchor);
    }

    // 2. ORBITAL RINGS & TRAVELING ORBITAL NODES (4 distinct inclined rings)
    const orbitalSystemGroup = new THREE.Group();
    universeRoot.add(orbitalSystemGroup);

    const ringSpecs: OrbitRingSpec[] = [
      {
        radius: 1.88,
        tube: 0.011,
        tiltX: 1.18,
        tiltZ: 0.24,
        speed: 0.075,
        color: 0xd9b65d,
        emissive: 0x5c4312,
        nodeCount: 3,
        nodeSpeed: 0.24,
        sceneGroup: 0
      },
      {
        radius: 2.22,
        tube: 0.0095,
        tiltX: -1.04,
        tiltZ: -0.44,
        speed: -0.052,
        color: 0xc49a36,
        emissive: 0x45310b,
        nodeCount: 4,
        nodeSpeed: -0.18,
        sceneGroup: 1
      },
      {
        radius: 2.52,
        tube: 0.0085,
        tiltX: 0.68,
        tiltZ: -0.62,
        speed: 0.042,
        color: 0x6ea6f5,
        emissive: 0x16386b,
        nodeCount: 3,
        nodeSpeed: 0.145,
        sceneGroup: 2
      },
      {
        radius: 2.84,
        tube: 0.006,
        tiltX: 1.48,
        tiltZ: 0.42,
        speed: -0.028,
        color: 0xd9b65d,
        emissive: 0x3b2c0a,
        nodeCount: 2,
        nodeSpeed: 0.11,
        dashed: true,
        sceneGroup: 1
      }
    ];

    const ringGroups: THREE.Group[] = [];
    const ringMaterials: THREE.MeshStandardMaterial[] = [];
    const travelingNodes: TravelingNode[] = [];
    const nodeCoreGeo = new THREE.SphereGeometry(0.042, 14, 12);

    ringSpecs.forEach((spec, idx) => {
      const ringContainer = new THREE.Group();
      ringContainer.rotation.x = spec.tiltX;
      ringContainer.rotation.z = spec.tiltZ;
      ringContainer.rotation.y = idx * 0.7;
      orbitalSystemGroup.add(ringContainer);
      ringGroups.push(ringContainer);

      const torusGeo = new THREE.TorusGeometry(
        spec.radius,
        spec.tube,
        isSoftwareGl ? 8 : 12,
        isSoftwareGl ? 72 : isNarrowViewport ? 96 : 140
      );
      const ringMat = isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: spec.color,
            emissive: spec.emissive,
            emissiveIntensity: 0.75,
            metalness: 0.65,
            roughness: 0.28,
            transparent: true,
            opacity: spec.dashed ? 0.5 : 0.86
          })
        : new THREE.MeshPhysicalMaterial({
            color: spec.color,
            emissive: spec.emissive,
            emissiveIntensity: 0.55,
            metalness: 0.9,
            roughness: 0.2,
            clearcoat: 0.45,
            clearcoatRoughness: 0.25,
            transparent: true,
            opacity: spec.dashed ? 0.45 : 0.82
          });
      ringMaterials.push(ringMat);

      const torusMesh = new THREE.Mesh(torusGeo, ringMat);
      torusMesh.rotation.x = Math.PI / 2; // lay torus in XZ plane of ringContainer
      ringContainer.add(torusMesh);

      // Precision outer calibration hairline around the primary & outer rings
      if (idx === 0 || spec.dashed) {
        const linePts: THREE.Vector3[] = [];
        const segs = 120;
        const hairlineR = spec.radius + (idx === 0 ? 0.075 : -0.08);
        for (let s = 0; s < segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          linePts.push(
            new THREE.Vector3(Math.cos(a) * hairlineR, 0, Math.sin(a) * hairlineR)
          );
        }
        const hairlineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
        const hairlineMat = spec.dashed
          ? new THREE.LineDashedMaterial({
              color: 0xd9b65d,
              dashSize: 0.14,
              gapSize: 0.14,
              transparent: true,
              opacity: 0.42
            })
          : new THREE.LineBasicMaterial({
              color: 0x93c5fd,
              transparent: true,
              opacity: 0.24
            });
        const hairlineLoop = new THREE.LineLoop(hairlineGeo, hairlineMat);
        if (spec.dashed) {
          hairlineLoop.computeLineDistances();
        }
        ringContainer.add(hairlineLoop);
      }

      // Attach glowing traveling nodes directly along this tilted orbital plane
      for (let n = 0; n < spec.nodeCount; n++) {
        const angle = (n / spec.nodeCount) * Math.PI * 2 + idx * 0.5;
        const isBlueAccent = spec.sceneGroup === 2 && n % 2 === 0;
        const nodeGroup = new THREE.Group();
        nodeGroup.position.set(
          Math.cos(angle) * spec.radius,
          0,
          Math.sin(angle) * spec.radius
        );

        const coreMat = new THREE.MeshStandardMaterial({
          color: isBlueAccent ? 0x93c5fd : 0xf4d47c,
          emissive: isBlueAccent ? 0x3b82f6 : 0xd9b65d,
          emissiveIntensity: 1.5,
          metalness: 0.4,
          roughness: 0.25
        });
        const coreMesh = new THREE.Mesh(nodeCoreGeo, coreMat);
        nodeGroup.add(coreMesh);

        const haloMat = new THREE.SpriteMaterial({
          map: glowSpriteTexture,
          color: isBlueAccent ? 0x60a5fa : 0xe5c77b,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const haloSprite = new THREE.Sprite(haloMat);
        haloSprite.scale.set(0.32, 0.32, 1);
        nodeGroup.add(haloSprite);

        ringContainer.add(nodeGroup);
        travelingNodes.push({
          mesh: nodeGroup,
          coreMat,
          haloMat,
          ringIndex: idx,
          baseAngle: angle,
          speed: spec.nodeSpeed,
          radius: spec.radius,
          sceneGroup: spec.sceneGroup
        });
      }
    });

    // 3. ANIMATED CONNECTIONS BETWEEN SELECTED NODES & EARTH HUBS
    const connectionGroup = new THREE.Group();
    universeRoot.add(connectionGroup);

    const arcPairs: Array<[THREE.Object3D, THREE.Object3D, number, number]> = [
      [surfaceAnchors[0], travelingNodes[0].mesh, 0.45, 0],
      [surfaceAnchors[1], travelingNodes[3].mesh, 0.5, 1],
      [surfaceAnchors[2], travelingNodes[7].mesh, 0.42, 2],
      [surfaceAnchors[3], travelingNodes[4].mesh, 0.48, 1],
      [travelingNodes[1].mesh, travelingNodes[5].mesh, 0.55, 0],
      [travelingNodes[2].mesh, travelingNodes[8].mesh, 0.5, 2],
      [travelingNodes[6].mesh, travelingNodes[9].mesh, 0.52, 2]
    ];

    const dynamicArcs: DynamicArc[] = [];
    const arcProgressValues = new Float32Array(ARC_SEGMENTS + 1);
    for (let i = 0; i <= ARC_SEGMENTS; i++) {
      arcProgressValues[i] = i / ARC_SEGMENTS;
    }

    for (let a = 0; a < arcPairs.length; a++) {
      const [fromObj, toObj, lift, sceneAffinity] = arcPairs[a];
      const positions = new Float32Array((ARC_SEGMENTS + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute(
        'aProgress',
        new THREE.BufferAttribute(arcProgressValues.slice(), 1)
      );

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: a * 0.9 },
          uColorBase: {
            value: new THREE.Color(sceneAffinity === 2 ? 0x60a5fa : 0xd9b65d)
          },
          uColorPulse: { value: new THREE.Color(0xfef3c7) },
          uIntensity: { value: 0.72 }
        },
        vertexShader: `
          attribute float aProgress;
          varying float vProgress;
          void main() {
            vProgress = aProgress;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColorBase;
          uniform vec3 uColorPulse;
          uniform float uIntensity;
          varying float vProgress;
          void main() {
            float edgeFade = smoothstep(0.0, 0.16, vProgress) * smoothstep(1.0, 0.84, vProgress);
            float pulsePos = fract(uTime * 0.28);
            float dist = abs(vProgress - pulsePos);
            dist = min(dist, 1.0 - dist);
            float pulse = exp(-dist * 14.0);
            vec3 color = mix(uColorBase, uColorPulse, pulse * 0.88);
            float alpha = (0.28 + pulse * 0.72) * edgeFade * uIntensity;
            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      connectionGroup.add(line);
      dynamicArcs.push({
        line,
        geometry: geo,
        material: mat,
        fromObj,
        toObj,
        lift,
        sceneAffinity
      });
    }

    // 4. FLOATING GEOMETRIC OBJECTS (minimal metallic/sapphire precision polyhedra)
    const floatersGroup = new THREE.Group();
    universeRoot.add(floatersGroup);

    const floaterGeos = [
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.IcosahedronGeometry(0.075, 0),
      new THREE.TetrahedronGeometry(0.08, 0)
    ];
    const floaterGoldMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xd9b65d,
          emissive: 0x3f2c09,
          emissiveIntensity: 0.45,
          metalness: 0.65,
          roughness: 0.28
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xd9b65d,
          metalness: 0.88,
          roughness: 0.2,
          clearcoat: 0.4
        });
    const floaterNavyMat = new THREE.MeshStandardMaterial({
      color: 0x26528c,
      metalness: 0.45,
      roughness: 0.32,
      emissive: 0x0b1f3a,
      emissiveIntensity: 0.45
    });
    const floaterEdgeMat = new THREE.LineBasicMaterial({
      color: 0xf4d47c,
      transparent: true,
      opacity: 0.45
    });

    const floaters: FloatingSolid[] = [];
    const floaterCount = isNarrowViewport ? 7 : 10;

    for (let i = 0; i < floaterCount; i++) {
      const group = new THREE.Group();
      const baseGeo = floaterGeos[i % floaterGeos.length];
      const solidMesh = new THREE.Mesh(
        baseGeo,
        i % 2 === 0 ? floaterGoldMat : floaterNavyMat
      );
      group.add(solidMesh);

      const edgeGeo = new THREE.EdgesGeometry(baseGeo);
      const edgeLines = new THREE.LineSegments(edgeGeo, floaterEdgeMat);
      edgeLines.scale.setScalar(1.06);
      group.add(edgeLines);

      const scale = 0.72 + ((i * 37) % 10) * 0.045;
      group.scale.setScalar(scale);

      const baseAngle = (i / floaterCount) * Math.PI * 2 + 0.3;
      const baseRadius = 2.75 + (i % 3) * 0.38;
      const baseY = ((i % 5) - 2) * 0.46;

      group.position.set(
        Math.cos(baseAngle) * baseRadius,
        baseY,
        Math.sin(baseAngle) * baseRadius
      );
      floatersGroup.add(group);

      floaters.push({
        group,
        baseRadius,
        baseAngle,
        baseY,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.035 + (i % 4) * 0.01),
        bobSpeed: 0.45 + (i % 3) * 0.18,
        bobAmp: 0.1 + (i % 3) * 0.04,
        spinX: 0.18 + (i % 3) * 0.08,
        spinY: 0.24 + (i % 4) * 0.06
      });
    }

    // 5. SUBTLE AMBIENT PARTICLE FIELD
    const particleCount = isNarrowViewport ? 110 : 210;
    const particlePos = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    const goldCol = new THREE.Color(0xe5c77b);
    const blueCol = new THREE.Color(0x93c5fd);

    for (let i = 0; i < particleCount; i++) {
      // Deterministic pseudo-distribution inside spherical shell [2.8..7.5]
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425 + 4.2) * 43758.5453;
      const r3 = s3 - Math.floor(s3);

      const theta = r1 * Math.PI * 2;
      const phi = Math.acos(2 * r2 - 1);
      const radius = 2.9 + r3 * 4.4;

      particlePos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePos[i * 3 + 1] = radius * Math.cos(phi) * 0.72;
      particlePos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const mixCol = i % 3 === 0 ? goldCol : blueCol;
      particleColors[i * 3] = mixCol.r;
      particleColors[i * 3 + 1] = mixCol.g;
      particleColors[i * 3 + 2] = mixCol.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePos, 3)
    );
    particlesGeo.setAttribute(
      'color',
      new THREE.BufferAttribute(particleColors, 3)
    );
    const particlesMat = new THREE.PointsMaterial({
      size: isNarrowViewport ? 0.065 : 0.058,
      map: glowSpriteTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    universeRoot.add(particles);

    // Helper: update dynamic Bezier connection arcs from live world coordinates
    const updateConnectionArcs = (elapsed: number, activeIdx: number) => {
      universeRoot.updateMatrixWorld(true);
      const rootInv = universeRoot.matrixWorld;
      // Convert world positions into universeRoot local coordinates cleanly
      for (let a = 0; a < dynamicArcs.length; a++) {
        const arc = dynamicArcs[a];
        arc.fromObj.getWorldPosition(_vecA);
        arc.toObj.getWorldPosition(_vecB);
        universeRoot.worldToLocal(_vecA);
        universeRoot.worldToLocal(_vecB);

        _vecMid.addVectors(_vecA, _vecB).multiplyScalar(0.5);
        const midLen = _vecMid.length() || 1;
        _vecMid.normalize().multiplyScalar(Math.max(midLen + arc.lift, earthRadius * 1.25));

        const posAttr = arc.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        for (let s = 0; s <= ARC_SEGMENTS; s++) {
          const t = s / ARC_SEGMENTS;
          const invT = 1 - t;
          // Quadratic Bezier: B(t) = (1-t)^2 A + 2(1-t)t Mid + t^2 B
          _vecSample
            .set(0, 0, 0)
            .addScaledVector(_vecA, invT * invT)
            .addScaledVector(_vecMid, 2 * invT * t)
            .addScaledVector(_vecB, t * t);
          posAttr.setXYZ(s, _vecSample.x, _vecSample.y, _vecSample.z);
        }
        posAttr.needsUpdate = true;

        const isFocused = arc.sceneAffinity === activeIdx;
        arc.material.uniforms.uTime.value = elapsed + a * 0.75;
        arc.material.uniforms.uIntensity.value = isFocused ? 0.95 : 0.42;
      }
      void rootInv;
    };

    // Initial layout positioning for desktop vs mobile/tablet
    const applyLayoutMetrics = (width: number, height: number) => {
      const aspect = width / height;
      camera.aspect = aspect;
      if (aspect < 1) {
        const targetHorizFovRad = THREE.MathUtils.degToRad(52);
        const verticalFovDeg = THREE.MathUtils.radToDeg(
          2 * Math.atan(Math.tan(targetHorizFovRad / 2) / Math.max(aspect, 0.25))
        );
        camera.fov = THREE.MathUtils.clamp(verticalFovDeg, 38, 72);
      } else {
        camera.fov = 38;
      }
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
      );

      const desktopSplit = width >= 1024;
      const tablet = width >= 640 && width < 1024;
      if (desktopSplit) {
        universeRoot.position.set(1.52, 0.72, -0.35);
        universeRoot.scale.setScalar(0.88);
      } else if (tablet) {
        universeRoot.position.set(0.35, 0.45, -0.75);
        universeRoot.scale.setScalar(0.8);
      } else {
        universeRoot.position.set(0, 0.85, -1.55);
        universeRoot.scale.setScalar(0.76);
      }
    };

    applyLayoutMetrics(initialWidth, initialHeight);

    // Viewport & Visibility & Reduced Motion controls
    const reducedMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );
    let prefersReducedMotion = reducedMotionQuery.matches;
    let isInViewport = true;
    let isDocumentVisible = !document.hidden;
    let frameId = 0;
    let softwareTimerId = 0;
    let elapsedSimTime = 0;
    let lastTimestamp = performance.now();

    const sceneCamZ = [6.25, 6.52, 5.85];
    const scenePitchTilt = [0.04, 0.16, -0.1];
    const sceneYawOffset = [0.0, 0.24, -0.26];
    let currentCamZ = sceneCamZ[sceneIndexRef.current] ?? 6.25;
    let currentPitchOffset = scenePitchTilt[sceneIndexRef.current] ?? 0.04;
    let currentYawOffset = sceneYawOffset[sceneIndexRef.current] ?? 0;

    const advanceAndRender = (dt: number) => {
      const activeIdx = sceneIndexRef.current;

      // Advance simulation angles if motion is enabled
      if (dt > 0) {
        elapsedSimTime += dt;
        earthMesh.rotation.y += dt * 0.105;
        veilMesh.rotation.y += dt * 0.055;
        particles.rotation.y += dt * 0.018;

        for (let r = 0; r < ringGroups.length; r++) {
          const spec = ringSpecs[r];
          const speedBoost = spec.sceneGroup === activeIdx ? 1.25 : 1.0;
          ringGroups[r].rotation.y += dt * spec.speed * speedBoost;
        }

        for (let n = 0; n < travelingNodes.length; n++) {
          const node = travelingNodes[n];
          const theta = node.baseAngle + elapsedSimTime * node.speed;
          node.mesh.position.set(
            Math.cos(theta) * node.radius,
            0,
            Math.sin(theta) * node.radius
          );
        }

        for (let f = 0; f < floaters.length; f++) {
          const fl = floaters[f];
          const theta = fl.baseAngle + elapsedSimTime * fl.orbitSpeed;
          fl.group.position.set(
            Math.cos(theta) * fl.baseRadius,
            fl.baseY + Math.sin(elapsedSimTime * fl.bobSpeed + f) * fl.bobAmp,
            Math.sin(theta) * fl.baseRadius
          );
          fl.group.rotation.x += dt * fl.spinX;
          fl.group.rotation.y += dt * fl.spinY;
        }
      }

      // Smooth damped pointer parallax + scene focus framing (no abrupt snaps)
      const dampStep = dt > 0 ? dt : 0.016;
      const pointerX = pointerRef.current.x;
      const pointerY = pointerRef.current.y;

      const targetYaw =
        (sceneYawOffset[activeIdx] ?? 0) + pointerX * 0.16;
      const targetPitch =
        (scenePitchTilt[activeIdx] ?? 0.04) + pointerY * 0.1;
      const targetZ = sceneCamZ[activeIdx] ?? 6.25;

      currentYawOffset = THREE.MathUtils.damp(
        currentYawOffset,
        targetYaw,
        3.2,
        dampStep
      );
      currentPitchOffset = THREE.MathUtils.damp(
        currentPitchOffset,
        targetPitch,
        3.2,
        dampStep
      );
      currentCamZ = THREE.MathUtils.damp(currentCamZ, targetZ, 3.0, dampStep);

      universeRoot.rotation.y = currentYawOffset;
      universeRoot.rotation.x = currentPitchOffset;

      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        pointerX * 0.18,
        3.0,
        dampStep
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        0.12 - pointerY * 0.14,
        3.0,
        dampStep
      );
      camera.position.z = currentCamZ;

      _camTarget.set(
        universeRoot.position.x * 0.12,
        universeRoot.position.y * 0.25,
        0
      );
      camera.lookAt(_camTarget);

      // Modulate orbital ring & node glow emphasis smoothly for Brand / Services / Products
      for (let r = 0; r < ringMaterials.length; r++) {
        const spec = ringSpecs[r];
        const targetEmissive = spec.sceneGroup === activeIdx ? 1.15 : 0.45;
        ringMaterials[r].emissiveIntensity = THREE.MathUtils.damp(
          ringMaterials[r].emissiveIntensity,
          targetEmissive,
          4.0,
          dampStep
        );
      }

      for (let n = 0; n < travelingNodes.length; n++) {
        const node = travelingNodes[n];
        const focused = node.sceneGroup === activeIdx;
        node.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          node.coreMat.emissiveIntensity,
          focused ? 2.1 : 1.15,
          4.0,
          dampStep
        );
        node.haloMat.opacity = THREE.MathUtils.damp(
          node.haloMat.opacity,
          focused ? 0.92 : 0.56,
          4.0,
          dampStep
        );
      }

      atmoOuterMat.uniforms.uAccentMix.value = THREE.MathUtils.damp(
        atmoOuterMat.uniforms.uAccentMix.value,
        activeIdx === 0 ? 0.45 : activeIdx === 1 ? 0.25 : 0.1,
        3.0,
        dampStep
      );

      updateConnectionArcs(elapsedSimTime, activeIdx);
      renderer.render(scene, camera);
    };

    const stopLoop = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
      if (softwareTimerId) {
        clearTimeout(softwareTimerId);
        softwareTimerId = 0;
      }
    };

    const tick = () => {
      frameId = 0;
      if (disposed || !isInViewport || !isDocumentVisible || prefersReducedMotion) {
        return;
      }

      const now = performance.now();
      const rawDelta = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(Math.max(rawDelta, 0), 0.1);

      advanceAndRender(dt);

      if (isSoftwareGl) {
        softwareTimerId = window.setTimeout(() => {
          softwareTimerId = 0;
          if (!disposed && isInViewport && isDocumentVisible && !prefersReducedMotion) {
            frameId = requestAnimationFrame(tick);
          }
        }, 70);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const syncPlaybackState = () => {
      if (disposed) return;
      if (isInViewport && isDocumentVisible && !prefersReducedMotion) {
        if (!frameId && !softwareTimerId) {
          lastTimestamp = performance.now();
          tick();
        }
      } else {
        stopLoop();
        if (prefersReducedMotion && isInViewport) {
          advanceAndRender(0);
        }
      }
    };

    requestSingleFrameRef.current = () => {
      if (!disposed && prefersReducedMotion) {
        advanceAndRender(0);
      }
    };

    // Pre-compile shaders on hardware GPUs before initial draw
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial render frame
    advanceAndRender(0);
    syncPlaybackState();

    // Pause when Hero is outside viewport
    const observeTarget = heroSectionRef?.current || container;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInViewport = Boolean(entry?.isIntersecting);
        syncPlaybackState();
      },
      { threshold: 0.04 }
    );
    intersectionObserver.observe(observeTarget);

    // Pause when browser tab is hidden
    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      syncPlaybackState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Respect dynamic changes to prefers-reduced-motion
    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      syncPlaybackState();
    };
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    // Handle container resize cleanly
    const resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10 || disposed) return;
      applyLayoutMetrics(rect.width, rect.height);
      if (prefersReducedMotion || !isInViewport) {
        advanceAndRender(0);
      }
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      requestSingleFrameRef.current = null;
      stopLoop();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      disposeObjectTree(scene);
      earthTextures.albedoMap.dispose();
      earthTextures.bumpMap.dispose();
      earthTextures.roughnessMap.dispose();
      earthTextures.emissiveMap.dispose();
      glowSpriteTexture.dispose();
      envTarget?.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [heroSectionRef, pointerRef]);

  return (
    <div
      ref={mountRef}
      data-testid="hero-3d-universe"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};

export default ThreeDUniverse;
