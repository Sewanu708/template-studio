import type { EditorConfig } from 'grapesjs';
import { canvasCommunicationCss } from '../canvas/communication';

const EMPTY_TEMPLATE = `<mjml>
  <mj-head>
    <mj-attributes>
      <mj-all font-family="'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#ffffff"></mj-body>
</mjml>`;

/**
 * GrapesJS editor configuration.
 * All default panels, managers, and UI are disabled — our React shell
 * owns the entire interface.
 */
export const editorConfig: EditorConfig = {
  panels: { defaults: [] },

  // The React toolbar owns device switching. Without this, GrapesJS injects
  // its own device buttons into the canvas.
  showDevices: false,

  // Editor-only visual language. This CSS is injected into the canvas iframe
  // and is never included in exported MJML or compiled HTML.
  canvasCss: canvasCommunicationCss,

  // Initial welcome email matching FigCraft Frame 01 (Welcome series · Email 01)
  components: EMPTY_TEMPLATE, /* Legacy populated starter preserved below for reference.
  `<mjml>
  <mj-head>
    <mj-attributes>
      <mj-all font-family="'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#ffffff">
    <!-- Header: Official Logo & Eyebrow (FigCraft: pos (32, 26), 78px height, 32px padding) -->
    <mj-section padding="28px 32px 24px 32px">
      <mj-column width="50%">
        <mj-image align="left" width="96px" src="/harp-logo.svg" alt="Harp Logo" padding="0px"></mj-image>
      </mj-column>
      <mj-column width="50%">
        <mj-text align="right" font-size="10px" font-weight="500" color="#00403D" letter-spacing="0.06em" padding="8px 0 0 0">WELCOME SERIES &nbsp;/&nbsp; 01</mj-text>
      </mj-column>
    </mj-section>

    <!-- Hero Section -->
    <mj-section background-color="#BFD4D3" border-radius="6px" padding="32px 24px">
      <mj-column width="100%">
        <mj-text font-size="30px" font-weight="700" color="#00403D" line-height="1.2" padding="0 0 12px 0">
          Make every<br/>message matter.
        </mj-text>
        <mj-text font-size="14px" color="#00403D" line-height="1.5" padding="0px">
          A clear, human welcome for the people who just joined your world.
        </mj-text>
      </mj-column>
    </mj-section>

    <!-- Body Text Block -->
    <mj-section padding="28px 20px 16px 20px">
      <mj-column width="100%">
        <mj-text font-size="16px" color="#121416" line-height="1.6" padding="0px">
          You’re in. Here’s what to expect next, plus a few ways to get more from Harp.
        </mj-text>
      </mj-column>
    </mj-section>

    <!-- CTA Button -->
    <mj-section padding="0px 20px 28px 20px">
      <mj-column width="100%">
        <mj-button href="#" background-color="#D07101" color="#ffffff" font-size="14px" font-weight="600" inner-padding="12px 28px" border-radius="6px" align="left" padding="0px">
          Get started &nbsp;→
        </mj-button>
      </mj-column>
    </mj-section>

    <!-- Features: Two Columns (Feature one & Feature two) -->
    <mj-section padding="0px 10px 24px 10px">
      <mj-column width="50%" padding="0 10px">
        <mj-section background-color="#E6EFEF" border-radius="6px" padding="16px">
          <mj-column width="100%">
            <mj-text font-size="13px" font-weight="600" color="#00403D" padding="0 0 4px 0">Build your audience</mj-text>
            <mj-text font-size="12px" color="#5C7D78" line-height="1.4" padding="0px">Bring people and groups together.</mj-text>
          </mj-column>
        </mj-section>
      </mj-column>
      <mj-column width="50%" padding="0 10px">
        <mj-section background-color="#FDF3E3" border-radius="6px" padding="16px">
          <mj-column width="100%">
            <mj-text font-size="13px" font-weight="600" color="#804401" padding="0 0 4px 0">Send with confidence</mj-text>
            <mj-text font-size="12px" color="#9A5600" line-height="1.4" padding="0px">Track every campaign seamlessly.</mj-text>
          </mj-column>
        </mj-section>
      </mj-column>
    </mj-section>

    <!-- Footer: Unsubscribe -->
    <mj-section padding="16px 20px 32px 20px" border-top="1px solid #E9ECEF">
      <mj-column width="100%">
        <mj-text align="center" font-size="11px" color="#868E96" padding="0px">
          You’re receiving this because you joined Harp. &nbsp;·&nbsp; <a href="#" style="color:#00403D; text-decoration:underline;">Unsubscribe</a>
        </mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`, */

  blockManager: { appendTo: undefined },

  styleManager: {
    appendTo: undefined,
    sectors: [],
  },

  layerManager: { appendTo: undefined },

  traitManager: { appendTo: undefined },

  assetManager: {
    upload: false,
    showUrlInput: true,
    noAssets: 'No images yet. Upload one or paste a URL.',
    assets: [],
  },

  // Persistence is handled by our own service layer
  storageManager: false,

  undoManager: true,

  richTextEditor: {
    actions: [
      'bold',
      'italic',
      'underline',
      'link',
    ],
  },

  deviceManager: {
    devices: [
      { name: 'Desktop', width: '' },
      { name: 'Mobile', width: '375px', widthMedia: '480px' },
    ],
  },
};
