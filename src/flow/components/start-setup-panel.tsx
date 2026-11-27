import { useState, type CSSProperties } from 'react';
import type { MockContact } from '../mock-contacts';
import type { GoalEventType } from '../types';

export type StartSetupPanelProps = {
  title: string;
  goalEvent: GoalEventType;
  contacts: MockContact[];
  selectedContactIds: string[];
  onTitleChange: (value: string) => void;
  onGoalEventChange: (value: GoalEventType) => void;
  onContactToggle: (contactId: string) => void;
  onCreate: () => void;
  onClose: () => void;
};

const panelStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  width: 420,
  padding: 0,
  background: '#FFFFFF',
  borderLeft: '1px solid #E9ECEF',
  boxShadow: '-10px 0 30px rgba(0, 33, 31, 0.08)',
  zIndex: 10,
  display: 'flex',
  flexDirection: 'column',
};

const fieldLabelStyle: CSSProperties = {
  display: 'block',
  marginBottom: 7,
  color: '#495057',
  fontSize: 12,
  fontWeight: 700,
};

const inputStyle: CSSProperties = {
  width: '100%',
  minHeight: 40,
  border: '1px solid #DDE2E5',
  borderRadius: 6,
  padding: '9px 10px',
  background: '#FFFFFF',
  color: '#121416',
  font: 'inherit',
  fontSize: 13,
};

export function StartSetupPanel({
  title,
  goalEvent,
  contacts,
  selectedContactIds,
  onTitleChange,
  onGoalEventChange,
  onContactToggle,
  onCreate,
  onClose,
}: StartSetupPanelProps) {
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const visibleContacts = contacts.filter((contact) =>
    `${contact.firstName} ${contact.lastName} ${contact.email} ${contact.company}`
      .toLowerCase()
      .includes(normalizedQuery),
  );

  return (
    <aside style={panelStyle} aria-label="Start node setup">
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '18px 20px',
          borderBottom: '1px solid #E9ECEF',
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#00403D' }}>Set up sequence</div>
          <div style={{ marginTop: 3, fontSize: 12, color: '#647078' }}>Choose an outcome and its starting audience.</div>
        </div>
        <button
          type="button"
          aria-label="Close setup"
          onClick={onClose}
          style={{
            border: 'none',
            borderRadius: 6,
            background: 'transparent',
            color: '#495057',
            fontSize: 20,
            cursor: 'pointer',
            width: 32,
            height: 32,
          }}
        >
          ×
        </button>
      </header>

      <div style={{ display: 'grid', alignContent: 'start', gap: 20, padding: 20, overflowY: 'auto', flex: 1 }}>
        <label>
          <span style={fieldLabelStyle}>Sequence title</span>
          <input
            autoFocus
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Welcome sequence"
            style={inputStyle}
          />
        </label>

        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={fieldLabelStyle}>Goal event</legend>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {([
              { value: 'clicked', label: 'Clicked', description: 'A tracked link is clicked' },
              { value: 'opened', label: 'Opened', description: 'A message is opened' },
            ] as const).map((option) => {
              const active = goalEvent === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onGoalEventChange(option.value)}
                  style={{
                    display: 'grid',
                    gap: 4,
                    padding: '11px 12px',
                    border: `1px solid ${active ? '#00403D' : '#DDE2E5'}`,
                    borderRadius: 6,
                    background: active ? '#EAF2F1' : '#FFFFFF',
                    color: '#121416',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{option.label}</span>
                  <span style={{ fontSize: 11, lineHeight: 1.35, color: '#647078' }}>{option.description}</span>
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 7, color: '#758087', fontSize: 11, lineHeight: 1.4 }}>
            Choose the channel node and tracked event that will fulfill this goal later.
          </div>
        </fieldset>

        <section aria-labelledby="audience-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <h2 id="audience-heading" style={{ margin: 0, color: '#495057', fontSize: 12, fontWeight: 700 }}>
              Starting contacts
            </h2>
            <span style={{ color: '#647078', fontSize: 11 }}>{selectedContactIds.length} selected</span>
          </div>

          <label style={{ display: 'block', marginBottom: 8 }}>
            <span className="sr-only">Search contacts</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email, or company"
              style={inputStyle}
            />
          </label>

          <div style={{ border: '1px solid #E3E7E9', borderRadius: 6, overflow: 'hidden' }}>
            {visibleContacts.length > 0 ? (
              visibleContacts.map((contact, index) => {
                const checked = selectedContactIds.includes(contact.id);
                return (
                  <label
                    key={contact.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '18px minmax(0, 1fr) auto',
                      alignItems: 'center',
                      gap: 9,
                      minHeight: 54,
                      padding: '8px 10px',
                      borderBottom: index === visibleContacts.length - 1 ? 0 : '1px solid #EEF0F1',
                      background: checked ? '#F3F8F7' : '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onContactToggle(contact.id)}
                      aria-label={`Select ${contact.firstName} ${contact.lastName}`}
                    />
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', color: '#202629', fontSize: 12, fontWeight: 600 }}>
                        {contact.firstName} {contact.lastName}
                      </span>
                      <span style={{ display: 'block', overflow: 'hidden', color: '#758087', fontSize: 11, textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {contact.email} · {contact.company}
                      </span>
                    </span>
                    <span style={{ color: '#647078', fontSize: 10 }}>{contact.status}</span>
                  </label>
                );
              })
            ) : (
              <div style={{ padding: 16, color: '#758087', fontSize: 12 }}>No contacts match that search.</div>
            )}
          </div>
          <div style={{ marginTop: 7, color: '#758087', fontSize: 11 }}>
            Fields available to conditions: first name, last name, email, company, status, and created date.
          </div>
        </section>
      </div>

      <footer style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: 16, borderTop: '1px solid #E9ECEF' }}>
        <button
          type="button"
          onClick={onClose}
          style={{ border: '1px solid #DDE2E5', borderRadius: 6, background: '#FFFFFF', color: '#495057', padding: '9px 12px', cursor: 'pointer' }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onCreate}
          disabled={!title.trim() || selectedContactIds.length === 0}
          style={{
            border: 'none',
            borderRadius: 6,
            background: !title.trim() || selectedContactIds.length === 0 ? '#AAB5B5' : '#00403D',
            color: '#FFFFFF',
            padding: '9px 13px',
            cursor: !title.trim() || selectedContactIds.length === 0 ? 'not-allowed' : 'pointer',
            fontWeight: 600,
          }}
        >
          Create start
        </button>
      </footer>
    </aside>
  );
}
