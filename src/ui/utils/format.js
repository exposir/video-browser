/**
 * [INPUT]: 无外部依赖，纯 JS 媒体元数据格式化工具
 * [OUTPUT]: 导出 formatBytes、formatDuration、inferFileExt 与 summarizeTracks
 * [POS]: src/ui/utils 的唯一格式化工具模块；被 FloatingApp、PopupApp 与 VideoCard 复用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 || idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatDuration(sec) {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '--:--';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function inferFileExt(session) {
  if (!session || session.type === 'direct') return '.mp4';
  const tracks = session.tracks || [];
  const active = tracks.filter((t) => t.totalBytes > 0);
  if (active.length === 0) return '.mp4';
  const allMp4 = active.every((t) => t.isFmp4);
  if (allMp4) return '.mp4';
  const hasWebm = active.some((t) => (t.mimeType || '').toLowerCase().includes('webm'));
  if (hasWebm) return '.webm';
  return '.mp4';
}

export function summarizeTracks(session) {
  const tracks = (session && session.tracks) || [];
  const active = tracks.filter((t) => t.totalBytes > 0);
  if (active.length === 0) return session?.type === 'direct' ? '直链 MP4' : 'MSE 流';
  const kinds = [...new Set(active.map((t) => t.kind).filter((k) => k !== 'unknown'))];
  if (kinds.includes('video') && kinds.includes('audio')) return '音视频双轨';
  if (kinds.includes('video')) return '视频轨';
  if (kinds.includes('audio')) return '音频轨';
  return 'MSE 流';
}
