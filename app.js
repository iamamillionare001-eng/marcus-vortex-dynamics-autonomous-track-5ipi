// Complete browser JavaScript
(function () {
  'use strict';

  /* ---------- Utility Helpers ---------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  /* ---------- Three.js Scene Setup ---------- */
  const initThree = () => {
    if (typeof THREE === 'undefined') return null;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111114); // deep carbon
    scene.fog = new THREE.FogExp2(0x111114, 0.002);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('scene').appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 200, 600);

    /* Lights */
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(200, 400, 200);
    key.castShadow = true;
    key.shadow.mapSize.width = key.shadow.mapSize.height = 1024;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x00e5ff, 0.4);
    rim.position.set(-200, -400, -200);
    scene.add(rim);

    const hemi = new THREE.HemisphereLight(0x222222, 0x111114, 0.5);
    scene.add(hemi);

    const point = new THREE.PointLight(0xff2d55, 0.6, 500);
    point.position.set(0, 300, 0);
    scene.add(point);

    /* Ground Plane */
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 1, metalness: 0.1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    /* Placeholder Chassis */
    const chassisGeo = new THREE.BoxGeometry(200, 20, 400);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x111114,
      roughness: 0.8,
      metalness: 0.6,
      map: createProceduralTexture(0x111114, 0x00e5ff),
      bumpMap: createProceduralTexture(0x111114, 0x00e5ff, true),
      roughnessMap: createProceduralTexture(0x111114, 0x00e5ff, false, true)
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    scene.add(chassis);

    /* Turbine Wheels */
    const wheelGeo = new THREE.CylinderGeometry(30, 30, 10, 32);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111114, metalness: 0.9, roughness: 0.2 });
    const wheel1 = new THREE.Mesh(wheelGeo, wheelMat);
    wheel1.rotation.x = Math.PI / 2;
    wheel1.position.set(-80, 10, 0);
    wheel1.castShadow = true;
    scene.add(wheel1);

    const wheel2 = wheel1.clone();
    wheel2.position.set(80, 10, 0);
    scene.add(wheel2);

    /* Airflow Ribbons */
    const ribbonGeo = new THREE.CylinderGeometry(5, 5, 200, 12, 1, true);
    const ribbonMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.set(0, 50, -100);
    scene.add(ribbon);

    /* Animation Loop */
    const clock = new THREE.Clock();
    const animate = () => {
      const delta = clock.getDelta();
      wheel1.rotation.y += delta * 5;
      wheel2.rotation.y += delta * 5;
      ribbon.rotation.z += delta * 0.5;
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();

    /* Resize Handling */
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    /* Mouse Parallax */
    const parallax = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      camera.position.x = x * 5;
      camera.position.y = 200 + y * 5;
      camera.lookAt(scene.position);
    };
    window.addEventListener('mousemove', parallax);

    /* Scroll Reactive Pitch & Zoom */
    const onScroll = () => {
      const scroll = window.scrollY;
      camera.position.z = 600 - scroll * 0.5;
      chassis.rotation.x = scroll * 0.0005;
    };
    window.addEventListener('scroll', onScroll);

    return { scene, camera, renderer };
  };

  /* Procedural Texture Generator */
  function createProceduralTexture(base, overlay, bump, rough) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base color
    ctx.fillStyle = `#${base.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, size, size);

    // Overlay grain
    ctx.globalAlpha = 0.1;
    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillStyle = `#${overlay.toString(16).padStart(6, '0')}`;
      ctx.fillRect(x, y, 1, 1);
    }

    if (bump) {
      ctx.globalAlpha = 0.2;
      for (let i = 0; i < 2000; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, 2, 2);
      }
    }

    if (rough) {
      ctx.globalAlpha = 0.3;
      for (let i = 0; i < 3000; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y, 1, 1);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  }

  /* ---------- Mode Switcher ---------- */
  const initModeSwitcher = () => {
    const buttons = $$('.mode-btn');
    const setActive = (mode) => {
      buttons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
      // Simple lighting change placeholder
      const key = scene.children.find(c => c.type === 'DirectionalLight');
      if (key) {
        switch (mode) {
          case 'downforce':
            key.intensity = 1.2;
            key.color.set(0xffffff);
            break;
          case 'drag':
            key.intensity = 0.8;
            key.color.set(0x00e5ff);
            break;
          case 'thermal':
            key.intensity = 0.5;
            key.color.set(0xff2d55);
            break;
        }
      }
    };
    buttons.forEach(btn => btn.addEventListener('click', () => setActive(btn.dataset.mode)));
    setActive('downforce');
  };

  /* ---------- Specs Grid Interactions ---------- */
  const initSpecsGrid = () => {
    const cards = $$('.spec-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const spec = card.dataset.spec;
        openTelemetryModal(spec);
      });
    });
  };

  const openTelemetryModal = (spec) => {
    const modal = $('#telemetry-modal');
    const title = $('#modal-title');
    const body = $('#modal-body');
    title.textContent = spec.charAt(0).toUpperCase() + spec.slice(1);
    body.innerHTML = `<p>Detailed telemetry data for ${spec} will appear here.</p>`;
    modal.classList.remove('hidden');
  };

  const closeTelemetryModal = () => {
    $('#telemetry-modal').classList.add('hidden');
  };

  /* ---------- Calculator ---------- */
  const initCalculator = () => {
    const speedInput = $('#calc-speed');
    const wingInput = $('#calc-wing');
    const altInput = $('#calc-alt');

    const speedVal = $('#speed-val');
    const wingVal = $('#wing-val');
    const altVal = $('#alt-val');

    const downforce = $('#res-downforce');
    const drag = $('#res-drag');
    const vmax = $('#res-vmax');

    const update = () => {
      const speed = parseFloat(speedInput.value);
      const wing = parseFloat(wingInput.value);
      const alt = parseFloat(altInput.value);

      speedVal.textContent = speed;
      wingVal.textContent = wing;
      altVal.textContent = alt;

      // Simplified formulas
      const df = Math.round(1840 * (1 - alt / 3000) * (1 + wing / 30));
      const dr = Math.round(412 * (1 + wing / 30));
      const vm = Math.round(487 * (1 - alt / 3000));

      downforce.textContent = df;
      drag.textContent = dr;
      vmax.textContent = vm;
    };

    [speedInput, wingInput, altInput].forEach(el => el.addEventListener('input', update));
    update();
  };

  /* ---------- Booking Form ---------- */
  const initBookingForm = () => {
    const form = $('#booking-form');
    const successMsg = $('#form-success');

    const validate = () => {
      let valid = true;
      ['f-name', 'f-email', 'f-track'].forEach(id => {
        const el = $(`#${id}`);
        const err = $(`#err-${id.split('-')[1]}`);
        if (!el.value.trim()) {
          err.textContent = 'Required';
          valid = false;
        } else {
          err.textContent = '';
        }
      });
      return valid;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate()) return;
      // Simulate async submission
      setTimeout(() => {
        form.reset();
        successMsg.classList.remove('hidden');
        setTimeout(() => successMsg.classList.add('hidden'), 4000);
      }, 500);
    });
  };

  /* ---------- Audio Feedback ---------- */
  const initAudio = () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playTone = (freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      osc.connect(gain).connect(ctx.destination);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    };

    const hoverEls = $$('.spec-card, .mode-btn, .btn-submit');
    hoverEls.forEach(el => el.addEventListener('mouseenter', () => playTone(220)));
    hoverEls.forEach(el => el.addEventListener('click', () => playTone(440)));
  };

  /* ---------- Modal Close ---------- */
  const initModalClose = () => {
    $('#modal-close').addEventListener('click', closeTelemetryModal);
    $('#telemetry-modal').addEventListener('click', (e) => {
      if (e.target.id === 'telemetry-modal') closeTelemetryModal();
    });
  };

  /* ---------- Main Init ---------- */
  const init = () => {
    const { scene } = initThree() || {};
    initModeSwitcher();
    initSpecsGrid();
    initCalculator();
    initBookingForm();
    initAudio();
    initModalClose();
  };

  window.addEventListener('DOMContentLoaded', init);
})();