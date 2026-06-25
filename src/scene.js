/* global THREE — loaded from CDN in OPEN-ME.html */
(function () {
  clearTimeout(window.__cosmicBootTimer);
  var bootError = document.getElementById('boot-error');
  if (bootError) bootError.hidden = true;

  if (typeof THREE === 'undefined') {
    if (bootError) {
      bootError.hidden = false;
      bootError.querySelector('h2').textContent = 'Three.js failed to load';
      bootError.querySelector('p').textContent = 'Check your internet connection and reload.';
    }
    return;
  }

  var JOURNEY_LENGTH = 420;
  var PLANET_DATA = [
    { name: 'projects', z: -90, color: 0x4a90d9, emissive: 0x1a4a8a, size: 9, ring: true },
    { name: 'blogs', z: -195, color: 0xe85d75, emissive: 0x8a2030, size: 7.5, ring: false },
    { name: 'achievements', z: -300, color: 0xf0b429, emissive: 0x8a6010, size: 8.5, ring: true },
  ];
  var BLACK_HOLE_Z = -390;

  var canvas = document.getElementById('space-canvas');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setClearColor(0x030014, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030014, 0.0022);

  var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 800);
  camera.position.set(0, 2, 8);

  scene.add(new THREE.AmbientLight(0x404080, 0.6));
  var sunLight = new THREE.DirectionalLight(0xffffff, 1.4);
  sunLight.position.set(30, 20, 50);
  scene.add(sunLight);
  var rimLight = new THREE.DirectionalLight(0x8866ff, 0.5);
  rimLight.position.set(-20, -10, -30);
  scene.add(rimLight);

  function createStarfield(count, spread, size) {
    var geo = new THREE.BufferGeometry();
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.6;
      positions[i * 3 + 2] = -Math.random() * spread - 20;
      var tint = 0.6 + Math.random() * 0.4;
      colors[i * 3] = tint;
      colors[i * 3 + 1] = tint;
      colors[i * 3 + 2] = tint + Math.random() * 0.2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: size,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
  }

  var starsNear = createStarfield(1200, 400, 0.35);
  var starsFar = createStarfield(800, 600, 0.2);
  scene.add(starsNear, starsFar);

  function buildSpaceship() {
    var ship = new THREE.Group();
    var body = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 2.2, 6),
      new THREE.MeshStandardMaterial({
        color: 0xc8d0e8,
        metalness: 0.85,
        roughness: 0.25,
        emissive: 0x1a2040,
        emissiveIntensity: 0.3,
      })
    );
    body.rotation.x = Math.PI / 2;
    ship.add(body);

    var wings = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.06, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x8899cc, metalness: 0.7, roughness: 0.35 })
    );
    wings.position.set(0, 0, 0.3);
    ship.add(wings);

    var cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x66ccff,
        metalness: 0.2,
        roughness: 0.1,
        emissive: 0x224466,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.85,
      })
    );
    cockpit.position.set(0, 0.15, -0.55);
    ship.add(cockpit);

    var engineL = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x7c5cff })
    );
    engineL.position.set(-0.35, 0, 1.1);
    var engineR = engineL.clone();
    engineR.position.x = 0.35;
    ship.add(engineL, engineR);
    ship.userData.engines = [engineL, engineR];
    return ship;
  }

  var spaceship = buildSpaceship();
  scene.add(spaceship);

  var trailCount = 80;
  var trailGeo = new THREE.BufferGeometry();
  var trailPositions = new Float32Array(trailCount * 3);
  for (var t = 0; t < trailCount; t++) {
    trailPositions[t * 3] = 0;
    trailPositions[t * 3 + 1] = 0;
    trailPositions[t * 3 + 2] = 0;
  }
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  scene.add(
    new THREE.Points(
      trailGeo,
      new THREE.PointsMaterial({
        color: 0x9966ff,
        size: 0.25,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );

  var trailIndex = 0;
  function emitTrail(x, y, z) {
    trailPositions[trailIndex * 3] = x + (Math.random() - 0.5) * 0.3;
    trailPositions[trailIndex * 3 + 1] = y + (Math.random() - 0.5) * 0.15;
    trailPositions[trailIndex * 3 + 2] = z + Math.random() * 0.4;
    trailGeo.attributes.position.needsUpdate = true;
    trailIndex = (trailIndex + 1) % trailCount;
  }

  function createPlanet(cfg) {
    var group = new THREE.Group();
    var mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(cfg.size, 2),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.emissive,
        emissiveIntensity: 0.35,
        metalness: 0.15,
        roughness: 0.75,
      })
    );
    group.add(mesh);
    group.add(
      new THREE.Mesh(
        new THREE.IcosahedronGeometry(cfg.size * 1.08, 2),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.12,
          side: THREE.BackSide,
        })
      )
    );
    if (cfg.ring) {
      var ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(cfg.size * 1.4, cfg.size * 2.0, 64),
        new THREE.MeshBasicMaterial({
          color: 0xccbbaa,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        })
      );
      ringMesh.rotation.x = Math.PI / 2.3;
      group.add(ringMesh);
    }
    var beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
    );
    beacon.position.y = cfg.size + 2;
    group.add(beacon);
    group.userData.mesh = mesh;
    group.userData.beacon = beacon;
    return group;
  }

  var planets = PLANET_DATA.map(function (data) {
    var planet = createPlanet(data);
    planet.position.set(
      data.name === 'projects' ? -14 : data.name === 'blogs' ? 16 : -10,
      data.name === 'achievements' ? -4 : 2,
      data.z
    );
    scene.add(planet);
    return { z: data.z, mesh: planet };
  });

  function createBlackHole() {
    var group = new THREE.Group();
    group.position.set(0, 0, BLACK_HOLE_Z);
    group.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(6, 32, 32),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      )
    );
    var disk = new THREE.Mesh(
      new THREE.RingGeometry(7, 18, 64),
      new THREE.MeshBasicMaterial({
        color: 0xff44aa,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    disk.rotation.x = Math.PI / 2.2;
    group.add(disk);
    var disk2 = new THREE.Mesh(
      new THREE.RingGeometry(8, 14, 64),
      new THREE.MeshBasicMaterial({
        color: 0x7744ff,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    disk2.rotation.x = Math.PI / 2.5;
    disk2.rotation.z = 0.4;
    group.add(disk2);
    var lens = new THREE.Mesh(
      new THREE.TorusGeometry(10, 0.15, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xaa88ff, transparent: true, opacity: 0.4 })
    );
    lens.rotation.x = Math.PI / 2;
    group.add(lens);
    group.userData.disk = disk;
    group.userData.disk2 = disk2;
    group.userData.lens = lens;
    return group;
  }

  var blackHole = createBlackHole();
  scene.add(blackHole);

  var panels = document.querySelectorAll('.panel');
  var hudDistance = document.querySelector('.hud-distance');
  var hudBarFill = document.querySelector('.hud-bar-fill');

  function getScrollProgress() {
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    return maxScroll > 0 ? window.scrollY / maxScroll : 0;
  }

  function getCameraZ(progress) {
    return 8 - progress * (8 + JOURNEY_LENGTH);
  }

  function updatePanels(progress) {
    panels.forEach(function (panel, i) {
      var sectionProgress = i / (panels.length - 1);
      var dist = Math.abs(progress - sectionProgress);
      panel.classList.toggle('visible', dist < 0.14 || (i === 0 && progress < 0.08));
    });
  }

  function updatePlanetHighlights(camZ) {
    planets.forEach(function (p) {
      var intensity = Math.max(0, 1 - Math.abs(camZ - p.z) / 40);
      p.mesh.userData.mesh.material.emissiveIntensity = 0.35 + intensity * 0.8;
      p.mesh.userData.beacon.material.opacity = 0.3 + intensity * 0.7;
      p.mesh.userData.beacon.scale.setScalar(1 + intensity * 0.5);
      p.mesh.scale.setScalar(1 + intensity * 0.06);
    });
  }

  var clock = new THREE.Clock();
  var currentCamZ = 8;

  function animate() {
    requestAnimationFrame(animate);
    var time = clock.getElapsedTime();
    var scrollProgress = getScrollProgress();
    var targetCamZ = getCameraZ(scrollProgress);

    currentCamZ += (targetCamZ - currentCamZ) * 0.08;
    camera.position.z = currentCamZ;

    var sway = Math.sin(time * 0.5) * 0.15;
    camera.position.x = sway;
    camera.position.y = 2 + Math.sin(time * 0.7) * 0.2;

    spaceship.position.copy(camera.position);
    spaceship.position.z += 1.8;
    spaceship.rotation.z = sway * 0.3;
    spaceship.rotation.x = Math.sin(time * 1.2) * 0.04 - 0.05;

    spaceship.userData.engines.forEach(function (eng, i) {
      var pulse = 0.8 + Math.sin(time * 8 + i) * 0.2;
      eng.scale.setScalar(pulse);
      eng.material.color.setHSL(0.72 + Math.sin(time * 3) * 0.05, 0.8, 0.5 + scrollProgress * 0.2);
    });

    if (scrollProgress > 0.02) {
      emitTrail(spaceship.position.x, spaceship.position.y - 0.1, spaceship.position.z + 1.2);
    }

    planets.forEach(function (p) {
      p.mesh.rotation.y += 0.003;
      p.mesh.rotation.x = Math.sin(time * 0.3) * 0.05;
    });

    blackHole.userData.disk.rotation.z += 0.006;
    blackHole.userData.disk2.rotation.z -= 0.009;
    blackHole.userData.lens.rotation.z += 0.003;
    blackHole.scale.setScalar(1 + Math.sin(time * 0.8) * 0.03);

    starsNear.rotation.z = time * 0.008;
    starsFar.rotation.z = -time * 0.004;

    updatePanels(scrollProgress);
    updatePlanetHighlights(currentCamZ);

    hudDistance.textContent = (scrollProgress * JOURNEY_LENGTH * 0.1).toFixed(1) + ' ly traveled';
    hudBarFill.style.width = scrollProgress * 100 + '%';

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  try {
    animate();
  } catch (err) {
    console.error(err);
    if (bootError) {
      bootError.hidden = false;
      bootError.querySelector('h2').textContent = '3D engine crashed';
      bootError.querySelector('p').textContent = String(err.message || err);
    }
  }
})();
