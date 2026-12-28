'use client';

const STATUS_META: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'Pending Approval', cls: 'bg-amber-400 text-black' },
  UNDER_REVIEW: { label: 'Under Review', cls: 'bg-sky-400 text-black' },
  APPROVED: { label: 'Approved', cls: 'bg-lime text-black' },
  REJECTED: { label: 'Rejected', cls: 'bg-[#E10600] text-white' },
  REQUIRES_CORRECTION: { label: 'Requires Correction', cls: 'bg-orange-400 text-black' },
};

export function statusLabel(status?: string | null) {
  if (!status) return 'Pending Approval';
  return STATUS_META[status]?.label ?? status.replace(/_/g, ' ');
}

export function StatusBadge({ status, className = '' }: { status?: string | null; className?: string }) {
  const meta = STATUS_META[status ?? 'PENDING'] ?? {
    label: (status ?? 'Unknown').replace(/_/g, ' '),
    cls: 'bg-gray-300 text-black',
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${meta.cls} ${className}`}
    >
      {meta.label}
    </span>
  );
}
