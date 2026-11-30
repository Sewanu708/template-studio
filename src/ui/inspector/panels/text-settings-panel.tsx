import React, { useState } from 'react';
import type { Component, Editor } from 'grapesjs';
import {
  ArrowDown2,
  ArrowRight2,
  TextalignCenter,
  TextalignJustifycenter,
  TextalignLeft,
  TextalignRight,
} from 'iconsax-react';
import { ContentField } from '../controls/content-field';
import { SpacingField } from '../controls/spacing-field';
import { ColorField } from '../controls/color-field';
import { harpColors, harpTypography } from '../../theme';
import {
  ALIGNMENT_OPTIONS,
  EMAIL_SAFE_FONTS,
  FONT_WEIGHT_OPTIONS,
  TEXT_TRANSFORM_OPTIONS,
} from '../../../editor/components/definitions/common';

interface TextSettingsPanelProps {
  component: Component;
  editor: Editor;
  attrs: Record<string, string>;
  stylesObj: Record<string, string>;
  content: string;
  onChange: (attrName: string, nextValue: string) => void;
  onAttrsChange: (updates: Record<string, string>) => void;
  onContentChange: (nextContent: string) => void;
  onRefresh: () => void;
}

export function TextSettingsPanel({
  attrs,
  stylesObj,
  content,
  onChange,
  onAttrsChange,
  onContentChange,
}: TextSettingsPanelProps) {
  const [spacingOpen, setSpacingOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // Read current values with fallbacks
  const fontFamily = attrs['font-family'] || stylesObj['font-family'] || "'DM Sans', Arial, sans-serif";
  const fontSize = parseNumber(attrs['font-size'] || stylesObj['font-size'] || '16px');
  const fontWeight = attrs['font-weight'] || stylesObj['font-weight'] || '400';
  const color = attrs['color'] || stylesObj['color'] || '#121416';
  const align = attrs['align'] || stylesObj['align'] || 'left';
  const lineHeight = attrs['line-height'] || stylesObj['line-height'] || '1.5';
  const letterSpacing = attrs['letter-spacing'] || stylesObj['letter-spacing'] || '';
  const textTransform = attrs['text-transform'] || stylesObj['text-transform'] || 'none';
  const containerBgColor = attrs['container-background-color'] || stylesObj['container-background-color'] || '';
  const cssClass = attrs['css-class'] || '';
  const elementId = attrs['id'] || '';

  const paddingValue = getSideAwareSpacingValue(attrs, attrs['padding'] || stylesObj['padding'] || '10px 0px 10px 0px');
  const editorStyle: React.CSSProperties = {
    fontFamily,
    fontSize: attrs['font-size'] || stylesObj['font-size'] || '16px',
    fontWeight,
    color,
    lineHeight,
    textAlign: align as React.CSSProperties['textAlign'],
  };

  return (
    <div style={styles.container}>
      {/* 1. What do you want to say? Content / Rich Text Editor */}
      <section style={styles.section}>
        <ContentField
          label="What do you want to say?"
          value={content}
          onChange={onContentChange}
          placeholder="You’re in. Here’s what to expect next…"
          richText={true}
          attrs={attrs}
          onAttrsChange={onAttrsChange}
          hideTypography={true}
          editorStyle={editorStyle}
        />
      </section>

      {/* 2. Text style Card matching FigCraft */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <span style={styles.sectionTitle}>Text style</span>
        </div>
        <div style={styles.sectionHint}>Applies to the entire text block.</div>

        <div style={styles.card}>
          {/* Row 1: Font & Weight */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 10 }}>
            <div style={styles.fieldBlock}>
              <label style={styles.fieldLabel}>Font</label>
              <select
                value={fontFamily}
                onChange={(e) => onChange('font-family', e.target.value)}
                style={styles.select}
                aria-label="Font Family"
              >
                {EMAIL_SAFE_FONTS.map((font) => (
                  <option key={font.value} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.fieldBlock}>
              <label style={styles.fieldLabel}>Weight</label>
              <select
                value={fontWeight}
                onChange={(e) => onChange('font-weight', e.target.value)}
                style={styles.select}
                aria-label="Font Weight"
              >
                {FONT_WEIGHT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Size & Color */}
          <div style={styles.twoColumnGrid}>
            <div style={styles.fieldBlock}>
              <label style={styles.fieldLabel}>Size</label>
              <div style={styles.inputWithUnit}>
                <input
                  type="number"
                  min={9}
                  max={96}
                  value={fontSize}
                  onChange={(e) => onChange('font-size', `${e.target.value || 16}px`)}
                  style={styles.numberInput}
                  aria-label="Font Size"
                />
                <span style={styles.unitSuffix}>px</span>
              </div>
            </div>

            <div style={styles.fieldBlock}>
              <label style={styles.fieldLabel}>Color</label>
              <div style={styles.colorRow}>
                <input
                  type="color"
                  value={normalizeColor(color)}
                  onChange={(e) => onChange('color', e.target.value)}
                  style={styles.colorPickerInput}
                  aria-label="Pick color"
                />
                <input
                  type="text"
                  value={color}
                  onChange={(e) => onChange('color', e.target.value)}
                  style={styles.colorTextInput}
                  placeholder="#121416"
                  aria-label="Color hex value"
                />
                {color && color !== '#121416' && (
                  <button
                    type="button"
                    onClick={() => onChange('color', '#121416')}
                    style={styles.clearColorButton}
                    title="Reset to default"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Line Height & Align */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10 }}>
            <div style={styles.fieldBlock}>
              <label style={styles.fieldLabel}>Line Height</label>
              <input
                type="text"
                value={lineHeight}
                onChange={(e) => onChange('line-height', e.target.value)}
                placeholder="1.5"
                style={styles.input}
                aria-label="Line Height"
              />
            </div>

            <div style={styles.fieldBlock}>
              <label style={styles.fieldLabel}>Align</label>
              <div style={styles.segmentedGroup}>
                {ALIGNMENT_OPTIONS.map((opt) => {
                  const isActive = align === opt.value;
                  const Icon = opt.value === 'center'
                    ? TextalignCenter
                    : opt.value === 'right'
                    ? TextalignRight
                    : opt.value === 'justify'
                    ? TextalignJustifycenter
                    : TextalignLeft;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      style={{
                        ...styles.segmentedButton,
                        ...(isActive ? styles.segmentedButtonActive : {}),
                      }}
                      onClick={() => onChange('align', opt.value)}
                      title={opt.label}
                      aria-label={`Align: ${opt.label}`}
                    >
                      <Icon size={14} color={isActive ? harpColors.brandPrimary : harpColors.textSecondary} variant="Linear" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Accordion: Spacing */}
      <section style={styles.accordionSection}>
        <button
          type="button"
          style={styles.accordionHeader}
          onClick={() => setSpacingOpen((prev) => !prev)}
          aria-expanded={spacingOpen}
        >
          <span style={styles.accordionTitle}>Spacing</span>
          {spacingOpen ? (
            <ArrowDown2 size={16} color={harpColors.textMuted} variant="Linear" />
          ) : (
            <ArrowRight2 size={16} color={harpColors.textMuted} variant="Linear" />
          )}
        </button>
        {spacingOpen && (
          <div style={styles.accordionBody}>
            <SpacingField
              label="Padding"
              value={paddingValue}
              onChange={(nextValue) => {
                const sides = parseSpacingSides(nextValue);
                onAttrsChange({
                  padding: '',
                  'padding-top': sides.top,
                  'padding-right': sides.right,
                  'padding-bottom': sides.bottom,
                  'padding-left': sides.left,
                });
              }}
              helpText="Spacing around text inside the column"
            />
          </div>
        )}
      </section>

      {/* 4. Accordion: Background */}
      <section style={styles.accordionSection}>
        <button
          type="button"
          style={styles.accordionHeader}
          onClick={() => setBackgroundOpen((prev) => !prev)}
          aria-expanded={backgroundOpen}
        >
          <span style={styles.accordionTitle}>Background</span>
          {backgroundOpen ? (
            <ArrowDown2 size={16} color={harpColors.textMuted} variant="Linear" />
          ) : (
            <ArrowRight2 size={16} color={harpColors.textMuted} variant="Linear" />
          )}
        </button>
        {backgroundOpen && (
          <div style={styles.accordionBody}>
            <ColorField
              label="Container Background"
              value={containerBgColor}
              onChange={(nextVal) => onChange('container-background-color', nextVal)}
              placeholder="Transparent"
              helpText="Background color behind this text block"
            />
          </div>
        )}
      </section>

      {/* 5. Accordion: Advanced */}
      <section style={styles.accordionSection}>
        <button
          type="button"
          style={styles.accordionHeader}
          onClick={() => setAdvancedOpen((prev) => !prev)}
          aria-expanded={advancedOpen}
        >
          <span style={styles.accordionTitle}>Advanced</span>
          {advancedOpen ? (
            <ArrowDown2 size={16} color={harpColors.textMuted} variant="Linear" />
          ) : (
            <ArrowRight2 size={16} color={harpColors.textMuted} variant="Linear" />
          )}
        </button>
        {advancedOpen && (
          <div style={styles.accordionBody}>
            <div style={styles.twoColumnGrid}>
              <div style={styles.fieldBlock}>
                <label style={styles.fieldLabel}>Transform</label>
                <select
                  value={textTransform}
                  onChange={(e) => onChange('text-transform', e.target.value)}
                  style={styles.select}
                  aria-label="Text Transform"
                >
                  {TEXT_TRANSFORM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.fieldLabel}>Letter Spacing</label>
                <input
                  type="text"
                  value={letterSpacing}
                  onChange={(e) => onChange('letter-spacing', e.target.value)}
                  placeholder="0px"
                  style={styles.input}
                  aria-label="Letter Spacing"
                />
              </div>
            </div>

            <div style={{ ...styles.fieldBlock, marginTop: 10 }}>
              <label style={styles.fieldLabel}>CSS Class</label>
              <input
                type="text"
                value={cssClass}
                onChange={(e) => onChange('css-class', e.target.value)}
                placeholder="e.g. hide-on-mobile"
                style={styles.input}
              />
            </div>

            <div style={{ ...styles.fieldBlock, marginTop: 10 }}>
              <label style={styles.fieldLabel}>Element ID</label>
              <input
                type="text"
                value={elementId}
                onChange={(e) => onChange('id', e.target.value)}
                placeholder="Optional unique identifier"
                style={styles.input}
              />
            </div>
          </div>
        )}
      </section>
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

function getSideAwareSpacingValue(attrs: Record<string, string>, fallback: string): string {
  const top = attrs['padding-top'];
  const right = attrs['padding-right'];
  const bottom = attrs['padding-bottom'];
  const left = attrs['padding-left'];

  if (top !== undefined || right !== undefined || bottom !== undefined || left !== undefined) {
    return [
      top || '0px',
      right || '0px',
      bottom || '0px',
      left || '0px',
    ].join(' ');
  }

  return fallback || '0px 0px 0px 0px';
}

interface SpacingSides {
  top: string;
  right: string;
  bottom: string;
  left: string;
}

function parseSpacingSides(value: string): SpacingSides {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0] };
  }
  if (parts.length === 2) {
    return { top: parts[0], right: parts[1], bottom: parts[0], left: parts[1] };
  }
  if (parts.length === 3) {
    return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[1] };
  }
  if (parts.length >= 4) {
    return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3] };
  }
  return { top: '0px', right: '0px', bottom: '0px', left: '0px' };
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    padding: '16px 18px 28px',
    boxSizing: 'border-box',
    fontFamily: harpTypography.fontFamily,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: harpColors.textPrimary,
    letterSpacing: '-0.01em',
  },
  sectionHint: {
    marginTop: -5,
    color: harpColors.textMuted,
    fontSize: 11,
    lineHeight: 1.4,
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  fieldBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    minWidth: 0,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: 500,
    color: harpColors.textSecondary,
  },
  twoColumnGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 10,
  },
  select: {
    width: '100%',
    height: 30,
    boxSizing: 'border-box',
    padding: '0 8px',
    border: `1px solid ${harpColors.borderStrong}`,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    color: harpColors.textPrimary,
    fontFamily: harpTypography.fontFamily,
    fontSize: 12,
    outline: 'none',
    cursor: 'pointer',
  },
  input: {
    width: '100%',
    height: 30,
    boxSizing: 'border-box',
    padding: '0 8px',
    border: `1px solid ${harpColors.borderStrong}`,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    color: harpColors.textPrimary,
    fontFamily: harpTypography.fontFamily,
    fontSize: 12,
    outline: 'none',
  },
  inputWithUnit: {
    display: 'flex',
    alignItems: 'center',
    height: 30,
    boxSizing: 'border-box',
    border: `1px solid ${harpColors.borderStrong}`,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  numberInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: '0 8px',
    border: 0,
    outline: 'none',
    color: harpColors.textPrimary,
    fontFamily: harpTypography.fontFamily,
    fontSize: 12,
  },
  unitSuffix: {
    padding: '0 8px',
    fontSize: 11,
    color: harpColors.textMuted,
    backgroundColor: 'transparent',
    borderLeft: `1px solid ${harpColors.borderSubtle}`,
    height: '100%',
    display: 'flex',
    alignItems: 'center',
  },
  segmentedGroup: {
    display: 'flex',
    alignItems: 'center',
    border: `1px solid ${harpColors.borderStrong}`,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    padding: 2,
    gap: 2,
  },
  segmentedButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 24,
    padding: '0 4px',
    border: 0,
    borderRadius: 4,
    backgroundColor: 'transparent',
    color: harpColors.textSecondary,
    cursor: 'pointer',
    fontSize: 11,
    fontWeight: 500,
    transition: 'all 120ms ease',
  },
  segmentedButtonActive: {
    backgroundColor: '#E6EFEF',
    color: harpColors.brandPrimary,
    fontWeight: 600,
  },
  segmentText: {
    fontSize: 10,
    fontWeight: 500,
  },
  colorRow: {
    display: 'flex',
    alignItems: 'center',
    height: 30,
    boxSizing: 'border-box',
    border: `1px solid ${harpColors.borderStrong}`,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  colorPickerInput: {
    width: 22,
    height: 22,
    margin: '0 4px',
    padding: 0,
    border: 0,
    borderRadius: 3,
    cursor: 'pointer',
    background: 'none',
  },
  colorTextInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    border: 0,
    outline: 'none',
    padding: '0 4px',
    color: harpColors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 11,
  },
  clearColorButton: {
    border: 0,
    background: 'transparent',
    color: harpColors.textMuted,
    cursor: 'pointer',
    fontSize: 11,
    padding: '0 6px',
  },
  accordionSection: {
    backgroundColor: 'transparent',
  },
  accordionHeader: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 0',
    border: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    textAlign: 'left',
  },
  accordionTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: harpColors.textPrimary,
  },
  accordionBody: {
    padding: '8px 0 12px',
    backgroundColor: 'transparent',
  },
};
