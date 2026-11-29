import type { Editor } from 'grapesjs';
import { BlockPanel } from '../blocks/block-panel';

interface LeftSidebarProps {
  editor: Editor | null;
}

/**
 * FigCraft Left Sidebar
 * In FigCraft (frame parent=14, 'Block library'), the left sidebar is dedicated
 * to the block inserter with width 300px and a clean white background.
 */
export function LeftSidebar({ editor: _editor }: LeftSidebarProps) {
  return (
    <aside style={styles.sidebar}>
      <BlockPanel />
    </aside>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: 300,
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    background: '#FFFFFF',
    borderRight: '1px solid #E9ECEF',
    overflow: 'hidden',
  },
};
