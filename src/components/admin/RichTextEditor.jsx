import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { Bold, Italic, Link2, List, ListOrdered, Minus, Unlink } from 'lucide-react';

// A small rich-text box for the product description: paragraphs, headings, bold, italic, lists,
// links and dividers, the same things the product page styles. The server cleans the HTML again
// before saving (backend/richText.js), so anything else that slips in is dropped there.
//
// It uses document.execCommand: deprecated, but still the only built-in way to edit rich text,
// supported by every browser, and it keeps Ctrl+Z working.

const BLOCKS = [
  { value: 'p', label: 'Paragraph' },
  { value: 'h3', label: 'Heading' },
  { value: 'h4', label: 'Subheading' },
];

const exec = (command, value = null) => document.execCommand(command, false, value);

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isEmpty = (root) => !root.textContent.trim() && !root.querySelector('hr');
const markEmpty = (root) => root.toggleAttribute('data-empty', isEmpty(root));

// The link the caret or selection is in, if it's inside `root`
const linkAtSelection = (root) => {
  const node = document.getSelection().anchorNode;
  const link = (node?.nodeType === Node.TEXT_NODE ? node.parentElement : node)?.closest?.('a');
  return link && root.contains(link) ? link : null;
};

// Nodes that sit inside a paragraph rather than being one
const INLINE = new Set(['#text', 'STRONG', 'B', 'EM', 'I', 'A', 'BR', 'SPAN', 'U', 'FONT', 'CODE', 'SUB', 'SUP']);

// The editor's HTML, with loose top-level text wrapped in paragraphs and stray <div>s turned into them
function serialize(root) {
  const copy = root.cloneNode(true);
  let run = null;
  for (const node of [...copy.childNodes]) {
    if (node.nodeName === 'DIV') {
      const p = document.createElement('p');
      p.append(...node.childNodes);
      node.replaceWith(p);
      run = null;
    } else if (INLINE.has(node.nodeName)) {
      if (node.nodeName === '#text' && !node.textContent.trim() && !run) continue;
      if (!run) {
        run = document.createElement('p');
        node.before(run);
      }
      run.append(node);
    } else {
      run = null;
    }
  }
  return copy.innerHTML;
}

// Chrome puts a new list inside the paragraph or heading it was made in (<p><ul>…</ul></p>), which
// isn't valid HTML. Those wrappers are removed, keeping their content and the caret where it was.
const NESTED_BLOCK = ':scope > :is(ul, ol, p, div, h3, h4, hr)';
function liftNestedBlocks(root) {
  const wrappers = [...root.children].filter((el) => /^(P|DIV|H3|H4)$/.test(el.tagName) && el.querySelector(NESTED_BLOCK));
  if (!wrappers.length) return;
  const selection = document.getSelection();
  const caret = selection.rangeCount ? [selection.anchorNode, selection.anchorOffset, selection.focusNode, selection.focusOffset] : null;
  for (const el of wrappers) el.replaceWith(...el.childNodes);
  if (caret && root.contains(caret[0]) && root.contains(caret[2])) selection.setBaseAndExtent(...caret);
  liftNestedBlocks(root); // a wrapper can hold another one
}

// Typed links: a page on this site (/shop), a web address (with or without https://), email or phone
const normalizeUrl = (raw) => {
  const url = raw.trim();
  if (/^\/(?!\/)\S*$/.test(url) || /^(https?:\/\/|mailto:|tel:)\S+$/i.test(url)) return url;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(url)) return `https://${url}`;
  return null;
};

// A toolbar button. Pressing it doesn't take the focus (or the selection) away from the editor.
const keepFocus = (event) => event.preventDefault();
function ToolButton({ label, icon, pressed, onClick }) {
  const Icon = icon;
  return (
    <Button
      variant="link"
      size="sm"
      className="rte-tool"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      onMouseDown={keepFocus}
      onClick={onClick}
    >
      <Icon size={16} strokeWidth={2.25} />
    </Button>
  );
}

const NO_FORMAT = { block: 'p', bold: false, italic: false, ul: false, ol: false, link: false };
const sameFormat = (a, b) => Object.keys(NO_FORMAT).every((key) => a[key] === b[key]);

