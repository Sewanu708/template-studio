import type { Plugin } from 'grapesjs';
import { harpColors } from '../../ui/theme';

export const canvasCommunicationCss = `
  :root {
    --builder-brand: #00403D;
    --builder-teal: #007D71;
    --builder-workspace: ${harpColors.canvasWorkspace};
    --builder-drop-surface: #EAF3F2;

  }
  html,
  body {
    min-height: 100%;
    background: var(--builder-workspace) !important;
  }

  body {
    box-sizing: border-box;
    overflow-x: hidden;
    padding: 20px clamp(12px, 2vw, 20px) 28px !important;
    font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }

  [data-gjs-type="wrapper"],
  [data-gjs-type="mjml"] {
    min-height: 0 !important;
  }

  [data-gjs-type="mjml"] {
    position: relative;
    width: min(608px, 100%);
    margin: 0 auto;
  }

  [data-gjs-type="mj-body"] {
    position: relative;
    box-sizing: border-box;
    width: 100% !important;
    min-height: 0 !important;
    background: ${harpColors.canvasCard} !important;
    border: 1px solid ${harpColors.borderSubtle};
    border-radius: 2px;
  }

  [data-gjs-type="mj-section"],
  [data-gjs-type="mj-group"],
  [data-gjs-type="mj-column"] {
    position: relative;
    box-sizing: border-box;
  }

  /* The MJML column wrappers are inline blocks inside a generated table cell.
     Keep that row on one line while still allowing content inside each column to wrap. */
  [data-builder-row] {
    --builder-drop-zone-height: 0px;
  }

  [data-builder-row="inline"] {
    white-space: nowrap;
  }

  table:has(> tbody > tr > td[data-builder-row]) {
    table-layout: fixed;
  }

  [data-builder-row] > :is([data-gjs-type="mj-column"], [data-gjs-type="mj-group"]):not([style*="display: none"]) {
    display: inline-block !important;
    width: var(--builder-column-width) !important;
    max-width: var(--builder-column-width) !important;
    min-width: 0;
    white-space: normal;
  }

  [data-builder-row="stack"] > :is([data-gjs-type="mj-column"], [data-gjs-type="mj-group"]):not([style*="display: none"]) {
    display: block !important;
  }

  body:not(.builder-dragging):not(.builder-resizing-columns)
    [data-gjs-type="mj-section"]:hover:not(:has([data-gjs-type="mj-column"]:hover, [data-gjs-type="mj-group"]:hover)) {
    outline: 1px solid rgba(0, 64, 61, 0.3);
    outline-offset: -1px;
  }

  body:not(.builder-dragging):not(.builder-resizing-columns) [data-gjs-type="mj-column"]:hover {
    outline: 1px dashed rgba(0, 125, 113, 0.5);
    outline-offset: -2px;
  }

  body:not(.builder-dragging):not(.builder-resizing-columns)
    [data-gjs-type="mj-group"]:hover:not(:has([data-gjs-type="mj-column"]:hover)) {
    outline: 1px dashed rgba(0, 64, 61, 0.5);
    outline-offset: -2px;
  }

  [data-gjs-type="mj-group"]:not(:has([data-gjs-type="mj-column"])) {
    min-height: 76px;
  }

  .gjs-selected[data-gjs-type="mj-section"] {
    outline: 2px solid var(--builder-teal) !important;
    outline-offset: -2px;
  }

  .builder-section-active {
    outline: 2px solid var(--builder-teal) !important;
    outline-offset: -2px;
  }

  /* Contextual column map: visible only while a multi-column section is
     selected, so empty columns are understandable without adding permanent
     editor chrome to the email. */
  .builder-column-guides {
    position: absolute;
    z-index: 30;
    inset: 0;
    pointer-events: none;
  }

  .builder-column-divider {
    position: absolute;
    width: 16px;
    transform: translateX(-50%);
  }

  .builder-column-divider[tabindex="0"] {
    pointer-events: auto;
    cursor: col-resize;
    touch-action: none;
  }

  .builder-column-divider::before {
    content: "";
    position: absolute;
    inset: 0 auto 0 50%;
    border-left: 1px dashed rgba(0, 125, 113, 0.45);
  }

  .builder-column-divider[tabindex="0"]::after {
    content: "";
    position: absolute;
    inset: 50% auto auto 50%;
    width: 6px;
    height: 22px;
    border: 1px solid var(--builder-teal);
    border-radius: 4px;
    background: #fff;
    transform: translate(-50%, -50%);
  }

  .builder-column-divider:hover::after,
  .builder-column-divider:focus-visible::after,
  .builder-column-guides-resizing .builder-column-divider:focus::after {
    background: var(--builder-teal);
  }

  body.builder-resizing-columns {
    cursor: col-resize;
    user-select: none;
  }

  body.builder-dragging .builder-column-guides,
  body.builder-dragging .builder-section-control,
  body.builder-dragging .builder-body-add-section {
    visibility: hidden;
  }

  body.builder-dragging .builder-column-divider[tabindex="0"] {
    pointer-events: none;
  }

  .builder-column-guide-label {
    position: absolute;
    box-sizing: border-box;
    display: block;
    max-width: var(--builder-column-label-width);
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 0 7px;
    border: 1px solid rgba(0, 64, 61, 0.18);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    color: var(--builder-brand);
    font: 600 10px/18px 'DM Sans', system-ui, sans-serif;
    letter-spacing: 0.01em;
    white-space: nowrap;
    transform: translateX(-50%);
    box-shadow: 0 2px 6px rgba(18, 20, 22, 0.1);
  }

  .builder-section-control {
    position: absolute;
    z-index: 40;
    left: 50%;
    display: inline-flex;
    gap: 4px;
    padding: 3px;
    border: 1px solid var(--builder-brand);
    border-radius: 6px;
    background: #ffffff;
    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.16);
    transform: translateX(-50%);
  }

  .builder-body-add-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px 12px 12px;
  }

  .builder-body-add-section-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 10px 18px;
    border: 1px solid ${harpColors.brandBorder};
    border-radius: 6px;
    background: #ffffff;
    color: var(--builder-brand);
    font: 700 13px/1 'DM Sans', system-ui, sans-serif;
    cursor: pointer;
    transition: background-color 140ms ease;
  }

  .builder-body-add-section-button:hover {
    background: var(--builder-drop-surface);
  }

  .builder-body-add-section-button:active {
    background: #DCEDEA;
  }

  .builder-section-control-top {
    top: -17px;
  }

  .builder-section-control-bottom {
    bottom: -17px;
  }

  .builder-section-action {
    width: 24px;
    height: 22px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--builder-brand);
    font: 700 14px/1 'DM Sans', system-ui, sans-serif;
    cursor: pointer;
  }

  .builder-section-action:hover {
    background: var(--builder-drop-surface);
  }

  .builder-section-action:active {
    background: #DCEDEA;
  }

  .gjs-selected[data-gjs-type="mj-column"] {
    outline: 2px solid var(--builder-teal) !important;
    outline-offset: -2px;
  }

  .gjs-selected[data-gjs-type="mj-group"] {
    outline: 2px solid var(--builder-brand) !important;
    outline-offset: -2px;
  }

  [data-gjs-type="mj-column"]:not(:has([data-gjs-type])) {
    min-height: max(72px, var(--builder-drop-zone-height, 0px));
  }

  [data-gjs-type="mj-column"]:not(:has([data-gjs-type]))::after {
    content: "Drop content here";
    position: absolute;
    inset: 6px;
    display: grid;
    place-items: center;
    border: 1px dashed #B8D5D0;
    border-radius: 4px;
    color: #5C7D78;
    font: 500 11px/1.2 'DM Sans', system-ui, sans-serif;
    text-align: center;
    white-space: normal;
    pointer-events: none;
  }

  body.builder-dragging [data-gjs-type="mj-column"]:not(:has([data-gjs-type]))::after {
    border-color: transparent;
  }

  [data-gjs-type="mj-section"][data-builder-insertion="before"],
  [data-gjs-type="mj-section"][data-builder-insertion="after"] {
    outline: 2px solid var(--builder-teal);
    outline-offset: 2px;
  }

  [data-gjs-type="mj-section"][data-builder-insertion="before"]::before,
  [data-gjs-type="mj-section"][data-builder-insertion="after"]::after {
    content: "";
    position: absolute;
    z-index: 50;
    left: 0;
    right: 0;
    height: 3px;
    background: var(--builder-teal);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.9);
  }

  [data-gjs-type="mj-section"][data-builder-insertion="before"]::before {
    top: -3px;
  }

  [data-gjs-type="mj-section"][data-builder-insertion="after"]::after {
    bottom: -3px;
  }

  .builder-empty-prompt {
    display: none;
    margin: 0;
    color: var(--builder-brand);
    font: 600 15px/1.45 'DM Sans', system-ui, sans-serif;
    text-align: center;
  }

  [data-gjs-type="mj-body"][data-builder-empty] > .builder-body-add-section {
    box-sizing: border-box;
    min-height: 256px;
    justify-content: center;
    gap: 12px;
  }

  [data-builder-empty] .builder-empty-prompt {
    display: block;
  }
`;

export const canvasCommunicationPlugin: Plugin = (editor) => {
  editor.on('block:drag:start component:drag:start', () => {
    editor.Canvas.getBody()?.classList.add('builder-dragging');
  });
  editor.on('block:drag:stop component:drag:end canvas:dragend canvas:drop', () => {
    editor.Canvas.getBody()?.classList.remove('builder-dragging');
  });
};
