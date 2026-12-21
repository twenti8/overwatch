import { useState } from 'react';
import { ExternalLink, FileText, X } from 'lucide-react';
import type { PatchData } from '../types/overwatch';

interface PatchNotesPanelProps {
  patch: PatchData;
  onClose: () => void;
}

export function PatchNotesPanel({ patch, onClose }: PatchNotesPanelProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const history = patch.history?.length
    ? patch.history
    : [
        {
          gid: 'latest',
          title: patch.title,
          date: patch.date,
          thaiDate: patch.thaiDate,
          summary: patch.summary,
          contents: patch.contents,
          url: patch.url,
        },
      ];
  const activeItem = history[selectedIndex] || history[0];

  return (
    <section
      aria-label="รายละเอียดแพตช์โน้ตล่าสุด"
      className="mt-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 text-left transition-all duration-150"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#60A5FA]">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#1E293B] leading-snug">
              {activeItem.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              เผยแพร่เมื่อ {activeItem.thaiDate} · App ID {patch.appId}
              {patch.isFallback ? ' (ข้อมูลสำรองออฟไลน์)' : ' · ข้อมูลตรงจาก Steam News'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่างแพตช์โน้ต"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-[#1E293B] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {history.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="ประวัติแพตช์ล่าสุด">
          {history.map((item, idx) => {
            const isActive = idx === selectedIndex;
            return (
              <button
                key={item.gid || idx}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedIndex(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#60A5FA] text-white'
                    : 'bg-white text-slate-600 border border-[#E2E8F0] hover:bg-slate-100'
                }`}
              >
                {item.thaiDate}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 rounded-xl bg-white border border-[#E2E8F0] p-3.5 max-h-64 overflow-y-auto">
        <p className="whitespace-pre-line text-xs sm:text-sm leading-relaxed text-slate-700">
          {activeItem.contents || activeItem.summary}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="tabular-nums">ตรวจสอบเมื่อ {patch.fetchedAtThai}</span>
        {activeItem.url && (
          <a
            href={activeItem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#3B82F6] hover:underline"
          >
            อ่านประกาศต้นฉบับบน Steam
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </section>
  );
}