export default function RichTextEditor({ id, value, onChange, placeholder, labelledBy, describedBy }) {
  const editorRef = useRef(null);
  const linkInputRef = useRef(null);
  const emitted = useRef(null); // the HTML last sent to onChange, so typing doesn't reload the editor
  const savedRange = useRef(null); // the selection, kept while a toolbar control has focus
  const [format, setFormat] = useState(NO_FORMAT);
  const [linkUrl, setLinkUrl] = useState(null); // null when the link box is closed
  const [linkError, setLinkError] = useState('');

  // A new value from outside (another product opened) replaces the content; our own edits don't
  useEffect(() => {
    if (value === emitted.current) return;
    editorRef.current.innerHTML = value || '';
    emitted.current = value;
    markEmpty(editorRef.current);
  }, [value]);

  const emit = () => {
    const editor = editorRef.current;
    liftNestedBlocks(editor);
    const html = isEmpty(editor) ? '' : serialize(editor);
    markEmpty(editor);
    emitted.current = html;
    onChange(html);
  };

  // Remembers the selection and lights up the toolbar buttons for it
  const readSelection = useCallback(() => {
    const editor = editorRef.current;
    const selection = document.getSelection();
    if (!editor || !selection.rangeCount || !editor.contains(selection.anchorNode)) return;
    savedRange.current = selection.getRangeAt(0).cloneRange();
    const block = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
    const next = {
      block: block === 'h3' || block === 'h4' ? block : 'p',
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      ul: document.queryCommandState('insertUnorderedList'),
      ol: document.queryCommandState('insertOrderedList'),
      link: Boolean(linkAtSelection(editor)),
    };
    setFormat((prev) => (sameFormat(prev, next) ? prev : next));
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', readSelection);
    return () => document.removeEventListener('selectionchange', readSelection);
  }, [readSelection]);

  // Puts the focus and the remembered selection back in the editor
  const restoreSelection = () => {
    editorRef.current.focus();
    if (savedRange.current) {
      const selection = document.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
  };

  const run = (command, arg) => {
    restoreSelection();
    exec(command, arg);
    emit();
    readSelection();
  };

  const onFocus = () => {
    // New lines become paragraphs (not <div>s), and an empty editor starts with one
    exec('defaultParagraphSeparator', 'p');
    const editor = editorRef.current;
    if (!editor.firstElementChild && isEmpty(editor)) {
      editor.innerHTML = '<p><br></p>';
      const range = document.createRange();
      range.setStart(editor.firstChild, 0);
      const selection = document.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };

  // Pasted text arrives plain (formatting from other sites and documents is unpredictable);
  // each line becomes a paragraph
  const onPaste = (event) => {
    event.preventDefault();
    const text = event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
    if (!text.trim()) return;
    const lines = text.split('\n');
    if (lines.length === 1) exec('insertText', text);
    else exec('insertHTML', lines.filter((line) => line.trim()).map((line) => `<p>${escapeHtml(line)}</p>`).join(''));
    emit();
  };

  const onKeyDown = (event) => {
    // Underline isn't kept on the product page, so don't offer it
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'u') event.preventDefault();
  };

  const openLinkBox = () => {
    setLinkUrl(linkAtSelection(editorRef.current)?.getAttribute('href') || '');
    setLinkError('');
  };

  const closeLinkBox = () => {
    setLinkUrl(null);
    setLinkError('');
    restoreSelection();
  };

  const applyLink = () => {
    const url = normalizeUrl(linkUrl);
    if (!url) {
      setLinkError('Use a web address (https://…) or a page on this site (/shop).');
      linkInputRef.current?.focus();
      return;
    }
    restoreSelection();
    const existing = linkAtSelection(editorRef.current);
    const selection = document.getSelection();
    if (existing) existing.setAttribute('href', url);
    else if (selection.isCollapsed) exec('insertHTML', `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
    else exec('createLink', url);
    setLinkUrl(null);
    setLinkError('');
    emit();
    readSelection();
  };

  const removeLink = () => {
    restoreSelection();
    const link = linkAtSelection(editorRef.current);
    if (link && document.getSelection().isCollapsed) {
      const range = document.createRange();
      range.selectNodeContents(link);
      const selection = document.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    exec('unlink');
    emit();
    readSelection();
  };

  return (
    <div className="rte">
      <div className="rte-toolbar" role="toolbar" aria-label="Description formatting" aria-controls={id}>
        <Form.Select
          size="sm"
          className="rte-block"
          aria-label="Text style"
          value={format.block}
          onChange={(e) => run('formatBlock', e.target.value)}
        >
          {BLOCKS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
        </Form.Select>
        <span className="rte-sep" aria-hidden="true" />
        <ToolButton label="Bold (Ctrl+B)" icon={Bold} pressed={format.bold} onClick={() => run('bold')} />
        <ToolButton label="Italic (Ctrl+I)" icon={Italic} pressed={format.italic} onClick={() => run('italic')} />
        <span className="rte-sep" aria-hidden="true" />
        <ToolButton label="Bulleted list" icon={List} pressed={format.ul} onClick={() => run('insertUnorderedList')} />
        <ToolButton label="Numbered list" icon={ListOrdered} pressed={format.ol} onClick={() => run('insertOrderedList')} />
        <span className="rte-sep" aria-hidden="true" />
        <ToolButton label={format.link ? 'Edit link' : 'Add link'} icon={Link2} pressed={linkUrl !== null} onClick={openLinkBox} />
        {format.link && <ToolButton label="Remove link" icon={Unlink} onClick={removeLink} />}
        <ToolButton label="Divider line" icon={Minus} onClick={() => run('insertHorizontalRule')} />
      </div>

      {linkUrl !== null && (
        <div className="rte-linkbox">
          <div className="d-flex gap-2">
            <Form.Control
              ref={linkInputRef}
              size="sm"
              autoFocus
              placeholder="https://… or /shop"
              aria-label="Link address"
              isInvalid={Boolean(linkError)}
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                // Enter adds the link (it mustn't submit the product form); Escape closes only this box
                if (e.key === 'Enter') { e.preventDefault(); applyLink(); }
                if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLinkBox(); }
              }}
            />
            <Button size="sm" className="btn-primary-custom flex-shrink-0" onClick={applyLink}>Apply</Button>
            <Button size="sm" variant="ink-outline" className="flex-shrink-0" onClick={closeLinkBox}>Cancel</Button>
          </div>
          {linkError && <div className="small text-danger mt-1">{linkError}</div>}
        </div>
      )}

      <div
        ref={editorRef}
        id={id}
        className="rte-editor"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        data-placeholder={placeholder}
        onInput={emit}
        onFocus={onFocus}
        onPaste={onPaste}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
