import type { ReactNode } from 'react';
import {
  TextalignLeft,
  NoteText,
  Gallery,
  Send,
  QuoteDown,
  Task,
  VideoPlay,
  Code,
  Minus,
  Maximize4,
  Grid2,
  GridEdit,
  Crown,
  RowVertical,
  Bag2,
  TicketDiscount,
} from 'iconsax-react';

export const BLOCK_ICONS_CONFIG: Record<string, () => ReactNode> = {
  // Content Blocks
  'primitive-heading': () => <TextalignLeft size={18} color="#00403D" variant="Bold" />,
  'primitive-text': () => <NoteText size={18} color="#00403D" variant="Bold" />,
  'primitive-image': () => <Gallery size={18} color="#00403D" variant="Bold" />,
  'primitive-button': () => <Send size={17} color="#00403D" variant="Bold" />,
  'primitive-quote': () => <QuoteDown size={18} color="#00403D" variant="Bold" />,
  'primitive-list': () => <Task size={18} color="#00403D" variant="Bold" />,
  'primitive-video': () => <VideoPlay size={18} color="#00403D" variant="Bold" />,
  'primitive-code': () => <Code size={18} color="#00403D" variant="Bold" />,
  'primitive-divider': () => <Minus size={18} color="#00403D" variant="Bold" />,
  'primitive-spacer': () => <Maximize4 size={18} color="#00403D" variant="Bold" />,

  // Layout Blocks
  'layout-columns': () => <Grid2 size={18} color="#00403D" variant="Bold" />,
  'layout-media': () => <GridEdit size={18} color="#00403D" variant="Bold" />,
  'layout-hero': () => <Crown size={18} color="#00403D" variant="Bold" />,
  'layout-footer': () => <RowVertical size={18} color="#00403D" variant="Bold" />,

  // Commerce Blocks
  'commerce-product': () => <Bag2 size={18} color="#00403D" variant="Bold" />,
  'commerce-coupon': () => <TicketDiscount size={18} color="#00403D" variant="Bold" />,
};

export const defaultBlockIcon = () => <NoteText size={18} color="#00403D" variant="Bold" />;
