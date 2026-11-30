import { useCallback, useEffect, useRef, useState } from 'react';

export interface PersonalizationOption {
  label: string;
  token: string;
  group: 'Contact fields' | 'Custom fields';
  icon: 'email' | 'phone' | 'date' | 'name' | 'custom';
}

export const PERSONALIZATION_OPTIONS: PersonalizationOption[] = [
  { label: 'First name', token: '{{subscriber.first_name}}', group: 'Contact fields', icon: 'name' },
  { label: 'Last name', token: '{{subscriber.last_name}}', group: 'Contact fields', icon: 'name' },
  { label: 'Email', token: '{{subscriber.email}}', group: 'Contact fields', icon: 'email' },
  { label: 'Phone', token: '{{subscriber.phone}}', group: 'Contact fields', icon: 'phone' },
  { label: 'Date added', token: '{{subscriber.created_at}}', group: 'Contact fields', icon: 'date' },
  { label: 'Company', token: '{{subscriber.metadata.[company]}}', group: 'Custom fields', icon: 'custom' },
];

interface ActiveCommands {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  insertUnorderedList: boolean;
  insertOrderedList: boolean;
  justifyLeft: boolean;
  justifyCenter: boolean;
  justifyRight: boolean;
}

const EMPTY_COMMANDS: ActiveCommands = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  insertUnorderedList: false,
  insertOrderedList: false,
  justifyLeft: false,
  justifyCenter: false,
  justifyRight: false,
};

function getAnchorForNode(editorEl: HTMLElement, node: Node): HTMLAnchorElement | null {
  let current: Node | null = node.nodeType === Node.TEXT_NODE ? node.parentNode : node;
  while (current && current !== editorEl) {
    if (current.nodeName === 'A') return current as HTMLAnchorElement;
    current = current.parentNode;
  }
  return null;
}

function getActiveLinkElement(editorEl: HTMLElement | null, range: Range | null): HTMLAnchorElement | null {
  if (!editorEl || !range) return null;
  const startLink = getAnchorForNode(editorEl, range.startContainer);
  const endLink = getAnchorForNode(editorEl, range.endContainer);
  return startLink && startLink === endLink ? startLink : null;
}

function unwrapAnchors(fragment: DocumentFragment): void {
  fragment.querySelectorAll('a').forEach((anchor) => {
    anchor.replaceWith(...Array.from(anchor.childNodes));
  });
}

