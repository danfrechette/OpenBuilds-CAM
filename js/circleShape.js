// circleShape.js
import { addCadLine, degToRad } from './cadUtils.js';

export function addCircle(
  radius,
  segments = 32,
  degree = 360,
  incOrg = false,
  skipRefresh = false,
  rotation = 0
) {
  const segs = segments < 1 ? 32 : segments;
  const deg = parseFloat(degree);
  const arcDeg = Number.isNaN(deg) ? 360 : deg;
  const rotDeg = parseFloat(rotation) || 0;

  const geometry = new THREE.CircleGeometry(radius, segs, 0, degToRad(arcDeg));
  if (arcDeg === 360 || !incOrg) {
    geometry.vertices.shift();
  }

  if (rotDeg !== 0) {
    const rotMatrix = new THREE.Matrix4().makeRotationZ(degToRad(rotDeg));
    geometry.vertices.forEach((v) => v.applyMatrix4(rotMatrix));
  }

  addCadLine(geometry.vertices, 'circle', skipRefresh);
}

export const SHAPE_CIRCLE_CONFIG = {
  id: 'addShapeCircle',
  title: 'Circle',
  submitId: 'CreateCircle',
  fields: [
    { type: 'number', id: 'circleRadius', label: 'Radius', value: 10, append: 'mm' },
    { type: 'number', id: 'circleSegments', label: 'Segments', value: 32, note: 'Segments determines the smoothness of the circle, as circles are processed as Polylines' },
    { type: 'number', id: 'circleDeg', label: 'Degrees', value: 360, append: 'deg', min: 0, max: 360 },
    { type: 'number', id: 'circleRotation', label: 'Rotation', value: 0, append: 'deg', min: -360, max: 360 },
    { type: 'checkbox', id: 'circleIncOrg', label: 'Open Profiles Include Origin.' }
  ],
  onSubmit() {
    const radius = parseFloat($('#circleRadius').val());
    const segments = parseInt($('#circleSegments').val(), 10);
    const degree = parseFloat($('#circleDeg').val());
    const rotation = parseFloat($('#circleRotation').val());
    const incOrg = $('#circleIncOrg').is(':checked');

    addCircle(radius, segments, degree, incOrg, false, rotation);
  }
};