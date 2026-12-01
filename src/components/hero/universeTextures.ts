import * as THREE from 'three';

export interface EarthTextureBundle {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

// Simplified recognizable continental outlines in [lon (-180..180), lat (-90..90)]
const CONTINENT_POLYGONS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  // North & Central America
  [
    [-168, 66], [-160, 71], [-140, 70], [-125, 72], [-108, 74], [-86, 72],
    [-76, 62], [-62, 58], [-55, 50], [-65, 44], [-74, 40], [-81, 30],
    [-82, 24], [-89, 21], [-84, 10], [-78, 8], [-85, 11], [-94, 15],
    [-105, 20], [-112, 28], [-118, 33], [-124, 42], [-126, 50], [-138, 59],
    [-154, 58], [-164, 60]
  ],
  // Greenland
  [
    [-58, 76], [-42, 82], [-20, 81], [-18, 72], [-34, 66], [-45, 60],
    [-52, 66], [-56, 72]
  ],
  // South America
  [
    [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -15],
    [-42, -23], [-52, -32], [-62, -40], [-67, -50], [-70, -55], [-75, -50],
    [-73, -38], [-71, -22], [-77, -12], [-81, -4], [-79, 4]
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [6, 60],
    [14, 68], [28, 71], [42, 68], [58, 69], [60, 56], [48, 46], [38, 44],
    [28, 41], [23, 37], [16, 38], [12, 43], [5, 43], [-4, 36]
  ],
  // Africa
  [
    [-17, 15], [-16, 28], [-6, 35], [10, 37], [22, 33], [33, 31], [43, 12],
    [51, 12], [47, 2], [40, -10], [35, -24], [28, -33], [18, -35],
    [14, -22], [11, -6], [8, 4], [-5, 5], [-14, 10]
  ],
  // Asia & Indian Subcontinent & Middle East
  [
    [35, 36], [42, 42], [52, 46], [60, 56], [62, 70], [85, 74], [110, 75],
    [140, 71], [170, 66], [162, 56], [142, 52], [135, 44], [128, 38],
    [122, 32], [114, 22], [108, 16], [104, 2], [98, 10], [92, 21],
    [85, 18], [78, 8], [72, 18], [67, 24], [58, 25], [50, 29], [44, 14],
    [35, 29]
  ],
  // Maritime Southeast Asia / Japan islands (stylized archipelago cluster)
  [
    [130, 32], [138, 36], [142, 42], [145, 44], [140, 34], [132, 30]
  ],
  [
    [98, 4], [104, 1], [107, -6], [114, -8], [118, -3], [115, 4], [106, 2]
  ],
  // Australia
  [
    [114, -22], [126, -15], [136, -12], [142, -11], [148, -19], [153, -28],
    [149, -37], [140, -38], [130, -32], [116, -34], [113, -27]
  ]
];

// Strategic global enterprise & UNIKORN360 hub points [lon, lat, intensity]
const HUB_POINTS: ReadonlyArray<[number, number, number]> = [
  [78.6, 12.6, 1.0],   // Tamil Nadu / South India hub
  [72.8, 19.0, 0.9],   // Mumbai
  [77.2, 28.6, 0.85],  // Delhi
  [55.3, 25.2, 0.9],   // Dubai
  [103.8, 1.3, 0.95],  // Singapore
  [139.7, 35.7, 0.85], // Tokyo
  [-0.1, 51.5, 0.95],  // London
  [13.4, 52.5, 0.8],   // Central Europe
  [-74.0, 40.7, 0.95], // New York
  [-122.4, 37.7, 0.85],// San Francisco
  [-46.6, -23.5, 0.75],// Sao Paulo
  [151.2, -33.8, 0.8]  // Sydney
];

function lonLatToXY(lon: number, lat: number, width: number, height: number): [number, number] {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return [x, y];
}

