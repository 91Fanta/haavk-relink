/**
 * HAAVK Relink 2.0 — Interactive Three.js 3D Brain-Computer Interface (BCI)
 * Faithfully modeled after the official Relink 2.0 hardware:
 * 3-lobed pale glacier-cyan collar, 3 segmented brushed-silver armor plates,
 * matte-black Y-claws, recessed triangular R core, internal H-Core N2 PCB & retaining ring,
 * high-contrast PMREM studio softbox lighting, 360° damped drag, and live 3D explode/merge.
 */

(() => {
  "use strict";

  const initHeroBCI3D = () => {
    const container = document.getElementById("hero3dCanvasWrap");
    if (!container || typeof window.THREE === "undefined") return;

    const THREE = window.THREE;

    /* ----------------------------------------------------------------
       1. Renderer & ACES Filmic Studio Pipeline
    ---------------------------------------------------------------- */
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.physicallyCorrectLights = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.className = "hero-3d-canvas";
    renderer.domElement.setAttribute("aria-label", "可鼠标拖拽旋转的哈夫克 Relink 2.0 3D 脑机模型");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, 16 / 10, 0.1, 40);
    camera.position.set(0, 0.3, 6.2);

    /* ----------------------------------------------------------------
       2. High-Contrast Studio Softbox Environment (PMREM HDRI)
    ---------------------------------------------------------------- */
    const buildStudioEnv = () => {
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x1e2c42);

      const addPanel = (color, intensity, w, h, pos, lookAt) => {
        const geo = new THREE.PlaneGeometry(w, h);
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(intensity),
          side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
        envScene.add(mesh);
      };

      // Wide crisp overhead softbox
      addPanel(0xffffff, 4.5, 11, 6, [0, 7.2, 1.5], [0, 0, 0]);
      // Left tall silver key reflector
      addPanel(0xf2f8ff, 3.6, 4.2, 10, [-7.4, 2.2, 4.6], [0, 0, 0]);
      // Front-top warm specular bar
      addPanel(0xfffaf2, 2.2, 7.0, 2.4, [-1.5, 4.6, 7.4], [0, 0, 0]);
      // Right signature Haavk cobalt-cerulean rim strip
      addPanel(0x3a9cff, 5.0, 3.4, 10, [7.6, 1.8, -1.8], [0, 0, 0]);
      // Back-top crisp hairlight
      addPanel(0xeef6ff, 3.8, 9.5, 2.8, [0, 5.2, -7.2], [0, 0, 0]);
      // Cool studio floor bounce card
      addPanel(0x9dbbe0, 1.4, 16, 16, [0, -6.5, 0], [0, 0, 0]);

      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromScene(envScene, 0.025);
      pmrem.dispose();
      return rt.texture;
    };

    scene.environment = buildStudioEnv();

    /* ----------------------------------------------------------------
       3. Five-Point Studio Lighting Rig + Ground Shadow
    ---------------------------------------------------------------- */
    const hemiLight = new THREE.HemisphereLight(0xf5faff, 0x7c98be, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.85);
    keyLight.position.set(-3.4, 6.4, 4.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const d = 2.8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 5;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd6eaff, 1.2);
    fillLight.position.set(4.8, 1.6, 4.2);
    scene.add(fillLight);

    const rimLight = new THREE.SpotLight(0x2e92ff, 10.0, 20, Math.PI / 4, 0.6, 1.3);
    rimLight.position.set(4.2, 3.2, -4.6);
    rimLight.target.position.set(0, 0, 0);
    scene.add(rimLight);
    scene.add(rimLight.target);

    const kickerLight = new THREE.DirectionalLight(0xeef6ff, 1.4);
    kickerLight.position.set(-4.6, 2.2, -3.8);
    scene.add(kickerLight);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({ opacity: 0.15, color: 0x0b254c })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.55;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    /* ----------------------------------------------------------------
       4. Procedural High-Detail Textures
          - Relink "R" Triangle Core Top Texture
          - Brushed Titanium Armor Micro-Groove Bump
          - H-Core N2 Gold/Silver Circular Neural PCB
          - Underside Bio-Ceramic Contact Array
    ---------------------------------------------------------------- */
    const createCoreBadgeTexture = () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");

      // Dark anodized gunmetal brushed core
      const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 260);
      grad.addColorStop(0, "#434c5a");
      grad.addColorStop(0.65, "#2b323d");
      grad.addColorStop(1, "#1c222b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle 3-way panel seams inside triangle
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(ang) * 95, 256 + Math.sin(ang) * 95);
        ctx.lineTo(256 + Math.cos(ang) * 240, 256 + Math.sin(ang) * 240);
        ctx.stroke();
      }

      // Central metallic shield backing for "R"
      ctx.save();
      ctx.translate(256, 256);
      ctx.fillStyle = "#8a94a2";
      ctx.strokeStyle = "#191e26";
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const r = i % 2 === 0 ? 86 : 78;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Iconic Relink geometric "R" mark
      ctx.strokeStyle = "#2b3340";
      ctx.lineWidth = 11;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-26, 36);
      ctx.lineTo(-26, -36);
      ctx.lineTo(10, -36);
      ctx.quadraticCurveTo(32, -36, 32, -14);
      ctx.quadraticCurveTo(32, 6, 8, 6);
      ctx.lineTo(-26, 6);
      ctx.moveTo(4, 6);
      ctx.lineTo(30, 36);
      ctx.stroke();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    const createPcbTexture = () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");

      // Champagne-silver ceramic PCB substrate (matching official Relink 2.0 PCB!)
      const bg = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
      bg.addColorStop(0, "#dfd9cc");
      bg.addColorStop(0.75, "#cfc6b4");
      bg.addColorStop(1, "#b4a892");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);

      // Gold micro-traces
      ctx.strokeStyle = "rgba(182, 146, 78, 0.75)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 65, 256 + Math.sin(a) * 65);
        ctx.lineTo(256 + Math.cos(a) * 215, 256 + Math.sin(a) * 215);
        ctx.stroke();
      }

      // Metallic silver shielding cans + dark H-Core N2 central silicon die
      const chips = [
        [206, 196, 100, 100, "#1d222a"],
        [118, 224, 66, 78, "#aeb6c2"],
        [326, 218, 68, 74, "#aeb6c2"],
        [152, 326, 86, 68, "#c2c9d4"],
        [274, 326, 86, 68, "#c2c9d4"],
        [176, 118, 52, 48, "#252b35"],
        [278, 120, 56, 46, "#252b35"],
        [222, 76, 68, 26, "#1a1f26"]
      ];
      chips.forEach(([x, y, w, h, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
      });

      // Gold edge pads
      ctx.fillStyle = "#d4af5e";
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(256 + Math.cos(a) * 228, 256 + Math.sin(a) * 228, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    const createUndersideTexture = () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");

      const g = ctx.createRadialGradient(256, 256, 10, 256, 256, 256);
      g.addColorStop(0, "#242b36");
      g.addColorStop(0.7, "#191f28");
      g.addColorStop(1, "#11161e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);

      // Concentric neural sensor contact rings
      [74, 126, 182, 218].forEach((r, idx) => {
        ctx.strokeStyle = idx === 2 ? "rgba(72, 168, 255, 0.55)" : "rgba(210, 224, 240, 0.2)";
        ctx.lineWidth = idx === 2 ? 4 : 2;
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Gold micro-contact pads ring
      ctx.fillStyle = "#c9a864";
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(256 + Math.cos(a) * 154, 256 + Math.sin(a) * 154, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center HAAVK emblem on underside
      ctx.save();
      ctx.translate(256, 256);
      ctx.scale(0.85, 0.85);
      ctx.translate(-50, -56);
      ctx.fillStyle = "rgba(220, 236, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(8, 56); ctx.lineTo(34, 30); ctx.lineTo(34, 76); ctx.lineTo(43, 67);
      ctx.lineTo(43, 6); ctx.lineTo(57, 20); ctx.lineTo(57, 59); ctx.lineTo(34, 82);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(66, 30); ctx.lineTo(92, 56); ctx.lineTo(66, 82); ctx.lineTo(66, 63);
      ctx.lineTo(57, 72); ctx.lineTo(57, 98); ctx.lineTo(50, 105); ctx.lineTo(43, 98);
      ctx.lineTo(43, 80); ctx.lineTo(66, 57);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    const createArmorStripesBump = () => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#5a5a5a";
      for (let i = 0; i < 9; i++) {
        ctx.fillRect(96 + i * 7, 40, 3, 176);
      }
      return new THREE.CanvasTexture(c);
    };

    const coreBadgeTex = createCoreBadgeTexture();
    const pcbTex = createPcbTexture();
    const undersideTex = createUndersideTexture();
    const armorBumpTex = createArmorStripesBump();

    /* ----------------------------------------------------------------
       5. PBR Materials & Authentic Relink Finish Presets
    ---------------------------------------------------------------- */
    const finishPresets = {
      cerulean: {
        // Relink 2.0 Iconic Glacier Cyan + Brushed Silver + Matte Black Claws
        collarColor: 0x8cc7d9,
        armorColor: 0xe3ebf5,
        armorMetalness: 0.84,
        armorRoughness: 0.22,
        bezelColor: 0xcbd6e4,
        clawColor: 0x1a202a,
        ledColor: 0x3aa2ff
      },
      medical: {
        // Relink 1.0 Clinical Ceramic White + Warm Titanium
        collarColor: 0xd3d8ce,
        armorColor: 0xe8ebe4,
        armorMetalness: 0.42,
        armorRoughness: 0.3,
        bezelColor: 0xd6dbd1,
        clawColor: 0x2c333c,
        ledColor: 0x5ab8ff
      },
      titanium: {
        // Relink 2.0 Pro Obsidian Forged Titanium
        collarColor: 0x4b637d,
        armorColor: 0x3b4454,
        armorMetalness: 0.92,
        armorRoughness: 0.24,
        bezelColor: 0x2a313e,
        clawColor: 0x11151c,
        ledColor: 0x2d9bff
      }
    };

    const materials = {
      collar: new THREE.MeshPhysicalMaterial({
        color: finishPresets.cerulean.collarColor,
        metalness: 0.22,
        roughness: 0.24,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.25
      }),
      armor: new THREE.MeshPhysicalMaterial({
        color: finishPresets.cerulean.armorColor,
        metalness: finishPresets.cerulean.armorMetalness,
        roughness: finishPresets.cerulean.armorRoughness,
        clearcoat: 0.58,
        clearcoatRoughness: 0.14,
        bumpMap: armorBumpTex,
        bumpScale: 0.004,
        envMapIntensity: 1.4
      }),
      bezel: new THREE.MeshPhysicalMaterial({
        color: finishPresets.cerulean.bezelColor,
        metalness: 0.9,
        roughness: 0.18,
        clearcoat: 0.45,
        envMapIntensity: 1.45
      }),
      claw: new THREE.MeshPhysicalMaterial({
        color: finishPresets.cerulean.clawColor,
        metalness: 0.62,
        roughness: 0.34,
        clearcoat: 0.28,
        envMapIntensity: 1.1
      }),
      anodizedBlack: new THREE.MeshPhysicalMaterial({
        color: 0x181e27,
        metalness: 0.84,
        roughness: 0.26,
        clearcoat: 0.4,
        envMapIntensity: 1.3
      }),
      coreFace: new THREE.MeshPhysicalMaterial({
        map: coreBadgeTex,
        metalness: 0.68,
        roughness: 0.26,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.25
      }),
      ledGlow: new THREE.MeshStandardMaterial({
        color: 0xb8ebff,
        emissive: new THREE.Color(finishPresets.cerulean.ledColor),
        emissiveIntensity: 1.9,
        roughness: 0.12,
        metalness: 0.1
      }),
      pcb: new THREE.MeshPhysicalMaterial({
        map: pcbTex,
        metalness: 0.55,
        roughness: 0.34,
        clearcoat: 0.35,
        envMapIntensity: 1.15
      }),
      underside: new THREE.MeshPhysicalMaterial({
        map: undersideTex,
        metalness: 0.52,
        roughness: 0.36,
        clearcoat: 0.45,
        envMapIntensity: 1.1
      })
    };

    /* ----------------------------------------------------------------
       6. Sculptural Relink 2.0 3D Multi-Layer Hardware Construction
    ---------------------------------------------------------------- */
    const bciRoot = new THREE.Group();
    scene.add(bciRoot);

    // Sub-groups for smooth live 3D explode / merge animation along local Y axis!
    const topShellGroup = new THREE.Group();
    const retainingRingGroup = new THREE.Group();
    const pcbGroup = new THREE.Group();
    const bottomCapGroup = new THREE.Group();

    bciRoot.add(topShellGroup);
    bciRoot.add(retainingRingGroup);
    bciRoot.add(pcbGroup);
    bciRoot.add(bottomCapGroup);

    /* ---- 6a. TOP SHELL GROUP (Official Relink 2.0 Sculpted Exterior) ---- */

    // 1) Iconic 3-Lobed Scalloped Glacier-Cyan Outer Collar Flange
    const createTriLobeShape = (baseR, lobeAmp) => {
      const shape = new THREE.Shape();
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        // 3 crisp rounded mounting tabs spaced 120° apart
        const tabWave = Math.pow(Math.max(0, Math.cos(3 * a)), 5);
        const r = baseR + lobeAmp * tabWave;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      return shape;
    };

    const collarGeo = new THREE.ExtrudeGeometry(createTriLobeShape(1.42, 0.2), {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.032,
      bevelSegments: 5,
      curveSegments: 48
    });
    collarGeo.rotateX(Math.PI / 2);
    collarGeo.translate(0, 0.04, 0);
    const collarMesh = new THREE.Mesh(collarGeo, materials.collar);
    collarMesh.castShadow = true;
    collarMesh.receiveShadow = true;
    topShellGroup.add(collarMesh);

    // 2) Brushed Silver Lower Stepped Bezel Skirt (watertight LatheGeometry, y increasing -> outward)
    const lowerBezelPts = [
      new THREE.Vector2(0.0, -0.09),
      new THREE.Vector2(1.24, -0.09),
      new THREE.Vector2(1.34, -0.02),
      new THREE.Vector2(1.36, 0.06),
      new THREE.Vector2(1.31, 0.14),
      new THREE.Vector2(1.18, 0.18),
      new THREE.Vector2(0.0, 0.18)
    ];
    const lowerBezelMesh = new THREE.Mesh(
      new THREE.LatheGeometry(lowerBezelPts, 72),
      materials.bezel
    );
    lowerBezelMesh.castShadow = true;
    lowerBezelMesh.receiveShadow = true;
    topShellGroup.add(lowerBezelMesh);

    // 3) Three Sculpted Metallic Silver-White Armor Segments (120° hexagonal bevels!)
    const createArmorSegmentGeo = () => {
      const shape = new THREE.Shape();
      const innerR = 0.62;
      const outerR = 1.24;
      const halfSpan = Math.PI / 3 - 0.115; // crisp dark gap for Y-groove claws
      const pts = [
        [Math.cos(-halfSpan) * innerR, Math.sin(-halfSpan) * innerR],
        [Math.cos(-halfSpan) * outerR, Math.sin(-halfSpan) * outerR],
        [Math.cos(-halfSpan * 0.42) * (outerR + 0.085), Math.sin(-halfSpan * 0.42) * (outerR + 0.085)],
        [Math.cos(halfSpan * 0.42) * (outerR + 0.085), Math.sin(halfSpan * 0.42) * (outerR + 0.085)],
        [Math.cos(halfSpan) * outerR, Math.sin(halfSpan) * outerR],
        [Math.cos(halfSpan) * innerR, Math.sin(halfSpan) * innerR]
      ];
      shape.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.068,
        bevelSize: 0.052,
        bevelSegments: 5
      });
      geo.rotateX(-Math.PI / 2);
      return geo;
    };

    const armorSegGeo = createArmorSegmentGeo();
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Mesh(armorSegGeo, materials.armor);
      seg.rotation.y = (i * Math.PI * 2) / 3 + Math.PI / 3;
      seg.position.y = 0.12;
      seg.castShadow = true;
      seg.receiveShadow = true;
      topShellGroup.add(seg);
    }

    // 4) Three Matte-Black Radial Y-Groove Ribs & Outer Locking Claws (120° apart)
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const clawAssembly = new THREE.Group();
      clawAssembly.rotation.y = ang;

      // Radial dark Y-rib spanning from core to perimeter
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.18, 0.145),
        materials.claw
      );
      rib.position.set(0.95, 0.305, 0);
      rib.rotation.z = -0.14;
      rib.castShadow = true;
      clawAssembly.add(rib);

      // Outer vertical locking bracket gripping the rim
      const clamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.30, 0.24),
        materials.claw
      );
      clamp.position.set(1.29, 0.175, 0);
      clamp.rotation.z = 0.16;
      clamp.castShadow = true;
      clawAssembly.add(clamp);

      // Sleek recessed mechanical groove accent on top of each Y-rib
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.04, 0.055),
        materials.bezel
      );
      ridge.position.set(0.92, 0.40, 0);
      ridge.rotation.z = -0.14;
      clawAssembly.add(ridge);

      // Side dark rubberized bumper bar between claws (at ang + 60°)
      const bumperGroup = new THREE.Group();
      bumperGroup.rotation.y = Math.PI / 3;
      const bumper = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.21, 0.72),
        materials.claw
      );
      bumper.position.set(1.32, 0.17, 0);
      bumper.rotation.z = 0.2;
      bumper.castShadow = true;
      bumperGroup.add(bumper);
      clawAssembly.add(bumperGroup);

      topShellGroup.add(clawAssembly);
    }

    // 5) Central Recessed Rounded-Triangle Dark Core + Optical Glow Trim + "R" Badge
    const createRoundedTriangleShape = (radius, cornerR) => {
      const shape = new THREE.Shape();
      const verts = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + Math.PI / 3;
        verts.push(new THREE.Vector2(Math.cos(a) * radius, Math.sin(a) * radius));
      }
      for (let i = 0; i < 3; i++) {
        const prev = verts[(i + 2) % 3];
        const curr = verts[i];
        const next = verts[(i + 1) % 3];
        const v1 = new THREE.Vector2().subVectors(prev, curr).normalize().multiplyScalar(cornerR);
        const v2 = new THREE.Vector2().subVectors(next, curr).normalize().multiplyScalar(cornerR);
        const pStart = new THREE.Vector2().addVectors(curr, v1);
        const pEnd = new THREE.Vector2().addVectors(curr, v2);
        if (i === 0) shape.moveTo(pStart.x, pStart.y);
        else shape.lineTo(pStart.x, pStart.y);
        shape.quadraticCurveTo(curr.x, curr.y, pEnd.x, pEnd.y);
      }
      shape.closePath();
      return shape;
    };

    // Crystal-blue glowing inner optical channel framing the triangle core
    const glowTriGeo = new THREE.ExtrudeGeometry(createRoundedTriangleShape(0.76, 0.14), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3
    });
    glowTriGeo.rotateX(-Math.PI / 2);
    const glowTriMesh = new THREE.Mesh(glowTriGeo, materials.ledGlow);
    glowTriMesh.position.y = 0.345;
    topShellGroup.add(glowTriMesh);

    // Dark sculpted triangle core sitting inside the glowing perimeter
    const coreTriGeo = new THREE.ExtrudeGeometry(createRoundedTriangleShape(0.69, 0.12), {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 4
    });
    coreTriGeo.rotateX(-Math.PI / 2);
    const coreTriMesh = new THREE.Mesh(coreTriGeo, materials.claw);
    coreTriMesh.position.y = 0.35;
    coreTriMesh.castShadow = true;
    topShellGroup.add(coreTriMesh);

    // Flat top face with crisp Relink "R" emblem texture
    const coreFaceDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.022, 48),
      materials.coreFace
    );
    coreFaceDisc.position.y = 0.442;
    topShellGroup.add(coreFaceDisc);

    // Signature tiny glowing status dot near triangle apex (from official Relink 2.0!)
    const statusLedDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 16),
      materials.ledGlow
    );
    statusLedDot.position.set(Math.cos(Math.PI / 3) * 0.48, 0.446, -Math.sin(Math.PI / 3) * 0.48);
    topShellGroup.add(statusLedDot);

    /* ---- 6b. INTERNAL RETAINING RING GROUP (Anodized Black Machined Ring) ---- */
    const ringPts = [
      new THREE.Vector2(1.02, -0.14),
      new THREE.Vector2(1.16, -0.14),
      new THREE.Vector2(1.19, 0.0),
      new THREE.Vector2(1.16, 0.14),
      new THREE.Vector2(1.02, 0.14),
      new THREE.Vector2(0.99, 0.0),
      new THREE.Vector2(1.02, -0.14)
    ];
    const retainingRingMesh = new THREE.Mesh(
      new THREE.LatheGeometry(ringPts, 64),
      materials.anodizedBlack
    );
    retainingRingMesh.castShadow = true;
    retainingRingGroup.add(retainingRingMesh);

    // Side ventilation micro-slots / metallic contact pins around core wall
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pin = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.11, 0.07),
        materials.bezel
      );
      pin.position.set(Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18);
      pin.rotation.y = -a;
      retainingRingGroup.add(pin);
    }

    /* ---- 6c. INTERNAL H-CORE N2 NEURAL PCB GROUP ---- */
    const pcbDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.98, 0.98, 0.045, 64),
      materials.pcb
    );
    pcbDisc.castShadow = true;
    pcbGroup.add(pcbDisc);

    // Raised physical 3D silicon IC packages on top of the PCB for true depth when exploded!
    const icLayout = [
      [0, 0, 0.36, 0.06, 0.36, materials.anodizedBlack],
      [-0.44, 0.08, 0.22, 0.05, 0.28, materials.bezel],
      [0.44, 0.06, 0.22, 0.05, 0.28, materials.bezel],
      [-0.24, 0.44, 0.28, 0.045, 0.22, materials.bezel],
      [0.24, 0.44, 0.28, 0.045, 0.22, materials.bezel],
      [0, -0.46, 0.34, 0.05, 0.14, materials.anodizedBlack]
    ];
    icLayout.forEach(([x, z, w, h, dLen, mat]) => {
      const chip = new THREE.Mesh(new THREE.BoxGeometry(w, h, dLen), mat);
      chip.position.set(x, 0.04, z);
      pcbGroup.add(chip);
    });

    /* ---- 6d. BOTTOM MAGNETIC BIO-CERAMIC BASE CAP GROUP ---- */
    const basePts = [
      new THREE.Vector2(0.0, -0.18),
      new THREE.Vector2(0.92, -0.18),
      new THREE.Vector2(1.18, -0.12),
      new THREE.Vector2(1.24, -0.02),
      new THREE.Vector2(1.20, 0.06),
      new THREE.Vector2(0.0, 0.06)
    ];
    const bottomCapMesh = new THREE.Mesh(
      new THREE.LatheGeometry(basePts, 64),
      materials.anodizedBlack
    );
    bottomCapMesh.castShadow = true;
    bottomCapMesh.receiveShadow = true;
    bottomCapGroup.add(bottomCapMesh);

    // Underside neural sensor array face (visible when user flips the 3D BCI over!)
    const undersideDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 56),
      materials.underside
    );
    undersideDisc.rotation.x = Math.PI / 2;
    undersideDisc.position.y = -0.183;
    bottomCapGroup.add(undersideDisc);

    // Subtle inductive charging ring on underside
    const bottomLedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.012, 14, 64),
      materials.ledGlow
    );
    bottomLedRing.rotation.x = Math.PI / 2;
    bottomLedRing.position.y = -0.182;
    bottomCapGroup.add(bottomLedRing);

    // Assemble default compact resting Y positions
    const assembledY = { top: 0.0, ring: -0.05, pcb: -0.08, bottom: -0.11 };
    const explodedY = { top: 0.84, ring: 0.22, pcb: -0.34, bottom: -0.92 };

    topShellGroup.position.y = assembledY.top;
    retainingRingGroup.position.y = assembledY.ring;
    pcbGroup.position.y = assembledY.pcb;
    bottomCapGroup.position.y = assembledY.bottom;

    /* ----------------------------------------------------------------
       7. Silky Damped Mouse & Touch 360° Drag Rotation
    ---------------------------------------------------------------- */
    const DEFAULT_ROT_X = 0.62; // Classic Apple Keynote hero tilt showcasing top R core & 3D thickness
    const DEFAULT_ROT_Y = -0.48;

    let targetRotX = DEFAULT_ROT_X;
    let targetRotY = DEFAULT_ROT_Y;
    let currentRotX = DEFAULT_ROT_X;
    let currentRotY = DEFAULT_ROT_Y;

    let explodeTarget = 0; // 0 = assembled, 1 = exploded 3D stack
    let explodeProgress = 0;

    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let lastInteractTime = -10000;

    const canvas = renderer.domElement;

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      lastInteractTime = performance.now();
      canvas.classList.add("is-dragging");
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      lastInteractTime = performance.now();

      targetRotY += dx * 0.0088;
      // Allow full 360° flipping vertically too so user can inspect the underside bio-sensor array!
      targetRotX += dy * 0.008;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      lastInteractTime = performance.now();
      canvas.classList.remove("is-dragging");
      if (canvas.releasePointerCapture && e && e.pointerId !== undefined) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch (_) {}
      }
    };

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    /* ----------------------------------------------------------------
       8. Interactive Controls: 3D 整机 / 3D 拆解, Finishes & Reset
    ---------------------------------------------------------------- */
    const heroCaptionEl = document.getElementById("heroCaptionText");

    document.querySelectorAll("[data-hero-bci-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.dataset.heroBciView || "assembled";
        explodeTarget = view === "exploded" ? 1 : 0;
        lastInteractTime = performance.now();

        // Gently tilt to an ideal profile when exploding so all 4 internal 3D layers shine
        if (view === "exploded") {
          targetRotX = 0.34;
        } else {
          targetRotX = DEFAULT_ROT_X;
        }

        document.querySelectorAll("[data-hero-bci-view]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });

        if (heroCaptionEl) {
          heroCaptionEl.textContent =
            view === "exploded"
              ? "Relink 2.0 3D 实时拆解 · 可拖拽 360° 检视三瓣外甲、暗钛固定环、H-Core N2 主板与磁吸底座"
              : "Relink 2.0 3D 神经脑机 · Three.js 实时棚拍光影 · 鼠标可 360° 翻转检视正反细节";
        }
      });
    });

    const applyFinish = (key) => {
      const p = finishPresets[key];
      if (!p) return;
      materials.collar.color.setHex(p.collarColor);
      materials.armor.color.setHex(p.armorColor);
      materials.armor.metalness = p.armorMetalness;
      materials.armor.roughness = p.armorRoughness;
      materials.bezel.color.setHex(p.bezelColor);
      materials.claw.color.setHex(p.clawColor);
      materials.ledGlow.emissive.setHex(p.ledColor);
    };

    document.querySelectorAll("[data-hero3d-finish]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.hero3dFinish || "cerulean";
        document.querySelectorAll("[data-hero3d-finish]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        applyFinish(key);
      });
    });

    const resetBtn = document.getElementById("hero3dReset");
    resetBtn?.addEventListener("click", () => {
      targetRotX = explodeTarget > 0.5 ? 0.34 : DEFAULT_ROT_X;
      targetRotY = DEFAULT_ROT_Y;
      lastInteractTime = performance.now();
    });

    /* ----------------------------------------------------------------
       9. Responsive Resize & Render Loop
    ---------------------------------------------------------------- */
    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(260, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));
      camera.aspect = width / height;
      camera.position.z = width < 440 ? 7.4 : 6.1;
      camera.position.y = width < 440 ? 0.32 : 0.22;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    handleResize();
    if ("ResizeObserver" in window) {
      new ResizeObserver(handleResize).observe(container);
    } else {
      window.addEventListener("resize", handleResize);
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();

    const lerp = (a, b, t) => a + (b - a) * t;

    const animate = () => {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const now = performance.now();

      if (!isDragging && !prefersReducedMotion && now - lastInteractTime > 2600) {
        targetRotY += 0.0038;
      }

      currentRotY += (targetRotY - currentRotY) * 0.095;
      currentRotX += (targetRotX - currentRotX) * 0.095;

      // Smooth 3D layer explode / merge interpolation
      explodeProgress += (explodeTarget - explodeProgress) * 0.085;

      topShellGroup.position.y = lerp(assembledY.top, explodedY.top, explodeProgress);
      retainingRingGroup.position.y = lerp(assembledY.ring, explodedY.ring, explodeProgress);
      pcbGroup.position.y = lerp(assembledY.pcb, explodedY.pcb, explodeProgress);
      bottomCapGroup.position.y = lerp(assembledY.bottom, explodedY.bottom, explodeProgress);

      // Keep subtle micro-rotation on internal layers only during explode for extra keynote polish
      retainingRingGroup.rotation.y = explodeProgress * 0.25;
      pcbGroup.rotation.y = -explodeProgress * 0.35;

      // Pull camera subtly back when exploded so full 4-layer stack fits with generous whitespace
      const baseZ = container.clientWidth < 440 ? 7.4 : 6.1;
      camera.position.z += (baseZ + explodeProgress * 1.15 - camera.position.z) * 0.08;

      bciRoot.rotation.y = currentRotY;
      bciRoot.rotation.x = currentRotX;

      if (!prefersReducedMotion) {
        bciRoot.position.y = 0.02 + Math.sin(t * 1.55) * 0.055;
        materials.ledGlow.emissiveIntensity = 1.65 + Math.sin(t * 2.4) * 0.35;
      }

      renderer.render(scene, camera);
    };

    animate();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHeroBCI3D);
  } else {
    initHeroBCI3D();
  }
})();
