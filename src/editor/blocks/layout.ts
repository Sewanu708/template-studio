import type { Block, BlockProperties } from 'grapesjs';

export interface ColumnLayoutSpec {
  kind: 'columns' | 'column';
  ratios: number[];
  supportsInnerLayout: boolean;
}

export interface LayoutBlockProperties extends BlockProperties {
  builderLayout: ColumnLayoutSpec;
}

type BlockWithLayoutSpec = Block & {
  attributes: BlockProperties & {
    builderLayout?: ColumnLayoutSpec;
  };
};

export function getLayoutSpec(block: Block): ColumnLayoutSpec | null {
  return (block as BlockWithLayoutSpec).attributes.builderLayout ?? null;
}

/**
 * FigCraft Layout Blocks
 * 1:1 mapping to FigCraft 'email-studio-standard-ui.json' (parent=14, LAYOUT section)
 */

export const columnsBlock: LayoutBlockProperties = {
  id: 'layout-columns',
  label: 'Columns / Grid',
  category: 'Layout',
  media: `<span style="font-size:15px;color:#121416">▥</span>`,
  content: `<mj-section padding-top="20px" padding-right="0px" padding-bottom="20px" padding-left="0px">
  <mj-column width="50%" padding="0px"></mj-column>
  <mj-column width="50%" padding="0px"></mj-column>
</mj-section>`,
  builderLayout: {
    kind: 'columns',
    ratios: [50, 50],
    supportsInnerLayout: true,
  },
};

export const mediaLayoutBlock: LayoutBlockProperties = {
  id: 'layout-media',
  label: 'Image + text',
  category: 'Layout',
  media: `<span style="font-size:15px;color:#121416">▣</span>`,
  content: `<mj-section padding="24px 0">
  <mj-column width="40%" padding="0 10px 0 0">
    <mj-image src="https://via.placeholder.com/260x200" alt="Feature thumbnail" padding="0px"></mj-image>
  </mj-column>
  <mj-column width="60%" padding="0 0 0 10px">
    <mj-text font-family="'DM Sans', sans-serif" font-size="18px" font-weight="700" color="#121416" padding="0 0 8px">Feature Spotlight</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="14px" color="#495057" line-height="1.5" padding="0 0 16px">Describe the highlight or benefits with clear, punchy copy.</mj-text>
    <mj-button href="#" background-color="#00403D" color="#FFFFFF" font-family="'DM Sans', sans-serif" font-size="13px" font-weight="600" padding="0px" inner-padding="8px 20px" border-radius="4px" align="left">Learn more →</mj-button>
  </mj-column>
</mj-section>`,
  builderLayout: {
    kind: 'columns',
    ratios: [40, 60],
    supportsInnerLayout: true,
  },
};

export const heroLayoutBlock: LayoutBlockProperties = {
  id: 'layout-hero',
  label: 'Hero / Banner',
  category: 'Layout',
  media: `<span style="font-size:15px;color:#121416">✦</span>`,
  content: `<mj-section background-color="#00403D" padding="48px 20px">
  <mj-column padding="0px">
    <mj-text font-family="'DM Sans', sans-serif" font-size="28px" font-weight="700" align="center" color="#ffffff" line-height="1.2" padding="0 0 12px">Welcome to Harp</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="16px" align="center" color="#DCEDEA" line-height="1.5" padding="0 20px 24px">Everything you need to launch beautiful, high-converting emails.</mj-text>
    <mj-button href="#" background-color="#D07101" color="#ffffff" font-family="'DM Sans', sans-serif" font-size="15px" font-weight="600" padding="0px" inner-padding="12px 30px" border-radius="6px" align="center">Get started now</mj-button>
  </mj-column>
</mj-section>`,
  builderLayout: {
    kind: 'column',
    ratios: [100],
    supportsInnerLayout: false,
  },
};

export const footerLayoutBlock: LayoutBlockProperties = {
  id: 'layout-footer',
  label: 'Header / Footer',
  category: 'Layout',
  media: `<span style="font-size:15px;color:#121416">≡</span>`,
  content: `<mj-section background-color="#F8F9FA" padding="28px 20px" border-top="1px solid #E9ECEF">
  <mj-column padding="0px">
    <mj-text font-family="'DM Sans', sans-serif" font-size="12px" color="#868E96" align="center" padding="0 0 8px">© Harp Engage · 123 Studio Way, San Francisco, CA</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="12px" color="#868E96" align="center" padding="0"><a href="#" style="color:#00403D; text-decoration:underline;">Unsubscribe</a> &nbsp;·&nbsp; <a href="#" style="color:#00403D; text-decoration:underline;">Preferences</a></mj-text>
  </mj-column>
</mj-section>`,
  builderLayout: {
    kind: 'column',
    ratios: [100],
    supportsInnerLayout: false,
  },
};

export const layoutBlocks: LayoutBlockProperties[] = [
  columnsBlock,
  mediaLayoutBlock,
  heroLayoutBlock,
  footerLayoutBlock,
];
