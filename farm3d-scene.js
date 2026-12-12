/* 🌾 YumiFarm3D – Sân nông trại 3D tương tác (Three.js) cho KET
 * Gộp Vườn từ vựng + Đàn gà ngữ pháp di chuyển tự do + Chuồng gà + Đồ trang trí 3D trong 1 sân chung.
 * Hỗ trợ xoay/zoom mượt (chuột & cảm ứng), chạm trực tiếp 3D hoặc nhãn nổi, rải thóc gọi gà, hiệu ứng tưới/thu hoạch/nhặt trứng.
 */
(function () {
  'use strict';

  function isSupported() {
    if (typeof window === 'undefined' || !window.THREE) return false;
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  /* ---------- màu sắc & vật liệu dùng chung (chuẩn sRGB -> Linear cho Three r148) ---------- */
  function srgb(THREE, hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }
  function makeMats(THREE) {
    var cache = {};
    function std(key, hex, rough, metal, extra) {
      if (cache[key]) return cache[key];
      var o = Object.assign({ color: srgb(THREE, hex), roughness: rough == null ? 0.78 : rough, metalness: metal || 0 }, extra || {});
      if (o.emissive != null) o.emissive = srgb(THREE, o.emissive);
      cache[key] = new THREE.MeshStandardMaterial(o);
      return cache[key];
    }
    return {
      std: std,
      grassTop: std('grassTop', 0x67c443, 0.86),
      grassRim: std('grassRim', 0x52b035, 0.88),
      dirtEdge: std('dirtEdge', 0x996236, 0.92),
      dirtDeep: std('dirtDeep', 0x6e4322, 0.95),
      path: std('path', 0xe8c98a, 0.9),
      soilDry: std('soilDry', 0x8f5b32, 0.94),
      soilWet: std('soilWet', 0x523117, 0.82),
      wood: std('wood', 0xb87338, 0.84),
      woodDark: std('woodDark', 0x7a481e, 0.88),
      woodLight: std('woodLight', 0xdfa866, 0.8),
      roofRed: std('roofRed', 0xe04235, 0.68),
      barnRed: std('barnRed', 0xd13328, 0.72),
      cream: std('cream', 0xfff3d6, 0.78),
      straw: std('straw', 0xf5c842, 0.88),
      leafBright: std('leafBright', 0x4bc73a, 0.68),
      leafMid: std('leafMid', 0x329e2e, 0.74),
      leafDark: std('leafDark', 0x227826, 0.8),
      wiltLeaf: std('wiltLeaf', 0xb38a2e, 0.88),
      carrot: std('carrot', 0xff6f14, 0.58),
      tomato: std('tomato', 0xe82a20, 0.32, 0.05),
      strawFruit: std('strawFruit', 0xf02b4b, 0.44),
      pumpkin: std('pumpkin', 0xf77916, 0.58),
      combRed: std('combRed', 0xe82e25, 0.6),
      beak: std('beak', 0xff9f1a, 0.55),
      eye: std('eye', 0x1a1616, 0.18, 0.12),
      white: std('white', 0xffffff, 0.45),
      cheek: std('cheek', 0xff8c9b, 0.75),
      gold: std('gold', 0xffc824, 0.28, 0.48, { emissive: 0x5e3c00, emissiveIntensity: 0.2 }),
      eggWhite: std('eggWhite', 0xfff8eb, 0.32, 0.02),
      eggGold: std('eggGold', 0xffd230, 0.22, 0.52, { emissive: 0x6e4a00, emissiveIntensity: 0.25 }),
      waterDrop: std('waterDrop', 0x269dff, 0.18, 0.08, { emissive: 0x0b58ad, emissiveIntensity: 0.35, transparent: true, opacity: 0.94 }),
      pondWater: std('pondWater', 0x2fb3f0, 0.16, 0.12, { transparent: true, opacity: 0.9 }),
      stone: std('stone', 0x9aa19e, 0.86),
      cloud: std('cloud', 0xffffff, 0.94),
      corn: std('corn', 0xffcf26, 0.5)
    };
  }

  /* ---------- bố cục sân 3D ---------- */
  // Trái: khu vườn rau (tối đa 9 ô xếp lưới 3×3) · Phải & Trước: sân cỏ thả gà + chuồng gà
  var PLOT_POS = [
    [-5.1, -1.7], [-3.2, -1.7], [-1.3, -1.7],
    [-5.1,  0.3], [-3.2,  0.3], [-1.3,  0.3],
    [-5.1,  2.3], [-3.2,  2.3], [-1.3,  2.3]
  ];
  var COOP_POS = { x: 4.3, z: -3.1 };
  var HEN_TINTS = [0xfffbf2, 0xfff5e4, 0xfef8f0, 0xfff0da, 0xf7f7fa, 0xfff6ea];
  var RIBBON_COLS = [0xe84d6a, 0x3d99f5, 0x9b59d6, 0x2eb872, 0xff8a3d, 0xf06292, 0x26a69a, 0x5c6bc0];

  /* ---------- dựng mô hình 3D ---------- */
  function buildIsland(THREE, M) {
    var g = new THREE.Group();
    // Khối đất nền bên dưới (diorama island)
    var base = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.2, 12.6), M.dirtEdge);
    base.position.set(0, -0.78, 0.2);
    base.receiveShadow = true;
    g.add(base);

    var deep = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.7, 11.8), M.dirtDeep);
    deep.position.set(0, -1.55, 0.2);
    g.add(deep);

    // Mặt cỏ xanh trên cùng
    var grass = new THREE.Mesh(new THREE.BoxGeometry(17.0, 0.36, 13.0), M.grassTop);
    grass.position.set(0, -0.18, 0.2);
    grass.receiveShadow = true;
    grass.userData = { kind: 'ground' };
    g.add(grass);

    // Vùng cỏ thả gà đậm nhẹ bên phải cho rõ khu vực
    var meadow = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.3, 0.04, 28), M.grassRim);
    meadow.scale.set(1.02, 1, 0.98);
    meadow.position.set(3.4, 0.01, 0.9);
    meadow.receiveShadow = true;
    meadow.userData = { kind: 'ground' };
    g.add(meadow);

    // Lối đi đá cuội nối khu vườn sang chuồng gà
    var stones = [
      [-0.1, 0.5], [0.5, 0.1], [1.15, -0.35], [1.85, -0.8], [2.55, -1.25], [3.2, -1.75]
    ];
    stones.forEach(function (pt, idx) {
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.32 + (idx % 2) * 0.06, 0.36, 0.05, 9), M.path);
      st.position.set(pt[0], 0.02, pt[1]);
      st.rotation.y = idx * 0.7;
      st.receiveShadow = true;
      st.userData = { kind: 'ground' };
      g.add(st);
    });

    // Bảng gỗ nhỏ "Garden" ở mép khu vườn
    var sign = new THREE.Group();
    var post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), M.woodDark);
    post.position.y = 0.35; post.castShadow = true; sign.add(post);
    var board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.08), M.woodLight);
    board.position.set(0, 0.65, 0.04); board.castShadow = true; sign.add(board);
    sign.position.set(-6.35, 0, -2.55);
    sign.rotation.y = 0.35;
    g.add(sign);

    // Vài bụi cỏ & hoa dại trang trí mép sân
    var bushes = [
      [-7.4, -4.8, 0.85], [-6.6, -5.2, 0.65], [7.2, -4.6, 0.9], [6.5, -5.1, 0.6],
      [-7.4, 5.1, 0.7], [7.3, 4.9, 0.75], [0.3, -5.2, 0.75]
    ];
    bushes.forEach(function (b) {
      var bush = new THREE.Group();
      var b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * b[2], 1), M.leafMid);
      b1.position.y = 0.36 * b[2]; b1.castShadow = true; b1.receiveShadow = true; bush.add(b1);
      var b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 * b[2], 1), M.leafBright);
      b2.position.set(0.32 * b[2], 0.25 * b[2], 0.15 * b[2]); b2.castShadow = true; bush.add(b2);
      bush.position.set(b[0], 0, b[1]);
      g.add(bush);
    });

    // Vài bông hoa nhỏ xinh ở 4 góc sân
    var wild = [[-7.2, 4.0], [-6.7, 4.4], [6.9, 3.8], [6.4, 4.3], [-7.0, -3.7], [7.1, -3.5]];
    var fCols = [0xff82a9, 0xffe066, 0xffffff, 0xc39bff];
    wild.forEach(function (p, i) {
      var fl = new THREE.Group();
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 5), M.leafDark);
      stem.position.y = 0.12; fl.add(stem);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), M.std('wf' + (i % 4), fCols[i % 4], 0.6));
      head.scale.y = 0.55; head.position.y = 0.25; fl.add(head);
      fl.position.set(p[0], 0, p[1]);
      g.add(fl);
    });

    return g;
  }

  function buildCoop(THREE, M) {
    var g = new THREE.Group();
    // Cột chống sàn
    [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]].forEach(function (p) {
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), M.woodDark);
      leg.position.set(p[0], 0.22, p[1]); leg.castShadow = true; g.add(leg);
    });
    // Thân chuồng gỗ
    var body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 1.65), M.woodLight);
    body.position.set(0, 1.08, 0); body.castShadow = true; body.receiveShadow = true; g.add(body);
    // Mái nhà 2 bên dốc đỏ
    var roofL = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.98), M.roofRed);
    roofL.position.set(-0.56, 2.02, 0); roofL.rotation.z = 0.64; roofL.castShadow = true; g.add(roofL);
    var roofR = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.98), M.roofRed);
    roofR.position.set(0.56, 2.02, 0); roofR.rotation.z = -0.64; roofR.castShadow = true; g.add(roofR);
    var ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.98, 8), M.roofRed);
    ridge.rotation.x = Math.PI / 2; ridge.position.set(0, 2.42, 0); g.add(ridge);
    // Tam giác đầu hồi
    var gable = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.72, 4), M.woodLight);
    gable.rotation.y = Math.PI / 4; gable.scale.set(1.0, 1, 0.8); gable.position.set(0, 2.05, 0); g.add(gable);
    // Cửa vòm tối
    var door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.08), M.std('coopHole', 0x3b2618, 0.95));
    door.position.set(0, 0.86, 0.82); g.add(door);
    var frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.12), M.woodDark);
    frame.position.set(0, 1.28, 0.83); g.add(frame);
    // Cầu thang gỗ dốc ra sân
    var ramp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 1.05), M.wood);
    ramp.position.set(0, 0.25, 1.22); ramp.rotation.x = 0.42; ramp.castShadow = true; ramp.receiveShadow = true; g.add(ramp);
    // Ổ rơm bên cạnh chuồng
    var straw = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.16, 7, 14), M.straw);
    straw.rotation.x = Math.PI / 2; straw.position.set(-1.35, 0.14, 0.65); straw.castShadow = true; g.add(straw);
    var strawIn = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.12, 12), M.straw);
    strawIn.position.set(-1.35, 0.07, 0.65); g.add(strawIn);

    g.position.set(COOP_POS.x, 0, COOP_POS.z);
    g.rotation.y = -0.22;
    g.traverse(function (o) { if (o.isMesh) o.userData = { kind: 'coop' }; });
    return g;
  }

  /* ---------- mô hình cây trồng trong từng ô đất ---------- */
  function buildCropModel(THREE, M, crop, stage, state) {
    var g = new THREE.Group();
    if (state === 'empty') return g;
    var isWilt = state === 'thirsty';
    var leafM = isWilt ? M.wiltLeaf : M.leafBright;
    var leafD = isWilt ? M.wiltLeaf : M.leafMid;

    if (stage === 0) {
      // Hạt mới gieo: 3 ụ hạt + mầm tí hon nhú lên rõ rệt (nếu héo thì ngả vàng)
      for (var i = 0; i < 3; i++) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), isWilt ? M.wiltLeaf : M.std('seedDot', 0x62a832, 0.72));
        s.scale.set(1, 0.75, 1);
        s.position.set((i - 1) * 0.26, 0.27, (i % 2 ? 0.16 : -0.14));
        s.castShadow = true;
        g.add(s);
        var tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), leafM);
        tip.position.set((i - 1) * 0.26, 0.36, (i % 2 ? 0.16 : -0.14));
        if (isWilt) tip.rotation.z = 0.7;
        g.add(tip);
      }
      return g;
    }

    if (stage === 1) {
      // Mầm non 2 lá
      var st1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.36, 6), leafD);
      st1.position.y = 0.28; st1.castShadow = true; g.add(st1);
      [-1, 1].forEach(function (dir) {
        var lf = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), leafM);
        lf.scale.set(1.25, 0.42, 0.72);
        lf.position.set(dir * 0.19, 0.44, 0);
        lf.rotation.z = dir * -0.45;
        lf.castShadow = true;
        g.add(lf);
      });
      return g;
    }

    if (stage === 2) {
      // Cây lớn vừa: bụi lá xanh xum xuê
      for (var j = 0; j < 5; j++) {
        var ang = (j / 5) * Math.PI * 2;
        var l2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), j % 2 ? leafM : leafD);
        l2.scale.set(1.15, 0.65, 0.85);
        l2.position.set(Math.cos(ang) * 0.24, 0.34 + (j % 2) * 0.12, Math.sin(ang) * 0.24);
        l2.rotation.y = -ang;
        l2.rotation.z = 0.25;
        l2.castShadow = true;
        g.add(l2);
      }
      var topL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), leafM);
      topL.position.y = 0.52; topL.castShadow = true; g.add(topL);
      return g;
    }

    // stage >= 3 (CHÍN – 4 loại cây 3D riêng biệt!)
    if (crop === 'carrot') {
      var offsets = [[0, 0, 1.08], [-0.32, 0.2, 0.82], [0.3, -0.18, 0.84]];
      offsets.forEach(function (o) {
        var cg = new THREE.Group();
        var body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 10), M.carrot);
        body.rotation.x = Math.PI;
        body.position.y = 0.24;
        body.castShadow = true; cg.add(body);
        var cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 7), M.carrot);
        cap.scale.y = 0.55; cap.position.y = 0.48; cap.castShadow = true; cg.add(cap);
        for (var k = 0; k < 4; k++) {
          var fr = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 6), k % 2 ? M.leafBright : M.leafMid);
          fr.position.set(Math.cos(k * 1.57) * 0.08, 0.72, Math.sin(k * 1.57) * 0.08);
          fr.rotation.z = (k % 2 ? 1 : -1) * 0.28;
          fr.rotation.x = (k < 2 ? 1 : -1) * 0.22;
          fr.castShadow = true; cg.add(fr);
        }
        cg.position.set(o[0], 0, o[1]);
        cg.scale.setScalar(o[2]);
        g.add(cg);
      });
    } else if (crop === 'tomato') {
      var stake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.15, 6), M.woodDark);
      stake.position.y = 0.62; stake.castShadow = true; g.add(stake);
      var bush1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), M.leafMid);
      bush1.position.set(0, 0.55, 0); bush1.castShadow = true; g.add(bush1);
      var bush2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), M.leafBright);
      bush2.position.set(0.14, 0.86, 0.06); bush2.castShadow = true; g.add(bush2);
      [[0.36, 0.6, 0.22], [-0.34, 0.52, 0.26], [0.1, 0.88, -0.26], [-0.18, 0.84, 0.24], [0.26, 0.44, -0.26]].forEach(function (p) {
        var tm = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), M.tomato);
        tm.position.set(p[0], p[1], p[2]); tm.castShadow = true; g.add(tm);
      });
    } else if (crop === 'straw') {
      var sb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 1), M.leafMid);
      sb.scale.set(1.2, 0.68, 1.2); sb.position.y = 0.34; sb.castShadow = true; g.add(sb);
      [[0.35, 0.36, 0.25], [-0.32, 0.34, 0.28], [0.05, 0.52, 0.34], [0.28, 0.42, -0.28], [-0.26, 0.45, -0.24]].forEach(function (p) {
        var st = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 8), M.strawFruit);
        st.rotation.x = Math.PI; st.position.set(p[0], p[1], p[2]); st.castShadow = true; g.add(st);
      });
      // Hoa dâu trắng nhỏ
      [[-0.08, 0.62, 0.08], [0.2, 0.56, -0.05]].forEach(function (p) {
        var fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 6), M.white);
        fl.scale.y = 0.45; fl.position.set(p[0], p[1], p[2]); g.add(fl);
      });
    } else {
      // Pumpkin – bí ngô tròn múi cam to rực rỡ
      var pk = new THREE.Group();
      for (var m = 0; m < 6; m++) {
        var a = (m / 6) * Math.PI * 2;
        var lobe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), M.pumpkin);
        lobe.scale.set(0.82, 0.92, 0.82);
        lobe.position.set(Math.cos(a) * 0.16, 0.36, Math.sin(a) * 0.16);
        lobe.castShadow = true; pk.add(lobe);
      }
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.26, 6), M.leafDark);
      stem.position.set(0, 0.68, 0); stem.rotation.z = 0.22; stem.castShadow = true; pk.add(stem);
      [-1, 1].forEach(function (d) {
        var plf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), M.leafBright);
        plf.scale.set(1.2, 0.28, 0.9); plf.position.set(d * 0.44, 0.2, d * 0.18); pk.add(plf);
      });
      g.add(pk);
    }
    return g;
  }

  function buildPlotSlot(THREE, M, idx) {
    var pos = PLOT_POS[idx];
    var g = new THREE.Group();
    g.position.set(pos[0], 0, pos[1]);

    // Khung gỗ luống rau
    var frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.2, 1.62), M.wood);
    frame.position.y = 0.09; frame.castShadow = true; frame.receiveShadow = true; g.add(frame);

    // Mặt đất bên trong
    var soil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.4), M.soilDry);
    soil.position.y = 0.14; soil.receiveShadow = true; g.add(soil);

    // Ụ đất tròn nhẹ ở giữa
    var mound = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 7), M.soilDry);
    mound.scale.set(1.1, 0.34, 1.1); mound.position.y = 0.18; mound.receiveShadow = true; g.add(mound);

    // Vùng chứa cây thay đổi theo state
    var cropHolder = new THREE.Group();
    g.add(cropHolder);

    // Giọt nước 3D báo cần tưới
    var drop = new THREE.Group();
    var dBot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), M.waterDrop);
    var dTop = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 10), M.waterDrop);
    dTop.position.y = 0.2; drop.add(dBot); drop.add(dTop);
    drop.position.set(0, 1.38, 0); drop.visible = false;
    g.add(drop);

    // Vòng hào quang vàng báo thu hoạch
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 8, 24), M.gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.24; ring.visible = false;
    g.add(ring);

    // Hitbox vô hình dễ chạm trên màn hình nhỏ
    var hit = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 1.75), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.65;
    g.add(hit);

    g.traverse(function (o) { if (o.isMesh) o.userData = { kind: 'plot', idx: idx }; });
    return { group: g, soil: soil, mound: mound, cropHolder: cropHolder, drop: drop, ring: ring, idx: idx, sig: '', bounce: 0 };
  }

  /* ---------- mô hình Gà 3D cực dễ thương ---------- */
  function buildHenMesh(THREE, M, idx, isGold) {
    var root = new THREE.Group();
    var bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    var featherMat = isGold ? M.gold : M.std('henF' + (idx % HEN_TINTS.length), HEN_TINTS[idx % HEN_TINTS.length], 0.72);

    // Bóng tròn mềm dưới chân
    var shadow = new THREE.Mesh(new THREE.CircleGeometry(0.46, 16),
      new THREE.MeshBasicMaterial({ color: 0x264d1f, transparent: true, opacity: 0.22, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.025;
    root.add(shadow);

    // Chân trái & phải (pivot ở hông để bước lạch bạch)
    function makeLeg(xOff) {
      var lp = new THREE.Group();
      lp.position.set(xOff, 0.34, 0.02);
      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 6), M.beak);
      shin.position.y = -0.14; lp.add(shin);
      var foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.22), M.beak);
      foot.position.set(0, -0.29, 0.06); lp.add(foot);
      return lp;
    }
    var legL = makeLeg(-0.14), legR = makeLeg(0.14);
    bodyPivot.add(legL); bodyPivot.add(legR);

    // Thân gà tròn ú
    var torso = new THREE.Group();
    torso.position.y = 0.56;
    bodyPivot.add(torso);

    var body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), featherMat);
    body.scale.set(0.96, 0.88, 1.15);
    body.castShadow = true; torso.add(body);

    // Đuôi gà cong vểnh
    for (var t = -1; t <= 1; t++) {
      var tail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), featherMat);
      tail.scale.set(0.65, 1.35, 0.9);
      tail.position.set(t * 0.1, 0.16 + (t === 0 ? 0.06 : 0), -0.44);
      tail.rotation.x = -0.5;
      tail.castShadow = true; torso.add(tail);
    }

    // Cánh trái & phải
    function makeWing(side) {
      var wp = new THREE.Group();
      wp.position.set(side * 0.38, 0.04, -0.02);
      var w = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), featherMat);
      w.scale.set(0.42, 0.78, 1.12);
      w.position.set(side * 0.04, -0.04, -0.02);
      w.castShadow = true; wp.add(w);
      return wp;
    }
    var wingL = makeWing(-1), wingR = makeWing(1);
    torso.add(wingL); torso.add(wingR);

    // Khăn/nơ nhỏ phân biệt các con gà ngữ pháp (khi chưa lên gà vàng)
    var ribCol = RIBBON_COLS[idx % RIBBON_COLS.length];
    var scarf = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 6, 14), M.std('rib' + (idx % RIBBON_COLS.length), ribCol, 0.65));
    scarf.rotation.x = Math.PI / 2 + 0.25;
    scarf.position.set(0, 0.22, 0.2);
    torso.add(scarf);

    // Đầu gà tròn xinh
    var head = new THREE.Group();
    head.position.set(0, 0.34, 0.28);
    torso.add(head);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), featherMat);
    skull.castShadow = true; head.add(skull);

    // Mào đỏ 3 múi
    [[0, 0.28, 0.04, 0.1], [0, 0.25, -0.08, 0.085], [0, 0.24, 0.14, 0.075]].forEach(function (c) {
      var cm = new THREE.Mesh(new THREE.SphereGeometry(c[3], 8, 6), M.combRed);
      cm.scale.set(0.6, 1.15, 1.0); cm.position.set(c[0], c[1], c[2]); head.add(cm);
    });

    // Vương miện vàng nhỏ cho gà vàng
    if (isGold) {
      var crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.13, 6), M.gold);
      crown.position.set(0, 0.35, 0.02); head.add(crown);
    }

    // Mỏ cam & yếm đỏ
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 8), M.beak);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.02, 0.3); head.add(beak);
    var wattle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), M.combRed);
    wattle.scale.set(1.1, 1.1, 0.7); wattle.position.set(0, -0.14, 0.24); head.add(wattle);

    // Mắt long lanh & má hồng
    [-1, 1].forEach(function (s) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), M.eye);
      eye.position.set(s * 0.13, 0.06, 0.22); head.add(eye);
      var glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), M.white);
      glint.position.set(s * 0.145, 0.08, 0.26); head.add(glint);
      var blush = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 5), M.cheek);
      blush.scale.set(1.0, 0.6, 0.4); blush.position.set(s * 0.18, -0.03, 0.19); head.add(blush);
    });

    // Hitbox vô hình rộng rãi cho dễ chạm
    var hit = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.65;
    root.add(hit);

    return { root: root, bodyPivot: bodyPivot, torso: torso, head: head, wingL: wingL, wingR: wingR, legL: legL, legR: legR };
  }

  /* ---------- đồ trang trí 3D từ Shop ---------- */
  function buildDecor(THREE, M, id) {
    var g = new THREE.Group();
    if (id === 'barn') {
      var b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.85, 2.1), M.barnRed);
      b.position.y = 0.92; b.castShadow = true; b.receiveShadow = true; g.add(b);
      var rL = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 2.38), M.std('barnRoof', 0x5c534c, 0.8));
      rL.position.set(-0.72, 2.18, 0); rL.rotation.z = 0.62; rL.castShadow = true; g.add(rL);
      var rR = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 2.38), M.std('barnRoof', 0x5c534c, 0.8));
      rR.position.set(0.72, 2.18, 0); rR.rotation.z = -0.62; rR.castShadow = true; g.add(rR);
      var door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.12, 0.08), M.cream);
      door.position.set(0, 0.58, 1.05); g.add(door);
      var dIn = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.94, 0.1), M.barnRed);
      dIn.position.set(0, 0.58, 1.06); g.add(dIn);
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.1), M.cream);
      win.position.set(0, 1.48, 1.05); g.add(win);
      g.position.set(-5.8, 0, -4.4); g.rotation.y = 0.25;
    } else if (id === 'mill') {
      var tower = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.86, 2.7, 10), M.cream);
      tower.position.y = 1.35; tower.castShadow = true; g.add(tower);
      var cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.85, 10), M.roofRed);
      cap.position.y = 3.08; cap.castShadow = true; g.add(cap);
      var hub = new THREE.Group();
      hub.position.set(0, 2.35, 0.62);
      var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 8), M.woodDark);
      pin.rotation.x = Math.PI / 2; hub.add(pin);
      for (var i = 0; i < 4; i++) {
        var arm = new THREE.Group();
        arm.rotation.z = i * Math.PI / 2;
        var rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.06), M.woodDark);
        rod.position.y = 0.68; arm.add(rod);
        var sail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.0, 0.03), M.woodLight);
        sail.position.set(0.18, 0.82, 0.02); sail.castShadow = true; arm.add(sail);
        hub.add(arm);
      }
      g.add(hub);
      g.userData.spin = hub;
      g.position.set(6.7, 0, -3.5); g.rotation.y = -0.42;
    } else if (id === 'tree') {
      var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.65, 8), M.woodDark);
      tr.position.y = 0.82; tr.castShadow = true; g.add(tr);
      [[0, 2.15, 0, 1.05, M.leafMid], [0.65, 2.15, 0.25, 0.78, M.leafBright], [-0.62, 2.05, 0.2, 0.8, M.leafMid], [0.05, 2.75, -0.1, 0.76, M.leafBright]].forEach(function (cl) {
        var c = new THREE.Mesh(new THREE.DodecahedronGeometry(cl[3], 1), cl[4]);
        c.position.set(cl[0], cl[1], cl[2]); c.castShadow = true; g.add(c);
      });
      [[0.62, 1.9, 0.86], [-0.55, 2.05, 0.82], [0.18, 2.55, 0.88], [-0.76, 1.85, -0.32], [0.85, 2.1, -0.2], [-0.1, 1.85, 0.92]].forEach(function (a) {
        var ap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 9, 7), M.tomato);
        ap.position.set(a[0], a[1], a[2]); ap.castShadow = true; g.add(ap);
      });
      g.position.set(-2.3, 0, -4.6);
    } else if (id === 'pond') {
      var water = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.08, 20), M.pondWater);
      water.scale.set(1.25, 1, 0.85); water.position.y = 0.03; water.receiveShadow = true; g.add(water);
      for (var s = 0; s < 14; s++) {
        var ang = (s / 14) * Math.PI * 2;
        var st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (s % 3) * 0.05, 0), M.stone);
        st.scale.y = 0.55;
        st.position.set(Math.cos(ang) * 1.66, 0.09, Math.sin(ang) * 1.15);
        st.castShadow = true; g.add(st);
      }
      // Lá sen & hoa sen hồng
      [[-0.4, 0.15, 0.28], [0.45, -0.18, 0.24]].forEach(function (lp) {
        var pad = new THREE.Mesh(new THREE.CylinderGeometry(lp[2], lp[2], 0.04, 12), M.leafBright);
        pad.position.set(lp[0], 0.08, lp[1]); g.add(pad);
      });
      var lotus = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), M.std('lotus', 0xff8ab8, 0.6));
      lotus.scale.y = 0.7; lotus.position.set(-0.4, 0.15, 0.15); g.add(lotus);
      g.position.set(1.3, 0, -4.5);
    } else if (id === 'scare') {
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 6), M.woodDark);
      pole.position.y = 0.8; pole.castShadow = true; g.add(pole);
      var cross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 6), M.woodDark);
      cross.rotation.z = Math.PI / 2; cross.position.y = 1.12; g.add(cross);
      var shirt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.34), M.std('scShirt', 0x3b84d6, 0.8));
      shirt.position.y = 1.05; shirt.castShadow = true; g.add(shirt);
      var hd = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), M.straw);
      hd.position.y = 1.56; hd.castShadow = true; g.add(hd);
      var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.06, 12), M.woodLight);
      brim.position.y = 1.74; g.add(brim);
      var hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 10), M.woodLight);
      hat.position.y = 1.96; hat.castShadow = true; g.add(hat);
      g.position.set(-6.7, 0, 0.5); g.rotation.y = 0.5;
    } else if (id === 'hive') {
      var stand = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.45, 8), M.woodDark);
      stand.position.y = 0.22; g.add(stand);
      [0.54, 0.76, 0.96].forEach(function (y, k) {
        var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.34 - k * 0.05, 0.38 - k * 0.04, 0.22, 12), M.straw);
        ring.position.y = y; ring.castShadow = true; g.add(ring);
      });
      var bees = new THREE.Group();
      bees.position.y = 0.85;
      for (var bi = 0; bi < 3; bi++) {
        var bee = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), M.corn);
        bee.position.set(Math.cos(bi * 2.1) * 0.62, Math.sin(bi * 1.4) * 0.16, Math.sin(bi * 2.1) * 0.62);
        bees.add(bee);
      }
      g.add(bees); g.userData.bees = bees;
      g.position.set(-0.5, 0, -4.6);
    } else if (id === 'flower') {
      var bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.85), M.wood);
      bed.position.y = 0.08; bed.castShadow = true; g.add(bed);
      var dirt = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.68), M.soilWet);
      dirt.position.y = 0.12; g.add(dirt);
      var cols = [0xff5f9e, 0xffd23f, 0x9b6bff, 0xff8a47, 0xff6b8b, 0x56c7ff];
      for (var fi = 0; fi < 8; fi++) {
        var fx = -0.82 + (fi % 4) * 0.54, fz = fi < 4 ? -0.15 : 0.16;
        var st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 5), M.leafDark);
        st2.position.set(fx, 0.3, fz); g.add(st2);
        var fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), M.std('flc' + (fi % cols.length), cols[fi % cols.length], 0.55));
        fl2.position.set(fx, 0.48, fz); fl2.castShadow = true; g.add(fl2);
      }
      g.position.set(-3.2, 0, 4.4);
    } else if (id === 'fence') {
      // Hàng rào gỗ dọc mép sau & 2 bên sân
      function seg(x1, z1, x2, z2) {
        var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), n = Math.max(2, Math.round(len / 1.45));
        for (var k = 0; k <= n; k++) {
          var t = k / n;
          var p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), M.wood);
          p.position.set(x1 + dx * t, 0.36, z1 + dz * t); p.castShadow = true; g.add(p);
        }
        [0.24, 0.52].forEach(function (y) {
          var rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.06), M.woodLight);
          rail.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
          rail.rotation.y = -Math.atan2(dz, dx);
          rail.castShadow = true; g.add(rail);
        });
      }
      seg(-7.7, -5.6, 7.7, -5.6);
      seg(-7.7, -5.6, -7.7, 5.4);
      seg(7.7, -5.6, 7.7, 5.4);
    }
    return g;
  }

  /* ---------- tạo 1 instance sân 3D ---------- */
  function create(container, callbacks) {
    var THREE = window.THREE;
    var cb = callbacks || {};
    var M = makeMats(THREE);

    var scene = new THREE.Scene();
    scene.background = srgb(THREE, 0x8ad6ff);
    scene.fog = new THREE.Fog(srgb(THREE, 0xaee3ff), 32, 68);

    var w = container.clientWidth || 640, h = container.clientHeight || 460;
    var camera = new THREE.PerspectiveCamera(38, w / h, 0.5, 95);

    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.domElement.className = 'yf3-canvas';
    container.appendChild(renderer.domElement);

    // Lớp nhãn HTML nổi bám theo vật thể 3D
    var labelLayer = document.createElement('div');
    labelLayer.className = 'yf3-labels';
    container.appendChild(labelLayer);

    // Ánh sáng ấm áp, tương phản rõ như nắng sớm ngoài sân
    var hemi = new THREE.HemisphereLight(srgb(THREE, 0xe0f5ff), srgb(THREE, 0x488a32), 0.72);
    scene.add(hemi);

    var sun = new THREE.DirectionalLight(srgb(THREE, 0xfff5db), 1.08);
    sun.position.set(11, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 42;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0008;
    scene.add(sun);

    // Mây trôi nhẹ phía xa
    var clouds = [];
    for (var ci = 0; ci < 5; ci++) {
      var cl = new THREE.Group();
      for (var cp = 0; cp < 3; cp++) {
        var puff = new THREE.Mesh(new THREE.SphereGeometry(0.9 + (cp === 1 ? 0.35 : 0), 9, 7), M.cloud);
        puff.scale.set(1.2, 0.65, 0.85);
        puff.position.set((cp - 1) * 0.95, cp === 1 ? 0.25 : 0, (cp % 2) * 0.2);
        cl.add(puff);
      }
      cl.position.set(-14 + ci * 7.2, 7.6 + (ci % 2) * 1.1, -13 - (ci % 3) * 2.5);
      cl.userData.speed = 0.22 + (ci % 3) * 0.08;
      scene.add(cl);
      clouds.push(cl);
    }

    // Bướm vàng & hồng bay lượn tạo sức sống
    var butterflies = [];
    [0xffe054, 0xff92c2, 0x80e5ff].forEach(function (col, bi) {
      var bf = new THREE.Group();
      var bm = M.std('bf' + bi, col, 0.5);
      var wl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.14), bm); wl.position.x = -0.08;
      var wr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.14), bm); wr.position.x = 0.08;
      bf.add(wl); bf.add(wr);
      bf.userData = { wl: wl, wr: wr, cx: -2 + bi * 3.2, cz: 0.4 + (bi - 1) * 1.8, r: 1.5 + bi * 0.4, spd: 0.55 + bi * 0.18, ph: bi * 2.1 };
      scene.add(bf);
      butterflies.push(bf);
    });

    // Sân cỏ & chuồng gà cố định
    var island = buildIsland(THREE, M);
    scene.add(island);
    var coop = buildCoop(THREE, M);
    scene.add(coop);

    // Các nhóm động
    var plotsGroup = new THREE.Group(); scene.add(plotsGroup);
    var hensGroup = new THREE.Group(); scene.add(hensGroup);
    var eggsGroup = new THREE.Group(); scene.add(eggsGroup);
    var decorGroup = new THREE.Group(); scene.add(decorGroup);
    var fxGroup = new THREE.Group(); scene.add(fxGroup);

    var plotObjs = [];
    var henObjs = {};     // pt -> hen runtime object
    var eggObjs = {};     // pt -> egg mesh
    var decorObjs = {};   // id -> mesh
    var cornBits = [];    // hạt thóc rải xuống cỏ để gọi gà
    var particles = [];   // hạt hiệu ứng 3D
    var labels = {};      // key -> { el, getPos, visible }
    var labelsOn = true;

    /* ---------- Camera Orbit + Focus mượt ---------- */
    var camState = {
      theta: 0.16, phi: 0.92, dist: 19.2,
      tx: 0.2, ty: 0.4, tz: 0.2,
      gTheta: 0.16, gPhi: 0.92, gDist: 19.2,
      gTx: 0.2, gTy: 0.4, gTz: 0.2
    };
    function adaptOverviewDist() {
      var aspect = (container.clientWidth || 640) / Math.max(1, container.clientHeight || 460);
      return aspect < 0.65 ? 35.5 : aspect < 0.8 ? 30.5 : aspect < 1.0 ? 25.0 : aspect < 1.15 ? 21.5 : 19.0;
    }
    camState.dist = camState.gDist = adaptOverviewDist();
    if (((container.clientWidth || 640) / Math.max(1, container.clientHeight || 460)) < 0.72) {
      camState.phi = camState.gPhi = 0.84;
    }

    function focus(mode) {
      var aspect = (container.clientWidth || 640) / Math.max(1, container.clientHeight || 460);
      var mobScale = aspect < 0.75 ? 1.25 : 1.0;
      if (mode === 'garden') {
        camState.gTheta = -0.18; camState.gPhi = 0.86; camState.gDist = 12.6 * mobScale;
        camState.gTx = -3.2; camState.gTy = 0.3; camState.gTz = 0.4;
      } else if (mode === 'hens') {
        camState.gTheta = 0.24; camState.gPhi = 0.88; camState.gDist = 13.6 * mobScale;
        camState.gTx = 3.3; camState.gTy = 0.45; camState.gTz = 1.0;
      } else {
        camState.gTheta = 0.1; camState.gPhi = aspect < 0.72 ? 0.84 : 0.92; camState.gDist = adaptOverviewDist();
        camState.gTx = 0.1; camState.gTy = 0.35; camState.gTz = 0.25;
      }
    }

    function updateCamera(dt) {
      var k = 1 - Math.exp(-8.5 * dt);
      camState.theta += (camState.gTheta - camState.theta) * k;
      camState.phi += (camState.gPhi - camState.phi) * k;
      camState.dist += (camState.gDist - camState.dist) * k;
      camState.tx += (camState.gTx - camState.tx) * k;
      camState.ty += (camState.gTy - camState.ty) * k;
      camState.tz += (camState.gTz - camState.tz) * k;

      var sp = Math.sin(camState.phi);
      camera.position.set(
        camState.tx + camState.dist * sp * Math.sin(camState.theta),
        camState.ty + camState.dist * Math.cos(camState.phi),
        camState.tz + camState.dist * sp * Math.cos(camState.theta)
      );
      camera.lookAt(camState.tx, camState.ty, camState.tz);
    }

    /* ---------- Điều khiển chuột & cảm ứng (Orbit + Pinch + Tap Raycast) ---------- */
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var ptrs = {};
    var drag = { active: false, moved: 0, lx: 0, ly: 0, sx: 0, sy: 0, pinchDist: 0 };

    function onPointerDown(e) {
      if (e.target !== renderer.domElement) return;
      renderer.domElement.setPointerCapture && renderer.domElement.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 1) {
        drag.active = true; drag.moved = 0;
        drag.lx = drag.sx = e.clientX; drag.ly = drag.sy = e.clientY;
      } else if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        drag.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        drag.moved = 99;
      }
    }
    function onPointerMove(e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (drag.pinchDist > 0) {
          camState.gDist = Math.max(9.5, Math.min(38, camState.gDist * (drag.pinchDist / Math.max(10, d))));
        }
        drag.pinchDist = d;
        return;
      }
      if (!drag.active) return;
      var dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
      drag.lx = e.clientX; drag.ly = e.clientY;
      drag.moved += Math.hypot(dx, dy);
      camState.gTheta -= dx * 0.0065;
      camState.gPhi = Math.max(0.42, Math.min(1.24, camState.gPhi - dy * 0.0055));
    }
    function onPointerUp(e) {
      var wasSingle = Object.keys(ptrs).length === 1 && drag.active && drag.moved < 9;
      delete ptrs[e.pointerId];
      if (!Object.keys(ptrs).length) drag.active = false;
      if (wasSingle) handleTap(e.clientX, e.clientY);
    }
    function onWheel(e) {
      e.preventDefault();
      camState.gDist = Math.max(9.5, Math.min(38, camState.gDist + e.deltaY * 0.012));
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    function handleTap(clientX, clientY) {
      var rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      // Ưu tiên trúng Trứng -> Gà -> Ô đất -> Chuồng -> Sân cỏ (rải thóc gọi gà!)
      var hits = raycaster.intersectObjects([eggsGroup, hensGroup, plotsGroup, coop, island], true);
      for (var i = 0; i < hits.length; i++) {
        var ud = hits[i].object.userData || {};
        if (ud.kind === 'egg') { cb.onEgg && cb.onEgg(ud.pt); return; }
        if (ud.kind === 'hen') {
          var ho = henObjs[ud.pt];
          if (ho) ho.hop = 1.0;
          cb.onHen && cb.onHen(ud.pt);
          return;
        }
        if (ud.kind === 'plot') { cb.onPlot && cb.onPlot(ud.idx); return; }
        if (ud.kind === 'coop') { cb.onCoop && cb.onCoop(); return; }
        if (ud.kind === 'ground') {
          var pt = hits[i].point;
          if (pt.x > -0.2 && pt.x < 7.0 && pt.z > -2.4 && pt.z < 5.0) {
            tossCorn(pt.x, pt.z);
          }
          return;
        }
      }
    }

    /* ---------- Rải thóc gọi gà chạy tới (tương tác cho vui!) ---------- */
    function tossCorn(x, z) {
      // Giữ tối đa 12 hạt trên sân
      while (cornBits.length > 9) {
        var old = cornBits.shift();
        fxGroup.remove(old.mesh);
      }
      for (var i = 0; i < 4; i++) {
        var c = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 5), M.corn);
        var cx = x + (Math.random() - 0.5) * 0.7;
        var cz = z + (Math.random() - 0.5) * 0.7;
        c.position.set(cx, 0.7 + Math.random() * 0.3, cz);
        fxGroup.add(c);
        cornBits.push({ mesh: c, x: cx, z: cz, vy: 1.6, life: 9.0 });
      }
      // Gọi tối đa 3 con gà đang thức chạy tới mổ thóc
      var called = 0;
      Object.keys(henObjs).forEach(function (k) {
        var h = henObjs[k];
        if (called >= 3 || h.data.full || h.data.cool) return;
        if (Math.hypot(h.x - x, h.z - z) < 8.0) {
          var a = called * 2.1 + Math.random() * 0.6;
          h.tx = Math.max(0.5, Math.min(6.6, x + Math.cos(a) * 1.15));
          h.tz = Math.max(-1.6, Math.min(4.7, z + Math.sin(a) * 1.15));
          h.mode = 'rush'; h.timer = 4.0;
          called++;
        }
      });
      cb.onToss && cb.onToss();
    }

    /* ---------- Hiệu ứng hạt 3D ---------- */
    function burst(x, y, z, colorHex, count, spread, upVel) {
      var mat = M.std('fx' + colorHex, colorHex, 0.4, 0.1, { emissive: colorHex, emissiveIntensity: 0.3 });
      for (var i = 0; i < count; i++) {
        var m = new THREE.Mesh(new THREE.SphereGeometry(0.085 + Math.random() * 0.05, 6, 5), mat);
        m.position.set(x, y, z);
        fxGroup.add(m);
        var ang = Math.random() * Math.PI * 2, spd = 0.6 + Math.random() * spread;
        particles.push({
          mesh: m, vx: Math.cos(ang) * spd, vy: upVel + Math.random() * 1.8, vz: Math.sin(ang) * spd,
          life: 0.95 + Math.random() * 0.4, max: 1.3
        });
      }
    }
    function fxPlot(idx, type) {
      var po = plotObjs[idx]; if (!po) return;
      var p = po.group.position;
      po.bounce = 1.0;
      if (type === 'water') burst(p.x, 1.15, p.z, 0x35a8ff, 14, 1.5, 1.6);
      else if (type === 'harvest') burst(p.x, 0.85, p.z, 0xffd53b, 18, 2.4, 2.8);
      else burst(p.x, 0.5, p.z, 0x62d656, 10, 1.3, 1.8);
    }
    function fxHen(pt, type) {
      var ho = henObjs[pt]; if (!ho) return;
      ho.hop = 1.0;
      burst(ho.x, 1.0, ho.z, type === 'egg' ? 0xffd53b : 0xff7aa8, 14, 1.9, 2.2);
    }

    /* ---------- Quản lý nhãn nổi HTML bám 3D ---------- */
    function ensureLabel(key, cls, html, onClick) {
      var L = labels[key];
      if (!L) {
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'yf3-lbl ' + cls;
        L = labels[key] = { el: el, cls: cls, html: '', x: 0, y: 0, z: 0, show: true, onClick: onClick };
        el.addEventListener('click', function (e) { e.stopPropagation(); L.onClick && L.onClick(); });
        labelLayer.appendChild(el);
      }
      if (L.cls !== cls) { L.el.className = 'yf3-lbl ' + cls; L.cls = cls; }
      if (L.html !== html) { L.el.innerHTML = html; L.html = html; }
      L.onClick = onClick;
      L._used = true;
      return L;
    }
    function pruneLabels() {
      Object.keys(labels).forEach(function (k) {
        if (!labels[k]._used) {
          labels[k].el.remove();
          delete labels[k];
        } else {
          labels[k]._used = false;
        }
      });
    }

    /* ---------- Đồng bộ trạng thái Farm -> 3D ---------- */
    function pickHenSpot(isSleep, idx, initial) {
      if (isSleep) {
        var ang = (idx % 6) * 0.58 - 1.15;
        return {
          x: Math.max(1.5, Math.min(6.4, COOP_POS.x + Math.sin(ang) * 2.1)),
          z: Math.max(-2.0, Math.min(1.8, COOP_POS.z + 2.3 + Math.cos(ang) * 1.15))
        };
      }
      if (initial) {
        // Rải đều đàn gà trên lưới thoáng khắp bãi cỏ phải & trước sân để không chồng lên nhau
        var col = idx % 3, row = Math.floor(idx / 3);
        return {
          x: Math.min(6.5, 1.1 + col * 2.4 + (row % 2) * 0.5 + (Math.random() - 0.5) * 0.45),
          z: Math.min(4.7, -1.0 + row * 1.85 + (Math.random() - 0.5) * 0.45)
        };
      }
      return {
        x: 0.7 + Math.random() * 5.9,
        z: -1.3 + Math.random() * 6.0
      };
    }

    function sync(snap) {
      // 1. Luống cây
      var nPlots = snap.plots.length;
      while (plotObjs.length < nPlots && plotObjs.length < PLOT_POS.length) {
        var po = buildPlotSlot(THREE, M, plotObjs.length);
        plotsGroup.add(po.group);
        plotObjs.push(po);
      }
      for (var i = 0; i < plotObjs.length; i++) {
        var pObj = plotObjs[i], pd = snap.plots[i];
        pObj.group.visible = i < nPlots;
        if (i >= nPlots) continue;
        var sig = pd.state + '|' + (pd.crop || '') + '|' + (pd.st || 0);
        if (pObj.sig !== sig) {
          pObj.sig = sig;
          var wet = pd.state !== 'empty' && pd.state !== 'thirsty';
          pObj.soil.material = wet ? M.soilWet : M.soilDry;
          pObj.mound.material = wet ? M.soilWet : M.soilDry;
          while (pObj.cropHolder.children.length) pObj.cropHolder.remove(pObj.cropHolder.children[0]);
          var cm = buildCropModel(THREE, M, pd.crop, pd.st, pd.state);
          cm.traverse(function (o) { if (o.isMesh) o.userData = { kind: 'plot', idx: i }; });
          pObj.cropHolder.add(cm);
        }
        pObj.drop.visible = (pd.state === 'due' || pd.state === 'thirsty');
        pObj.ring.visible = (pd.state === 'ripe');

        // Nhãn nổi cho ô đất
        var lCls = 'p-' + pd.state, lTxt = '';
        if (pd.state === 'due' || pd.state === 'thirsty') lTxt = '💧 Water';
        else if (pd.state === 'ripe') lTxt = '🧺 Harvest';
        else if (pd.state === 'wait') lTxt = '⏳ ' + pd.leftText;
        else lTxt = '＋ Plant';
        var lp = pObj.group.position;
        var plab = ensureLabel('p:' + i, lCls, lTxt, (function (ix) { return function () { cb.onPlot && cb.onPlot(ix); }; })(i));
        plab.x = lp.x; plab.y = pd.state === 'empty' ? 0.55 : 1.3; plab.z = lp.z;
        plab.show = labelsOn || pd.state === 'due' || pd.state === 'thirsty' || pd.state === 'ripe';
      }

      // 2. Đàn gà ngữ pháp (thả rông đi lại trong sân!)
      var activePts = {};
      snap.hens.forEach(function (hd, idx) {
        activePts[hd.pt] = true;
        var ho = henObjs[hd.pt];
        if (!ho || ho.isGold !== !!hd.gold) {
          if (ho) hensGroup.remove(ho.mesh.root);
          var mesh = buildHenMesh(THREE, M, idx, !!hd.gold);
          mesh.root.traverse(function (o) { if (o.isMesh) o.userData = { kind: 'hen', pt: hd.pt }; });
          hensGroup.add(mesh.root);
          var sp = ho ? { x: ho.x, z: ho.z } : pickHenSpot(hd.full, idx, true);
          ho = henObjs[hd.pt] = {
            pt: hd.pt, idx: idx, isGold: !!hd.gold, mesh: mesh, data: hd,
            x: sp.x, z: sp.z, tx: sp.x, tz: sp.z, rotY: Math.random() * Math.PI * 2,
            mode: hd.full ? 'sleep' : 'idle', timer: 1.0 + Math.random() * 2.5,
            phase: Math.random() * 6.28, hop: 0
          };
          mesh.root.position.set(ho.x, 0, ho.z);
        }
        ho.data = hd;
        if (hd.full && ho.mode !== 'sleep') {
          var slSpot = pickHenSpot(true, idx);
          ho.tx = slSpot.x; ho.tz = slSpot.z; ho.mode = 'walk'; ho.toSleep = true;
        } else if (!hd.full && ho.mode === 'sleep') {
          ho.mode = 'idle'; ho.timer = 0.6; ho.toSleep = false;
        }

        // Nhãn nổi trên đầu gà (chạm vào để cho ăn ngay!)
        var badge = hd.gold ? '✨ ' : hd.full ? '😴 ' : hd.cool ? '⏳ ' : '🌾 ';
        var hCls = 'hen' + (hd.gold ? ' gold' : '') + (hd.full ? ' full' : hd.cool ? ' cool' : ' hungry');
        var shortName = hd.name.length > 15 ? hd.name.slice(0, 14) + '…' : hd.name;
        var hlab = ensureLabel('h:' + hd.pt, hCls, badge + shortName, (function (pt) { return function () { cb.onHen && cb.onHen(pt); }; })(hd.pt));
        hlab.x = ho.x; hlab.y = 1.48; hlab.z = ho.z;
        hlab.show = labelsOn || (!hd.full && !hd.cool);

        // Trứng 3D nếu gà đã đẻ
        if (hd.egg > 0) {
          var eo = eggObjs[hd.pt];
          if (!eo || eo.isGold !== !!hd.gold) {
            if (eo) eggsGroup.remove(eo.group);
            var eg = new THREE.Group();
            var nest = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 6, 12), M.straw);
            nest.rotation.x = Math.PI / 2; nest.position.y = 0.07; eg.add(nest);
            var eggM = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), hd.gold ? M.eggGold : M.eggWhite);
            eggM.scale.set(0.84, 1.18, 0.84); eggM.position.y = 0.24; eggM.castShadow = true; eg.add(eggM);
            var eHit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 7, 6), new THREE.MeshBasicMaterial({ visible: false }));
            eHit.position.y = 0.28; eg.add(eHit);
            eg.traverse(function (o) { if (o.isMesh) o.userData = { kind: 'egg', pt: hd.pt }; });
            // Xếp trứng cạnh ổ rơm gần chuồng gà
            var ex = COOP_POS.x - 1.5 + (idx % 4) * 0.72, ez = COOP_POS.z + 1.55 + Math.floor(idx / 4) * 0.65;
            eg.position.set(ex, 0, ez);
            eggsGroup.add(eg);
            eo = eggObjs[hd.pt] = { group: eg, eggM: eggM, isGold: !!hd.gold, x: ex, z: ez };
          }
          var elab = ensureLabel('e:' + hd.pt, 'egg' + (hd.gold ? ' gold' : ''), (hd.gold ? '🌟' : '🥚') + ' ×' + hd.egg,
            (function (pt) { return function () { cb.onEgg && cb.onEgg(pt); }; })(hd.pt));
          elab.x = eo.x; elab.y = 0.88; elab.z = eo.z; elab.show = true;
        } else if (eggObjs[hd.pt]) {
          eggsGroup.remove(eggObjs[hd.pt].group);
          delete eggObjs[hd.pt];
        }
      });

      // Xoá gà nếu không còn trong danh sách
      Object.keys(henObjs).forEach(function (k) {
        if (!activePts[k]) { hensGroup.remove(henObjs[k].mesh.root); delete henObjs[k]; }
      });
      Object.keys(eggObjs).forEach(function (k) {
        if (!activePts[k]) { eggsGroup.remove(eggObjs[k].group); delete eggObjs[k]; }
      });

      // 3. Đồ trang trí 3D đã mua ở Shop
      var owned = {};
      (snap.decor || []).forEach(function (id) {
        owned[id] = true;
        if (!decorObjs[id]) {
          var dm = buildDecor(THREE, M, id);
          decorGroup.add(dm);
          decorObjs[id] = dm;
        }
      });
      Object.keys(decorObjs).forEach(function (id) {
        if (!owned[id]) { decorGroup.remove(decorObjs[id]); delete decorObjs[id]; }
      });

      pruneLabels();
    }

    /* ---------- Vòng lặp Animation 60fps ---------- */
    var running = true, raf = 0, lastT = performance.now(), elapsed = 0;
    var tmpV = new THREE.Vector3();

    function stepHens(dt) {
      var keys = Object.keys(henObjs);
      for (var i = 0; i < keys.length; i++) {
        var h = henObjs[keys[i]], m = h.mesh;
        h.timer -= dt;
        h.phase += dt;

        // Nhảy vui khi vừa chạm / cho ăn
        var hopY = 0;
        if (h.hop > 0) {
          h.hop = Math.max(0, h.hop - dt * 2.4);
          hopY = Math.sin(h.hop * Math.PI) * 0.52;
        }

        if (h.mode === 'walk' || h.mode === 'rush') {
          var dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
          var spd = h.mode === 'rush' ? 2.55 : 1.25;
          if (d < 0.16 || h.timer <= 0) {
            if (h.toSleep) { h.mode = 'sleep'; h.toSleep = false; h.timer = 99; }
            else { h.mode = Math.random() < 0.58 ? 'peck' : 'idle'; h.timer = 1.6 + Math.random() * 2.4; }
          } else {
            var step = Math.min(d, spd * dt);
            h.x += (dx / d) * step;
            h.z += (dz / d) * step;
            // Đẩy nhẹ tránh dẫm nhau (giữ khoảng cách thoáng để rõ từng con gà)
            for (var j = 0; j < keys.length; j++) {
              if (j === i) continue;
              var o = henObjs[keys[j]];
              var sx = h.x - o.x, sz = h.z - o.z, sd = Math.hypot(sx, sz);
              if (sd > 0.001 && sd < 1.48) {
                h.x += (sx / sd) * dt * 1.35;
                h.z += (sz / sd) * dt * 1.35;
              }
            }
            h.x = Math.max(0.35, Math.min(6.7, h.x));
            h.z = Math.max(-2.1, Math.min(4.8, h.z));

            var targetRot = Math.atan2(dx, dz);
            var diff = targetRot - h.rotY;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            h.rotY += diff * Math.min(1, dt * 8);

            // Bước lạch bạch + vỗ cánh nhẹ
            var walkFreq = h.mode === 'rush' ? 16 : 11;
            var sw = Math.sin(elapsed * walkFreq + h.idx);
            m.legL.rotation.x = sw * 0.65;
            m.legR.rotation.x = -sw * 0.65;
            m.bodyPivot.position.y = hopY + Math.abs(sw) * 0.07;
            m.torso.rotation.z = sw * 0.09;
            m.torso.rotation.x = 0.08;
            m.wingL.rotation.z = 0.18 + Math.abs(sw) * 0.3;
            m.wingR.rotation.z = -0.18 - Math.abs(sw) * 0.3;
            m.head.rotation.x = 0;
          }
        } else if (h.mode === 'peck') {
          var pk = Math.max(0, Math.sin(elapsed * 9.5 + h.idx));
          m.legL.rotation.x = 0; m.legR.rotation.x = 0;
          m.bodyPivot.position.y = hopY;
          m.torso.rotation.z = 0;
          m.torso.rotation.x = 0.25 + pk * 0.42;
          m.head.rotation.x = pk * 0.35;
          m.wingL.rotation.z = 0.08; m.wingR.rotation.z = -0.08;
          if (h.timer <= 0) {
            var next = pickHenSpot(false, h.idx);
            h.tx = next.x; h.tz = next.z; h.mode = 'walk'; h.timer = 4.5 + Math.random() * 3.5;
          }
        } else if (h.mode === 'sleep') {
          m.legL.rotation.x = 0; m.legR.rotation.x = 0;
          m.bodyPivot.position.y = hopY - 0.18 + Math.sin(elapsed * 2.2 + h.idx) * 0.02;
          m.torso.rotation.z = 0;
          m.torso.rotation.x = 0.18;
          m.head.rotation.x = 0.35;
          m.wingL.rotation.z = 0.04; m.wingR.rotation.z = -0.04;
        } else {
          // idle: thở nhẹ & ngó nghiêng
          m.legL.rotation.x = 0; m.legR.rotation.x = 0;
          m.bodyPivot.position.y = hopY + Math.sin(elapsed * 3.2 + h.idx) * 0.025;
          m.torso.rotation.z = 0; m.torso.rotation.x = 0;
          m.head.rotation.y = Math.sin(elapsed * 1.4 + h.idx * 2) * 0.35;
          m.head.rotation.x = 0;
          m.wingL.rotation.z = 0.06; m.wingR.rotation.z = -0.06;
          if (h.timer <= 0 && !h.data.cool) {
            var sp2 = pickHenSpot(false, h.idx);
            h.tx = sp2.x; h.tz = sp2.z; h.mode = 'walk'; h.timer = 4.0 + Math.random() * 4.0;
          }
        }

        m.root.position.set(h.x, 0, h.z);
        m.root.rotation.y = h.rotY;

        // Cập nhật vị trí nhãn nổi đi theo gà (nâng cao hơn đầu để không che mặt gà)
        var hl = labels['h:' + h.pt];
        if (hl) { hl.x = h.x; hl.y = (h.mode === 'sleep' ? 1.25 : 1.62) + hopY; hl.z = h.z; }
      }
    }

    function updateLabels() {
      var cw = container.clientWidth || 1, ch = container.clientHeight || 1;
      var placed = [];
      Object.keys(labels).forEach(function (k) {
        var L = labels[k];
        if (!L.show) { L.el.style.display = 'none'; return; }
        tmpV.set(L.x, L.y, L.z).project(camera);
        if (tmpV.z > 1) { L.el.style.display = 'none'; return; }
        var sx = (tmpV.x * 0.5 + 0.5) * cw;
        var sy = (-tmpV.y * 0.5 + 0.5) * ch;
        if (sx < -40 || sx > cw + 40 || sy < -30 || sy > ch + 30) {
          L.el.style.display = 'none'; return;
        }
        placed.push({ L: L, sx: sx, sy: sy, depth: tmpV.z, isHen: k.indexOf('h:') === 0 });
      });
      // Xếp z-index theo độ gần camera + tách nhẹ các nhãn gà tránh đè chữ nhau
      placed.sort(function (a, b) { return a.depth - b.depth; });
      for (var i = 0; i < placed.length; i++) {
        var p = placed[i];
        if (p.isHen) {
          for (var j = 0; j < i; j++) {
            var q = placed[j];
            if (!q.isHen) continue;
            if (Math.abs(p.sx - q.sx) < 92 && Math.abs(p.sy - q.sy) < 22) {
              p.sy = q.sy - 23;
            }
          }
        }
        p.L.el.style.display = '';
        p.L.el.style.zIndex = String(200 - i);
        p.L.el.style.transform = 'translate3d(' + Math.round(p.sx) + 'px,' + Math.round(p.sy) + 'px,0) translate(-50%,-100%)';
      }
    }

    function animate(nowMs) {
      if (!running) return;
      raf = requestAnimationFrame(animate);
      var dt = Math.min(0.05, (nowMs - lastT) / 1000);
      lastT = nowMs; elapsed += dt;

      updateCamera(dt);
      stepHens(dt);

      // Mây trôi
      for (var c = 0; c < clouds.length; c++) {
        clouds[c].position.x += clouds[c].userData.speed * dt;
        if (clouds[c].position.x > 19) clouds[c].position.x = -19;
      }

      // Bướm bay vỗ cánh
      for (var b = 0; b < butterflies.length; b++) {
        var bf = butterflies[b], u = bf.userData;
        var a = elapsed * u.spd + u.ph;
        bf.position.set(u.cx + Math.cos(a) * u.r, 1.55 + Math.sin(a * 2.4) * 0.35, u.cz + Math.sin(a) * u.r * 0.75);
        bf.rotation.y = -a;
        var fl = Math.sin(elapsed * 18 + b) * 0.7;
        u.wl.rotation.z = fl; u.wr.rotation.z = -fl;
      }

      // Cây đung đưa nhẹ & hiệu ứng tưới/chín
      for (var p = 0; p < plotObjs.length; p++) {
        var po = plotObjs[p];
        if (!po.group.visible) continue;
        po.cropHolder.rotation.z = Math.sin(elapsed * 2.1 + p) * 0.035;
        if (po.bounce > 0) {
          po.bounce = Math.max(0, po.bounce - dt * 2.8);
          var sc = 1 + Math.sin(po.bounce * Math.PI) * 0.22;
          po.cropHolder.scale.set(sc, sc, sc);
        } else {
          po.cropHolder.scale.set(1, 1, 1);
        }
        if (po.drop.visible) {
          po.drop.position.y = 1.35 + Math.sin(elapsed * 4.2 + p) * 0.14;
          po.drop.rotation.y = elapsed * 1.4;
        }
        if (po.ring.visible) {
          po.ring.rotation.z = elapsed * 1.2;
          var rs = 1 + Math.sin(elapsed * 3.5) * 0.05;
          po.ring.scale.set(rs, rs, 1);
        }
      }

      // Trứng nhấp nhô nhẹ
      Object.keys(eggObjs).forEach(function (k, idx) {
        var eo = eggObjs[k];
        eo.eggM.position.y = 0.24 + Math.abs(Math.sin(elapsed * 3.4 + idx)) * 0.08;
      });

      // Đồ trang trí động (cối xay quay cánh, ong bay quanh tổ)
      if (decorObjs.mill && decorObjs.mill.userData.spin) {
        decorObjs.mill.userData.spin.rotation.z -= dt * 0.95;
      }
      if (decorObjs.hive && decorObjs.hive.userData.bees) {
        decorObjs.hive.userData.bees.rotation.y += dt * 2.2;
      }

      // Hạt thóc rơi xuống cỏ
      for (var ci2 = cornBits.length - 1; ci2 >= 0; ci2--) {
        var cb2 = cornBits[ci2];
        cb2.life -= dt;
        if (cb2.mesh.position.y > 0.07) {
          cb2.vy -= 9.5 * dt;
          cb2.mesh.position.y = Math.max(0.07, cb2.mesh.position.y + cb2.vy * dt);
        }
        if (cb2.life <= 0) { fxGroup.remove(cb2.mesh); cornBits.splice(ci2, 1); }
      }

      // Hạt hiệu ứng 3D
      for (var pi = particles.length - 1; pi >= 0; pi--) {
        var pt = particles[pi];
        pt.life -= dt;
        pt.vy -= 6.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        var s = Math.max(0.01, pt.life / pt.max);
        pt.mesh.scale.setScalar(s);
        if (pt.life <= 0) { fxGroup.remove(pt.mesh); particles.splice(pi, 1); }
      }

      renderer.render(scene, camera);
      updateLabels();
    }

    function resize() {
      var nw = container.clientWidth, nh = container.clientHeight;
      if (!nw || !nh) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }
    window.addEventListener('resize', resize);

    function setLabels(on) { labelsOn = !!on; }

    function dispose() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
      renderer.domElement.remove();
      labelLayer.remove();
    }

    raf = requestAnimationFrame(animate);

    return {
      sync: sync,
      focus: focus,
      resize: resize,
      fxPlot: fxPlot,
      fxHen: fxHen,
      tossCorn: function () { tossCorn(2.8 + (Math.random() - 0.5) * 2.2, 1.0 + (Math.random() - 0.5) * 2.0); },
      setLabels: setLabels,
      dispose: dispose
    };
  }

  window.YumiFarm3D = { isSupported: isSupported, create: create };
})();
