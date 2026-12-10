import { useId, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';

// Same limits as the server (backend/richText.js)
const MAX_TAGS = 50;
const MAX_TAG_LENGTH = 60;
const MAX_SUGGESTIONS = 300;

const splitTags = (text) => text.split(',').map((t) => t.replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LENGTH)).filter(Boolean);

// Search tags as removable chips. Type a tag and press Enter or comma (or paste "a, b, c");
// Backspace in the empty box removes the last one. `suggestions` (tags other products use) show
// as the browser's autocomplete list, and picking one adds it.
export default function TagInput({ id, tags, onChange, suggestions = [], describedBy }) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  const listId = useId();

  const offered = useMemo(() => {
    const have = new Set(tags.map((t) => t.toLowerCase()));
    return suggestions.filter((s) => !have.has(s.toLowerCase())).slice(0, MAX_SUGGESTIONS);
  }, [tags, suggestions]);

  const add = (text) => {
    const next = [...tags];
    for (const tag of splitTags(text)) {
      if (next.length >= MAX_TAGS) break;
      if (!next.some((t) => t.toLowerCase() === tag.toLowerCase())) next.push(tag);
    }
    if (next.length !== tags.length) onChange(next);
    setDraft('');
  };

  const remove = (tag) => onChange(tags.filter((t) => t !== tag));

  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      // Enter adds the tag; it never submits the product form
      event.preventDefault();
      add(draft);
    } else if (event.key === 'Backspace' && !draft && tags.length) {
      remove(tags[tags.length - 1]);
    }
  };

  const onInput = (event) => {
    const { value } = event.target;
    // A suggestion picked from the list, or pasted text with commas, is added straight away
    const picked = event.nativeEvent.inputType === 'insertReplacementText'
      || (!event.nativeEvent.inputType && offered.includes(value));
    if (picked || value.includes(',')) add(value);
    else setDraft(value);
  };

  const full = tags.length >= MAX_TAGS;

  return (
    <div className="admin-tags form-control customizer-select" onClick={() => inputRef.current?.focus()}>
      {tags.map((tag) => (
        <span key={tag} className="admin-tag">
          {tag}
          <button
            type="button"
            className="admin-tag-remove"
            aria-label={`Remove tag ${tag}`}
            onClick={(e) => { e.stopPropagation(); remove(tag); }}
          >
            <X size={12} strokeWidth={2.5} />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        id={id}
        className="admin-tags-input"
        list={listId}
        value={draft}
        disabled={full}
        placeholder={full ? `${MAX_TAGS} tags is the limit` : tags.length ? 'Add another…' : 'e.g. anime, floral, spider-man'}
        aria-describedby={describedBy}
        onChange={onInput}
        onKeyDown={onKeyDown}
        onBlur={() => draft.trim() && add(draft)}
      />
      <datalist id={listId}>
        {offered.map((s) => <option key={s} value={s} />)}
      </datalist>
    </div>
  );
}
