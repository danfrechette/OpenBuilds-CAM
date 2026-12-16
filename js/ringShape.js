import { addCadLine, degToRad } from './cadUtils.js';

export function addRing(
  outRad, 
  inrRad, 
  segments = 32, 
  degrees = 360,
  rotation = 0
) {
  
  if (degrees >= 360) {
    addCircle(outRad, segments, 360, false, true);
    addCircle(inrRad, segments, 360, false, false);
    return;
  }

  const geometry = new THREE.RingGeometry(outRad, inrRad, segments, 1, 0, degToRad(degrees));
  const half = geometry.vertices.length * 0.5;
  const vertices = geometry.vertices.slice(0, half).concat(geometry.vertices.slice(half).reverse());
  const rotDeg = parseFloat(rotation) || 0;
  
  if (rotDeg !== 0) {
    const rotMatrix = new THREE.Matrix4().makeRotationZ(degToRad(rotDeg));
    geometry.vertices.forEach((v) => v.applyMatrix4(rotMatrix));
  }
  
  addCadLine(vertices, "ring");
};

export const SHAPE_RING_CONFIG ={
    id: 'addShapeRing',
    title: 'Ring',
    submitId: 'CreateRing',
    fields: [
      { type: 'number', id: 'ringSeg', label: 'Segments:', value: 32, min: 0 },
      { type: 'number', id: 'ringORad', label: 'Outer Rad:', value: 80, append: 'mm', min: 0 },
      { type: 'number', id: 'ringIRad', label: 'Inner Rad:', value: 50, append: 'mm', min: 0 },
      { type: 'number', id: 'ringDeg', label: 'Degrees:', value: 180, append: 'deg', min: 0, max: 360 },
      { type: 'number', id: 'ringRotation', label: 'Rotation', value: 0, append: 'deg', min: -360, max: 360 },
    ],
    onSubmit: function() {
      const segments = parseInt($("#SlotSeg").val(), 10);
      var outRad =  parseFloat($("#ringORad").val());
      var inrRad =  parseFloat($("#ringIRad").val());
      var degrees =  parseFloat($("#ringDeg").val());
      const rotation = parseFloat($('#ringRotation').val());
      addRing(outRad, inrRad, segments, degrees, rotation);
    }
};