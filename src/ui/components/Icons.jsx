/**
 * [INPUT]: 依赖 preact
 * [OUTPUT]: 导出 PlayIcon、DownloadIcon、ClockIcon、CheckIcon、CloseIcon、ChevronDownIcon、TrashIcon 与 ShieldIcon
 * [POS]: src/ui/components 的统一矢量图标库；供 FloatingApp、PopupApp、VideoCard 与 ProgressRing 复用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h } from 'preact';

export function PlayIcon({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4.5 3.2L12.8 8L4.5 12.8V3.2Z" fill="currentColor" />
    </svg>
  );
}

export function DownloadIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 2.5V10.5M8 10.5L4.8 7.3M8 10.5L11.2 7.3M2.8 12.8H13.2"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function ClockIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.6" stroke="currentColor" stroke-width="1.6" />
      <path
        d="M8 4.8V8.2L10.3 9.6"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function CheckIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.2 8.4L6.5 11.6L12.8 4.6"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function CloseIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4 6.2L8 10.2L12 6.2"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function TrashIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 4.5H13M5.8 4.5V3.2C5.8 2.8 6.1 2.5 6.5 2.5H9.5C9.9 2.5 10.2 2.8 10.2 3.2V4.5M11.8 4.5L11.2 12.6C11.1 13.1 10.7 13.5 10.2 13.5H5.8C5.3 13.5 4.9 13.1 4.8 12.6L4.2 4.5"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function ShieldIcon({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 2L13 4V8.2C13 11.2 10.9 13.4 8 14.2C5.1 13.4 3 11.2 3 8.2V4L8 2Z"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
    </svg>
  );
}
