import type { BlockProperties } from 'grapesjs';

/**
 * FigCraft Content Blocks
 * Direct 1:1 mapping to FigCraft 'email-studio-standard-ui.json' (parent=14, CONTENT section)
 */

export const headingBlock: BlockProperties = {
  id: 'primitive-heading',
  label: 'Heading',
  category: 'Content',
  media: `<span style="font-family:'DM Sans',sans-serif;font-weight:700;font-size:14px;color:#121416">Tt</span>`,
  content: `<mj-text font-family="'DM Sans', -apple-system, sans-serif" font-size="24px" font-weight="700" color="#121416" line-height="1.3" padding-top="10px" padding-right="0px" padding-bottom="4px" padding-left="20px">Welcome series · Email 01</mj-text>`,
};

export const textBlock: BlockProperties = {
  id: 'primitive-text',
  label: 'Text / Rich text',
  category: 'Content',
  media: `<span style="font-family:'DM Sans',sans-serif;font-weight:700;font-size:15px;color:#121416">T</span>`,
  content: `<mj-text font-family="'DM Sans', -apple-system, sans-serif" font-size="16px" color="#121416" line-height="1.5" padding-top="4px" padding-right="0px" padding-bottom="10px" padding-left="20px">You’re in. Here’s what to expect next, plus a few ways to get more from Harp.</mj-text>`,
};

export const imageBlock: BlockProperties = {
  id: 'primitive-image',
  label: 'Image / Gallery',
  category: 'Content',
  media: `<span style="font-size:15px;color:#121416">▧</span>`,
  content: `<mj-image src="https://via.placeholder.com/600x240" alt="Email preview image" padding="0px"></mj-image>`,
};

export const buttonBlock: BlockProperties = {
  id: 'primitive-button',
  label: 'Button / CTA',
  category: 'Content',
  media: `<span style="font-size:15px;color:#121416">▰</span>`,
  content: `<mj-button href="#" background-color="#D07101" color="#ffffff" font-family="'DM Sans', -apple-system, sans-serif" font-size="14px" font-weight="600" padding="0px" inner-padding="12px 28px" border-radius="6px" align="center">Get started →</mj-button>`,
};

export const quoteBlock: BlockProperties = {
  id: 'primitive-quote',
  label: 'Quote',
  category: 'Content',
  media: `<span style="font-size:15px;color:#121416">❝</span>`,
  content: `<mj-text font-family="'DM Sans', -apple-system, sans-serif" font-size="16px" font-style="italic" color="#495057" line-height="1.6" padding="16px 20px" border-left="3px solid #00403D">“The single biggest problem in communication is the illusion that it has taken place.”</mj-text>`,
};

export const listBlock: BlockProperties = {
  id: 'primitive-list',
  label: 'List / Bullets',
  category: 'Content',
  media: `<span style="font-size:15px;color:#121416">☷</span>`,
  content: `<mj-text font-family="'DM Sans', -apple-system, sans-serif" font-size="15px" color="#121416" line-height="1.8" padding="10px 0px">
  <ul style="margin: 0; padding-left: 20px;">
    <li>First key highlight or milestone</li>
    <li>Second actionable recommendation</li>
    <li>Next steps to unlock full value</li>
  </ul>
</mj-text>`,
};

export const videoBlock: BlockProperties = {
  id: 'primitive-video',
  label: 'Video thumbnail',
  category: 'Content',
  media: `<span style="font-size:14px;color:#121416">▶</span>`,
  content: `<mj-image src="/video-placeholder.svg" alt="Watch video overview" href="https://youtube.com" padding="0px" css-class="builder-video-thumbnail"></mj-image>`,
};

export const codeBlock: BlockProperties = {
  id: 'primitive-code',
  label: 'HTML / Code',
  category: 'Content',
  media: `<span style="font-family:'DM Sans',sans-serif;font-weight:600;font-size:13px;color:#121416">‹/›</span>`,
  content: `<mj-raw>
  <div style="padding: 12px; background: #F8F9FA; border-radius: 4px; font-family: 'DM Sans', sans-serif; font-size: 13px; color: #121416;">
    &lt;!-- Custom embedded HTML / personalization snippet --&gt;
  </div>
</mj-raw>`,
};

export const dividerBlock: BlockProperties = {
  id: 'primitive-divider',
  label: 'Divider',
  category: 'Content',
  media: `<span style="font-size:16px;color:#121416">—</span>`,
  content: `<mj-divider border-color="#E9ECEF" border-style="solid" border-width="1px" padding="12px 0"></mj-divider>`,
};

export const spacerBlock: BlockProperties = {
  id: 'primitive-spacer',
  label: 'Spacer',
  category: 'Content',
  media: `<span style="font-size:16px;color:#121416">↕</span>`,
  content: `<mj-spacer height="24px"></mj-spacer>`,
};

export const primitiveBlocks: BlockProperties[] = [
  headingBlock,
  textBlock,
  imageBlock,
  buttonBlock,
  quoteBlock,
  listBlock,
  videoBlock,
  codeBlock,
  dividerBlock,
  spacerBlock,
];
