// circleShape.js
import { addCadLine, degToRad } from './cadUtils.js';

export function addCircle(radius, segments = 32, degree = 360, incOrg = false, skipRefresh = false) {
  const segs = segments < 1 ? 32 : segments;
  const deg = parseFloat(degree) || 360;

  const geometry = new THREE.CircleGeometry(radius, segs, 0, degToRad(deg));
  if (deg === 360 || !incOrg) {
    geometry.vertices.shift();
  }

  addCadLine(geometry.vertices, "circle", skipRefresh);
}

export const SHAPE_CIRCLE_CONFIG = {
  id: 'addShapeCircle',
  title: 'Circle',
  submitId: 'CreateCircle',
  fields: [
    { type: 'number', id: 'circleRadius', label: 'Radius', value: 10, append: 'mm' },
    { type: 'number', id: 'circleSegments', label: 'Segments', value: 32, note: 'Segments determines the smoothness of the circle, as circles are processed as Polylines' },
    { type: 'number', id: 'circleDeg', label: 'Degrees', value: 360, append: 'deg', min: 0, max: 360 },
    { type: 'checkbox', id: 'circleIncOrg', label: 'Open Profiles Include Origin.' }
  ],
  onSubmit() {
    const radius = parseFloat($("#circleRadius").val());
    const segments = parseInt($("#circleSegments").val(), 10);
    const degree = parseFloat($("#circleDeg").val());
    const incOrg = $("#circleIncOrg").is(":checked");

    addCircle(radius, segments, degree, incOrg);
  }
};
