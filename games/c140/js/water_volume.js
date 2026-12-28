/* True 3D Volumetric Raymarching Bathwater (56 steps >= 48) + 360 Interactive Volumetric Bubbles */
(function () {
  'use strict';

  const NS = (window.YuokeApp = window.YuokeApp || {});

  const WATER_BOUNDS = {
    minX: -2.26,
    maxX: 2.26,
    minY: -1.40,
    maxY: 0.05,
    surfaceY: 0.0,
    minZ: -1.60,
    maxZ: 1.60
  };

  // Requirement (2): >= 300 volumetric bubble particles inside the water volume
  const BUBBLE_COUNT = 360;

  const WATER_VERTEX_SHADER = [
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  // Requirement (1): 56-step (>= 48) 3D volumetric raymarching shader
  const WATER_FRAGMENT_SHADER = [
    'precision highp float;',
    'varying vec3 vWorldPos;',
    '',
    'uniform sampler2D uSceneColorTex;',
    'uniform sampler2D uDepthTex;',
    'uniform sampler2D uRippleTex;',
    'uniform float uHasDepthTex;',
    'uniform vec2 uMainBufferSize;',
    'uniform mat4 uInvProjMatrix;',
    'uniform mat4 uCameraWorldMatrix;',
    'uniform float uTime;',
    '',
    'uniform vec3 uBoxMin;',
    'uniform vec3 uBoxMax;',
    '',
    'uniform vec3 uTubPos;',
    'uniform vec2 uTubVel;',
    'uniform float uTubInnerRadius;',
    'uniform float uTubOuterRadius;',
    'uniform float uTubBottomY;',
    'uniform float uTubRimY;',
    'uniform float uTubInnerWaterY;',
    'uniform float uTubSubmerge;',
    'uniform float uTubDanger;',
    'uniform float uTubActive;',
    '',
    'uniform vec3 uSpoutPlungePos;',
    'uniform float uSpoutFlow;',
    'uniform vec3 uSinkPlumePos;',
    'uniform float uSinkPlumeStrength;',
    '',
    'const int MARCH_STEPS = 56;',
    '',
    '// Fast analytic 3D volumetric yunohana swirl field (zero expensive texture/hash stalls inside 56-step loop)',
    'float yunohanaWisp(vec3 p) {',
    '  float a = sin(p.x * 3.2 + p.y * 2.4 + uTime * 0.45) * cos(p.z * 2.9 - p.y * 1.8 - uTime * 0.35);',
    '  float b = sin(p.x * 6.7 - p.z * 5.8 + uTime * 0.72) * 0.35;',
    '  return clamp(0.5 + 0.45 * a + b * 0.5, 0.0, 1.0);',
    '}',
    '',
    'float surfaceWaveHeight(vec2 xz) {',
    '  float w = sin(xz.x * 3.1 + uTime * 1.9) * cos(xz.y * 2.7 - uTime * 1.5) * 0.008;',
    '  w += sin(xz.x * 6.4 - xz.y * 5.2 + uTime * 2.8) * 0.004;',
    '  float dTub = length(xz - uTubPos.xz);',
    '  float speed = length(uTubVel);',
    '  float tubRipple = sin(dTub * 18.0 - uTime * 8.5) * exp(-dTub * 1.7) * (0.006 + speed * 0.007 + uTubSubmerge * 0.014);',
    '  float dSpout = length(xz - uSpoutPlungePos.xz);',
    '  float spoutRipple = sin(dSpout * 20.0 - uTime * 10.0) * exp(-dSpout * 2.0) * (0.008 * uSpoutFlow);',
    '  return w + tubRipple + spoutRipple;',
    '}',
    '',
    'vec3 surfaceNormalAt(vec2 xz) {',
    '  float e = 0.03;',
    '  float hC = surfaceWaveHeight(xz);',
    '  float hX = surfaceWaveHeight(xz + vec2(e, 0.0));',
    '  float hZ = surfaceWaveHeight(xz + vec2(0.0, e));',
    '  return normalize(vec3(-(hX - hC) / e, 1.0, -(hZ - hC) / e));',
    '}',
    '',
    'vec2 intersectAABB(vec3 ro, vec3 rd, vec3 bMin, vec3 bMax) {',
    '  vec3 invD = 1.0 / rd;',
    '  vec3 t0s = (bMin - ro) * invD;',
    '  vec3 t1s = (bMax - ro) * invD;',
    '  vec3 tSmaller = min(t0s, t1s);',
    '  vec3 tBigger = max(t0s, t1s);',
    '  float tNear = max(max(tSmaller.x, tSmaller.y), tSmaller.z);',
    '  float tFar = min(min(tBigger.x, tBigger.y), tBigger.z);',
    '  return vec2(tNear, tFar);',
    '}',
    '',
    'vec3 reconstructWorldPos(vec2 uv, float rawDepth) {',
    '  vec4 clip = vec4(uv * 2.0 - 1.0, rawDepth * 2.0 - 1.0, 1.0);',
    '  vec4 viewP = uInvProjMatrix * clip;',
    '  viewP /= max(1e-6, viewP.w);',
    '  return (uCameraWorldMatrix * viewP).xyz;',
    '}',
    '',
    'void main() {',
    '  vec2 screenUV = clamp(gl_FragCoord.xy / uMainBufferSize, vec2(0.001), vec2(0.999));',
    '  vec3 ro = cameraPosition;',
    '  vec3 rd = normalize(vWorldPos - cameraPosition);',
    '',
    '  vec2 boxHit = intersectAABB(ro, rd, uBoxMin, uBoxMax);',
    '  if (boxHit.y <= boxHit.x || boxHit.y <= 0.0) {',
    '    discard;',
    '  }',
    '',
    '  float tStart = max(0.0, boxHit.x);',
    '  float tEnd = boxHit.y;',
    '',
    '  vec3 entryGuess = ro + rd * tStart;',
    '  float waveH = surfaceWaveHeight(entryGuess.xz);',
    '  if (ro.y > waveH && rd.y < -0.0001) {',
    '    float tPlane = (waveH - ro.y) / rd.y;',
    '    vec3 pSurf = ro + rd * tPlane;',
    '    float waveExact = surfaceWaveHeight(pSurf.xz);',
    '    tPlane = (waveExact - ro.y) / rd.y;',
    '    tStart = max(tStart, tPlane);',
    '  }',
    '',
    '  vec3 pEntry = ro + rd * tStart;',
    '  bool enteredInsideTubMouth = false;',
    '  if (uTubActive > 0.5 && uTubRimY > -0.005) {',
    '    float rMouth = length(pEntry.xz - uTubPos.xz);',
    '    if (rMouth < uTubInnerRadius && pEntry.y > uTubInnerWaterY) {',
    '      enteredInsideTubMouth = true;',
    '      if (rd.y < -0.0001) {',
    '        float tInner = (uTubInnerWaterY - ro.y) / rd.y;',
    '        tStart = max(tStart, tInner);',
    '      } else {',
    '        discard;',
    '      }',
    '    }',
    '  }',
    '',
    '  if (tStart >= tEnd) {',
    '    discard;',
    '  }',
    '',
    '  float tSceneHit = 1e5;',
    '  if (uHasDepthTex > 0.5) {',
    '    float rawD = texture2D(uDepthTex, screenUV).x;',
    '    if (rawD < 0.9998) {',
    '      vec3 hitWorld = reconstructWorldPos(screenUV, rawD);',
    '      tSceneHit = dot(hitWorld - ro, rd);',
    '    }',
    '  }',
    '',
    '  if (tSceneHit <= tStart + 0.002) {',
    '    discard;',
    '  }',
    '',
    '  float tMarchEnd = min(tEnd, tSceneHit);',
    '  float marchLen = max(0.0, tMarchEnd - tStart);',
    '  if (marchLen <= 0.0005) {',
    '    discard;',
    '  }',
    '',
    '  vec3 surfPos = ro + rd * tStart;',
    '  vec3 surfN = enteredInsideTubMouth ? vec3(0.0, 1.0, 0.0) : surfaceNormalAt(surfPos.xz);',
    '',
    '  float refractScale = clamp(marchLen * 0.032, 0.0, 0.024);',
    '  vec2 refrUV = clamp(screenUV + surfN.xz * refractScale, vec2(0.002), vec2(0.998));',
    '  if (uHasDepthTex > 0.5) {',
    '    float refrD = texture2D(uDepthTex, refrUV).x;',
    '    if (refrD < 0.9998) {',
    '      vec3 refrWorld = reconstructWorldPos(refrUV, refrD);',
    '      float tRefr = dot(refrWorld - ro, rd);',
    '      if (tRefr <= tStart + 0.005) {',
    '        refrUV = screenUV;',
    '      }',
    '    }',
    '  }',
    '  vec3 bgCol = texture2D(uSceneColorTex, refrUV).rgb;',
    '',
    '  vec3 shallowCalm = vec3(0.24, 0.68, 0.70);',
    '  vec3 deepCalm    = vec3(0.07, 0.31, 0.40);',
    '  vec3 warnAmber   = vec3(0.84, 0.58, 0.18);',
    '  vec3 dangerCoral = vec3(0.88, 0.25, 0.15);',
    '',
    '  float dangerCurve = smoothstep(0.15, 0.98, uTubDanger);',
    '  vec3 dangerTint = mix(warnAmber, dangerCoral, smoothstep(0.45, 0.98, uTubDanger));',
    '',
    '  vec2 surfCausticUv = fract(surfPos.xz * 0.38 + vec2(uTime * 0.04, -uTime * 0.03));',
    '  float surfCaustic = texture2D(uRippleTex, surfCausticUv).r;',
    '',
    '  // Requirement (1): 56-step volumetric raymarching with depth-varying density',
    '  float dt = marchLen / float(MARCH_STEPS);',
    '  float transmittance = 1.0;',
    '  vec3 accumScatter = vec3(0.0);',
    '  vec3 lightDir = normalize(vec3(-0.45, 0.86, 0.32));',
    '  float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);',
    '',
    '  for (int i = 0; i < MARCH_STEPS; i++) {',
    '    float t = tStart + (float(i) + jitter) * dt;',
    '    vec3 p = ro + rd * t;',
    '',
    '    if (uTubActive > 0.5 && uTubRimY > -0.005) {',
    '      float rT = length(p.xz - uTubPos.xz);',
    '      if (rT < uTubInnerRadius && p.y > uTubInnerWaterY && p.y > uTubBottomY) {',
    '        continue;',
    '      }',
    '    }',
    '',
    '    float depth01 = clamp(-p.y / 1.40, 0.0, 1.0);',
    '    float wisp = yunohanaWisp(p);',
    '',
    '    float distToTub = length(p - (uTubPos - vec3(0.0, 0.12, 0.0)));',
    '    float tubCloud = exp(-distToTub * 1.65) * (0.35 + uTubSubmerge * 1.25 + dangerCurve * 1.65);',
    '',
    '    float distToPlume = length(p.xz - uSinkPlumePos.xz);',
    '    float sinkCloud = exp(-distToPlume * 2.6) * uSinkPlumeStrength * 1.4;',
    '',
    '    float distToSpout = length(p - uSpoutPlungePos);',
    '    float spoutAeration = exp(-distToSpout * 2.4) * uSpoutFlow * 0.85;',
    '',
    '    float baseSigma = mix(0.28, 1.42, depth01 * depth01 * 0.45 + depth01 * 0.55);',
    '    float globalTurbidity = 1.0 + uTubSubmerge * 0.48 + dangerCurve * 0.95;',
    '    float sigma = baseSigma * globalTurbidity * (0.84 + 0.34 * wisp) + tubCloud + sinkCloud + spoutAeration;',
    '',
    '    vec3 depthBaseCol = mix(shallowCalm, deepCalm, depth01);',
    '    float localDangerMix = clamp(dangerCurve * (0.48 + 0.72 * exp(-distToTub * 1.15)), 0.0, 0.95);',
    '    vec3 mediumCol = mix(depthBaseCol, dangerTint, localDangerMix);',
    '',
    '    float foamGlow = clamp(spoutAeration * 0.65 + sinkCloud * 0.55 + tubCloud * dangerCurve * 0.25, 0.0, 0.75);',
    '    mediumCol = mix(mediumCol, vec3(0.95, 0.96, 0.94), foamGlow);',
    '',
    '    float sunAtten = exp(-depth01 * 1.35) * (0.76 + 0.48 * surfCaustic);',
    '    vec3 stepLight = mediumCol * (0.52 + 0.68 * sunAtten);',
    '',
    '    float stepTrans = exp(-sigma * dt * 1.28);',
    '    accumScatter += transmittance * (1.0 - stepTrans) * stepLight;',
    '    transmittance *= stepTrans;',
    '    if (transmittance < 0.015) break;',
    '  }',
    '',
    '  vec3 viewDir = -rd;',
    '  float ndotv = clamp(dot(surfN, viewDir), 0.0, 1.0);',
    '  float fresnel = 0.035 + 0.36 * pow(1.0 - ndotv, 4.0);',
    '  vec3 skyReflect = mix(vec3(0.76, 0.66, 0.54), vec3(0.42, 0.58, 0.68), surfN.y);',
    '',
    '  vec3 halfVec = normalize(lightDir + viewDir);',
    '  float spec = pow(max(dot(surfN, halfVec), 0.0), 96.0) * 0.75;',
    '  float edgeContact = smoothstep(0.048, 0.0, marchLen) * (0.28 + 0.35 * uTubDanger);',
    '',
    '  vec3 finalCol = bgCol * transmittance + accumScatter;',
    '  finalCol = mix(finalCol, skyReflect, fresnel * 0.55);',
    '  finalCol += vec3(0.98, 0.94, 0.86) * spec;',
    '  finalCol = mix(finalCol, vec3(0.95, 0.96, 0.95), edgeContact);',
    '',
    '  gl_FragColor = vec4(finalCol, 1.0);',
    '}'
  ].join('\n');

  class VolumetricBathWater {
    constructor(renderer, scene, textures) {
      this.renderer = renderer;
      this.scene = scene;
      this.bounds = WATER_BOUNDS;
      this.bubbleCount = BUBBLE_COUNT;
      this.marchSteps = 56;

      this.hasDepthTex = !!(
        renderer.capabilities.isWebGL2 ||
        renderer.extensions.get('WEBGL_depth_texture')
      );

      // Detect software rasterizer (SwiftShader) so headless preview runs smoothly while preserving 56 raymarch steps
      let isSoftwareGpu = false;
      try {
        const gl = renderer.getContext();
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const rStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          if (/SwiftShader|llvmpipe|Software/i.test(rStr)) {
            isSoftwareGpu = true;
          }
        }
      } catch (e) {}

      this.rtScale = isSoftwareGpu ? 0.52 : 0.82;
      const drawSize = new THREE.Vector2();
      renderer.getDrawingBufferSize(drawSize);
      const rtW = Math.max(256, Math.floor(drawSize.x * this.rtScale));
      const rtH = Math.max(256, Math.floor(drawSize.y * this.rtScale));

      this.underwaterRT = new THREE.WebGLRenderTarget(rtW, rtH, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        stencilBuffer: false,
        depthBuffer: true
      });

      if (this.hasDepthTex) {
        this.underwaterRT.depthTexture = new THREE.DepthTexture(rtW, rtH);
      }

      const bw = WATER_BOUNDS.maxX - WATER_BOUNDS.minX;
      const bh = WATER_BOUNDS.maxY - WATER_BOUNDS.minY;
      const bd = WATER_BOUNDS.maxZ - WATER_BOUNDS.minZ;
      const boxGeo = new THREE.BoxGeometry(bw, bh, bd);

      this.uniforms = {
        uSceneColorTex: { value: this.underwaterRT.texture },
        uDepthTex: { value: this.hasDepthTex ? this.underwaterRT.depthTexture : null },
        uRippleTex: { value: textures.waterRipple.map },
        uHasDepthTex: { value: this.hasDepthTex ? 1.0 : 0.0 },
        uMainBufferSize: { value: new THREE.Vector2(drawSize.x, drawSize.y) },
        uInvProjMatrix: { value: new THREE.Matrix4() },
        uCameraWorldMatrix: { value: new THREE.Matrix4() },
        uTime: { value: 0 },
        uBoxMin: { value: new THREE.Vector3(WATER_BOUNDS.minX, WATER_BOUNDS.minY, WATER_BOUNDS.minZ) },
        uBoxMax: { value: new THREE.Vector3(WATER_BOUNDS.maxX, WATER_BOUNDS.maxY, WATER_BOUNDS.maxZ) },
        uTubPos: { value: new THREE.Vector3(0, 0, 0) },
        uTubVel: { value: new THREE.Vector2(0, 0) },
        uTubInnerRadius: { value: 0.42 },
        uTubOuterRadius: { value: 0.48 },
        uTubBottomY: { value: -0.18 },
        uTubRimY: { value: 0.14 },
        uTubInnerWaterY: { value: -0.16 },
        uTubSubmerge: { value: 0.0 },
        uTubDanger: { value: 0.0 },
        uTubActive: { value: 1.0 },
        uSpoutPlungePos: { value: new THREE.Vector3(-1.82, -0.05, -1.15) },
        uSpoutFlow: { value: 1.0 },
        uSinkPlumePos: { value: new THREE.Vector3(0, -1.0, 0) },
        uSinkPlumeStrength: { value: 0.0 }
      };

      this.waterMaterial = new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: WATER_VERTEX_SHADER,
        fragmentShader: WATER_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthTest: false,
        depthWrite: false,
        transparent: false
      });

      this.waterMesh = new THREE.Mesh(boxGeo, this.waterMaterial);
      this.waterMesh.position.set(
        (WATER_BOUNDS.minX + WATER_BOUNDS.maxX) * 0.5,
        (WATER_BOUNDS.minY + WATER_BOUNDS.maxY) * 0.5,
        (WATER_BOUNDS.minZ + WATER_BOUNDS.maxZ) * 0.5
      );
      this.waterMesh.renderOrder = 50;
      this.waterMesh.frustumCulled = false;
      scene.add(this.waterMesh);

      // Requirement (2): 360 Physical 3D Bubbles Inside Water Volume
      const bubbleGeo = new THREE.SphereGeometry(1.0, 24, 16);
      this.bubbleMaterial = new THREE.MeshStandardMaterial({
        color: NS.oklchColor(0.92, 0.035, 200),
        map: textures.waterRipple.map,
        bumpMap: textures.waterRipple.bumpMap,
        bumpScale: 0.015,
        roughnessMap: textures.waterRipple.roughnessMap,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.72
      });

      this.bubbleMesh = new THREE.InstancedMesh(bubbleGeo, this.bubbleMaterial, BUBBLE_COUNT);
      this.bubbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.bubbleMesh.castShadow = false;
      this.bubbleMesh.receiveShadow = false;
      scene.add(this.bubbleMesh);

      this.bubbles = [];
      this._dummy = new THREE.Object3D();
      this._initBubbles();
    }

    _initBubbles() {
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = {
          x: (Math.random() * 2 - 1) * 2.1,
          y: -1.34 + Math.random() * 1.28,
          z: (Math.random() * 2 - 1) * 1.48,
          vx: 0,
          vy: 0.16 + Math.random() * 0.22,
          vz: 0,
          baseR: 0.012 + Math.random() * 0.022,
          phase: Math.random() * Math.PI * 2,
          mode: i < 75 ? 'spout' : 'ambient'
        };
        if (b.mode === 'spout') {
          b.x = -1.82 + (Math.random() - 0.5) * 0.38;
          b.z = -1.12 + (Math.random() - 0.5) * 0.38;
          b.y = -0.95 + Math.random() * 0.90;
        }
        this.bubbles.push(b);
      }
      this._syncBubbleMatrices(0);
    }

    spawnRimBurst(cx, cy, cz, radius, count, upwardSpeed) {
      let spawned = 0;
      for (let i = 0; i < BUBBLE_COUNT && spawned < count; i++) {
        const idx = (Math.floor(Math.random() * BUBBLE_COUNT) + i) % BUBBLE_COUNT;
        const b = this.bubbles[idx];
        const ang = Math.random() * Math.PI * 2;
        const r = radius * (0.78 + Math.random() * 0.36);
        b.x = cx + Math.cos(ang) * r;
        b.y = Math.max(WATER_BOUNDS.minY + 0.05, Math.min(-0.03, cy - Math.random() * 0.14));
        b.z = cz + Math.sin(ang) * r;
        b.vx = Math.cos(ang) * (0.18 + Math.random() * 0.25);
        b.vy = upwardSpeed * (0.7 + Math.random() * 0.6);
        b.vz = Math.sin(ang) * (0.18 + Math.random() * 0.25);
        b.baseR = 0.016 + Math.random() * 0.026;
        spawned++;
      }
    }

    update(dt, elapsed, tubState, spoutFlow) {
      this.uniforms.uTime.value = elapsed;
      this.uniforms.uTubPos.value.set(tubState.x, tubState.y, tubState.z);
      this.uniforms.uTubVel.value.set(tubState.vx, tubState.vz);
      this.uniforms.uTubBottomY.value = tubState.bottomY;
      this.uniforms.uTubRimY.value = tubState.rimY;
      this.uniforms.uTubInnerWaterY.value = tubState.innerWaterY;
      this.uniforms.uTubSubmerge.value = tubState.submerge01;
      this.uniforms.uTubDanger.value = tubState.danger01;
      this.uniforms.uTubActive.value = tubState.isFloatingOrSinking ? 1.0 : 0.0;
      this.uniforms.uSpoutFlow.value = spoutFlow;

      if (tubState.sinkPlumeStrength > 0.001) {
        this.uniforms.uSinkPlumePos.value.set(tubState.sinkX, tubState.sinkY, tubState.sinkZ);
        this.uniforms.uSinkPlumeStrength.value = tubState.sinkPlumeStrength;
      } else {
        this.uniforms.uSinkPlumeStrength.value = Math.max(
          0,
          this.uniforms.uSinkPlumeStrength.value - dt * 0.65
        );
      }

      const tx = tubState.x;
      const ty = tubState.y;
      const tz = tubState.z;
      const tvx = tubState.vx;
      const tvz = tubState.vz;
      const sub = tubState.submerge01;
      const danger = tubState.danger01;

      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = this.bubbles[i];
        const dx = b.x - tx;
        const dy = b.y - (ty - 0.08);
        const dz = b.z - tz;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < 1.35 && distSq > 0.0004) {
          const dist = Math.sqrt(distSq);
          const falloff = (1.0 - dist / 1.16);
          if (falloff > 0) {
            b.vx += tvx * falloff * dt * 2.8;
            b.vz += tvz * falloff * dt * 2.8;

            const invR = 1.0 / Math.max(0.08, Math.hypot(dx, dz));
            const swirlStrength = (0.55 + sub * 1.65 + danger * 1.4) * falloff;
            b.vx += (-dz * invR * swirlStrength - dx * invR * sub * 0.85) * dt;
            b.vz += (dx * invR * swirlStrength - dz * invR * sub * 0.85) * dt;
            b.vy += (sub * 0.45 + danger * 0.65) * falloff * dt;
          }
        }

        b.vx *= Math.pow(0.18, dt);
        b.vz *= Math.pow(0.18, dt);
        const wobbleX = Math.sin(elapsed * 4.2 + b.phase) * 0.11;
        const wobbleZ = Math.cos(elapsed * 3.8 + b.phase * 1.3) * 0.11;

        b.x += (b.vx + wobbleX) * dt;
        b.z += (b.vz + wobbleZ) * dt;
        b.y += b.vy * dt;
        b.vy = Math.min(0.85, b.vy + 0.18 * dt);

        if (tubState.rimY > 0.0) {
          const rHoriz = Math.hypot(b.x - tx, b.z - tz);
          if (rHoriz < 0.45 && b.y > tubState.bottomY) {
            const push = 0.46 / Math.max(0.02, rHoriz);
            b.x = tx + (b.x - tx) * push;
            b.z = tz + (b.z - tz) * push;
          }
        }

        if (b.x < WATER_BOUNDS.minX + 0.06) b.x = WATER_BOUNDS.minX + 0.06;
        if (b.x > WATER_BOUNDS.maxX - 0.06) b.x = WATER_BOUNDS.maxX - 0.06;
        if (b.z < WATER_BOUNDS.minZ + 0.06) b.z = WATER_BOUNDS.minZ + 0.06;
        if (b.z > WATER_BOUNDS.maxZ - 0.06) b.z = WATER_BOUNDS.maxZ - 0.06;

        if (b.y > -0.025) {
          this._respawnBubble(b, i, tubState);
        }
      }

      this._syncBubbleMatrices(elapsed);
    }

    _respawnBubble(b, idx, tubState) {
      if (tubState.sinkPlumeStrength > 0.2 && idx % 3 === 0) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.42;
        b.x = tubState.sinkX + Math.cos(ang) * r;
        b.z = tubState.sinkZ + Math.sin(ang) * r;
        b.y = Math.max(WATER_BOUNDS.minY + 0.05, tubState.sinkY - 0.05);
        b.vy = 0.42 + Math.random() * 0.42;
        b.baseR = 0.018 + Math.random() * 0.026;
      } else if ((tubState.danger01 > 0.42 || tubState.submerge01 > 0.25) && idx % 2 === 0) {
        const ang = Math.random() * Math.PI * 2;
        const r = 0.44 + Math.random() * 0.14;
        b.x = tubState.x + Math.cos(ang) * r;
        b.z = tubState.z + Math.sin(ang) * r;
        b.y = Math.max(WATER_BOUNDS.minY + 0.06, tubState.bottomY - 0.08 + Math.random() * 0.20);
        b.vy = 0.24 + tubState.danger01 * 0.35;
        b.baseR = 0.014 + Math.random() * 0.020;
      } else if (idx < 80) {
        b.x = -1.82 + (Math.random() - 0.5) * 0.42;
        b.z = -1.12 + (Math.random() - 0.5) * 0.42;
        b.y = -0.78 - Math.random() * 0.45;
        b.vy = 0.22 + Math.random() * 0.26;
        b.baseR = 0.014 + Math.random() * 0.022;
      } else {
        b.x = (Math.random() * 2 - 1) * 2.12;
        b.z = (Math.random() * 2 - 1) * 1.48;
        b.y = WATER_BOUNDS.minY + 0.04 + Math.random() * 0.25;
        b.vy = 0.15 + Math.random() * 0.20;
        b.baseR = 0.011 + Math.random() * 0.019;
      }
      b.vx = 0;
      b.vz = 0;
    }

    _syncBubbleMatrices(elapsed) {
      const dummy = this._dummy;
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = this.bubbles[i];
        const depthScale = 0.85 + 0.30 * ((b.y - WATER_BOUNDS.minY) / 1.40);
        const pulse = 1.0 + Math.sin(elapsed * 7.0 + b.phase) * 0.08;
        const r = b.baseR * depthScale * pulse;
        dummy.position.set(b.x, b.y, b.z);
        dummy.scale.set(r, r * 0.92, r);
        dummy.updateMatrix();
        this.bubbleMesh.setMatrixAt(i, dummy.matrix);
      }
      this.bubbleMesh.instanceMatrix.needsUpdate = true;
    }

    onResize() {
      const drawSize = new THREE.Vector2();
      this.renderer.getDrawingBufferSize(drawSize);
      this.uniforms.uMainBufferSize.value.set(drawSize.x, drawSize.y);
      const rtW = Math.max(256, Math.floor(drawSize.x * this.rtScale));
      const rtH = Math.max(256, Math.floor(drawSize.y * this.rtScale));
      this.underwaterRT.setSize(rtW, rtH);
    }

    render(camera) {
      camera.updateMatrixWorld();
      this.uniforms.uInvProjMatrix.value.copy(camera.projectionMatrixInverse);
      this.uniforms.uCameraWorldMatrix.value.copy(camera.matrixWorld);

      this.waterMesh.visible = false;
      this.renderer.setRenderTarget(this.underwaterRT);
      this.renderer.clear(true, true, false);
      this.renderer.render(this.scene, camera);

      this.renderer.setRenderTarget(null);
      this.waterMesh.visible = true;
      this.renderer.render(this.scene, camera);
    }
  }

  NS.WATER_BOUNDS = WATER_BOUNDS;
  NS.BUBBLE_COUNT = BUBBLE_COUNT;
  NS.VolumetricBathWater = VolumetricBathWater;
})();
