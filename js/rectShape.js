// rectShape.js
import { addCadLine, degToRad } from './cadUtils.js';

export function addRect(width, height, rotationDegrees = 0) {
  const vertices = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, height, 0),
    new THREE.Vector3(width, height, 0),
    new THREE.Vector3(width, 0, 0)
  ];

  // Rotate vertices around the Z-axis (origin 0,0,0) if rotation is provided
  if (rotationDegrees !== 0) {
    const angleRad = degToRad(rotationDegrees);
    const zAxis = new THREE.Vector3(0, 0, 1);

    vertices.forEach((v) => {
      v.applyAxisAngle(zAxis, angleRad);
    });
  }

  addCadLine(vertices, "rectangle");
}

export const SHAPE_RECT_CONFIG = {
  id: 'addShapeRect',
  title: 'Rectangle',
  submitId: 'CreateRect',
  fields: [
    { type: 'number', id: 'rectX', label: 'Width', value: 100, append: 'mm' },
    { type: 'number', id: 'rectY', label: 'Height', value: 50, append: 'mm' },
    { type: 'number', id: 'rectRot', label: 'Rotation', value: 0, append: 'deg' }
  ],
  onSubmit() {
    const width = parseFloat($("#rectX").val());
    const height = parseFloat($("#rectY").val());
    const rotation = parseFloat($("#rectRot").val()) || 0;

    addRect(width, height, rotation);
  }
};