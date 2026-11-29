import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BlocksProvider, useEditorMaybe } from '@grapesjs/react';
import type { Component } from 'grapesjs';
import { ArrowDown2 } from 'iconsax-react';
import { harpTypography } from '../theme';
import { BLOCK_ICONS_CONFIG, defaultBlockIcon } from './block-icons';
import { VideoThumbnailModal } from './video-thumbnail-modal';

export function BlockPanel() {
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [layoutPickerOpen, setLayoutPickerOpen] = useState(false);
  const [pendingLayoutId, setPendingLayoutId] = useState<string | null>(null);
  const [pendingVideoId, setPendingVideoId] = useState<string | null>(null);
  const editor = useEditorMaybe();

  useEffect(() => {
    const handlePlacementResolved = (event: Event) => {
      const detail = (event as CustomEvent<{ componentId?: string }>).detail;
      if (!detail?.componentId) return;
      setPendingLayoutId(detail.componentId);
      setLayoutPickerOpen(true);
    };

    const handleVideoPlacementResolved = (event: Event) => {
      const detail = (event as CustomEvent<{ componentId?: string }>).detail;
      if (!detail?.componentId) return;
      setPendingVideoId(detail.componentId);
    };

    window.addEventListener('builder:layout:placement-resolved', handlePlacementResolved);
    window.addEventListener('builder:video:placement-resolved', handleVideoPlacementResolved);
    return () => {
      window.removeEventListener('builder:layout:placement-resolved', handlePlacementResolved);
      window.removeEventListener('builder:video:placement-resolved', handleVideoPlacementResolved);
    };
  }, []);

  const toggleCategory = (category: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const insertLayout = (ratios: number[]) => {
    if (!editor || !pendingLayoutId) return;
    const wrapper = editor.getWrapper();
    const target = [
      ...(wrapper?.findType('mj-section') ?? []),
      ...(wrapper?.findType('mj-group') ?? []),
    ].find((component: Component) => component.getId() === pendingLayoutId);
    if (!target) return;

    const columns = target.components().filter((component: Component) => component.is('mj-column'));
    const columnMarkup = '<mj-column padding="0px"></mj-column>';

    while (columns.length < ratios.length) {
      const [column] = target.append(columnMarkup);
      if (column) columns.push(column);
    }
    while (columns.length > ratios.length) {
      columns.pop()?.remove();
    }
    columns.forEach((column, index) => column.addAttributes({ width: `${ratios[index]}%` }));
    editor.select(target);
    setPendingLayoutId(null);
    setLayoutPickerOpen(false);
  };

  return (
    <BlocksProvider>
      {({ blocks, dragStart, dragStop, mapCategoryBlocks }) => {
        const CATEGORY_ORDER = ['Content', 'Layout', 'Commerce', 'Marketing'];

        return (
          <>
          <div style={styles.panel}>
            {/* Header: Title */}
            <div style={styles.header}>
              <h2 style={styles.title}>Blocks</h2>
            </div>

            {/* Animated Accordion Categories */}
            <div style={styles.list}>
              {blocks.length === 0 && (
                <p style={styles.empty}>No blocks registered.</p>
              )}

              {CATEGORY_ORDER.map((categoryName) => {
                const items = mapCategoryBlocks.get(categoryName);
                if (!items || items.length === 0) return null;

                const isCollapsed = Boolean(collapsedCategories[categoryName]);

                return (
                  <div key={categoryName} style={styles.categorySection}>
                    {/* Accordion Header Button */}
                    <button
                      type="button"
                      style={styles.accordionHeader}
                      onClick={() => toggleCategory(categoryName)}
                      aria-expanded={!isCollapsed}
                    >
                      <span style={styles.accordionTitle}>{categoryName}</span>
                      <div
                        style={{
                          ...styles.chevronWrapper,
                          transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                        }}
                      >
                        <ArrowDown2 size={14} color="#5C7D78" variant="Linear" />
                      </div>
                    </button>

                    {/* Smooth Grid-Template-Rows Animated Collapse */}
                    <div
                      style={{
                        ...styles.accordionCollapseWrapper,
                        gridTemplateRows: isCollapsed ? '0fr' : '1fr',
                        opacity: isCollapsed ? 0 : 1,
                      }}
                    >
                      <div style={styles.accordionInnerContent}>
                        <div style={styles.cardList}>
                          {items.map((block) => {
                            const renderIcon = BLOCK_ICONS_CONFIG[block.getId()] ?? defaultBlockIcon;
                            return (
                              <button
                                key={block.getId()}
                                style={styles.blockCard}
                                draggable
                                onDragStart={(event) => dragStart(block, event.nativeEvent)}
                                onDragEnd={() => dragStop(false)}
                                title={block.getLabel()}
                                aria-label={`Add ${block.getLabel()} block`}
                              >
                                <div style={styles.iconContainer}>
                                  {renderIcon()}
                                </div>
                                <span style={styles.blockLabel}>{block.getLabel()}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {layoutPickerOpen && typeof document !== 'undefined'
            ? createPortal(
              <LayoutPickerModal
                onClose={() => setLayoutPickerOpen(false)}
                onSelect={insertLayout}
              />,
              document.body,
            )
            : null}
          {pendingVideoId && typeof document !== 'undefined' ? (() => {
            const videoComponent = (editor?.getWrapper()?.findType('mj-image') ?? [])
              .find((component: Component) => component.getId() === pendingVideoId);
            if (!videoComponent) return null;
            return createPortal(
              <VideoThumbnailModal
                editor={editor ?? null}
                component={videoComponent}
                onClose={() => setPendingVideoId(null)}
              />,
              document.body,
            );
          })() : null}
          </>
        );
      }}
    </BlocksProvider>
  );
}

function LayoutPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (ratios: number[]) => void;
}) {
  const options = [
    { label: '1 column', hint: 'One flexible column', ratios: [100] },
    { label: '2 columns', hint: 'Two equal columns', ratios: [50, 50] },
    { label: '3 columns', hint: 'Three equal columns', ratios: [33.333, 33.333, 33.334] },
    { label: '30 / 70 split', hint: 'Content + feature', ratios: [30, 70] },
  ];

  return (
    <div style={styles.modalScrim} role="presentation" onMouseDown={onClose}>
      <section
        style={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="layout-picker-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div style={styles.modalHeader}>
          <div>
            <div style={styles.modalKicker}>LAYOUT BLOCK</div>
            <h2 id="layout-picker-title" style={styles.modalTitle}>Choose a layout</h2>
          </div>
          <button type="button" style={styles.modalClose} onClick={onClose} aria-label="Close layout picker">×</button>
        </div>
        <p style={styles.modalHelp}>Choose how many columns this row should contain.</p>
        <div style={styles.layoutOptions}>
          {options.map((option) => (
            <button
              type="button"
              key={option.label}
              style={styles.layoutOption}
              onClick={() => onSelect(option.ratios)}
            >
              <div style={styles.layoutPreview}>
                {option.ratios.map((ratio, index) => (
                  <span key={`${option.label}-${index}`} style={{ ...styles.layoutPreviewColumn, width: `${ratio}%` }} />
                ))}
              </div>
              <span style={styles.layoutOptionLabel}>{option.label}</span>
              <span style={styles.layoutOptionHint}>{option.hint}</span>
            </button>
          ))}
        </div>
        <div style={styles.modalFooter}>
          <button type="button" style={styles.cancelButton} onClick={onClose}>Cancel</button>
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    fontFamily: harpTypography.fontFamily,
  },
  header: {
    height: 48,
    padding: '0 20px',
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    borderBottom: '1px solid #EAF3F2',
    boxSizing: 'border-box',
  },
  title: {
    fontSize: 15,
    fontWeight: 600,
    color: '#00403D',
    margin: 0,
    letterSpacing: '-0.01em',
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px 24px 20px',
  },
  categorySection: {
    marginBottom: 8,
    borderBottom: '1px solid #EAF3F2',
    paddingBottom: 10,
  },
  accordionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    padding: '8px 4px 8px 4px',
    background: 'none',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    textAlign: 'left',
    fontFamily: harpTypography.fontFamily,
    transition: 'background-color 0.15s ease',
  },
  accordionLabelGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  accordionTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: '#00403D',
    letterSpacing: '-0.01em',
  },
  countBadge: {
    fontSize: 11,
    fontWeight: 600,
    color: '#007D71',
    backgroundColor: '#EAF3F2',
    padding: '1px 7px',
    borderRadius: 10,
    lineHeight: '16px',
  },
  chevronWrapper: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  accordionCollapseWrapper: {
    display: 'grid',
    transition: 'grid-template-rows 0.28s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.22s ease',
  },
  accordionInnerContent: {
    overflow: 'hidden',
  },
  cardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    paddingTop: 4,
    paddingBottom: 4,
  },
  blockCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    height: 44,
    padding: '0 14px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #EAF3F2',
    borderRadius: 8,
    cursor: 'grab',
    textAlign: 'left',
    transition: 'all 0.15s ease',
    boxSizing: 'border-box',
    boxShadow: '0 1px 3px rgba(0, 64, 61, 0.04)',
  },
  iconContainer: {
    width: 24,
    height: 24,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  blockLabel: {
    fontSize: 14,
    fontWeight: 400,
    color: '#284340',
    fontFamily: harpTypography.fontFamily,
    letterSpacing: '-0.01em',
  },
  empty: {
    textAlign: 'center',
    color: '#868E96',
    fontSize: 14,
    marginTop: 32,
  },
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
    margin: '18px 0 20px',
    color: '#69757B',
    fontSize: 13,
  },
  layoutOptions: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
  },
  layoutOption: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 6,
    minHeight: 104,
    padding: 14,
    border: '1px solid #C9D7D7',
    borderRadius: 8,
    background: '#FFFFFF',
    color: '#121416',
    textAlign: 'left',
    cursor: 'pointer',
    fontFamily: harpTypography.fontFamily,
  },
  layoutPreview: {
    display: 'flex',
    gap: 4,
    height: 32,
    padding: 4,
    borderRadius: 5,
    background: '#EAF3F2',
  },
  layoutPreviewColumn: {
    display: 'block',
    minWidth: 4,
    borderRadius: 2,
    background: '#007D71',
  },
  layoutOptionLabel: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: 600,
  },
  layoutOptionHint: {
    color: '#69757B',
    fontSize: 11,
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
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
};
