import React, { useEffect, useState } from 'react';
import type { Component, Editor } from 'grapesjs';
import { getComponentSchema } from '../../editor/components/definitions/registry';
import {
  applySectionColumnGap,
  getSectionColumnGapValue,
  SECTION_COLUMN_GAP_FIELD,
} from '../../editor/layout/column-gap';
import { ContentField } from './controls/content-field';
import { FieldRenderer } from './controls/field-renderer';
import { ImageSettingsPanel } from './panels/image-settings-panel';
import { TextSettingsPanel } from './panels/text-settings-panel';
import { isVideoThumbnailAttrs } from '../../services/assets/video-thumbnail';
import { harpColors, harpTypography } from '../theme';

type InspectorTab = 'design' | 'content' | 'advanced';

const BOX_BORDER_ATTRS = [
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
];

const LEGACY_BORDER_PART_ATTRS = [
  'border-width',
  'border-style',
  'border-color',
];

interface RightInspectorProps {
  editor: Editor | null;
}

export function RightInspector({ editor }: RightInspectorProps) {
  const [selected, setSelected] = useState<Component | null>(null);
  const [activeTab, setActiveTab] = useState<InspectorTab>('design');
  const [, setRevision] = useState(0);

  useEffect(() => {
    if (!editor) return;

    let isDragging = false;

    const handleDragStart = () => {
      isDragging = true;
    };

    const handleDragEnd = () => {
      isDragging = false;
      setSelected(editor.getSelected() ?? null);
    };

    const syncSelection = () => {
      // During active drag across the canvas, prevent clearing the current inspector
      if (isDragging) return;
      setSelected(editor.getSelected() ?? null);
    };

    const refresh = () => setRevision((rev) => rev + 1);

    editor.on('block:drag:start component:drag:start', handleDragStart);
    editor.on('block:drag:stop component:drag:end canvas:dragend canvas:drop', handleDragEnd);
    editor.on('component:selected component:deselected', syncSelection);
    editor.on('component:update component:style:update', refresh);
    syncSelection();

    return () => {
      editor.off('block:drag:start component:drag:start', handleDragStart);
      editor.off('block:drag:stop component:drag:end canvas:dragend canvas:drop', handleDragEnd);
      editor.off('component:selected component:deselected', syncSelection);
      editor.off('component:update component:style:update', refresh);
    };
  }, [editor]);

  if (!selected) {
    return (
      <div style={styles.panel}>
        <div style={styles.header}>
          <span style={styles.componentType}>No Selection</span>
        </div>
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>↖</div>
          <p style={styles.emptyTitle}>Select a component</p>
          <p style={styles.emptyDesc}>Click on any element in the email canvas to edit its content and styling.</p>
        </div>
      </div>
    );
  }

  const inspectable = getInspectableComponent(selected);
  const rawType = inspectable.get('type') as string;
  const tagName = String(inspectable.get('tagName') ?? '');
  const type = rawType === 'wrapper' ? 'mj-body' : (rawType || tagName);
  const schema = getComponentSchema(type);
  const attrs = inspectable.getAttributes() as Record<string, string>;
  const isVideo = type === 'mj-image' && isVideoThumbnailAttrs(attrs);
  const displayName = inspectable.get('custom-name') || (isVideo ? 'Video Thumbnail' : schema?.label) || type || 'Component';
  const stylesObj = (inspectable.getStyle() ?? {}) as Record<string, string>;

  const handleAttrChange = (attrName: string, nextValue: string) => {
    if (!inspectable) return;

    if (type === 'mj-section' && attrName === SECTION_COLUMN_GAP_FIELD) {
      applySectionColumnGap(inspectable, nextValue);
      setRevision((rev) => rev + 1);
      return;
    }

    const attrsToRemove = getConflictingAttributesForChange(type, attrName);
    const shouldRemoveAttr = (
      nextValue === ''
      || nextValue === undefined
      || isEmptyBoxBorderValue(type, attrName, nextValue)
    );

    if (shouldRemoveAttr) {
      attrsToRemove.push(attrName);
    }

    if (attrsToRemove.length) {
      inspectable.removeAttributes([...new Set(attrsToRemove)]);
    }

    if (!shouldRemoveAttr) {
      inspectable.addAttributes({ [attrName]: nextValue });
    }

    setRevision((rev) => rev + 1);
  };

  const handleAttrsChange = (updates: Record<string, string>) => {
    if (!inspectable) return;

    const attrsToRemove: string[] = [];
    const attrsToAdd: Record<string, string> = {};

    Object.entries(updates).forEach(([attrName, nextValue]) => {
      if (nextValue === '' || nextValue === undefined) {
        attrsToRemove.push(attrName);
      } else {
        attrsToAdd[attrName] = nextValue;
      }
    });

    if (attrsToRemove.length) inspectable.removeAttributes(attrsToRemove);
    if (Object.keys(attrsToAdd).length) inspectable.addAttributes(attrsToAdd);

    setRevision((rev) => rev + 1);
  };

  const handleContentChange = (newContent: string) => {
    if (!inspectable) return;
    inspectable.set('content', '');
    inspectable.components(newContent);
    setRevision((rev) => rev + 1);
  };

  // Determine if component supports text content editing
  const hasTextContent = type === 'mj-text' || type === 'mj-button';
  const currentContent = hasTextContent ? getComponentContent(inspectable) : '';
  const isImage = type === 'mj-image';
  const isText = type === 'mj-text';

  return (
    <div style={styles.panel}>
      {/* Header matching FigCraft properties panel */}
      <div
        style={{
          ...styles.header,
          padding: isText ? '16px 18px 14px' : '16px 18px 0',
        }}
      >
        <div
          style={{
            ...styles.headerTitleRow,
            marginBottom: isText ? 4 : 12,
          }}
        >
          {!isText && (
            <span style={styles.componentBadge}>
              {isVideo ? 'VIDEO' : type.replace(/^mj-/, '').toUpperCase()}
            </span>
          )}
          <span style={styles.componentType}>{displayName}</span>
        </div>

        {isText && (
          <div style={styles.headerSubtitle}>CONTENT BLOCK</div>
        )}

        {/* FigCraft Design / Content / Advanced Tabs for components that still use tabs */}
        {!isText && (
          <nav style={styles.tabs} role="tablist">
            {(['design', 'content', 'advanced'] as InspectorTab[]).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                style={{
                  ...styles.tab,
                  ...(activeTab === tab ? styles.tabActive : {}),
                }}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        )}
      </div>

      <div style={styles.scrollArea}>
        {/* Unified Text Inspector for mj-text */}
        {isText && editor ? (
          <TextSettingsPanel
            component={inspectable}
            editor={editor}
            attrs={attrs}
            stylesObj={stylesObj}
            content={currentContent}
            onChange={handleAttrChange}
            onAttrsChange={handleAttrsChange}
            onContentChange={handleContentChange}
            onRefresh={() => setRevision((rev) => rev + 1)}
          />
        ) : (
          <>
            {/* Content Tab */}
            {activeTab === 'content' && (
              <div>
                {hasTextContent && (
                  <section style={styles.group}>
                    <div style={styles.fields}>
                      <ContentField
                        label={type === 'mj-button' ? 'Button text' : 'Content'}
                        value={currentContent}
                        onChange={handleContentChange}
                        rows={type === 'mj-button' ? 2 : 5}
                        placeholder={type === 'mj-button' ? 'Get started...' : 'Start typing...'}
                        richText={type === 'mj-text'}
                        attrs={attrs}
                        onAttrsChange={handleAttrsChange}
                      />
                    </div>
                  </section>
                )}

                {isImage && editor && (
                  <ImageSettingsPanel
                    component={inspectable}
                    editor={editor}
                    attrs={attrs}
                    onChange={handleAttrChange}
                    onAttrsChange={handleAttrsChange}
                    onRefresh={() => setRevision((rev) => rev + 1)}
                  />
                )}

                {!hasTextContent && !isImage && (
                  <div style={styles.unsupportedNotice}>
                    <p>No direct content options for <code>{type}</code>.</p>
                  </div>
                )}
              </div>
            )}

            {/* Design Tab */}
            {activeTab === 'design' && (
              <div>
                {schema ? (
                  schema.groups
                    .filter((g) => g.id !== 'advanced' && (!isImage || g.id !== 'image'))
                    .map((group) => (
                      <section key={group.id} style={styles.group}>
                        <div style={styles.groupLabel}>{group.label}</div>
                        <div style={styles.fields}>
                          {group.fields.map((field) => {
                            const currentValue = (
                              type === 'mj-section' && field.name === SECTION_COLUMN_GAP_FIELD
                                ? getSectionColumnGapValue(inspectable)
                                : attrs[field.name] ?? stylesObj[field.name]
                            );
                            return (
                              <FieldRenderer
                                key={field.name}
                                field={field}
                                value={currentValue}
                                onChange={(nextVal) => handleAttrChange(field.name, nextVal)}
                                editor={editor}
                                attrs={attrs}
                                onAttrsChange={handleAttrsChange}
                              />
                            );
                          })}
                        </div>
                      </section>
                    ))
                ) : (
                  <div style={styles.unsupportedNotice}>
                    <p>No styling schema for <code>{type}</code>.</p>
                  </div>
                )}
              </div>
            )}

            {/* Advanced Tab */}
            {activeTab === 'advanced' && (
              <div>
                {schema?.groups.filter((g) => g.id === 'advanced').map((group) => (
                  <section key={group.id} style={styles.group}>
                    <div style={styles.groupLabel}>Advanced Properties</div>
                    <div style={styles.fields}>
                      {group.fields.map((field) => (
                        <FieldRenderer
                          key={field.name}
                          field={field}
                          value={attrs[field.name] ?? stylesObj[field.name]}
                          onChange={(nextVal) => handleAttrChange(field.name, nextVal)}
                          editor={editor}
                          attrs={attrs}
                          onAttrsChange={handleAttrsChange}
                        />
                      ))}
                    </div>
                  </section>
                ))}

                <section style={styles.group}>
                  <div style={styles.groupLabel}>IDs & Classes</div>
                  <div style={styles.fields}>
                    <label style={styles.fieldLabel}>Element ID</label>
                    <input
                      style={styles.fieldInput}
                      placeholder="Optional unique identifier"
                      value={attrs['id'] ?? ''}
                      onChange={(e) => handleAttrChange('id', e.target.value)}
                    />
                    <label style={styles.fieldLabel}>CSS Class</label>
                    <input
                      style={styles.fieldInput}
                      placeholder="e.g. hide-on-mobile"
                      value={attrs['css-class'] ?? ''}
                      onChange={(e) => handleAttrChange('css-class', e.target.value)}
                    />
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function getComponentType(component: Component): string {
  return String(component.get('type') ?? component.get('tagName') ?? '');
}

function isBoxBorderAttribute(type: string, attrName: string): boolean {
  return type !== 'mj-divider' && BOX_BORDER_ATTRS.includes(attrName);
}

function isEmptyBoxBorderValue(type: string, attrName: string, value: string): boolean {
  return isBoxBorderAttribute(type, attrName) && value === 'none';
}

function getConflictingAttributesForChange(type: string, attrName: string): string[] {
  if (type === 'mj-divider') return [];

  if (attrName === 'border') {
    return [
      ...BOX_BORDER_ATTRS.filter((name) => name !== 'border'),
      ...LEGACY_BORDER_PART_ATTRS,
    ];
  }

  if (BOX_BORDER_ATTRS.includes(attrName)) {
    return [
      'border',
      ...LEGACY_BORDER_PART_ATTRS,
    ];
  }

  if (LEGACY_BORDER_PART_ATTRS.includes(attrName)) {
    return ['border'];
  }

  return [];
}

function getInspectableComponent(component: Component): Component {
  const type = getComponentType(component);
  const parent = component.parent();

  if (
    type === 'text'
    && parent
    && (parent.is('mj-text') || parent.is('mj-button'))
  ) {
    return parent;
  }

  if (!getComponentSchema(type) && parent) {
    const parentType = getComponentType(parent);
    if (getComponentSchema(parentType)) {
      return parent;
    }
  }

  return component;
}

function getComponentContent(component: Component): string {
  const cmps = component.components?.();
  if (cmps && cmps.length > 0) {
    return cmps.map((c: Component) => c.toHTML?.() ?? '').join('').trim();
  }
  return (component.get('content') as string) || '';
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    background: '#ffffff',
    fontFamily: harpTypography.fontFamily,
  },
  header: {
    padding: '16px 18px 0',
    borderBottom: `1px solid ${harpColors.borderSubtle}`,
    background: '#ffffff',
    flexShrink: 0,
  },
  headerTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  componentBadge: {
    fontSize: 10,
    fontWeight: 700,
    fontFamily: harpTypography.fontMono,
    letterSpacing: '0.04em',
    color: harpColors.brandPrimary,
    backgroundColor: harpColors.brandLight,
    padding: '2px 6px',
    borderRadius: 4,
  },
  headerSubtitle: {
    fontSize: 10,
    fontFamily: harpTypography.fontMono,
    letterSpacing: '0.06em',
    color: harpColors.textMuted,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  componentType: {
    fontSize: 16,
    fontWeight: 600,
    color: harpColors.textPrimary,
  },
  tabs: {
    display: 'flex',
    gap: 16,
  },
  tab: {
    padding: '10px 2px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 500,
    color: harpColors.textMuted,
    borderBottom: '2px solid transparent',
    fontFamily: harpTypography.fontFamily,
    transition: 'all 0.15s ease',
  },
  tabActive: {
    color: harpColors.brandPrimary,
    borderBottom: `2px solid ${harpColors.brandPrimary}`,
    fontWeight: 600,
  },
  scrollArea: {
    flex: 1,
    overflowY: 'auto',
  },
  group: {
    borderBottom: `1px solid ${harpColors.borderSubtle}`,
    paddingBottom: 4,
  },
  groupLabel: {
    padding: '14px 18px 8px',
    fontFamily: harpTypography.fontMono,
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: '0.01em',
    color: harpColors.textSecondary,
  },
  fields: {
    padding: '4px 18px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: 500,
    color: harpColors.textSecondary,
    marginBottom: 3,
  },
  fieldInput: {
    padding: '9px 11px',
    fontSize: 14,
    border: `1px solid ${harpColors.borderDefault}`,
    borderRadius: 6,
    outline: 'none',
    fontFamily: harpTypography.fontFamily,
    color: harpColors.textPrimary,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: 32,
    textAlign: 'center',
  },
  emptyIcon: {
    fontSize: 28,
    color: harpColors.brandBorder,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: harpColors.textPrimary,
    margin: '0 0 4px',
  },
  emptyDesc: {
    fontSize: 12,
    color: harpColors.textMuted,
    margin: 0,
    lineHeight: 1.4,
  },
  unsupportedNotice: {
    padding: 24,
    color: harpColors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
};
