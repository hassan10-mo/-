import { Droplets, Sun, Sparkles, Moon, Sprout, HeartPulse } from 'lucide-react';
import type { PlantStatus } from '../types';
import { STATUS_META } from '../engines/wateringEngine';

const TONE_CLASSES: Record<'sky' | 'coral' | 'sun' | 'lavender' | 'sage', string> = {
  sky: 'bg-[#DDF3F6] text-[#17626E] dark:bg-[#173035] dark:text-[#7CD3DF]',
  coral: 'bg-[#FFE7E2] text-[#B3352B] dark:bg-[#3A1F1D] dark:text-[#F4958C]',
  sun: 'bg-[#FFF1C2] text-[#8A5B00] dark:bg-[#342B14] dark:text-[#F3CE68]',
  lavender: 'bg-[#ECE6FA] text-[#534288] dark:bg-[#27203B] dark:text-[#C2B3F0]',
  sage: 'bg-[#DCF4E6] text-[#1A6B45] dark:bg-[#183326] dark:text-[#78D9A8]',
};

function StatusIcon({ status, className }: { status: PlantStatus; className?: string }) {
  switch (status) {
    case 'healthy':
      return <Droplets className={className} aria-hidden="true" />;
    case 'thirsty':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'needs_light':
      return <Sun className={className} aria-hidden="true" />;
    case 'treating':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'dormant':
      return <Moon className={className} aria-hidden="true" />;
    case 'repotted':
    default:
      return <Sprout className={className} aria-hidden="true" />;
  }
}

export function StatusBadge({ status }: { status: PlantStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[meta.tone]}`}
    >
      <StatusIcon status={status} className="w-3.5 h-3.5 shrink-0" />
      {meta.labelAr}
    </span>
  );
}
