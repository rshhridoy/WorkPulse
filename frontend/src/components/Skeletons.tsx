import React from "react";

export const KpiSkeletonGrid: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="h-[116px] rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="mt-4 h-7 w-20 animate-pulse rounded bg-slate-200" />
        <div className="mt-2 h-3 w-32 animate-pulse rounded bg-slate-100" />
      </div>
    ))}
  </div>
);

export const TableSkeletonRows: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6,
}) => (
  <>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <tr key={rIdx} className="h-[56px] border-b border-slate-100">
        {Array.from({ length: cols }).map((__, cIdx) => (
          <td key={cIdx} className="px-4 py-3">
            <div
              className="h-4 animate-pulse rounded bg-slate-200/80"
              style={{ width: cIdx === 0 ? "75%" : cIdx === cols - 1 ? "55%" : "65%" }}
            />
          </td>
        ))}
      </tr>
    ))}
  </>
);
