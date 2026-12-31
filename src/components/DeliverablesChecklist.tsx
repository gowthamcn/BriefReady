import { useState } from 'react';
import { Check, Plus, Pencil, Trash2, X } from 'lucide-react';
import { DeliverableChecklistItem } from '../types/brief';

interface DeliverablesChecklistProps {
  items: DeliverableChecklistItem[];
  onChange: (updated: DeliverableChecklistItem[]) => void;
}

export function DeliverablesChecklist({ items, onChange }: DeliverablesChecklistProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [newText, setNewText] = useState('');

  const completedCount = items.filter((item) => item.checked).length;
  const confirmedCount = items.filter((item) => item.status === 'Confirmed').length;
  const progressPct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  const toggleItem = (id: string) => {
    onChange(
      items.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
  };

  const startEdit = (item: DeliverableChecklistItem) => {
    setEditingId(item.id);
    setEditingText(item.text);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = editingText.trim();
    if (trimmed) {
      onChange(items.map((item) => (item.id === editingId ? { ...item, text: trimmed } : item)));
    }
    setEditingId(null);
    setEditingText('');
  };

  const addItem = () => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `del-custom-${Date.now()}`,
        text: trimmed,
        status: 'To be confirmed',
        checked: false,
        isCustom: true,
      },
    ]);
    setNewText('');
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <section
      id="section-checklist"
      className="rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-8 shadow-[0_14px_34px_-22px_rgba(38,54,74,0.14)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold text-[#1E6B4F]">Deliverables checklist</p>
          <h3 className="mt-1 text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#26364A]">
            Track deliverables without over-promising
          </h3>
          <p className="mt-1 text-[14px] text-[#526478]">
            Unconfirmed items stay marked “To be confirmed” until both sides agree.
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="font-mono text-[22px] font-medium text-[#26364A] tabular-nums">
            {completedCount}/{items.length}
            <span className="ml-2 text-[14px] text-[#526478]">({progressPct}%)</span>
          </p>
          <p className="text-[12px] text-[#526478] tabular-nums">
            {confirmedCount} confirmed · {items.length - confirmedCount} to be confirmed
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
        <div
          className="h-full rounded-full bg-[#2457E6] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Items */}
      <ul className="mt-6 space-y-2.5">
        {items.map((item) => {
          const isEditing = editingId === item.id;
          return (
            <li
              key={item.id}
              className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
                item.checked
                  ? 'bg-[#F8F7F2] border-[#E2E6EC]'
                  : item.status === 'Confirmed'
                    ? 'bg-[#EBF7F1]/55 border-[#A8DFC8]/80'
                    : 'bg-[#EAF2FE]/45 border-[#CFE0FA]'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  item.checked
                    ? 'bg-[#2457E6] border-[#2457E6] text-white'
                    : 'bg-white border-[#B9C5D4] hover:border-[#2457E6]'
                }`}
                aria-label={`Mark "${item.text}" as ${item.checked ? 'incomplete' : 'complete'}`}
                aria-pressed={item.checked}
              >
                {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </button>

              <div className="min-w-0 flex-1">
                {isEditing ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="flex-1 min-w-[180px] rounded-lg border border-[#2457E6] bg-white px-3 py-1.5 text-[14px] text-[#26364A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={commitEdit}
                      className="rounded-lg bg-[#2457E6] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#526478] hover:bg-[#E2E6EC]"
                      aria-label="Cancel edit"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <p
                      className={`text-[14.5px] font-semibold leading-snug ${
                        item.checked ? 'line-through text-[#66788D]' : 'text-[#26364A]'
                      }`}
                    >
                      {item.text}
                    </p>
                    <p
                      className={`mt-1 text-[12px] font-medium ${
                        item.status === 'Confirmed' ? 'text-[#1E6B4F]' : 'text-[#8A4A00]'
                      }`}
                    >
                      {item.status}
                    </p>
                  </>
                )}
              </div>

              {!isEditing && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#526478] hover:bg-white hover:text-[#2457E6] transition-colors"
                    aria-label="Edit deliverable"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#526478] hover:bg-[#FFF5E8] hover:text-[#B84A00] transition-colors"
                      aria-label="Delete custom deliverable"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Add new deliverable (always initialized as "To be confirmed") */}
      <div className="mt-5 flex flex-col sm:flex-row gap-2.5 border-t border-[#EEF2F6] pt-5">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addItem();
          }}
          placeholder="Add a deliverable to confirm with your client..."
          aria-label="New deliverable text"
          className="flex-1 h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/65 px-4 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:border-[#2457E6] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={addItem}
          disabled={!newText.trim()}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>
    </section>
  );
}
