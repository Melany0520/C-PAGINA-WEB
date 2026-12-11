const canvas = document.getElementById("mascot3d");
const status = document.getElementById("mascotStatus");
const hero = document.querySelector(".home-hero");

function showMascotError(message, error) {
  console.error("No se pudo iniciar el personaje 3D de SEÑAS CONECTA.", error);
  if (!status) return;
  status.textContent = message;
  status.classList.remove("sr-only");
  status.classList.add("mascot-status-error");
}

if (!canvas || !status || !hero) {
  showMascotError("No se encontró el espacio del personaje 3D en la portada.", new Error("Falta el contenedor #mascot3d."));
} else {
  import("./assets/vendor/three.module.js")
    .then(({ AmbientLight, ACESFilmicToneMapping, CapsuleGeometry, CanvasTexture, CircleGeometry,
      CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight,
      Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, OrthographicCamera,
      PCFSoftShadowMap, PlaneGeometry, QuadraticBezierCurve3, Scene, Shape, SphereGeometry, SRGBColorSpace,
      ShadowMaterial, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer }) => {
      startMascotScene({
        AmbientLight, ACESFilmicToneMapping, CapsuleGeometry, CanvasTexture, CircleGeometry,
        CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight,
        Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, OrthographicCamera,
        PCFSoftShadowMap, PlaneGeometry, QuadraticBezierCurve3, Scene, Shape, SphereGeometry, SRGBColorSpace,
        ShadowMaterial, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer
      });
    })
    .catch((error) => {
      showMascotError("No se pudo cargar Three.js. Comprueba assets/vendor/three.module.js y abre el sitio con un servidor local.", error);
    });
}

