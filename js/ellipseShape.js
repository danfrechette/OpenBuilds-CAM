import { addCadLine, degToRad } from './cadUtils.js';

export function addEllipse(xRad, yRad, startAng = 0, endAng = 360, segments = 50, incOrg = false) {
  const clampedEnd = Math.min(endAng, 360);
  const curve = new THREE.EllipseCurve(0, 0, xRad, yRad, degToRad(startAng), degToRad(clampedEnd), false, 0);
  const vertices = curve.getPoints(segments).map((p) => new THREE.Vector3(p.x, p.y, 0));

  if ((clampedEnd < 360 || startAng > 0) && incOrg) {
    vertices.push(new THREE.Vector3(0, 0, 0));
  }

  addCadLine(vertices, "ellipse");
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
      { type: 'number', id: 'EllipseSeg', label: 'Segments:', value: 50, min: 3 },
      { type: 'checkbox', id: 'EllipseIncOrg', label: 'Open Profiles Include Origin.' }
    ],
    onSubmit: function() {
      var xRad = parseInt($("#EllipsexRad").val());
      var yRad =  parseFloat($("#EllipseyRad").val());
      var startAng =  parseFloat($("#EllipsestartAng").val());
      var endAng =  parseFloat($("#EllipseendAng").val());
      const segments = parseInt($("#EllipseSeg").val(), 10);
      var incOrg =  $("#EllipseIncOrg").is(":checked");

      addEllipse(xRad, yRad, startAng, endAng, segments, incOrg);
    }
};