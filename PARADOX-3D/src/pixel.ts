import * as THREE from 'three';

/**
 * Pixel-art presentation layer.
 *
 * The world is still a real 3D scene. It is drawn into a small render target,
 * then a fullscreen pass applies tone mapping, a fixed continent palette and
 * ordered (Bayer) dithering. Each low-resolution pixel is then enlarged by an
 * exact integer scale, so the result has crisp square pixels in the browser.
 */

/** 32 colours taken from the continent map: sea, canopy, sand, stone and void. */
export const PIXEL_PALETTE = [
  0x0b1320, 0x12253a, 0x1a3a52, 0x1e5a6b, 0x2b7f8c, 0x3fb7b0, 0x7be0c8, 0xc8f2df,
  0x183a2b, 0x235a37, 0x3c7f3f, 0x6aa84f, 0xc99a62, 0xead0a0, 0x3a2418, 0x5a3a24,
  0x7a4f30, 0xa66a3e, 0xd1843f, 0xf0aa52, 0xf6cf82, 0xf9e7b8, 0xfff6e0, 0x6b5a7a,
  0x45305e, 0x7a3d8f, 0xb45fd1, 0xe89be0, 0x3a4a5a, 0x6a7a86, 0xa8b4b8, 0xc94f3d,
  0x8f2f35, 0x4f8f6a, 0xcfe4f2, 0x1f4a3a,
];

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D tScene;
  uniform vec2 uResolution;
  uniform float uExposure;
  uniform float uDither;
  uniform vec3 uPalette[32];
  varying vec2 vUv;

  vec3 acesFilm(vec3 x) {
    x = max(vec3(0.0), x);
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  }

  // 4x4 ordered dither, written as a lookup tree so it runs on WebGL1 too.
  float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    float v = 0.0;
    if (y == 0) { v = x == 0 ? 0.0 : x == 1 ? 8.0 : x == 2 ? 2.0 : 10.0; }
    else if (y == 1) { v = x == 0 ? 12.0 : x == 1 ? 4.0 : x == 2 ? 14.0 : 6.0; }
    else if (y == 2) { v = x == 0 ? 3.0 : x == 1 ? 11.0 : x == 2 ? 1.0 : 9.0; }
    else { v = x == 0 ? 15.0 : x == 1 ? 7.0 : x == 2 ? 13.0 : 5.0; }
    return (v + 0.5) / 16.0 - 0.5;
  }

  void main() {
    vec3 col = texture2D(tScene, vUv).rgb;      // linear scene colour
    col = acesFilm(col * uExposure);
    col = linearToSrgb(col);

    // Ordered dither before the palette lookup gives pixel-art gradients.
    float d = bayer4(floor(vUv * uResolution));
    col = clamp(col + d * uDither, 0.0, 1.0);

    float best = 1000.0;
    vec3 outCol = uPalette[0];
    for (int i = 0; i < 32; i++) {
      vec3 p = uPalette[i];
      vec3 diff = col - p;
      // Light weighting on green matches how the eye reads brightness.
      float dist = diff.r * diff.r * 0.30 + diff.g * diff.g * 0.45 + diff.b * diff.b * 0.25;
      if (dist < best) { best = dist; outCol = p; }
    }
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

export class PixelArtRenderer {
  private target: THREE.WebGLRenderTarget;
  private postScene = new THREE.Scene();
  private postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: THREE.ShaderMaterial;
  private pixelHeight: number;
  private renderer: THREE.WebGLRenderer;

  lowWidth = 1;
  lowHeight = 1;
  pixelSize = 1;
  outputWidth = 1;
  outputHeight = 1;

  constructor(renderer: THREE.WebGLRenderer, pixelHeight: number) {
    this.renderer = renderer;
    this.pixelHeight = pixelHeight;
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
    });

    const palette = PIXEL_PALETTE.map(
      (hex) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)
    );
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.target.texture },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uExposure: { value: 0.93 },
        uDither: { value: 0.05 },
        uPalette: { value: palette },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.postScene.add(quad);
  }

  get aspect(): number {
    return this.lowWidth / this.lowHeight;
  }

  setPixelHeight(height: number): void {
    this.pixelHeight = height;
  }

  /** Fit the pixel grid to a CSS viewport. Pixels stay square. */
  resize(cssWidth: number, cssHeight: number): void {
    const w = Math.max(1, Math.floor(cssWidth));
    const h = Math.max(1, Math.floor(cssHeight));
    const pixelSize = Math.max(1, Math.round(h / this.pixelHeight));
    const lowW = Math.max(1, Math.ceil(w / pixelSize));
    const lowH = Math.max(1, Math.ceil(h / pixelSize));

    this.pixelSize = pixelSize;
    this.lowWidth = lowW;
    this.lowHeight = lowH;
    this.outputWidth = lowW * pixelSize;
    this.outputHeight = lowH * pixelSize;

    this.target.setSize(lowW, lowH);
    this.material.uniforms.uResolution.value.set(lowW, lowH);

    // The canvas backing store is the pixel-grid size. CSS stretches the canvas
    // to the window with nearest-neighbour scaling (#scene in style.css).
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.outputWidth, this.outputHeight, false);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const r = this.renderer;
    r.info.reset();
    r.setRenderTarget(this.target);
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.render(this.postScene, this.postCamera);
  }
}