// Deterministic pseudo-noise used so organic coastline modulation renders identically everywhere
function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawPolygonWithOrganicDetail(
  ctx: CanvasRenderingContext2D,
  polygon: ReadonlyArray<[number, number]>,
  width: number,
  height: number
) {
  if (polygon.length < 3) return;
  ctx.beginPath();
  for (let i = 0; i < polygon.length; i++) {
    const [lonA, latA] = polygon[i];
    const [lonB, latB] = polygon[(i + 1) % polygon.length];

    const subdivisions = 4;
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const baseLon = lonA + (lonB - lonA) * t;
      const baseLat = latA + (latB - latA) * t;
      const jitter = s === 0 ? 0 : (hash2D(baseLon * 0.35, baseLat * 0.35) - 0.5) * 2.2;
      const [px, py] = lonLatToXY(baseLon + jitter, baseLat - jitter * 0.65, width, height);
      if (i === 0 && s === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
  }
  ctx.closePath();
}

export function createEarthTextures(
  qualityScale: 1 | 2,
  maxAnisotropy: number
): EarthTextureBundle {
  const width = qualityScale === 2 ? 1024 : 512;
  const height = qualityScale === 2 ? 512 : 256;

  // 1. Albedo Canvas
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  // Deep ocean gradient
  const oceanGrad = aCtx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#071426');
  oceanGrad.addColorStop(0.22, '#0A1C36');
  oceanGrad.addColorStop(0.5, '#0E2649');
  oceanGrad.addColorStop(0.78, '#0A1C36');
  oceanGrad.addColorStop(1, '#061120');
  aCtx.fillStyle = oceanGrad;
  aCtx.fillRect(0, 0, width, height);

  // Subtle bathymetric stipple variation
  for (let i = 0; i < 420; i++) {
    const rx = hash2D(i, 1.3) * width;
    const ry = hash2D(i, 7.9) * height;
    const r = (0.015 + hash2D(i, 3.1) * 0.04) * height;
    const rad = aCtx.createRadialGradient(rx, ry, 0, rx, ry, r);
    rad.addColorStop(0, 'rgba(32, 74, 130, 0.14)');
    rad.addColorStop(1, 'rgba(10, 28, 54, 0)');
    aCtx.fillStyle = rad;
    aCtx.beginPath();
    aCtx.arc(rx, ry, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Cartographic latitude & longitude graticule
  aCtx.lineWidth = Math.max(0.75, width / 1024);
  for (let lon = -150; lon <= 180; lon += 30) {
    const [gx] = lonLatToXY(lon, 0, width, height);
    aCtx.strokeStyle = lon === 0 ? 'rgba(217, 182, 93, 0.14)' : 'rgba(96, 165, 250, 0.09)';
    aCtx.beginPath();
    aCtx.moveTo(gx, 0);
    aCtx.lineTo(gx, height);
    aCtx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, gy] = lonLatToXY(0, lat, width, height);
    aCtx.strokeStyle = lat === 0 ? 'rgba(217, 182, 93, 0.18)' : 'rgba(96, 165, 250, 0.09)';
    aCtx.beginPath();
    aCtx.moveTo(0, gy);
    aCtx.lineTo(width, gy);
    aCtx.stroke();
  }

  // Stylized Continents with interior gradient and crisp warm-gold shoreline outline
  for (const poly of CONTINENT_POLYGONS) {
    drawPolygonWithOrganicDetail(aCtx, poly, width, height);

    const landGrad = aCtx.createLinearGradient(0, 0, width, height);
    landGrad.addColorStop(0, '#183760');
    landGrad.addColorStop(0.5, '#1F477A');
    landGrad.addColorStop(1, '#142F54');
    aCtx.fillStyle = landGrad;
    aCtx.fill();

    // Fine coastal highlight rim
    aCtx.strokeStyle = 'rgba(217, 182, 93, 0.42)';
    aCtx.lineWidth = Math.max(1, width / 680);
    aCtx.stroke();

    // Subtle interior topographic grid dots inside continents
    aCtx.save();
    aCtx.clip();
    aCtx.fillStyle = 'rgba(130, 178, 240, 0.11)';
    const step = width / 96;
    for (let x = 0; x < width; x += step) {
      for (let y = 0; y < height; y += step) {
        if (hash2D(x * 0.13, y * 0.17) > 0.45) {
          aCtx.fillRect(x, y, Math.max(1, step * 0.25), Math.max(1, step * 0.25));
        }
      }
    }
    aCtx.restore();
  }

  // 2. Roughness Canvas (smooth reflective ocean vs matte textured land)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(74, 74, 74)'; // ocean roughness ~ 0.29
  rCtx.fillRect(0, 0, width, height);

  for (const poly of CONTINENT_POLYGONS) {
    drawPolygonWithOrganicDetail(rCtx, poly, width, height);
    rCtx.fillStyle = 'rgb(176, 176, 176)'; // continent roughness ~ 0.69
    rCtx.fill();
    rCtx.strokeStyle = 'rgb(110, 110, 110)'; // coastal specular rim
    rCtx.lineWidth = Math.max(1.2, width / 512);
    rCtx.stroke();
  }

  // 3. Bump Canvas (subtle raised continental elevation)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = 'rgb(40, 40, 40)';
  bCtx.fillRect(0, 0, width, height);

  for (const poly of CONTINENT_POLYGONS) {
    drawPolygonWithOrganicDetail(bCtx, poly, width, height);
    bCtx.fillStyle = 'rgb(165, 165, 165)';
    bCtx.fill();
    bCtx.strokeStyle = 'rgb(215, 215, 215)';
    bCtx.lineWidth = Math.max(1.5, width / 480);
    bCtx.stroke();
  }

  // 4. Emissive Canvas (subtle glowing gold enterprise hub clusters + coastal glow)
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const eCtx = emissiveCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, width, height);

  for (const poly of CONTINENT_POLYGONS) {
    drawPolygonWithOrganicDetail(eCtx, poly, width, height);
    eCtx.strokeStyle = 'rgba(196, 154, 54, 0.24)';
    eCtx.lineWidth = Math.max(0.9, width / 768);
    eCtx.stroke();
  }

  for (const [lon, lat, intensity] of HUB_POINTS) {
    const [hx, hy] = lonLatToXY(lon, lat, width, height);
    const radius = (width / 1024) * (10 + intensity * 8);
    const halo = eCtx.createRadialGradient(hx, hy, 0, hx, hy, radius);
    halo.addColorStop(0, `rgba(245, 214, 128, ${0.95 * intensity})`);
    halo.addColorStop(0.35, `rgba(217, 182, 93, ${0.48 * intensity})`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    eCtx.fillStyle = halo;
    eCtx.beginPath();
    eCtx.arc(hx, hy, radius, 0, Math.PI * 2);
    eCtx.fill();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = Math.min(4, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;

  return { albedoMap, bumpMap, roughnessMap, emissiveMap };
}

export function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, 'rgba(255, 232, 175, 0.72)');
  grad.addColorStop(0.55, 'rgba(96, 165, 250, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function lonLatToSpherePosition(
  lonDeg: number,
  latDeg: number,
  radius: number,
  target: THREE.Vector3
): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  target.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return target;
}
