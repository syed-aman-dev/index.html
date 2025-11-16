// Simple Three.js keyboard visualizer (lightweight)
window.KeyZen = window.KeyZen || {};
KeyZen.Three = (function(){
  const canvas = document.getElementById('threecanvas');
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45,1,0.1,2000);
  camera.position.set(0, 80, 220);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const dir = new THREE.DirectionalLight(0xffffff, 0.2); dir.position.set(50,100,50); scene.add(dir);

  // group of keys
  const keyGroup = new THREE.Group(); scene.add(keyGroup);
  const matBase = new THREE.MeshStandardMaterial({color:0x0b1220, metalness:0.3, roughness:0.6});
  function neonMat(hex){ return new THREE.MeshStandardMaterial({color:0x0b1220, emissive: hex, emissiveIntensity: 0.0, metalness:0.6, roughness:0.35}); }

  const rows = ["1234567890-=","qwertyuiop[]\\","asdfghjkl;'", "zxcvbnm,./", " "];
  const keyMeshes = {};
  const keySize = { w:14, h:8, d:8 };
  const spacing = 2;

  function makeKey(label, x, y, z, w=keySize.w){
    const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(w, keySize.h, keySize.d);
    const mesh = new THREE.Mesh(geo, neonMat(0x000000));
    mesh.position.set(x, y, z);
    const capGeo = new THREE.BoxGeometry(w-2, 0.5, keySize.d-2);
    const cap = new THREE.Mesh(capGeo, matBase);
    cap.position.set(x, y + (keySize.h/2) - 0.5, z);
    g.add(mesh); g.add(cap);
    g.userData = { label, mesh, cap };
    keyGroup.add(g);
    return g;
  }

  let startY = 0, startZ = -40;
  rows.forEach((row, rIdx) => {
    let x = - (row.length * (keySize.w + spacing)) / 2 + (keySize.w / 2);
    for(let i=0;i<row.length;i++){
      const ch = row[i];
      if(ch === ' '){
        const g = makeKey('Space', 0, startY - rIdx*(keySize.h + 4), startZ + rIdx*(keySize.d + 4), 260);
        keyMeshes[' '] = g;
      } else {
        const g = makeKey(ch.toUpperCase(), x, startY - rIdx*(keySize.h + 4), startZ + rIdx*(keySize.d + 4));
        keyMeshes[ch.toLowerCase()] = g;
        x += keySize.w + spacing;
      }
    }
  });

  // base
  const baseGeo = new THREE.BoxGeometry(1000, 6, 300);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x07101a, metalness: 0.5, roughness: 0.6 });
  const base = new THREE.Mesh(baseGeo, baseMat); base.position.set(0, -28, 60); scene.add(base);

  // particles
  const particlePool = [];
  const particleGroup = new THREE.Group(); scene.add(particleGroup);
  function makeSpriteMat(col){ return new THREE.SpriteMaterial({ color: col, opacity: 0.95 }); }
  for(let i=0;i<120;i++){
    const s = new THREE.Sprite(makeSpriteMat(0x5BE0FF));
    s.scale.set(2,2,1); s.visible=false;
    particlePool.push({ sprite: s, vel: new THREE.Vector3(), life: 0 });
    particleGroup.add(s);
  }

  function spawnParticles(pos){
    for(let i=0;i<6;i++){
      const p = particlePool.find(x => x.life <= 0);
      if(!p) break;
      p.life = 0.45 + Math.random()*0.35;
      p.sprite.visible = true;
      p.sprite.position.copy(pos);
      p.vel.set((Math.random()-0.5)*60, 30+Math.random()*60, (Math.random()-0.5)*40);
      p.sprite.material.color = new THREE.Color(0x5be0ff).multiplyScalar(1 - Math.random()*0.3);
      p.sprite.scale.set(2+Math.random()*2, 2+Math.random()*2, 1);
    }
  }

  function handleKey(ch, correct){
    const keyLabel = (ch === ' ') ? ' ' : (''+ch).toLowerCase();
    const meshGroup = keyMeshes[keyLabel];
    if(meshGroup){
      const mesh = meshGroup.userData.mesh;
      const origY = mesh.position.y;
      mesh.position.y = origY - 6;
      mesh.material.emissive.setHex(correct ? 0x5be0ff : 0xff6b6b);
      mesh.material.emissiveIntensity = correct ? 1.2 : 1.6;
      if(correct) spawnParticles(mesh.getWorldPosition(new THREE.Vector3()));
      setTimeout(()=>{ mesh.position.y = origY; mesh.material.emissiveIntensity = 0.0; }, 140);
    } else {
      if(correct) spawnParticles(new THREE.Vector3(0,0,0));
    }
  }

  // resize & render
  function resize(){
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(200, rect.width);
    const h = Math.max(200, rect.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  let last = performance.now();
  function animate(){
    requestAnimationFrame(animate);
    const now = performance.now();
    const dt = (now - last) / 1000; last = now;
    keyGroup.rotation.y += dt * 0.08;
    particlePool.forEach(p => {
      if(p.life > 0){
        p.life -= dt;
        p.sprite.visible = true;
        p.sprite.position.addScaledVector(p.vel, dt);
        p.sprite.material.opacity = Math.max(0, p.life);
      } else p.sprite.visible = false;
    });
    renderer.render(scene, camera);
  }
  animate();

  return { handleKey };
})();
