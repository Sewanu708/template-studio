import type { BlockProperties } from 'grapesjs';

/**
 * FigCraft Commerce Blocks
 * 1:1 mapping to FigCraft 'email-studio-standard-ui.json' (parent=14, COMMERCE section)
 */

export const productCardBlock: BlockProperties = {
  id: 'commerce-product',
  label: 'Product card / Grid',
  category: 'Commerce',
  media: `<span style="font-size:15px;color:#121416">▤</span>`,
  content: `<mj-section background-color="#ffffff" padding="20px 0">
  <mj-column width="100%" border="1px solid #E9ECEF" padding="16px" border-radius="6px">
    <mj-image src="https://via.placeholder.com/500x300" alt="Featured product" padding="0 0 16px 0"></mj-image>
    <mj-text font-family="'DM Sans', sans-serif" font-size="18px" font-weight="700" color="#121416" padding="0 0 6px 0">Signature Product Name</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="14px" color="#868E96" line-height="1.4" padding="0 0 12px 0">Handcrafted premium materials designed for long-lasting daily use.</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="16px" font-weight="700" color="#00403D" padding="0 0 16px 0">$89.00 USD</mj-text>
    <mj-button href="#" background-color="#00403D" color="#ffffff" font-family="'DM Sans', sans-serif" font-size="13px" font-weight="600" padding="0" inner-padding="10px 24px" border-radius="6px" align="left">Shop now →</mj-button>
  </mj-column>
</mj-section>`,
};

export const couponBlock: BlockProperties = {
  id: 'commerce-coupon',
  label: 'Coupon / Offer',
  category: 'Commerce',
  media: `<span style="font-family:'DM Sans',sans-serif;font-weight:700;font-size:14px;color:#121416">%</span>`,
  content: `<mj-section background-color="#FDF3E3" padding="24px 20px" border="1px dashed #D07101" border-radius="6px">
  <mj-column padding="0px">
    <mj-text font-family="'DM Sans', sans-serif" font-size="13px" font-weight="700" color="#9A5600" align="center" padding="0 0 6px 0">EXCLUSIVE OFFER</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="22px" font-weight="700" color="#D07101" align="center" padding="0 0 12px 0">Take 20% off your first order</mj-text>
    <mj-text font-family="'DM Sans', sans-serif" font-size="15px" font-weight="700" color="#00403D" align="center" padding="8px 16px" background-color="#FFFFFF" border-radius="4px">CODE: WELCOME20</mj-text>
  </mj-column>
</mj-section>`,
};

export const commerceBlocks: BlockProperties[] = [
  productCardBlock,
  couponBlock,
];
