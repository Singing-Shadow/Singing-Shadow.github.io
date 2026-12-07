export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

export function formatPopularity(value: number): string {
  if (value >= 10000) {
    const tenThousands = value / 10000
    return `${Number.isInteger(tenThousands) ? tenThousands : tenThousands.toFixed(1)} 万`
  }
  return new Intl.NumberFormat('zh-CN').format(value)
}

export function popularityLabel(value: number): string {
  return value > 0 ? `${formatPopularity(value)}收藏` : '暂无热度数据'
}

export function formatResolution(width: number, height: number): string {
  return `${width} × ${height}`
}

export function formatCount(value: number, unit: string): string {
  return `${new Intl.NumberFormat('zh-CN').format(value)} ${unit}`
}

export function initialOf(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  return Array.from(trimmed)[0]?.toUpperCase() ?? '?'
}

export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function formatBuildTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Shanghai',
    hour12: false,
  }).format(date)
}
