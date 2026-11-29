import { useState } from 'react';
import type { Editor } from 'grapesjs';
import { ArrowRotateLeft, ArrowRotateRight } from 'iconsax-react';
import { harpColors, harpTypography } from '../theme';

interface CanvasControlsBarProps {
  editor: Editor | null;
}

export function CanvasControlsBar({ editor }: CanvasControlsBarProps) {
  const [device, setDevice] = useState<'Desktop' | 'Mobile'>('Desktop');
  const [zoom, setZoom] = useState(100);

  const selectDevice = (nextDevice: 'Desktop' | 'Mobile') => {
    editor?.setDevice(nextDevice);
    setDevice(nextDevice);
  };

  const handleZoom = (delta: number) => {
    const nextZoom = Math.min(Math.max(zoom + delta, 50), 150);
    setZoom(nextZoom);
    if (editor) {
      editor.Canvas.setZoom(nextZoom);
    }
  };

  return (
    <div style={styles.controlsBar}>
      {/* Left: Undo / Redo */}
      <div style={styles.historyGroup}>
        <button
          type="button"
          style={styles.iconBtn}
          title="Undo"
          onClick={() => editor?.UndoManager.undo()}
          aria-label="Undo"
        >
          <ArrowRotateLeft size={16} color="#00403D" variant="Outline" />
        </button>
        <button
          type="button"
          style={styles.iconBtn}
          title="Redo"
          onClick={() => editor?.UndoManager.redo()}
          aria-label="Redo"
        >
          <ArrowRotateRight size={16} color="#00403D" variant="Outline" />
        </button>
      </div>

      {/* Center: Device Toggle (Desktop / Mobile) */}
      <div style={styles.deviceToggleContainer}>
        <button
          type="button"
          style={{
            ...styles.deviceBtn,
            ...(device === 'Desktop' ? styles.deviceBtnActive : {}),
          }}
          aria-pressed={device === 'Desktop'}
          onClick={() => selectDevice('Desktop')}
        >
          Desktop
        </button>
        <button
          type="button"
          style={{
            ...styles.deviceBtn,
            ...(device === 'Mobile' ? styles.deviceBtnActive : {}),
          }}
          aria-pressed={device === 'Mobile'}
          onClick={() => selectDevice('Mobile')}
        >
          Mobile
        </button>
      </div>

      {/* Right: Zoom Indicator */}
      <div style={styles.zoomGroup}>
        <button
          type="button"
          style={styles.zoomBtn}
          onClick={() => handleZoom(-10)}
          title="Zoom out"
        >
          −
        </button>
        <span style={styles.zoomText}>{zoom}%</span>
        <button
          type="button"
          style={styles.zoomBtn}
          onClick={() => handleZoom(10)}
          title="Zoom in"
        >
          +
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  controlsBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    padding: '0 20px',
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #EAF3F2',
    fontFamily: harpTypography.fontFamily,
    flexShrink: 0,
    zIndex: 10,
    boxSizing: 'border-box',
  },
  historyGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    background: 'none',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    color: '#00403D',
    transition: 'background-color 0.15s ease',
  },
  deviceToggleContainer: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 3,
    borderRadius: 8,
    border: `1px solid ${harpColors.borderDefault}`,
  },
  deviceBtn: {
    background: 'transparent',
    border: 'none',
    borderRadius: 6,
    color: '#5C7D78',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 500,
    padding: '5px 16px',
    fontFamily: harpTypography.fontFamily,
    transition: 'all 0.15s ease',
  },
  deviceBtnActive: {
    background: '#FFFFFF',
    color: '#00403D',
    fontWeight: 600,
    boxShadow: '0 1px 3px rgba(0, 64, 61, 0.08)',
  },
  zoomGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  zoomText: {
    fontSize: 12,
    fontWeight: 500,
    color: '#5C7D78',
    minWidth: 42,
    textAlign: 'center',
  },
  zoomBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    background: '#F8F9FA',
    border: `1px solid ${harpColors.borderSubtle}`,
    borderRadius: 4,
    cursor: 'pointer',
    color: '#00403D',
    fontSize: 14,
    fontWeight: 600,
  },
};
