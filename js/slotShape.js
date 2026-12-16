import { addCadLine, degToRad } from './cadUtils.js';

export function addSlot(width, length, segments = 32, rotation = 0) {
  const segs = segments < 1 ? 32 : segments;
  const rotDeg = parseFloat(rotation) || 0;
  const radius = width * 0.5;
  const halfLen = length * 0.5;

  const leftArc = new THREE.CircleGeometry(radius, segs, degToRad(90), Math.PI);
  leftArc.translate(-halfLen, 0, 0);
  leftArc.vertices.shift();

  const rightArc = new THREE.CircleGeometry(radius, segs, degToRad(270), Math.PI);
  rightArc.translate(halfLen, 0, 0);
  rightArc.vertices.shift();

  const vertices = leftArc.vertices.concat(rightArc.vertices);

  if (rotDeg !== 0) {
    const rotMatrix = new THREE.Matrix4().makeRotationZ(degToRad(rotDeg));
    vertices.forEach((v) => v.applyMatrix4(rotMatrix));
  }

  addCadLine(vertices, 'Slot');
}

export const SHAPE_SLOT_CONFIG = {
  id: 'addShapeSlot',
  title: 'Slot',
  submitId: 'CreateSlot',
  fields: [
    { type: 'number', id: 'SlotSeg', label: 'Segments:', value: 32, min: 0 },
    { type: 'number', id: 'SlotWdth', label: 'Width:', value: 10, append: 'mm', min: 0 },
    { type: 'number', id: 'SlotLgth', label: 'Length:', value: 50, append: 'mm', min: 0 },
    { type: 'number', id: 'SlotRot', label: 'Rotation:', value: 0, append: 'deg', min: -360, max: 360 }
  ],
  onSubmit: function () {
    const segments = parseInt($('#SlotSeg').val(), 10);
    const width = parseFloat($('#SlotWdth').val());
    const length = parseFloat($('#SlotLgth').val());
    const rotation = parseFloat($('#SlotRot').val());

    addSlot(width, length, segments, rotation);
  }
};