import { addCadLine, degToRad } from './cadUtils.js';

export function addStar(points, outRad, inrRad, degree = 360, incOrg = false) {
  const vertices = [];
  const inc = degToRad(degree / points);
  const round = (val) => Math.round(val * 1000) / 1000;

  for (let i = 0; i < points; i++) {
    const outerAngle = inc * i;
    const innerAngle = outerAngle + inc * 0.5;
    vertices.push(new THREE.Vector3(round(outRad * Math.cos(outerAngle)), round(outRad * Math.sin(outerAngle)), 0));
    vertices.push(new THREE.Vector3(round(inrRad * Math.cos(innerAngle)), round(inrRad * Math.sin(innerAngle)), 0));
  }

  if (degree < 360) {
    const endAngle = inc * points;
    vertices.push(new THREE.Vector3(round(outRad * Math.cos(endAngle)), round(outRad * Math.sin(endAngle)), 0));

    if (degree !== 180 && incOrg) {
      vertices.push(new THREE.Vector3(0, 0, 0));
    }
  }

  addCadLine(vertices, "star");
}

export const SHAPE_STAR_CONFIG = {
    id: 'addShapeStar',
    title: 'Star',
    submitId: 'CreateStar',
    fields: [
      { type: 'number', id: 'starPnts', label: 'Points:', value: 5, min: 0 },
      { type: 'number', id: 'starORad', label: 'Outer Rad:', value: 100, append: 'mm', min: 0 },
      { type: 'number', id: 'starIRad', label: 'Inner Rad:', value: 50, append: 'mm', min: 0 },
      { type: 'number', id: 'starDeg', label: 'Degree:', value: 360, append: 'deg', min: 0, max: 360 },
      { type: 'checkbox', id: 'starIncOrg', label: 'Open Profiles Include Origin.' }
    ],
    onSubmit: function() {
      const points = parseInt($("#starPnts").val(), 10);
      var outRad = $("#starORad").val();
      var inrRad = $("#starIRad").val();
      var degree = $("#starDeg").val();
      var incOrg = $("#starIncOrg").is(":checked");
      addStar(points, outRad, inrRad, degree, incOrg);
    }
};