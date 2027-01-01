import { useState } from 'react';
import { History, ChevronDown, ChevronUp, RotateCcw, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { BriefVersionRecord } from '../types/brief';

interface VersionHistoryPanelProps {
  versions: BriefVersionRecord[];
  currentVersion: number;
  onRestoreVersion: (version: BriefVersionRecord) => void;
}

export function VersionHistoryPanel({
  versions,
  currentVersion,
  onRestoreVersion,
}: VersionHistoryPanelProps) {
  const [open, setOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  if (versions.length === 0) return null;

  const sorted = [...versions].sort((a, b) => b.version_number - a.version_number);

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="rounded-2xl border border-[#E2E6EC] bg-white overflow-hidden shadow-[0_8px_22px_-16px_rgba(38,54,74,0.12)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-4 px-5 py-3.5 bg-[#F8F7F2]/85 hover:bg-[#F1EFE7] transition-colors text-left"
      >
        <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
          <History className="h-4 w-4 text-[#2457E6]" />
          <span className="font-bold text-[#26364A]">Version History</span>
          <span className="rounded-md bg-[#EAF2FE] px-2 py-0.5 text-[11.5px] font-semibold text-[#2457E6] tabular-nums">
            {versions.length} {versions.length === 1 ? 'snapshot' : 'snapshots'} · Current v{currentVersion}
          </span>
          <span className="hidden sm:inline text-[12px] text-[#66788D]">
            Version 1 (Original AI Analysis) is permanently preserved.
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2457E6] shrink-0">
          {open ? 'Hide' : 'Show'}
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <ul className="divide-y divide-[#EEF2F6]">
          {sorted.map((ver) => {
            const isPreviewing = previewId === ver.id;
            const isOriginal = ver.version_number === 1;
            const respondedCount = ver.responses_snapshot.filter((r) => r.client_response.trim()).length;

            return (
              <li key={ver.id} className="px-5 py-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] font-bold text-[#2457E6] bg-[#EAF2FE] px-2 py-0.5 rounded-md tabular-nums">
                        v{ver.version_number}
                      </span>
                      <span className="text-[14px] font-bold text-[#26364A]">{ver.label}</span>
                      {ver.is_finalised && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#EBF7F1] border border-[#A8DFC8] px-2 py-0.5 text-[11px] font-bold text-[#1E6B4F]">
                          <ShieldCheck className="h-3 w-3" />
                          Finalised
                        </span>
                      )}
                      {isOriginal && (
                        <span className="rounded-md bg-[#F8F7F2] border border-[#D8DEE7] px-2 py-0.5 text-[11px] font-semibold text-[#526478]">
                          Immutable source
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-[#66788D]">
                      Saved {formatTimestamp(ver.created_at)}
                      <span className="mx-1.5 text-[#CBD5E1]" aria-hidden="true">·</span>
                      {ver.checklist_snapshot.length} deliverables
                      <span className="mx-1.5 text-[#CBD5E1]" aria-hidden="true">·</span>
                      {respondedCount} client responses recorded
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewId(isPreviewing ? null : ver.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D8DEE7] bg-white px-2.5 text-[12px] font-semibold text-[#526478] hover:border-[#2457E6] hover:text-[#2457E6] transition-colors"
                    >
                      {isPreviewing ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {isPreviewing ? 'Hide preview' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(ver)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#EAF2FE] px-2.5 text-[12px] font-semibold text-[#2457E6] hover:bg-[#DCE9FD] transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore to draft
                    </button>
                  </div>
                </div>

                {isPreviewing && (
                  <div className="rounded-xl border border-[#E2E6EC] bg-[#F8F7F2] p-4 text-[12.5px] leading-relaxed text-[#26364A] space-y-2.5">
                    <div>
                      <p className="font-bold text-[#526478] uppercase text-[10.5px] tracking-[0.05em]">
                        Confirmed Scope Snapshot
                      </p>
                      <p className="mt-0.5 whitespace-pre-line">
                        {ver.finalised_snapshot?.agreed_scope || ver.brief_snapshot.confirmed_scope || '—'}
                      </p>
                    </div>
                    {ver.finalised_snapshot && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#E2E6EC] pt-2.5">
                        <div>
                          <p className="font-bold text-[#526478] uppercase text-[10.5px] tracking-[0.05em]">
                            Approval Status
                          </p>
                          <p className="mt-0.5 font-semibold text-[#1E6B4F]">
                            {ver.finalised_snapshot.client_approval_status}
                          </p>
                        </div>
                        <div>
                          <p className="font-bold text-[#526478] uppercase text-[10.5px] tracking-[0.05em]">
                            Budget
                          </p>
                          <p className="mt-0.5">{ver.finalised_snapshot.budget || 'Not supplied'}</p>
                        </div>
                        <div>
                          <p className="font-bold text-[#526478] uppercase text-[10.5px] tracking-[0.05em]">
                            Exclusions
                          </p>
                          <p className="mt-0.5 whitespace-pre-line">
                            {ver.finalised_snapshot.exclusions || 'None recorded'}
                          </p>
                        </div>
                      </div>
                    )}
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