export function useRichTextEditor(value: string, onChange: (value: string) => void) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const pendingHtmlRef = useRef<string | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [isEditing, setIsEditing] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeCommands, setActiveCommands] = useState<ActiveCommands>(EMPTY_COMMANDS);
  const [fontSize, setFontSize] = useState('3');
  const [linkState, setLinkState] = useState<{ isLink: boolean; href: string; hasSelection: boolean }>({ isLink: false, href: '', hasSelection: false });

  useEffect(() => {
    const editor = editorRef.current;
    if (!isEditing && editor && editor.innerHTML !== value) editor.innerHTML = value;
  }, [isEditing, value]);

  const readLinkState = useCallback(() => {
    const linkEl = getActiveLinkElement(editorRef.current, savedRangeRef.current);
    return {
      isLink: Boolean(linkEl),
      href: linkEl?.getAttribute('href') ?? '',
      hasSelection: Boolean(savedRangeRef.current && !savedRangeRef.current.collapsed),
    };
  }, []);

  const refreshCommandState = useCallback(() => {
    if (!editorRef.current || !document.activeElement || !editorRef.current.contains(document.activeElement)) return;
    setActiveCommands({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
      justifyLeft: document.queryCommandState('justifyLeft'),
      justifyCenter: document.queryCommandState('justifyCenter'),
      justifyRight: document.queryCommandState('justifyRight'),
    });
    const currentFontSize = document.queryCommandValue('fontSize');
    if (/^[1-7]$/.test(currentFontSize)) setFontSize(currentFontSize);

    setLinkState(readLinkState());
  }, [readLinkState]);

  const saveSelection = useCallback(() => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount || document.activeElement !== editor) {
      return readLinkState();
    }
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
      refreshCommandState();
    }
    return readLinkState();
  }, [readLinkState, refreshCommandState]);

  const beginEditing = useCallback(() => {
    setIsEditing(true);
    saveSelection();
  }, [saveSelection]);

  const endEditing = useCallback(() => {
    setIsEditing(false);
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', saveSelection);
    return () => document.removeEventListener('selectionchange', saveSelection);
  }, [saveSelection]);

  useEffect(() => () => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    if (pendingHtmlRef.current !== null) onChangeRef.current(pendingHtmlRef.current);
  }, []);

  const restoreSelection = useCallback((allowEndFallback = false) => {
    const editor = editorRef.current;
    if (!editor) return false;
    const savedRange = savedRangeRef.current;
    editor.focus();
    const selection = window.getSelection();
    if (!selection) return false;
    selection.removeAllRanges();
    if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
      selection.addRange(savedRange);
      savedRangeRef.current = savedRange.cloneRange();
    } else if (allowEndFallback) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.addRange(range);
    } else {
      return false;
    }
    return true;
  }, []);

  const sync = useCallback(() => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = null;
    const html = editorRef.current?.innerHTML;
    if (html !== undefined) {
      pendingHtmlRef.current = null;
      onChangeRef.current(html);
    }
    refreshCommandState();
  }, [refreshCommandState]);

  const scheduleSync = useCallback((html: string) => {
    pendingHtmlRef.current = html;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      const pendingHtml = pendingHtmlRef.current;
      pendingHtmlRef.current = null;
      if (pendingHtml !== null) onChangeRef.current(pendingHtml);
    }, 200);
  }, []);

  const runCommand = useCallback((command: string, commandValue?: string) => {
    if (!restoreSelection(true)) return;
    document.execCommand(command, false, commandValue);
    saveSelection();
    sync();
  }, [restoreSelection, saveSelection, sync]);

  const insertPersonalization = useCallback((option: PersonalizationOption) => {
    if (!restoreSelection(true)) return;
    const tag = document.createElement('span');
    tag.dataset.type = 'personalize-tag';
    tag.dataset.id = option.token.replace(/^{{|}}$/g, '');
    tag.textContent = option.token;
    tag.style.cssText = 'display:inline-flex;align-items:center;padding:2px 6px;margin:0 2px;border-radius:4px;font-size:12px;line-height:1.2;background:#E6EFEF;color:#00403D;border:1px solid #BFD4D3;vertical-align:middle;';
    document.execCommand('insertHTML', false, `${tag.outerHTML}&nbsp;`);
    setPersonalizeOpen(false);
    setQuery('');
    saveSelection();
    sync();
  }, [restoreSelection, saveSelection, sync]);

  const setLink = useCallback((href: string) => {
    if (!restoreSelection()) return false;
    const editor = editorRef.current;
    const range = savedRangeRef.current;
    const linkEl = getActiveLinkElement(editor, range);
    if (!linkEl && (!range || range.collapsed)) return false;

    if (linkEl) {
      linkEl.setAttribute('href', href);
    } else if (editor && href && range && !range.collapsed) {
      const fragment = range.extractContents();
      unwrapAnchors(fragment);

      const anchor = editor.ownerDocument.createElement('a');
      anchor.setAttribute('href', href);
      anchor.append(fragment);
      range.insertNode(anchor);

      const updatedRange = editor.ownerDocument.createRange();
      updatedRange.selectNodeContents(anchor);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(updatedRange);
      savedRangeRef.current = updatedRange.cloneRange();
    }
    saveSelection();
    sync();
    return true;
  }, [restoreSelection, saveSelection, sync]);

  const unsetLink = useCallback(() => {
    if (!restoreSelection()) return false;
    document.execCommand('unlink');
    saveSelection();
    sync();
    return true;
  }, [restoreSelection, saveSelection, sync]);

  return {
    editorRef,
    beginEditing,
    endEditing,
    personalizeOpen,
    setPersonalizeOpen,
    query,
    setQuery,
    activeCommands,
    fontSize,
    linkState,
    setLink,
    unsetLink,
    runCommand,
    insertPersonalization,
    sync,
    scheduleSync,
    saveSelection,
  };
}
