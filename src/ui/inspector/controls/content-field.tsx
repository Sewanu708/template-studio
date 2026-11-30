import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown2,
  Link as LinkIcon,
  TextBold,
  TextBlock,
  TextItalic,
  TextUnderline,
} from 'iconsax-react';
import {
  PERSONALIZATION_OPTIONS,
  useRichTextEditor,
  type PersonalizationOption,
} from './use-rich-text-editor';

interface ContentFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  richText?: boolean;
  attrs?: Record<string, string>;
  onAttrsChange?: (updates: Record<string, string>) => void;
  hideTypography?: boolean;
  editorStyle?: React.CSSProperties;
}

const formatActions = [
  { command: 'bold', title: 'Bold', key: 'bold', Icon: TextBold },
  { command: 'italic', title: 'Italic', key: 'italic', Icon: TextItalic },
  { command: 'underline', title: 'Underline', key: 'underline', Icon: TextUnderline },
];

function optionIcon(option: PersonalizationOption): string {
  switch (option.icon) {
    case 'email': return '@';
    case 'phone': return '⌕';
    case 'date': return '◷';
    case 'name': return '●';
    default: return '#';
  }
}

function isEmptyHtml(html: string): boolean {
  return html
    .replace(/<br\s*\/?\s*>/gi, '')
    .replace(/&nbsp;/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim().length === 0;
}

export function ContentField({
  label,
  value,
  onChange,
  placeholder = 'Enter content...',
  richText = false,
  attrs = {},
  onAttrsChange,
  hideTypography = false,
  editorStyle,
}: ContentFieldProps) {
  const [listOpen, setListOpen] = useState(false);
  const [editorEmpty, setEditorEmpty] = useState(isEmptyHtml(value));
  const [linkOpen, setLinkOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkContext, setLinkContext] = useState({ isLink: false, href: '', hasSelection: false });
  const linkWrapRef = useRef<HTMLDivElement>(null);

  const {
    editorRef,
    beginEditing,
    endEditing,
    personalizeOpen,
    setPersonalizeOpen,
    query,
    setQuery,
    activeCommands,
    linkState,
    setLink,
    unsetLink,
    runCommand,
    insertPersonalization,
    scheduleSync,
    saveSelection,
    sync,
  } = useRichTextEditor(value, onChange);

  useEffect(() => {
    setEditorEmpty(isEmptyHtml(value));
  }, [value]);

  useEffect(() => {
    if (!linkOpen) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      if (!linkWrapRef.current?.contains(event.target as Node)) setLinkOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [linkOpen]);

  const handleOpenLink = () => {
    const selectionState = saveSelection();
    const context = selectionState ?? linkState;
    setLinkContext(context);
    setUrlInput(context.href);
    setLinkError('');
    setLinkOpen((prev) => !prev);
  };

  const handleApplyLink = () => {
    const href = normalizeLinkUrl(urlInput);
    if (!href) {
      setLinkError('Enter a valid web, email, or phone link.');
      return;
    }

    if (!linkContext.isLink && !linkContext.hasSelection) {
      setLinkError('Select text first, then add a link.');
      return;
    }

    if (!setLink(href)) {
      setLinkError('The text selection is no longer available. Select the text again.');
      return;
    }

    setLinkOpen(false);
    setLinkError('');
  };

  const handleRemoveLink = () => {
    if (!unsetLink()) {
      setLinkError('The text selection is no longer available. Select the link again.');
      return;
    }
    setLinkOpen(false);
    setUrlInput('');
    setLinkError('');
  };

  const groups = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = (option: PersonalizationOption) => (
      !normalizedQuery
      || option.label.toLowerCase().includes(normalizedQuery)
      || option.token.toLowerCase().includes(normalizedQuery)
    );

    return (['Contact fields', 'Custom fields'] as const)
      .map((group) => ({
        title: group,
        items: PERSONALIZATION_OPTIONS.filter((option) => option.group === group && matches(option)),
      }))
      .filter((group) => group.items.length > 0);
  }, [query]);

  if (!richText) {
    return (
      <div style={styles.container}>
        <label style={styles.label}>{label}</label>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={styles.textarea}
          rows={3}
          placeholder={placeholder}
          aria-label={label}
        />
      </div>
    );
  }

  return (
    <div style={styles.richContainer}>
      <label style={styles.richLabel}>{label}</label>
      <div
        style={styles.editorCard}
        onBlurCapture={(event) => {
          const nextTarget = event.relatedTarget;
          if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
            sync();
            endEditing();
          }
        }}
      >
        <style>{`
          [data-rich-text-editor-content] a {
            color: #0563C1;
            text-decoration: underline;
          }
        `}</style>
        <div
          ref={editorRef}
          data-rich-text-editor-content
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          style={{ ...styles.editable, ...editorStyle }}
          onInput={(event) => {
            const html = event.currentTarget.innerHTML;
            setEditorEmpty(isEmptyHtml(html));
            scheduleSync(html);
          }}
          onFocus={beginEditing}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
        />
        {editorEmpty && <span style={styles.placeholder}>{placeholder}</span>}

        <div style={styles.toolbar} role="toolbar" aria-label="Text formatting">
          <div style={styles.toolbarGroup}>
            {formatActions.map((action) => (
              <button
                key={action.command}
                type="button"
                style={{ ...styles.toolbarButton, ...(activeCommands[action.key as keyof typeof activeCommands] ? styles.toolbarButtonActive : {}) }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => runCommand(action.command)}
                title={action.title}
                aria-label={action.title}
              >
                <action.Icon size={14} color="currentColor" variant="Linear" />
              </button>
            ))}
          </div>

          <span style={styles.divider} />

          <div style={styles.toolbarGroup}>
            <div style={styles.listWrap}>
              <button
                type="button"
                style={{ ...styles.toolbarButton, ...(activeCommands.insertUnorderedList || activeCommands.insertOrderedList ? styles.toolbarButtonActive : {}) }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setListOpen((open) => !open)}
                title="Lists"
                aria-label="Lists"
                aria-expanded={listOpen}
              >
                <TextBlock size={14} color="currentColor" variant="Linear" /><ArrowDown2 size={10} color="currentColor" variant="Linear" />
              </button>
              {listOpen && (
                <div style={styles.listMenu}>
                  <button type="button" style={styles.listMenuButton} onMouseDown={(event) => event.preventDefault()} onClick={() => { runCommand('insertUnorderedList'); setListOpen(false); }} title="Bullet list"><TextBlock size={14} color="currentColor" variant="Linear" /></button>
                  <button type="button" style={styles.listMenuButton} onMouseDown={(event) => event.preventDefault()} onClick={() => { runCommand('insertOrderedList'); setListOpen(false); }} title="Numbered list">1.</button>
                </div>
              )}
            </div>

            <div ref={linkWrapRef} style={styles.linkWrap}>
              <button
                type="button"
                style={{
                  ...styles.toolbarButton,
                  ...(linkState.isLink ? styles.toolbarButtonActive : {}),
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  saveSelection();
                }}
                onClick={handleOpenLink}
                title="Insert link"
                aria-label="Insert link"
                aria-expanded={linkOpen}
              >
                <LinkIcon size={14} color="currentColor" variant="Linear" />
              </button>

              {linkOpen && (
                <div style={styles.linkPopover}>
                  <div style={styles.linkPopoverTitle}>Link URL</div>
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      setLinkError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyLink();
                      } else if (e.key === 'Escape') {
                        setLinkOpen(false);
                      }
                    }}
                    placeholder="https://example.com"
                    aria-label="Link URL"
                    autoFocus
                    style={styles.linkInput}
                    aria-invalid={Boolean(linkError)}
                  />
                  {linkError && <div role="alert" style={styles.linkError}>{linkError}</div>}
                  <div style={styles.linkActions}>
                    {linkContext.isLink && (
                      <button
                        type="button"
                        onClick={handleRemoveLink}
                        style={styles.linkRemoveBtn}
                      >
                        Remove
                      </button>
                    )}
                    <div style={styles.linkRightBtns}>
                      <button
                        type="button"
                        onClick={() => setLinkOpen(false)}
                        style={styles.linkCancelBtn}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyLink}
                        style={{ ...styles.linkApplyBtn, ...(!normalizeLinkUrl(urlInput) || (!linkContext.isLink && !linkContext.hasSelection) ? styles.linkApplyBtnDisabled : {}) }}
                        disabled={!normalizeLinkUrl(urlInput) || (!linkContext.isLink && !linkContext.hasSelection)}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={styles.personalizeWrap}>
            <button
              type="button"
              style={styles.personalizeButton}
              onMouseDown={(event) => {
                event.preventDefault();
                saveSelection();
              }}
              onClick={() => setPersonalizeOpen((open) => !open)}
              aria-expanded={personalizeOpen}
              aria-label="Insert personalization"
            >
              <span style={styles.personalizeIcon}>●</span>
              Personalize
            </button>
            {personalizeOpen && (
              <div style={styles.personalizeMenu}>
                <div style={styles.menuHeader}>
                  <strong>Insert personalization</strong>
                  <span style={styles.menuHeaderSpan}>Replaced with each contact&apos;s details when sent.</span>
                </div>
                <div style={styles.searchWrap}>
                  <span style={styles.searchIcon}>⌕</span>
                  <input
                    autoFocus
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && groups[0]?.items[0]) {
                        event.preventDefault();
                        insertPersonalization(groups[0].items[0]);
                      }
                    }}
                    placeholder="Search fields"
                    style={styles.searchInput}
                  />
                </div>
                <div style={styles.menuList}>
                  {groups.length === 0 ? (
                    <div style={styles.emptyMenu}>No fields match &quot;{query}&quot;</div>
                  ) : groups.map((group) => (
                    <div key={group.title} style={styles.menuGroup}>
                      <div style={styles.menuGroupLabel}>{group.title}</div>
                      {group.items.map((option) => (
                        <button
                          key={option.token}
                          type="button"
                          style={styles.personalizeOption}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => insertPersonalization(option)}
                        >
                          <span style={styles.optionIcon}>{optionIcon(option)}</span>
                          <span style={styles.optionLabel}>{option.label}</span>
                          <span style={styles.optionToken}>{option.token}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {!hideTypography && (
        <section style={styles.typographyPanel} aria-label="Typography">
          <div style={styles.typographyTitle}>Typography</div>
          <div style={styles.typographyField}>
            <label style={styles.typographyLabel}>Font</label>
            <select value={attrs['font-family'] ?? 'Arial, Helvetica, sans-serif'} onChange={(event) => onAttrsChange?.({ 'font-family': event.target.value })} style={styles.typographySelect}>
              <option value="'DM Sans', Arial, sans-serif">DM Sans</option>
              <option value="Arial, Helvetica, sans-serif">System Sans-Serif</option>
              <option value="DM Sans, Arial, sans-serif">DM Sans</option>
              <option value="Georgia, serif">Georgia</option>
              <option value="Verdana, sans-serif">Verdana</option>
            </select>
          </div>
          <div style={styles.typographyGrid}>
            <div style={styles.typographyField}>
              <label style={styles.typographyLabel}>Size</label>
              <div style={styles.valueWithUnit}><input type="number" min={9} max={96} value={parseNumber(attrs['font-size'] ?? '16px')} onChange={(event) => onAttrsChange?.({ 'font-size': `${event.target.value || 16}px` })} style={styles.typographyNumber} /><span style={styles.unitLabel}>px</span></div>
            </div>
            <div style={styles.typographyField}>
              <label style={styles.typographyLabel}>Weight</label>
              <select value={attrs['font-weight'] ?? '400'} onChange={(event) => onAttrsChange?.({ 'font-weight': event.target.value })} style={styles.typographySelect}>
                <option value="400">Regular (400)</option><option value="500">Medium (500)</option><option value="600">Semibold (600)</option><option value="700">Bold (700)</option>
              </select>
            </div>
          </div>
          <div style={styles.typographyField}>
            <label style={styles.typographyLabel}>Color</label>
            <div style={styles.colorValueField}><input type="color" value={normalizeColor(attrs.color ?? '#121416')} onChange={(event) => onAttrsChange?.({ color: event.target.value })} style={styles.colorPicker} aria-label="Text color" /><input value={attrs.color ?? '#121416'} onChange={(event) => onAttrsChange?.({ color: event.target.value })} style={styles.colorText} aria-label="Text color value" /><button type="button" onClick={() => onAttrsChange?.({ color: '' })} style={styles.clearColor} aria-label="Clear color">✕</button></div>
          </div>
          <div style={styles.typographyGrid}>
            <div style={styles.typographyField}><label style={styles.typographyLabel}>Line Height</label><input value={attrs['line-height'] ?? '1.5'} onChange={(event) => onAttrsChange?.({ 'line-height': event.target.value })} style={styles.typographyInput} placeholder="1.5" /></div>
            <div style={styles.typographyField}><label style={styles.typographyLabel}>Letter Spacing</label><input value={attrs['letter-spacing'] ?? ''} onChange={(event) => onAttrsChange?.({ 'letter-spacing': event.target.value })} style={styles.typographyInput} placeholder="—" /></div>
          </div>
        </section>
      )}
    </div>
  );
}

function parseNumber(value: string): string {
  return value.match(/-?\d*\.?\d+/)?.[0] ?? '16';
}

function normalizeColor(value: string): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  if (/^#[0-9a-f]{3}$/i.test(value)) return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  return '#121416';
}

function normalizeLinkUrl(value: string): string | null {
  let href = value.trim();
  if (!href) return null;
  if (href.startsWith('#')) return href;
  if (href.startsWith('//')) href = `https:${href}`;
  else if (/^www\./i.test(href)) href = `https://${href}`;
  else if (/^[\w.-]+\.[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i.test(href)) href = `https://${href}`;

  try {
    const parsed = new URL(href);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol) ? href : null;
  } catch {
    return null;
  }
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 14, fontWeight: 500, color: '#495057' },
  textarea: {
    width: '100%', boxSizing: 'border-box', padding: '9px 11px', fontSize: 14,
    color: '#121416', border: '1px solid #CED4DA', borderRadius: 6, outline: 'none',
    fontFamily: 'inherit', lineHeight: 1.45, resize: 'vertical', background: '#FFFFFF',
  },
  richContainer: { display: 'flex', flexDirection: 'column', gap: 6, width: '100%' },
  richLabel: { fontSize: 14, lineHeight: '20px', fontWeight: 600, color: '#121416' },
  editorCard: {
    position: 'relative', display: 'flex', flexDirection: 'column', minHeight: 260, maxHeight: 360,
    overflow: 'visible', border: '1px solid #DEE2E6', borderRadius: 6, background: '#FFFFFF',
    transition: 'border-color 150ms ease, box-shadow 150ms ease',
  },
  editable: {
    minHeight: 204, maxHeight: 318, overflowY: 'auto', padding: '14px 14px 12px',
    boxSizing: 'border-box', fontSize: 14, lineHeight: 1.5, color: '#121416',
    outline: 'none', overflowWrap: 'anywhere',
  },
  placeholder: {
    position: 'absolute', top: 12, left: 12, pointerEvents: 'none', color: '#868E96',
    fontSize: 14, lineHeight: 1.5,
  },
  toolbar: {
    position: 'relative', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 3,
    minHeight: 42, padding: '6px 10px', borderTop: '1px solid #E9ECEF', background: '#F8F9FA',
  },
  toolbarGroup: { display: 'flex', alignItems: 'center', gap: 1 },
  toolbarButton: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 30,
    minWidth: 28, padding: '0 6px', border: 0, borderRadius: 4, background: 'transparent',
    color: '#495057', fontFamily: 'DM Sans', fontSize: 14, cursor: 'pointer',
  },
  toolbarButtonActive: { background: '#E6EFEF', color: '#00403D' },
  styleSelect: {
    height: 28, border: 0, borderRadius: 4, padding: '0 6px', background: 'transparent',
    color: '#495057', fontFamily: 'DM Sans', fontSize: 12, outline: 'none', cursor: 'pointer',
  },
  divider: { width: 1, height: 21, margin: '0 4px', background: '#DEE2E6' },
  listWrap: { position: 'relative' },
  listGlyph: { fontSize: 14, lineHeight: 1 },
  listChevron: { marginLeft: 2, fontSize: 10, lineHeight: 1 },
  listMenu: { position: 'absolute', zIndex: 30, left: 0, bottom: 35, display: 'flex', gap: 2, padding: 4, border: '1px solid #DEE2E6', borderRadius: 5, background: '#FFFFFF', boxShadow: '0 4px 14px rgba(18,20,22,0.10)' },
  listMenuButton: { height: 30, padding: '0 9px', border: 0, borderRadius: 4, background: 'transparent', color: '#495057', fontFamily: 'DM Sans', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' },
  bold: { fontWeight: 700 },
  italic: { fontStyle: 'italic' },
  underline: { textDecoration: 'underline' },
  strike: { textDecoration: 'line-through' },
  linkWrap: { position: 'relative' },
  linkPopover: {
    position: 'absolute',
    zIndex: 60,
    left: -8,
    bottom: 36,
    width: 280,
    padding: 12,
    backgroundColor: '#FFFFFF',
    border: '1px solid #DEE2E6',
    borderRadius: 8,
    boxShadow: '0 8px 24px rgba(18,20,22,0.14)',
    display: 'flex',
    flexDirection: 'column',
    gap: 9,
  },
  linkPopoverTitle: {
    color: '#121416',
    fontSize: 12,
    fontWeight: 600,
  },
  linkError: {
    color: '#B42318',
    fontSize: 11,
    lineHeight: 1.4,
  },
  linkInput: {
    width: '100%',
    boxSizing: 'border-box',
    height: 34,
    padding: '0 10px',
    border: '1px solid #DEE2E6',
    borderRadius: 6,
    fontSize: 13,
    color: '#121416',
    outline: 'none',
    fontFamily: 'DM Sans',
  },
  linkActions: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 26,
  },
  linkRemoveBtn: {
    border: 0,
    background: 'transparent',
    color: '#C92A2A',
    fontSize: 12,
    cursor: 'pointer',
    padding: 0,
    fontFamily: 'DM Sans',
  },
  linkRightBtns: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginLeft: 'auto',
  },
  linkCancelBtn: {
    border: 0,
    background: 'transparent',
    color: '#868E96',
    fontSize: 12,
    cursor: 'pointer',
    padding: '5px 8px',
    borderRadius: 4,
    fontFamily: 'DM Sans',
  },
  linkApplyBtn: {
    border: 0,
    background: '#121416',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    padding: '5px 12px',
    borderRadius: 5,
    fontFamily: 'DM Sans',
  },
  linkApplyBtnDisabled: { background: '#CED4DA', cursor: 'not-allowed' },
  personalizeWrap: { position: 'relative', marginLeft: 'auto' },
  personalizeButton: {
    display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 10px',
    border: 0, borderRadius: 14, background: '#E6F3F1', color: '#00403D',
    fontFamily: 'DM Sans', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  },
  personalizeIcon: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, borderRadius: '50%', background: '#DCEDEA', fontSize: 9 },
  personalizeMenu: {
    position: 'absolute', zIndex: 50, right: 0, bottom: 34, width: 288, overflow: 'hidden',
    border: '1px solid #DEE2E6', borderRadius: 10, background: '#FFFFFF',
    boxShadow: '0 8px 24px rgba(18,20,22,0.14)',
  },
  menuHeader: { display: 'flex', flexDirection: 'column', gap: 3, padding: '11px 12px 9px', borderBottom: '1px solid #E9ECEF', color: '#121416', fontSize: 13 },
  menuHeaderSpan: { color: '#868E96', fontSize: 12, fontWeight: 400 },
  searchWrap: { position: 'relative', margin: '9px 10px 6px' },
  searchIcon: { position: 'absolute', left: 9, top: 7, color: '#868E96', fontSize: 14 },
  searchInput: { width: '100%', height: 30, boxSizing: 'border-box', padding: '0 8px 0 27px', border: '1px solid #DEE2E6', borderRadius: 5, outline: 'none', color: '#121416', fontFamily: 'DM Sans', fontSize: 12 },
  menuList: { maxHeight: 260, overflowY: 'auto', padding: '0 6px 7px' },
  menuGroup: { display: 'flex', flexDirection: 'column', gap: 1 },
  menuGroupLabel: { padding: '7px 7px 4px', color: '#868E96', fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' },
  personalizeOption: { display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 32, padding: '4px 7px', border: 0, borderRadius: 4, background: 'transparent', textAlign: 'left', cursor: 'pointer', fontFamily: 'DM Sans' },
  personalizeOptionHover: { background: '#F8F9FA' },
  optionIcon: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 5, background: '#F1F3F5', color: '#868E96', fontSize: 12, flexShrink: 0 },
  optionLabel: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#121416', fontSize: 12 },
  optionToken: { maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#868E96', fontFamily: 'monospace', fontSize: 9 },
  emptyMenu: { padding: '20px 8px', textAlign: 'center', color: '#868E96', fontSize: 12 },
  typographyPanel: { display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12, padding: '14px 14px 4px', borderRadius: 6, background: '#F8F9FA' },
  typographyTitle: { fontSize: 14, fontWeight: 600, color: '#121416', marginBottom: 2 },
  typographyGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  typographyField: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minWidth: 0 },
  typographyLabel: { flexShrink: 0, color: '#495057', fontSize: 12, fontWeight: 500 },
  typographySelect: { minWidth: 0, flex: 1, height: 30, padding: '0 7px', border: '1px solid #CED4DA', borderRadius: 5, background: '#FFFFFF', color: '#121416', fontFamily: 'DM Sans', fontSize: 12, outline: 'none' },
  valueWithUnit: { display: 'flex', alignItems: 'center', flex: 1, height: 30, overflow: 'hidden', border: '1px solid #CED4DA', borderRadius: 5, background: '#FFFFFF' },
  typographyNumber: { width: '100%', minWidth: 0, height: '100%', padding: '0 7px', border: 0, outline: 'none', color: '#121416', fontFamily: 'DM Sans', fontSize: 12 },
  unitLabel: { padding: '0 7px', color: '#868E96', fontSize: 11 },
  colorValueField: { display: 'flex', alignItems: 'center', flex: 1, height: 30, overflow: 'hidden', border: '1px solid #CED4DA', borderRadius: 5, background: '#FFFFFF' },
  colorPicker: { width: 20, height: 20, margin: '0 7px', padding: 0, border: 0, borderRadius: 4, cursor: 'pointer' },
  colorText: { flex: 1, minWidth: 0, height: '100%', padding: '0 4px', border: 0, outline: 'none', color: '#121416', fontFamily: 'monospace', fontSize: 12 },
  clearColor: { marginRight: 5, border: 0, background: 'transparent', color: '#868E96', cursor: 'pointer', fontSize: 11 },
  typographyInput: { width: '100%', minWidth: 0, height: 30, boxSizing: 'border-box', padding: '0 8px', border: '1px solid #CED4DA', borderRadius: 5, background: '#FFFFFF', color: '#121416', fontFamily: 'DM Sans', fontSize: 12, outline: 'none' },
};
