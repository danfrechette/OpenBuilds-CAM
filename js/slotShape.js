import { addCadLine, degToRad } from './cadUtils.js';

export function addSlot(width, length, segments = 32) {
  const radius = width * 0.5;
  const halfLen = length * 0.5;

  const leftArc = new THREE.CircleGeometry(radius, segments, degToRad(90), Math.PI);
  leftArc.translate(-halfLen, 0, 0);
  leftArc.vertices.shift();

  const rightArc = new THREE.CircleGeometry(radius, segments, degToRad(270), Math.PI);
  rightArc.translate(halfLen, 0, 0);
  rightArc.vertices.shift();

  addCadLine(leftArc.vertices.concat(rightArc.vertices), "Slot");
}

export const SHAPE_SLOT_CONFIG = {
    id: 'addShapeSlot',
    title: 'Slot',
    submitId: 'CreateSlot',
    fields: [
      { type: 'number', id: 'SlotSeg', label: 'Segments:', value: 32, min: 0 },
      { type: 'number', id: 'SlotWdth', label: 'Width:', value: 10, append: 'mm', min: 0 },
      { type: 'number', id: 'SlotLgth', label: 'Length:', value: 50, append: 'mm', min: 0 }
    ],
    onSubmit: function() {
      const segments = parseInt($("#SlotSeg").val(), 10);
      var width =  parseFloat($("#SlotWdth").val());
      var length =  parseFloat($("#SlotLgth").val());   

      addSlot(width, length, segments);
    }

};