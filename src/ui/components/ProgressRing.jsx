/**
 * [INPUT]: 依赖 preact 与 ./Icons.jsx 的 CheckIcon
 * [OUTPUT]: 导出 ProgressRing 组件，渲染环形缓冲/下载进度指示器
 * [POS]: src/ui/components 的胶囊状态指示组件；被 FloatingApp.jsx 调用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h } from 'preact';
import { CheckIcon } from './Icons.jsx';

export function ProgressRing({ percent = 0, ready = false, saved = false, queued = false, size = 26 }) {
  const stroke = 2.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference * (1 - clamped / 100);
  const done = saved || ready;

  return (
    <div
      class={`vb-ring ${done ? 'is-done' : queued ? 'is-queued' : ''}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          class="vb-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke-width={stroke}
          fill="none"
        />
        <circle
          class="vb-ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke-width={stroke}
          fill="none"
          stroke-dasharray={circumference}
          stroke-dashoffset={offset}
          stroke-linecap="round"
        />
      </svg>
      <span class="vb-ring-center">
        {done ? <CheckIcon size={12} /> : <span class="vb-ring-pct">{clamped}</span>}
      </span>
    </div>
  );
}
