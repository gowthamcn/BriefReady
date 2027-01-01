import { useState } from 'react';
import { Plus, Search, FolderOpen, ArrowRight, Trash2, Pencil } from 'lucide-react';
import { SavedBriefRecord } from '../types/brief';

interface MyBriefsPageProps {
  records: SavedBriefRecord[];
  onCreateNew: () => void;
  onOpenRecord: (record: SavedBriefRecord) => void;
  onSoftDeleteRecord: (id: string) => void;
  onOpenTrash: () => void;
}

export function MyBriefsPage({
  records,
  onCreateNew,
  onOpenRecord,
  onSoftDeleteRecord,
  onOpenTrash,
}: MyBriefsPageProps) {
  const [query, setQuery] = useState('');

  const filtered = records.filter((rec) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      rec.title.toLowerCase().includes(q) ||
      rec.result.source_request.toLowerCase().includes(q)
    );
  });

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return 'Unknown date';
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div>
          <p className="text-[13px] font-semibold text-[#2457E6]">My Briefs</p>
          <h1
            className="mt-1.5 text-[clamp(1.95rem,3.2vw,2.6rem)] font-extrabold tracking-[-0.025em] text-[#26364A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Saved Project Briefs
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-[#526478]">
            Manage your project briefs. Deleted briefs move safely to Trash under Settings → Data &amp; Privacy.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenTrash}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[13.5px] font-semibold text-[#526478] hover:border-[#2457E6]/40 hover:text-[#2457E6] whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            Trash
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] transition-all whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Brief
          </button>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="mt-10 rounded-[28px] border border-dashed border-[#C7D4E6] bg-white px-6 py-16 sm:py-20 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF2FE] border border-[#CFE0FA] text-[#2457E6]">
            <FolderOpen className="h-8 w-8" />
          </div>
          <h2
            className="mt-5 text-[22px] font-bold text-[#26364A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            No project briefs yet.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-[#526478]">
            Analyse a client request in the Workspace to create your first structured project brief.
          </p>
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#2457E6] px-6 text-[14.5px] font-semibold text-white hover:bg-[#1B44BB] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Open Workspace
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E6EC] pb-5">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved briefs..."
                aria-label="Search saved briefs"
                className="w-full h-10 rounded-xl border border-[#D8DEE7] bg-white pl-10 pr-4 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:border-[#2457E6] focus:outline-none"
              />
            </div>
            <p className="text-[13px] text-[#526478] tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'brief' : 'briefs'}
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
              <p className="text-[15px] font-semibold text-[#26364A]">No briefs match “{query}”.</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-3 text-[13.5px] font-semibold text-[#2457E6] hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {filtered.map((rec) => (
                <article
                  key={rec.id}
                  className="flex flex-col justify-between rounded-2xl bg-white border border-[#E2E6EC] p-6 shadow-[0_10px_24px_-18px_rgba(38,54,74,0.14)] hover:border-[#BFD3FA] transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[12px] text-[#66788D] flex flex-wrap items-center gap-x-1.5 gap-y-1">
                          <span>Created {formatDate(rec.created_at)}</span>
                          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                          <span>Updated {formatDate(rec.updated_at)}</span>
                          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-[#526478] tabular-nums">
                            v{rec.version_count ?? rec.current_version ?? 1}
                          </span>
                          {rec.status && (
                            <>
                              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                  rec.status === 'Finalised'
                                    ? 'bg-[#EBF7F1] text-[#1E6B4F] border border-[#A8DFC8]'
                                    : 'bg-[#EAF2FE] text-[#2457E6]'
                                }`}
                              >
                                {rec.status}
                              </span>
                            </>
                          )}
                        </p>
                        <h2 className="mt-1.5 text-[18px] font-bold text-[#26364A] leading-snug">
                          {rec.title}
                        </h2>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-[14px] leading-relaxed text-[#526478]">
                      {rec.result.project_overview.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenRecord(rec)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#EAF2FE] px-3 text-[13px] font-semibold text-[#2457E6] hover:bg-[#DCE9FD]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onSoftDeleteRecord(rec.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#FFD5A3] bg-[#FFF5E8] px-3 text-[13px] font-semibold text-[#8A4A00] hover:bg-[#FFE9CF]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Move to Trash
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenRecord(rec)}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#2457E6] hover:text-[#1B44BB]"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
