import React, { useEffect, useRef, useState } from 'react';
import type { Component, Editor } from 'grapesjs';
import { ACCEPTED_IMAGE_TYPES, uploadImageAsset } from '../../services/assets/upload';
import {
  compositePlayButton,
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  type PlayButtonStyle,
} from '../../services/assets/video-thumbnail';
import { harpTypography } from '../theme';

interface VideoThumbnailModalProps {
  editor: Editor | null;
  component: Component;
  onClose: () => void;
}

const PLAY_STYLE_OPTIONS: Array<{ label: string; value: PlayButtonStyle }> = [
  { label: 'None', value: 'none' },
  { label: 'Brand', value: 'brand' },
  { label: 'Dark', value: 'dark' },
  { label: 'Light', value: 'light' },
];

export function VideoThumbnailModal({ editor, component, onClose }: VideoThumbnailModalProps) {
  const attrs = component.getAttributes() as Record<string, string>;
  const initialSrc = String(component.get('builderVideoBaseSrc') ?? attrs.src ?? '/video-placeholder.svg');
  const initialStyle = (component.get('builderVideoPlayStyle') as PlayButtonStyle | undefined) ?? 'brand';

  const [videoUrl, setVideoUrl] = useState(attrs.href ?? '');
  const [thumbnailUrl, setThumbnailUrl] = useState(initialSrc);
  const [playStyle, setPlayStyle] = useState<PlayButtonStyle>(initialStyle);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const youtubeId = extractYouTubeId(videoUrl);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleVideoUrlChange = (nextUrl: string) => {
    setVideoUrl(nextUrl);
    setError(null);
    const detectedId = extractYouTubeId(nextUrl);
    if (
      detectedId
      && (!thumbnailUrl || thumbnailUrl === '/video-placeholder.svg' || thumbnailUrl.startsWith('https://img.youtube.com/vi/'))
    ) {
      setThumbnailUrl(getYouTubeThumbnailUrl(detectedId));
    }
  };

  const handleUseYouTubeThumbnail = () => {
    if (!youtubeId) return;
    setError(null);
    setThumbnailUrl(getYouTubeThumbnailUrl(youtubeId));
  };

  const handleUploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const { url, mimeType } = await uploadImageAsset(file);
      editor?.AssetManager.add([{ src: url, name: file.name, type: 'image', mimeType }]);
      setThumbnailUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload thumbnail image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    const nextHref = videoUrl.trim();
    const cleanThumb = thumbnailUrl.trim() || '/video-placeholder.svg';

    setSaving(true);
    setError(null);
    try {
      let finalSrc = cleanThumb;

      if (playStyle !== 'none' && cleanThumb !== '/video-placeholder.svg') {
        const compositedFile = await compositePlayButton(cleanThumb, playStyle);
        const uploaded = await uploadImageAsset(compositedFile);
        editor?.AssetManager.add([{
          src: uploaded.url,
          name: compositedFile.name,
          type: 'image',
          mimeType: uploaded.mimeType,
        }]);
        finalSrc = uploaded.url;
      }

      component.set('builderVideoBaseSrc', cleanThumb);
      component.set('builderVideoPlayStyle', playStyle);
      component.set('src', finalSrc);
      component.addAttributes({
        src: finalSrc,
        ...(nextHref ? { href: nextHref } : {}),
      });
      if (!nextHref) component.removeAttributes('href');
      component.view?.render();

      editor?.select(component);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save video thumbnail.');
    } finally {
      setSaving(false);
    }
  };

  const previewOverlayColor = playStyle === 'brand'
    ? 'rgba(0, 64, 61, 0.92)'
    : playStyle === 'light'
      ? 'rgba(255, 255, 255, 0.94)'
      : 'rgba(18, 20, 22, 0.8)';

  return (
    <div style={styles.modalScrim} role="presentation" onMouseDown={onClose}>
      <section
        style={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <div>
            <div style={styles.modalKicker}>VIDEO BLOCK</div>
            <h2 id="video-modal-title" style={styles.modalTitle}>Add a video thumbnail</h2>
          </div>
          <button
            type="button"
            style={styles.modalClose}
            onClick={onClose}
            aria-label="Close video modal"
          >
            ×
          </button>
        </div>

        <p style={styles.modalHelp}>
          Paste a video link and thumbnail URL, or upload an image.
        </p>

        <div style={styles.previewBox}>
          <img
            src={thumbnailUrl || '/video-placeholder.svg'}
            alt="Video thumbnail preview"
            style={styles.previewImage}
          />
          {playStyle !== 'none' && thumbnailUrl !== '/video-placeholder.svg' && (
            <span style={{ ...styles.previewPlayBadge, background: previewOverlayColor }}>
              <span
                style={{
                  ...styles.previewPlayTriangle,
                  borderLeftColor: playStyle === 'light' ? '#00403D' : '#FFFFFF',
                }}
              />
            </span>
          )}
        </div>

        <div style={styles.form}>
          <label style={styles.field}>
            <span style={styles.fieldLabel}>Video URL</span>
            <input
              type="url"
              style={styles.input}
              placeholder="https://youtube.com/watch?v=..."
              value={videoUrl}
              onChange={(event) => handleVideoUrlChange(event.target.value)}
            />
          </label>

          <div style={styles.field}>
            <div style={styles.fieldLabelRow}>
              <span style={styles.fieldLabel}>Thumbnail URL</span>
              <div style={styles.inlineActions}>
                {youtubeId && (
                  <button
                    type="button"
                    style={styles.linkAction}
                    onClick={handleUseYouTubeThumbnail}
                  >
                    Use YouTube thumbnail
                  </button>
                )}
                <button
                  type="button"
                  style={styles.linkAction}
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? 'Uploading…' : 'Upload image'}
                </button>
              </div>
            </div>
            <input
              type="url"
              style={styles.input}
              placeholder="https://cdn.yourbrand.com/thumbnail.jpg"
              value={thumbnailUrl}
              onChange={(event) => {
                setError(null);
                setThumbnailUrl(event.target.value);
              }}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              style={{ display: 'none' }}
              onChange={handleUploadFile}
            />
          </div>

          <div style={styles.field}>
            <span style={styles.fieldLabel}>Play button overlay</span>
            <div style={styles.playGrid}>
              {PLAY_STYLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  style={{
                    ...styles.playOption,
                    ...(playStyle === option.value ? styles.playOptionActive : {}),
                  }}
                  onClick={() => setPlayStyle(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {error && <div style={styles.errorText}>{error}</div>}
        </div>

        <div style={styles.modalFooter}>
          <button type="button" style={styles.cancelButton} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            style={{
              ...styles.saveButton,
              opacity: saving || uploading ? 0.65 : 1,
              cursor: saving || uploading ? 'not-allowed' : 'pointer',
            }}
            disabled={saving || uploading}
            onClick={handleSave}
          >
            {saving ? 'Saving…' : 'Save video'}
          </button>
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  modalScrim: {
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(18, 20, 22, 0.32)',
    fontFamily: harpTypography.fontFamily,
  },
  modal: {
    width: 520,
    maxWidth: 'calc(100vw - 32px)',
    padding: 28,
    border: '1px solid #DDE5E6',
    borderRadius: 12,
    background: '#FFFFFF',
    boxShadow: '0 18px 48px rgba(18, 20, 22, 0.18)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalKicker: {
    color: '#007D71',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.06em',
  },
  modalTitle: {
    margin: '8px 0 0',
    color: '#121416',
    fontSize: 22,
    lineHeight: 1.2,
    fontWeight: 600,
  },
  modalClose: {
    border: 0,
    background: 'transparent',
    color: '#69757B',
    fontSize: 24,
    lineHeight: 1,
    cursor: 'pointer',
  },
  modalHelp: {
    margin: '14px 0 16px',
    color: '#69757B',
    fontSize: 13,
  },
  previewBox: {
    position: 'relative',
    width: '100%',
    height: 170,
    borderRadius: 8,
    border: '1px solid #DDE5E6',
    background: '#EAF3F2',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  previewPlayBadge: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
    pointerEvents: 'none',
  },
  previewPlayTriangle: {
    width: 0,
    height: 0,
    marginLeft: 3,
    borderTop: '8px solid transparent',
    borderBottom: '8px solid transparent',
    borderLeftWidth: 14,
    borderLeftStyle: 'solid',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  fieldLabelRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: '#121416',
  },
  inlineActions: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  linkAction: {
    border: 'none',
    background: 'transparent',
    padding: 0,
    color: '#007D71',
    fontFamily: harpTypography.fontFamily,
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    height: 36,
    padding: '0 12px',
    borderRadius: 6,
    border: '1px solid #C9D7D7',
    fontFamily: harpTypography.fontFamily,
    fontSize: 13,
    color: '#121416',
    outline: 'none',
  },
  playGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: 8,
  },
  playOption: {
    height: 32,
    borderRadius: 6,
    border: '1px solid #C9D7D7',
    background: '#FFFFFF',
    color: '#121416',
    fontFamily: harpTypography.fontFamily,
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
  },
  playOptionActive: {
    borderColor: '#00403D',
    background: '#EAF3F2',
    color: '#00403D',
    fontWeight: 600,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    background: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: 6,
    padding: '8px 10px',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  cancelButton: {
    padding: '9px 16px',
    border: '1px solid #B8D5D0',
    borderRadius: 6,
    background: '#FFFFFF',
    color: '#00403D',
    fontFamily: harpTypography.fontFamily,
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  saveButton: {
    padding: '9px 18px',
    border: 'none',
    borderRadius: 6,
    background: '#00403D',
    color: '#FFFFFF',
    fontFamily: harpTypography.fontFamily,
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
};