function startMascotScene(THREE) {
  const {
    AmbientLight, ACESFilmicToneMapping, CapsuleGeometry, CanvasTexture, CircleGeometry,
    CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight,
    Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, OrthographicCamera,
    PCFSoftShadowMap, PlaneGeometry, QuadraticBezierCurve3, Scene, Shape, SphereGeometry, SRGBColorSpace,
    ShadowMaterial, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer
  } = THREE;
  let renderer;

  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch (error) {
    showMascotError("Este navegador no pudo iniciar WebGL para mostrar al personaje 3D.", error);
    return;
  }

  const scene = new Scene();
  scene.fog = new Fog(0xb9c9f4, 11, 22);
  const camera = new OrthographicCamera(-1.9, 1.9, 2.2, -2.2, 0.1, 40);
  camera.position.set(0, 1.8, 8);
  camera.lookAt(0, 1.8, 0);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  scene.add(new HemisphereLight(0xfff8ff, 0xb9c8ef, 2.15));
  scene.add(new AmbientLight(0xffffff, 0.48));

  const keyLight = new DirectionalLight(0xffefdf, 3.2);
  keyLight.position.set(-3.5, 6, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -3.4;
  keyLight.shadow.camera.right = 3.4;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -0.5;
  keyLight.shadow.camera.near = 0.1;
  keyLight.shadow.camera.far = 15;
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.bias = -0.00025;
  keyLight.shadow.radius = 5;
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xc9dcff, 1.65);
  fillLight.position.set(4, 2.5, 4);
  scene.add(fillLight);

  const ground = new Mesh(
    new PlaneGeometry(14, 14),
    new MeshStandardMaterial({ color: 0xe9e3ff, roughness: 0.82, metalness: 0, side: DoubleSide })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.025;
  ground.receiveShadow = true;
  scene.add(ground);

  const shadowFloor = new Mesh(
    new PlaneGeometry(14, 14),
    new ShadowMaterial({ opacity: 0.18, side: DoubleSide })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -0.02;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  const sphereGeometry = new SphereGeometry(1, 32, 24);
  const colors = {
    skin: new MeshPhysicalMaterial({ color: 0xffd5bd, roughness: 0.34, metalness: 0, clearcoat: 0.28 }),
    skinLight: new MeshPhysicalMaterial({ color: 0xffe6d2, roughness: 0.38, clearcoat: 0.2 }),
    hair: new MeshPhysicalMaterial({ color: 0x8065d6, roughness: 0.28, metalness: 0.04, clearcoat: 0.5 }),
    hairLight: new MeshPhysicalMaterial({ color: 0xb7a2ff, roughness: 0.34, clearcoat: 0.38 }),
    dress: new MeshPhysicalMaterial({ color: 0x79d5bd, roughness: 0.4, clearcoat: 0.28 }),
    dressLight: new MeshPhysicalMaterial({ color: 0xb7f0dc, roughness: 0.4, clearcoat: 0.32 }),
    sleeve: new MeshPhysicalMaterial({ color: 0xbba7f4, roughness: 0.37, clearcoat: 0.35 }),
    eyeWhite: new MeshPhysicalMaterial({ color: 0xfffbff, roughness: 0.22, clearcoat: 0.5 }),
    iris: new MeshPhysicalMaterial({ color: 0x5471bf, roughness: 0.24, clearcoat: 0.5 }),
    pupil: new MeshPhysicalMaterial({ color: 0x302a55, roughness: 0.2, clearcoat: 0.4 }),
    blush: new MeshStandardMaterial({ color: 0xf39cae, roughness: 0.55, transparent: true, opacity: 0.48 }),
    gold: new MeshPhysicalMaterial({ color: 0xffdf8d, roughness: 0.25, metalness: 0.25, clearcoat: 0.65 }),
    cloud: new MeshPhysicalMaterial({ color: 0xf8f8ff, roughness: 0.62, clearcoat: 0.25 }),
    cloudBlue: new MeshPhysicalMaterial({ color: 0xd9efff, roughness: 0.58, clearcoat: 0.32 }),
    star: new MeshPhysicalMaterial({ color: 0xffdd85, roughness: 0.3, metalness: 0.12, clearcoat: 0.6 }),
    starPink: new MeshPhysicalMaterial({ color: 0xf6b9d5, roughness: 0.32, metalness: 0.08, clearcoat: 0.55 }),
    bubble: new MeshPhysicalMaterial({ color: 0xcdf2ff, roughness: 0.12, metalness: 0.04, transparent: true, opacity: 0.62, clearcoat: 1 }),
    bubbleHighlight: new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
  };

  const character = new Group();
  scene.add(character);

  function ellipsoid(parent, material, position, scale, geometry = sphereGeometry) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const skirt = new Mesh(new CylinderGeometry(0.42, 0.72, 0.88, 36, 1), colors.dress);
  skirt.position.y = 0.74;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  character.add(skirt);
  ellipsoid(character, colors.dress, [0, 1.25, 0], [0.55, 0.43, 0.43]);

  const hem = new Mesh(new TorusGeometry(0.69, 0.035, 10, 48), colors.dressLight);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.31;
  hem.castShadow = true;
  character.add(hem);

  ellipsoid(character, colors.skin, [0, 1.7, 0.02], [0.24, 0.3, 0.24]);
  ellipsoid(character, colors.skinLight, [-0.26, 0.13, 0.14], [0.24, 0.14, 0.28]);
  ellipsoid(character, colors.skinLight, [0.26, 0.13, 0.14], [0.24, 0.14, 0.28]);

  const head = new Group();
  head.position.set(0, 2.55, 0.03);
  character.add(head);
  ellipsoid(head, colors.hair, [0, 0.05, -0.12], [0.72, 0.79, 0.56]);
  ellipsoid(head, colors.hair, [-0.57, -0.12, 0], [0.2, 0.46, 0.32]);
  ellipsoid(head, colors.hair, [0.57, -0.12, 0], [0.2, 0.46, 0.32]);
  ellipsoid(head, colors.skin, [-0.59, -0.06, 0.17], [0.14, 0.19, 0.16]);
  ellipsoid(head, colors.skin, [0.59, -0.06, 0.17], [0.14, 0.19, 0.16]);
  ellipsoid(head, colors.skin, [0, 0, 0.1], [0.62, 0.71, 0.49]);
  ellipsoid(head, colors.hair, [0, 0.47, 0.02], [0.68, 0.38, 0.53]);
  ellipsoid(head, colors.hairLight, [-0.24, 0.42, 0.43], [0.24, 0.12, 0.09]);

  const eyes = [];
  for (const x of [-0.23, 0.23]) {
    const eye = new Group();
    eye.position.set(x, 0.08, 0.53);
    head.add(eye);
    ellipsoid(eye, colors.eyeWhite, [0, 0, 0], [0.105, 0.145, 0.055]);
    ellipsoid(eye, colors.iris, [0.015, -0.005, 0.046], [0.064, 0.089, 0.036]);
    ellipsoid(eye, colors.pupil, [0.017, -0.005, 0.073], [0.036, 0.058, 0.022]);
    ellipsoid(eye, colors.eyeWhite, [-0.012, 0.029, 0.094], [0.019, 0.022, 0.012]);
    eyes.push(eye);
  }

  ellipsoid(head, colors.skinLight, [0, -0.12, 0.58], [0.075, 0.095, 0.075]);
  ellipsoid(head, colors.blush, [-0.4, -0.19, 0.43], [0.115, 0.06, 0.035]);
  ellipsoid(head, colors.blush, [0.4, -0.19, 0.43], [0.115, 0.06, 0.035]);
  const smileCurve = new QuadraticBezierCurve3(
    new Vector3(-0.15, -0.28, 0.535),
    new Vector3(0, -0.41, 0.59),
    new Vector3(0.15, -0.28, 0.535)
  );
  const smile = new Mesh(new TubeGeometry(smileCurve, 20, 0.022, 8, false),
    new MeshStandardMaterial({ color: 0xb65f78, roughness: 0.5 }));
  head.add(smile);

  const hairClipShape = new Shape();
  const starPoints = 5;
  for (let point = 0; point < starPoints * 2; point++) {
    const radius = point % 2 === 0 ? 0.13 : 0.06;
    const angle = point * Math.PI / starPoints - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) hairClipShape.moveTo(x, y);
    else hairClipShape.lineTo(x, y);
  }
  hairClipShape.closePath();
  const hairClip = new Mesh(new ExtrudeGeometry(hairClipShape, {
    depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 2
  }), colors.gold);
  hairClip.position.set(-0.47, 0.42, 0.48);
  hairClip.rotation.z = -0.2;
  head.add(hairClip);

  function createArm(side, waving) {
    const arm = new Group();
    arm.position.set(side * 0.48, 1.48, 0.06);
    character.add(arm);

    ellipsoid(arm, colors.sleeve, [0, -0.18, 0], [0.22, 0.25, 0.2]);
    const upperArm = new Mesh(new CapsuleGeometry(0.15, 0.34, 5, 10), colors.sleeve);
    upperArm.position.y = -0.35;
    upperArm.castShadow = true;
    arm.add(upperArm);
    const forearm = new Mesh(new CapsuleGeometry(0.12, 0.31, 5, 10), colors.skin);
    forearm.position.set(0, -0.69, 0.02);
    forearm.castShadow = true;
    arm.add(forearm);
    ellipsoid(arm, colors.skin, [0, -0.9, 0.05], [0.15, 0.18, 0.11]);

    for (let finger = 0; finger < 4; finger++) {
      const offset = (finger - 1.5) * 0.075;
      const digit = new Mesh(new CapsuleGeometry(0.038, 0.13, 4, 8), colors.skinLight);
      digit.position.set(offset, -1.1 + Math.abs(finger - 1.5) * 0.025, 0.055);
      digit.rotation.z = -offset * 1.5;
      digit.castShadow = true;
      arm.add(digit);
    }

    const thumb = new Mesh(new CapsuleGeometry(0.04, 0.1, 4, 8), colors.skinLight);
    thumb.position.set(side * 0.18, -0.92, 0.05);
    thumb.rotation.z = side * 0.85;
    arm.add(thumb);

    if (!waving) arm.rotation.z = -0.46;
    return arm;
  }

  createArm(-1, false);
  const wavingArm = createArm(1, true);

  for (let index = 0; index < 3; index++) {
    ellipsoid(character, colors.gold, [0, 1.31 - index * 0.18, 0.446], [0.045, 0.045, 0.035]);
  }

  function createCloud(position, scale = 1, blue = false) {
    const cloud = new Group();
    cloud.position.set(...position);
    cloud.userData.baseX = position[0];
    cloud.scale.setScalar(scale);
    const material = blue ? colors.cloudBlue : colors.cloud;
    for (const [x, y, z, size] of [
      [-0.28, 0, 0, 0.29], [0, 0.1, 0, 0.38], [0.31, 0, 0, 0.27], [0.02, -0.12, 0.02, 0.31]
    ]) {
      ellipsoid(cloud, material, [x, y, z], [size, size * 0.78, size * 0.72]);
    }
    scene.add(cloud);
    return cloud;
  }

  const clouds = [
    createCloud([-1.45, 3.2, -1.35], 0.78),
    createCloud([1.45, 3.56, -1.7], 0.68, true),
    createCloud([-1.57, 0.82, -1.5], 0.56, true)
  ];

  function makeStarGeometry(outerRadius, innerRadius, depth) {
    const shape = new Shape();
    for (let point = 0; point < 10; point++) {
      const radius = point % 2 === 0 ? outerRadius : innerRadius;
      const angle = point * Math.PI / 5 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (point === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geometry = new ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 2
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
  }

  const floaters = [];
  const starGeometry = makeStarGeometry(0.2, 0.09, 0.1);
  for (const [index, position] of [
    [-1.22, 2.52, 0.2], [1.32, 2.72, -0.35], [1.2, 1.05, 0.1], [-1.17, 1.58, -0.3]
  ].entries()) {
    const star = new Mesh(starGeometry, index % 2 ? colors.starPink : colors.star);
    star.position.set(...position);
    star.scale.setScalar(index === 2 ? 0.7 : 0.85);
    star.castShadow = true;
    scene.add(star);
    floaters.push({ object: star, baseY: position[1], speed: 0.8 + index * 0.12, amplitude: 0.12, phase: index });
  }

  function createTextSprite(label, hue) {
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 192;
    textureCanvas.height = 192;
    const context = textureCanvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura de las letras 3D.");
    context.clearRect(0, 0, 192, 192);
    context.font = "900 132px 'Trebuchet MS', 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = 12;
    context.strokeStyle = "rgba(255,255,255,.92)";
    context.strokeText(label, 96, 101);
    const gradient = context.createLinearGradient(42, 34, 150, 152);
    gradient.addColorStop(0, hue);
    gradient.addColorStop(1, "#ffffff");
    context.fillStyle = gradient;
    context.fillText(label, 96, 101);
    const texture = new CanvasTexture(textureCanvas);
    texture.colorSpace = SRGBColorSpace;
    const sprite = new Sprite(new SpriteMaterial({
      map: texture, transparent: true, depthWrite: false, sizeAttenuation: true
    }));
    sprite.scale.set(0.46, 0.46, 1);
    return sprite;
  }

  for (const [index, [label, position, hue]] of [
    ["A", [-1.42, 2.08, 0.25], "#a991f5"],
    ["3", [1.42, 2.12, 0.05], "#79d7c2"],
    ["7", [-1.08, 3.44, -0.7], "#f4c86c"],
    ["Ñ", [1.03, 1.42, -0.6], "#f3a9c7"]
  ].entries()) {
    const sprite = createTextSprite(label, hue);
    sprite.position.set(...position);
    scene.add(sprite);
    floaters.push({ object: sprite, baseY: position[1], speed: 0.9 + index * 0.1, amplitude: 0.16, phase: index * 0.8 });
  }

  const bubbleGeometry = new SphereGeometry(0.12, 20, 16);
  const bubbles = [];
  for (const [index, [x, y, z, size]] of [
    [-1.48, 1.06, 0.05, 0.72], [1.55, 1.75, -0.4, 0.88], [-0.95, 3.68, -0.3, 0.6]
  ].entries()) {
    const bubble = new Group();
    bubble.position.set(x, y, z);
    bubble.scale.setScalar(size);
    const sphere = new Mesh(bubbleGeometry, colors.bubble);
    sphere.castShadow = true;
    bubble.add(sphere);
    const glint = new Mesh(new CircleGeometry(0.035, 12), colors.bubbleHighlight);
    glint.position.set(-0.035, 0.04, 0.105);
    bubble.add(glint);
    scene.add(bubble);
    bubbles.push({ object: bubble, baseY: y, speed: 0.7 + index * 0.2, amplitude: 0.18, phase: index * 1.4 });
  }

  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const bounds = hero.getBoundingClientRect();
    pointer.targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    pointer.targetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
  });
  hero.addEventListener("pointerleave", () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });

  function resizeScene() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    renderer.setSize(bounds.width, bounds.height, false);
    const aspect = bounds.width / bounds.height;
    camera.left = -2.2 * aspect;
    camera.right = 2.2 * aspect;
    camera.top = 2.2;
    camera.bottom = -2.2;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  let previousTime = 0;
  let animationId = 0;
  let isVisible = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  reducedMotion.addEventListener("change", () => {
    if (!isVisible) return;
    if (reducedMotion.matches && animationId) {
      window.cancelAnimationFrame(animationId);
      animationId = 0;
      renderer.render(scene, camera);
    } else if (!reducedMotion.matches && !animationId) {
      previousTime = 0;
      animationId = window.requestAnimationFrame(animate);
    }
  });

  function animate(time) {
    if (!isVisible || reducedMotion.matches) {
      animationId = 0;
      if (isVisible) renderer.render(scene, camera);
      return;
    }
    animationId = window.requestAnimationFrame(animate);
    if (!previousTime) previousTime = time;
    const delta = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    const elapsed = time / 1000;
    const follow = 1 - Math.exp(-delta * 5);
    pointer.x += (pointer.targetX - pointer.x) * follow;
    pointer.y += (pointer.targetY - pointer.y) * follow;
    canvas.dataset.cursorX = pointer.x.toFixed(2);

    if (!reducedMotion.matches) {
      character.position.y = 0.04 + Math.sin(elapsed * 1.7) * 0.055;
      character.rotation.y += (pointer.x * 0.17 - character.rotation.y) * follow;
      character.rotation.x += (-pointer.y * 0.055 - character.rotation.x) * follow;
      head.rotation.y += (pointer.x * 0.1 - head.rotation.y) * follow;
      head.rotation.x += (-pointer.y * 0.07 - head.rotation.x) * follow;
      wavingArm.rotation.z = 2.18 + Math.sin(elapsed * 5.2) * 0.24;

      const blinkPhase = elapsed % 5.2;
      const blinkStart = 4.35;
      const blinkEnd = 4.52;
      let eyeScale = 1;
      if (blinkPhase > blinkStart && blinkPhase < blinkEnd) {
        eyeScale = Math.max(0.08, Math.abs((blinkPhase - (blinkStart + blinkEnd) / 2) / ((blinkEnd - blinkStart) / 2)));
      }
      eyes.forEach((eye) => { eye.scale.y = eyeScale; });

      for (const floater of floaters) {
        floater.object.position.y = floater.baseY + Math.sin(elapsed * floater.speed + floater.phase) * floater.amplitude;
        floater.object.rotation.z += delta * 0.24;
        floater.object.rotation.y += delta * 0.18;
      }
      bubbles.forEach((bubble) => {
        bubble.object.position.y = bubble.baseY + Math.sin(elapsed * bubble.speed + bubble.phase) * bubble.amplitude;
      });
      clouds.forEach((cloud, index) => {
        cloud.position.x = cloud.userData.baseX + Math.sin(elapsed * 0.32 + index) * 0.045;
      });
    }

    renderer.render(scene, camera);
  }

  function setVisible(visible) {
    isVisible = visible;
    previousTime = 0;
    if (!visible) {
      if (!animationId) return;
      window.cancelAnimationFrame(animationId);
      animationId = 0;
      return;
    }
    resizeScene();
    if (reducedMotion.matches) {
      renderer.render(scene, camera);
    } else if (!animationId) animationId = window.requestAnimationFrame(animate);
  }

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(resizeScene);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", resizeScene);
  }

  if ("IntersectionObserver" in window) {
    const visibilityObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    visibilityObserver.observe(canvas);
  } else {
    setVisible(true);
  }

  canvas.dataset.threeReady = "true";
  canvas.dataset.objectCount = String(scene.children.length);
  let meshCount = 0;
  scene.traverse((object) => {
    if (object.isMesh || object.isSprite) meshCount++;
  });
  canvas.dataset.meshCount = String(meshCount);
  canvas.dataset.shadowMapping = String(renderer.shadowMap.enabled);
  resizeScene();
}
