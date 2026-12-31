import { useState } from 'react';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import { SavedBriefRecord } from '../types/brief';

interface TrashPanelProps {
  trashItems: SavedBriefRecord[];
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onEmptyTrash: () => void;
}

function formatDate(iso?: string | null) {
  if (!iso) return 'Unknown date';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return 'Unknown date';
  }
}

export function TrashPanel({
  trashItems,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}: TrashPanelProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-bold text-[#26364A]">Trash</h3>
          <p className="text-[13.5px] text-[#526478]">
            Deleted briefs stay here until restored to My Briefs or permanently removed.
          </p>
        </div>

        {trashItems.length > 0 && (
          confirmEmptyAll ? (
            <div className="flex items-center gap-2 shrink-0 rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-3 py-1.5">
              <span className="text-[12.5px] font-semibold text-[#8A4A00]">
                Empty all ({trashItems.length})?
              </span>
              <button
                type="button"
                onClick={() => {
                  onEmptyTrash();
                  setConfirmEmptyAll(false);
                }}
                className="rounded-lg bg-[#9F3A00] px-2.5 py-1 text-[12px] font-semibold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmEmptyAll(false)}
                className="rounded-lg px-2 py-1 text-[12px] font-medium text-[#526478] hover:text-[#26364A]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmEmptyAll(true)}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#FFD5A3] bg-[#FFF5E8] px-4 text-[13px] font-semibold text-[#8A4A00] hover:bg-[#FFE9CF] transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" />
              Empty Trash
            </button>
          )
        )}
      </div>

      {trashItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8F7F2]/75 px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2F6] text-[#66788D]">
            <Trash2 className="h-5 w-5" />
          </div>
          <p className="mt-3 text-[15px] font-bold text-[#26364A]">Your trash is empty.</p>
          <p className="mt-1 text-[13px] text-[#526478]">
            Briefs deleted from My Briefs will appear here with their deletion date.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {trashItems.map((item) => {
            const confirming = confirmDeleteId === item.id;
            return (
              <li
                key={item.id}
                className="rounded-2xl border border-[#E2E6EC] bg-[#F8F7F2]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-[#26364A] truncate">{item.title}</p>
                  <p className="mt-0.5 text-[12.5px] text-[#526478]">
                    Deleted {formatDate(item.deleted_at)}
                    <span className="mx-1.5 text-[#CBD5E1]" aria-hidden="true">·</span>
                    Created {formatDate(item.created_at)}
                  </p>
                </div>

                {confirming ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#9F3A00]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Delete forever?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onPermanentDelete(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-lg bg-[#9F3A00] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Delete Permanently
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-[#D8DEE7] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#526478]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRestore(item.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#A8DFC8] bg-[#EBF7F1] px-3 text-[12.5px] font-semibold text-[#1E6B4F] hover:bg-[#D8F0E4] transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#FFD5A3] bg-[#FFF5E8] px-3 text-[12.5px] font-semibold text-[#8A4A00] hover:bg-[#FFE9CF] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Forever
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
