import * as T from "./three.module.js";
export function build() {
  const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    canvas = renderer.domElement,
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 3.8, -3.8, 0.01, 100),
    board = new T.Group(),
    chip = new T.Group();
  canvas.setAttribute("aria-label", "实体结构示意");
  canvas.style.width = "100%";
  canvas.style.height = "auto";
  renderer.setClearColor(0x162631);
  camera.position.set(0, 0, 20);
  scene.add(board);
  board.add(chip);
  scene.add(new T.HemisphereLight(0xfffaff, 0x899daa, 2));
  for (let [x, y, z, c] of [
    [-6, 9, 7, 0xffeee0],
    [6, -4, 4, 0x9fe0ff],
  ]) {
    const light = new T.DirectionalLight(c, 2);
    light.position.set(x, y, z);
    scene.add(light);
  }
  function mesh(g, m, p, x, y, z) {
    let a = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color: m, roughness: 0.5, metalness: 0.18 }),
    );
    a.position.set(x, y, z);
    p.add(a);
    return a;
  }
  function box(x, y, z, w, h, d, m, p = board) {
    return mesh(new T.BoxGeometry(w, h, d), m, p, x, y, z);
  }
  let pcb = box(0, 0, 0, 10, 4, 0.21, 0x075692);
  pcb.material.transparent = true;
  let gold = 0xe6b965,
    silver = 0xc9d2d6,
    black = 0x20252d;
  for (let dir of [-1, 1])
    for (let i = 0; i < 20; i++) {
      let x = (i - 9.5) * 0.48,
        y = dir * 1.56;
      box(x, y, -0.29, 0.43, 0.43, 0.36, black);
      box(x, y, -0.43, 0.115, 0.115, 1.31, gold);
      mesh(new T.TorusGeometry(0.144, 0.039, 6, 18), silver, board, x, y, 0.13);
      box(x, y * 0.7, 0.112, 0.024, 0.72, 0.01, 0x2989ad);
    }
  box(-4.64, 0, 0.4, 1.13, 1.23, 0.58, silver);
  box(-5.21, 0, 0.4, 0.03, 0.98, 0.34, black);
  box(-2.31, 0.53, 0.27, 1.26, 0.9, 0.28, 0xffbf20);
  for (let i = 0; i < 3; i++)
    for (let y of [0.34, 0.71])
      box(-2.72 + i * 0.4, y, 0.53, 0.12, 0.12, 0.56, gold);
  box(-2.31, -0.64, 0.26, 0.88, 0.84, 0.27, silver);
  mesh(
    new T.CylinderGeometry(0.28, 0.28, 0.27, 24),
    black,
    board,
    -2.31,
    -0.64,
    0.5,
  ).rotation.x = Math.PI / 2;
  box(1.86, 0, 0.35, 0.72, 1.8, 0.47, silver);
  box(2.93, 0, 0.26, 0.82, 1.26, 0.29, black);
  box(4.27, 0, 0.36, 0.43, 1.97, 0.45, black);
  for (let j = 0; j < 4; j++)
    box(4.71, (j - 1.5) * 0.5, 0.4, 1.75, 0.11, 0.11, silver);
  for (let y of [-0.72, 0.72])
    box(3.69, y, 0.23, 0.25, 0.46, 0.23, y < 0 ? 0x8febbb : 0xf65836);
  chip.rotation.z = Math.PI / 4;
  box(0, 0, 0.28, 1.52, 1.52, 0.3, black, chip);
  for (let i = 0; i < 12; i++)
    for (let d of [-1, 1]) {
      box((i - 5.5) * 0.12, d * 0.87, 0.2, 0.068, 0.34, 0.08, silver, chip);
      box(d * 0.87, (i - 5.5) * 0.12, 0.2, 0.34, 0.068, 0.08, silver, chip);
    }
  let label = document.createElement("canvas");
  label.width = 256;
  label.height = 256;
  let ctx = label.getContext("2d");
  ctx.fillStyle = "#252a31";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#b8bcc0";
  ctx.font = "bold 34px monospace";
  ctx.fillText("STM32", 30, 100);
  ctx.fillText("F103C8T6", 30, 151);
  let plane = mesh(new T.PlaneGeometry(1.4, 1.4), 0xffffff, chip, 0, 0, 0.436);
  plane.material.map = new T.CanvasTexture(label);
  plane.material.map.colorSpace = T.SRGBColorSpace;
  let ring = mesh(
    new T.TorusGeometry(0.26, 0.06, 8, 36),
    0xff5221,
    board,
    0,
    0,
    0.31,
  );
  ring.material.emissive.set(0xe83e0d);
  let trace = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xff9a5c }),
  );
  board.add(trace);
  function draw(s, [x, y]) {
    let w = s.quality === "高" ? 1700 : 1000;
    if (canvas.width !== w) renderer.setSize(w, (w * 7.6) / 12, false);
    chip.position.z = s.explode ? 2.45 : 0;
    pcb.material.opacity = s.xray ? 0.32 : 1;
    ring.position.x =
      s.pin === "SWD" ? 4.27 : Math.round((x - 7.1) / 4.1) * 0.48 - 4.56;
    ring.position.y = s.pin === "SWD" ? 0 : y > 50 ? -1.56 : 1.56;
    trace.visible = !!s.xray;
    trace.geometry.setFromPoints([
      new T.Vector3(0, 0, chip.position.z + 0.5),
      new T.Vector3(ring.position.x, 0, 0.45),
      ring.position,
    ]);
    board.rotation.set((s.tilt * Math.PI) / 180, 0, (-s.yaw * Math.PI) / 180);
    board.scale.setScalar(s.zoom / 100);
    renderer.render(scene, camera);
  }
  return { draw, canvas };
}
