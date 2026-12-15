// shapeModals.js
import { SHAPE_CIRCLE_CONFIG } from './circleShape.js';
import { SHAPE_RECT_CONFIG } from './rectShape.js';
import { SHAPE_RING_CONFIG } from './ringShape.js';
import { SHAPE_SLOT_CONFIG } from './slotShape.js';
import { SHAPE_ELLIPSE_CONFIG } from './ellipseShape.js';
import { SHAPE_STAR_CONFIG } from './starShape.js';

// Merge all imported shape definitions in desired menu order
export const SHAPE_CONFIGS = [
  SHAPE_CIRCLE_CONFIG,
  SHAPE_RECT_CONFIG,
  SHAPE_RING_CONFIG,
  SHAPE_SLOT_CONFIG,
  SHAPE_ELLIPSE_CONFIG,
  SHAPE_STAR_CONFIG
];

// Render a single form input or checkbox
function renderField(field) {
  if (field.type === 'checkbox') {
    return `<input type="checkbox" id="${field.id}" data-role="checkbox" data-caption="${field.label}" data-caption-position="left">`;
  }

  const appendAttr = field.append ? `data-append="${field.append}"` : '';
  const minAttr = field.min !== undefined ? `data-min-value="${field.min}"` : '';
  const maxAttr = field.max !== undefined ? `data-max-value="${field.max}"` : '';
  const noteHtml = field.note ? `<small>${field.note}</small>` : '';

  return `
    <input type="number" class="form-control" id="${field.id}" value="${field.value}"
      data-role="input" data-prepend="${field.label}" ${appendAttr} step="any" ${minAttr} ${maxAttr}>
    ${noteHtml}
  `;
}

// Build the Metro UI dialog markup for a shape
function buildShapeModal(config) {
  const formBody = config.fields.map(renderField).join('<br>');

  return `
    <div class="dialog dark" data-overlay-click-close="true" data-role="dialog" id="${config.id}" data-to-top="true">
      <div class="dialog-title">Add shape: ${config.title}</div>
      <div class="dialog-content">
        <form>${formBody}</form>
      </div>
      <div class="dialog-actions">
        <button class="button js-dialog-close">Cancel</button>
        <button type="button" class="button js-dialog-close success" id="${config.submitId}">Create</button>
      </div>
    </div>
  `;
}

// Build the ribbon dropdown <li> items for each shape
function buildMenuItems(configs) {
  return configs
    .map((config) => `<li onclick="Metro.dialog.open('#${config.id}');"><a href="#">${config.title}</a></li>`)
    .join('\n');
}

// Initialize modals, event listeners, and ribbon menu
export function initShapes(modalContainer = "body", menuSelector = "#shapesDropdownMenu") {
  // 1. Inject dialogs into the DOM
  const modalHtml = SHAPE_CONFIGS.map(buildShapeModal).join('\n');
  $(modalContainer).append(modalHtml);

  // 2. Populate the Shapes ribbon dropdown
  const $menu = $(menuSelector);
  if ($menu.length) {
    $menu.html(buildMenuItems(SHAPE_CONFIGS));
  }

  // 3. Bind Create button click handlers
  SHAPE_CONFIGS.forEach((config) => {
    if (typeof config.onSubmit === "function") {
      $(`#${config.submitId}`).on("click", (event) => {
        event.preventDefault();
        config.onSubmit();
      });
    }
  });
}

// Auto-run when DOM is ready
$(document).ready(() => {
  initShapes("body", "#shapesDropdownMenu");
});
