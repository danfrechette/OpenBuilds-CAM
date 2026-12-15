// cadUtils.js
const CAD_LINE_MATERIAL = new THREE.LineBasicMaterial({ color: 0xffff00 });

export const degToRad = (deg) =>
  THREE.MathUtils?.degToRad ? THREE.MathUtils.degToRad(deg) : deg * (Math.PI / 180);

function closeLoop(vertices) {
  if (vertices.length > 0) {
    vertices.push(vertices[0].clone());
  }
  return vertices;
}

export function addCadLine(vertices, name, skipRefresh = false) {
  let fileObject = scene.getObjectByName("Internal CAD", true);
  const isNew = !fileObject;

  if (isNew) {
    fileObject = new THREE.Group();
  }

  const geometry = new THREE.Geometry();
  geometry.vertices = closeLoop(vertices);

  const line = new THREE.Line(geometry, CAD_LINE_MATERIAL);
  line.name = name;

  fileObject.add(line);
  fileObject.name = "Internal CAD" + Math.random();

  if (isNew) {
    objectsInScene.push(fileObject);
  }

  if (!skipRefresh) {
    setTimeout(() => {
      fillTree();
      changePositionToGeoTranslate();
      resetView();
    }, 250);
  }
}
