import { addCadLine, degToRad } from './cadUtils.js';

export function addStar(points, outRad, inrRad, degree = 360, incOrg = false, rotation = 0) {
  const vertices = [];
  const deg = parseFloat(degree);
  const arcDeg = Number.isNaN(deg) ? 360 : deg;
  const rotDeg = parseFloat(rotation) || 0;
  const outerRadius = parseFloat(outRad);
  const innerRadius = parseFloat(inrRad);
  const inc = degToRad(arcDeg / points);
  const round = (val) => Math.round(val * 1000) / 1000;

  for (let i = 0; i < points; i++) {
    const outerAngle = inc * i;
    const innerAngle = outerAngle + inc * 0.5;
    vertices.push(new THREE.Vector3(round(outerRadius * Math.cos(outerAngle)), round(outerRadius * Math.sin(outerAngle)), 0));
    vertices.push(new THREE.Vector3(round(innerRadius * Math.cos(innerAngle)), round(innerRadius * Math.sin(innerAngle)), 0));
  }

  if (arcDeg < 360) {
    const endAngle = inc * points;
    vertices.push(new THREE.Vector3(round(outerRadius * Math.cos(endAngle)), round(outerRadius * Math.sin(endAngle)), 0));

    if (arcDeg !== 180 && incOrg) {
      vertices.push(new THREE.Vector3(0, 0, 0));
    }
  }

  if (rotDeg !== 0) {
    const rotMatrix = new THREE.Matrix4().makeRotationZ(degToRad(rotDeg));
    vertices.forEach((v) => v.applyMatrix4(rotMatrix));
  }

  addCadLine(vertices, 'star');
}

export function bindStarDegreeAutoOrigin() {
  const $deg = $('#starDeg');
  const $incOrg = $('#starIncOrg');
  if (!$deg.length || !$incOrg.length) return;

  let manualOverride = false;

  $deg.off('input.starOrigin change.starOrigin').on('input.starOrigin change.starOrigin', function () {
    manualOverride = false;
    const deg = parseFloat($(this).val());
    if (!Number.isNaN(deg) && deg < 360 && !manualOverride) {
      $incOrg.prop('checked', true);
    }
  });

  $incOrg.off('change.starOrigin').on('change.starOrigin', function () {
    manualOverride = true;
  });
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
    { type: 'number', id: 'starRotation', label: 'Rotation:', value: 0, append: 'deg', min: -360, max: 360 },
    { type: 'checkbox', id: 'starIncOrg', label: 'Open Profiles Include Origin.' }
  ],
  onSubmit: function () {
    const points = parseInt($('#starPnts').val(), 10);
    const outRad = parseFloat($('#starORad').val());
    const inrRad = parseFloat($('#starIRad').val());
    const degree = parseFloat($('#starDeg').val());
    const rotation = parseFloat($('#starRotation').val());
    const incOrg = $('#starIncOrg').is(':checked');

    addStar(points, outRad, inrRad, degree, incOrg, rotation);
  }
};
