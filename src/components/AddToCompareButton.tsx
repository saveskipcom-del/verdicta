'use client';

import { useCompareTray } from '@/components/CompareTray';

export function AddToCompareButton({ slug, name }: { slug: string; name: string }) {
  const { hasItem, toggleItem } = useCompareTray();
  const active = hasItem(slug);

  return (
    <button
      type="button"
      onClick={() => toggleItem({ slug, name })}
      className={`w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded border transition-colors duration-state-change ${
        active
          ? 'border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container'
          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
      }`}
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        {active ? 'check_box' : 'add_box'}
      </span>
      <span className="font-label text-label-md">
        {active ? `Added to compare tray` : `Add ${name} to compare tray`}
      </span>
    </button>
  );
}
