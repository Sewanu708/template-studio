import { useState, useRef } from 'react';
import { MagicStar, DocumentDownload, Eye, Edit2 } from 'iconsax-react';
import { harpColors, harpTypography } from '../theme';
import harpLogo from '../../assets/harp-logo.svg';

interface TopToolbarProps {
  templateName: string;
  onTemplateNameChange: (name: string) => void;
  saveStatus: 'saved' | 'saving' | 'error' | 'unsaved';
  onPreview: () => void;
  onExportMjml: () => void;
  onExportHtml: () => void;
  onOpenAi: () => void;
}

export function TopToolbar({
  templateName,
  onTemplateNameChange,
  saveStatus,
  onPreview,
  onExportMjml,
  onExportHtml,
  onOpenAi,
}: TopToolbarProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const runExport = (callback: () => void) => {
    setExportOpen(false);
    callback();
  };

  const statusLabel: Record<TopToolbarProps['saveStatus'], string> = {
    saved: 'Saved just now',
    saving: 'Saving…',
    error: 'Save failed',
    unsaved: 'Unsaved changes',
  };

  const statusDotColor: Record<TopToolbarProps['saveStatus'], string> = {
    saved: harpColors.statusSuccess,
    saving: harpColors.statusWarning,
    error: harpColors.statusDanger,
    unsaved: harpColors.textMuted,
  };

  const handleStartEdit = () => {
    setIsEditingTitle(true);
    setTimeout(() => {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }, 20);
  };

  return (
    <header style={styles.toolbar}>
      {/* Left: Brand Logo */}
      <div style={styles.leftGroup}>
        <img
          src={harpLogo}
          alt="Harp Logo"
          style={styles.logoImage}
        />
      </div>

      {/* Center: Document Title & Save Status Badge */}
      <div style={styles.centerGroup}>
        <div
          style={{
            ...styles.titleContainer,
            ...(isEditingTitle ? styles.titleContainerActive : {}),
          }}
          onClick={handleStartEdit}
          title="Click to rename email"
        >
          <input
            ref={titleInputRef}
            style={{
              ...styles.nameInput,
              display: isEditingTitle ? 'block' : 'none',
            }}
            value={templateName}
            onChange={(e) => onTemplateNameChange(e.target.value)}
            onBlur={() => setIsEditingTitle(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                setIsEditingTitle(false);
              }
            }}
            aria-label="Email title"
          />

          {!isEditingTitle && (
            <div style={styles.titleDisplay}>
              <span style={styles.titleText}>{templateName || 'Untitled email'}</span>
              <div style={styles.editIconBadge}>
                <Edit2 size={13} color="#5C7D78" variant="Linear" />
              </div>
            </div>
          )}
        </div>

        <div style={styles.statusPill}>
          <span
            style={{
              ...styles.statusDot,
              backgroundColor: statusDotColor[saveStatus],
            }}
          />
          <span style={styles.statusText}>{statusLabel[saveStatus]}</span>
        </div>
      </div>

      {/* Right: Actions (AI, Export, Preview, Done) */}
      <div style={styles.rightGroup}>
        {/* AI Generator Button */}
        <button
          type="button"
          style={styles.aiBtn}
          onClick={onOpenAi}
          title="Generate with AI"
        >
          <MagicStar size={16} color="#00403D" variant="Bold" />
          <span>AI</span>
        </button>

        {/* Export Dropdown */}
        <div style={styles.exportMenu}>
          <button
            type="button"
            style={styles.outlineBtn}
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            onClick={() => setExportOpen((open) => !open)}
          >
            <DocumentDownload size={15} color="#00403D" variant="Outline" />
            <span>Export ▾</span>
          </button>
          {exportOpen && (
            <div style={styles.dropdown} role="menu">
              <button
                type="button"
                style={styles.dropdownItem}
                role="menuitem"
                onClick={() => runExport(onExportMjml)}
              >
                Download MJML
              </button>
              <button
                type="button"
                style={styles.dropdownItem}
                role="menuitem"
                onClick={() => runExport(onExportHtml)}
              >
                Download HTML
              </button>
            </div>
          )}
        </div>

        {/* Preview Button */}
        <button
          type="button"
          style={styles.outlineBtn}
          onClick={onPreview}
        >
          <Eye size={15} color="#00403D" variant="Outline" />
          <span>Preview</span>
        </button>

        {/* Done Button (Solid Brand) */}
        <button
          type="button"
          style={styles.doneBtn}
          onClick={() => {
            alert('Email sequence saved.');
          }}
        >
          Done
        </button>
      </div>
    </header>
  );
}

const styles: Record<string, React.CSSProperties> = {
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
    padding: '0 24px',
    backgroundColor: '#FFFFFF',
    borderBottom: `1px solid ${harpColors.borderSubtle}`,
    flexShrink: 0,
    fontFamily: harpTypography.fontFamily,
    zIndex: 20,
  },
  leftGroup: {
    display: 'flex',
    alignItems: 'center',
    minWidth: 180,
  },
  logoImage: {
    height: 38,
    width: 'auto',
    display: 'block',
    objectFit: 'contain',
  },
  centerGroup: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    flex: 1,
  },
  titleContainer: {
    display: 'flex',
    alignItems: 'center',
    padding: '4px 8px',
    borderRadius: 6,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  titleContainerActive: {
    backgroundColor: '#FFFFFF',
  },
  titleDisplay: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  titleText: {
    fontSize: 15,
    fontWeight: 600,
    color: '#00403D',
    letterSpacing: '-0.01em',
  },
  editIconBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
    transition: 'opacity 0.15s ease',
  },
  nameInput: {
    fontSize: 15,
    fontWeight: 600,
    color: '#00403D',
    border: 'none',
    background: 'transparent',
    outline: 'none',
    textAlign: 'center',
    fontFamily: harpTypography.fontFamily,
    minWidth: 180,
    padding: 0,
  },
  statusPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 10px',
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
  },
  statusText: {
    fontSize: 12,
    fontWeight: 400,
    color: '#5C7D78',
  },
  rightGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    minWidth: 180,
    justifyContent: 'flex-end',
  },
  aiBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    height: 36,
    padding: '0 14px',
    backgroundColor: '#EAF3F2',
    border: '1px solid #C2DAD7',
    borderRadius: 6,
    color: '#00403D',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: harpTypography.fontFamily,
    transition: 'background-color 0.15s ease',
  },
  outlineBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    height: 36,
    padding: '0 14px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #DEE2E6',
    borderRadius: 6,
    color: '#00403D',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: harpTypography.fontFamily,
    transition: 'border-color 0.15s ease',
  },
  doneBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    padding: '0 18px',
    backgroundColor: '#00403D',
    border: 'none',
    borderRadius: 6,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: harpTypography.fontFamily,
    transition: 'opacity 0.15s ease',
  },
  exportMenu: {
    position: 'relative',
    display: 'inline-block',
  },
  dropdown: {
    position: 'absolute',
    right: 0,
    top: 'calc(100% + 4px)',
    background: '#ffffff',
    border: `1px solid ${harpColors.borderSubtle}`,
    borderRadius: 8,
    boxShadow: '0 4px 16px rgba(0, 64, 61, 0.1)',
    zIndex: 100,
    minWidth: 160,
    overflow: 'hidden',
  },
  dropdownItem: {
    display: 'block',
    width: '100%',
    padding: '9px 14px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 13,
    color: '#00403D',
    textAlign: 'left',
    fontFamily: harpTypography.fontFamily,
  },
};
