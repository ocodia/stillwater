import * as T from '../assets/vendor/three.module.js';

const { clamp, lerp } = T.MathUtils;
const flankSpots = [
 [.15, .08, .022], [.24, .15, .025], [.34, .10, .025], [.44, .16, .021],
 [.54, .09, .028], [.63, .16, .022], [.72, .11, .021], [.81, .06, .020],
 [.21, -.04, .019], [.33, -.02, .025], [.45, -.065, .024], [.57, -.026, .026],
 [.69, -.058, .023], [.76, -.008, .018], [.37, -.13, .018], [.61, -.117, .018],
];

function createScalePattern() {
 const width = 128, height = 128;
 const pixels = new Uint8Array(width * height * 4);
 const back = new T.Color('#5b5035'), flank = new T.Color('#b18950'), belly = new T.Color('#e5cda2');
 const halo = new T.Color('#e2ba81'), red = new T.Color('#963b2c'), dark = new T.Color('#443329');
 const colour = new T.Color();
 for (let y = 0; y < height; y++) {
  const along = y / (height - 1);
  for (let x = 0; x < width; x++) {
   const elevation = -Math.sin(x / (width - 1) * Math.PI * 2);
   const flankAngle = Math.asin(elevation) / (Math.PI * 2);
   colour.copy(flank).lerp(elevation > 0 ? back : belly, Math.abs(elevation));
   for (const [spotX, spotAngle, radius] of flankSpots) {
    const distance = Math.hypot(along - spotX, (flankAngle - spotAngle) * 1.25);
    if (distance >= radius * 1.28) continue;
    colour.lerp(halo, .8);
    colour.lerp(spotAngle < 0 ? red : dark, clamp((radius - distance) * 170, 0, 1));
    break;
   }
   const offset = (y * width + x) * 4;
   // DataTexture uses linear components by default.
   pixels[offset] = colour.r * 255;
   pixels[offset + 1] = colour.g * 255;
   pixels[offset + 2] = colour.b * 255;
   pixels[offset + 3] = 255;
  }
 }
 const pattern = new T.DataTexture(pixels, width, height);
 pattern.generateMipmaps = true;
 pattern.minFilter = T.LinearMipmapLinearFilter;
 pattern.magFilter = T.LinearFilter;
 pattern.needsUpdate = true;
 return pattern;
}

export function createTrout(scene) {
 const model = new T.Group();
 model.name = 'Brown trout';
 model.visible = false;
 scene.add(model);

 // The nose sits at the local origin and the body extends along -X.
 const profile = [
  [0, -.81], [.032, -.79], [.039, -.69], [.064, -.58], [.100, -.45],
  [.116, -.32], [.102, -.21], [.076, -.11], [.042, -.034], [0, 0],
 ];
 const body = new T.LatheGeometry(profile.map(([radius, x]) => new T.Vector2(radius, x)), 20);
 body.rotateZ(-Math.PI / 2).scale(1, 1, .67);
 const uv = body.attributes.uv;
 for (let i = 0; i < uv.count; i++) uv.setY(i, 1 + body.attributes.position.getX(i) / .81);

 const skin = new T.MeshStandardMaterial({ map: createScalePattern(), roughness: .82 });
 const finMaterial = new T.MeshStandardMaterial({ color: '#8c643a', roughness: .86, side: T.DoubleSide });
 const flexible = [];
 function flexiblePart(geometry, material) {
  const position = geometry.attributes.position;
  flexible.push({ geometry, rest: position.array.slice() });
  position.setUsage(T.DynamicDrawUsage);
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += .16;
  const mesh = new T.Mesh(geometry, material);
  model.add(mesh);
  return mesh;
 }
 flexiblePart(body, skin).name = 'Trout body';

 function fin(points, tilt = 0, height = 0, side = 0) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const geometry = new T.ShapeGeometry(shape).rotateX(tilt).translate(0, height, side);
  return flexiblePart(geometry, finMaterial);
 }
 fin([[-.76, -.022], [-.99, -.13], [-1, -.066], [-.957, 0], [-1, .073], [-.99, .13], [-.76, .025]]).name = 'Trout tail';
 fin([[-.285, .094], [-.404, .229], [-.459, .207], [-.507, .086]]);
 fin([[-.588, .057], [-.666, .117], [-.704, .091], [-.715, .035]]);
 fin([[-.529, -.072], [-.621, -.157], [-.663, -.138], [-.68, -.042]]);
 for (const side of [-1, 1]) {
  fin([[-.227, 0], [-.346, -.105], [-.399, -.097], [-.361, -.009]], -side * .56, -.037, side * .052);
 }

 const eye = new T.SphereGeometry(1, 10, 6);
 const iris = new T.MeshStandardMaterial({ color: '#b7863c', roughness: .74 });
 const pupil = new T.MeshStandardMaterial({ color: '#241c16', roughness: .58 });
 for (const side of [-1, 1]) {
  const surround = new T.Mesh(eye, iris);
  const centre = new T.Mesh(eye, pupil);
  surround.position.set(-.126, .026, side * .049);
  surround.scale.set(.026, .025, .019);
  centre.position.set(-.122, .026, side * .063);
  centre.scale.set(.014, .015, .010);
  model.add(surround, centre);
 }

 function swim(phase, effort) {
  // Bend along the spine, with the largest displacement at the tail.
  for (const { geometry, rest } of flexible) {
   const position = geometry.attributes.position;
   for (let i = 0; i < position.count; i++) {
    const x = rest[i * 3];
    const bend = clamp((-x - .18) / .82, 0, 1) ** 2;
    const sway = Math.sin(phase + x * 6) * bend * lerp(.02, .15, effort);
    position.setZ(i, rest[i * 3 + 2] + sway);
   }
   position.needsUpdate = true;
   geometry.computeVertexNormals();
  }
 }

 return { model, swim };
}
