import { addCadLine, degToRad } from './cadUtils.js';

export function addEllipse(
  xRad,
  yRad,
  startAng = 0,
  endAng = 360,
  segments = 50,
  incOrg = false,
  rotation = 0
) {
  const clampedEnd = Math.min(parseFloat(endAng) || 360, 360);
  const startDeg = parseFloat(startAng) || 0;
  const rotDeg = parseFloat(rotation) || 0;

  const curve = new THREE.EllipseCurve(0, 0, xRad, yRad, degToRad(startDeg), degToRad(clampedEnd), false, 0);
  const vertices = curve.getPoints(segments).map((p) => new THREE.Vector3(p.x, p.y, 0));

  if ((clampedEnd < 360 || startDeg > 0) && incOrg) {
    vertices.push(new THREE.Vector3(0, 0, 0));
  }

  if (rotDeg !== 0) {
    const rotMatrix = new THREE.Matrix4().makeRotationZ(degToRad(rotDeg));
    vertices.forEach((v) => v.applyMatrix4(rotMatrix));
  }

  addCadLine(vertices, 'ellipse');
}

export function bindEllipseAngleAutoOrigin() {
  const $startAng = $('#EllipsestartAng');
  const $endAng = $('#EllipseendAng');
  const $incOrg = $('#EllipseIncOrg');
  if (!$startAng.length || !$endAng.length || !$incOrg.length) return;

  let manualOverride = false;

  const syncOriginCheckbox = () => {
    const startDeg = parseFloat($startAng.val());
    const endDeg = parseFloat($endAng.val());
    const isOpenProfile =
      (!Number.isNaN(startDeg) && startDeg > 0) ||
      (!Number.isNaN(endDeg) && endDeg < 360);

    if (isOpenProfile && !manualOverride) {
      $incOrg.prop('checked', true);
    }
  };

  $startAng.off('input.ellipseOrigin change.ellipseOrigin').on('input.ellipseOrigin change.ellipseOrigin', () => {
    manualOverride = false;
    syncOriginCheckbox();
  });

  $endAng.off('input.ellipseOrigin change.ellipseOrigin').on('input.ellipseOrigin change.ellipseOrigin', () => {
    manualOverride = false;
    syncOriginCheckbox();
  });

  $incOrg.off('change.ellipseOrigin').on('change.ellipseOrigin', () => {
    manualOverride = true;
  });
}

export const SHAPE_ELLIPSE_CONFIG = {
  id: 'addShapeEllipse',
  title: 'Ellipse',
  submitId: 'CreateEllipse',
  fields: [
    { type: 'number', id: 'EllipsexRad', label: 'X Rad:', value: 32, append: 'mm', min: 0 },
    { type: 'number', id: 'EllipseyRad', label: 'Y Rad:', value: 100, append: 'mm', min: 0 },
    { type: 'number', id: 'EllipsestartAng', label: 'Start Ang:', value: 0, append: 'deg', min: 0, max: 360 },
    { type: 'number', id: 'EllipseendAng', label: 'End Ang:', value: 360, append: 'deg', min: 0, max: 360 },
    { type: 'number', id: 'EllipseRotation', label: 'Rotation:', value: 0, append: 'deg', min: -360, max: 360 },
    { type: 'number', id: 'EllipseSeg', label: 'Segments:', value: 50, min: 3 },
    { type: 'checkbox', id: 'EllipseIncOrg', label: 'Open Profiles Include Origin.' }
  ],
  onSubmit: function () {
    const xRad = parseFloat($('#EllipsexRad').val());
    const yRad = parseFloat($('#EllipseyRad').val());
    const startAng = parseFloat($('#EllipsestartAng').val());
    const endAng = parseFloat($('#EllipseendAng').val());
    const rotation = parseFloat($('#EllipseRotation').val());
    const segments = parseInt($('#EllipseSeg').val(), 10);
    const incOrg = $('#EllipseIncOrg').is(':checked');

    addEllipse(xRad, yRad, startAng, endAng, segments, incOrg, rotation);
  }
};