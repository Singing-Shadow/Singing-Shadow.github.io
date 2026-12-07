import { describe, expect, it } from 'vitest'

import {
  formatBuildTime,
  formatBytes,
  formatCount,
  formatDate,
  formatPopularity,
  formatResolution,
  initialOf,
  popularityLabel,
} from '@/lib/format'

describe('formatting helpers', () => {
  it('formats bytes across units', () => {
    expect(formatBytes(0)).toBe('—')
    expect(formatBytes(-1)).toBe('—')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(20 * 1024)).toBe('20 KB')
    expect(formatBytes(3.5 * 1024 * 1024)).toBe('3.5 MB')
    expect(formatBytes(30 * 1024 * 1024)).toBe('30 MB')
  })

  it('formats popularity in Chinese units', () => {
    expect(formatPopularity(1000)).toBe('1,000')
    expect(formatPopularity(5000)).toBe('5,000')
    expect(formatPopularity(10000)).toBe('1 万')
    expect(formatPopularity(12500)).toBe('1.3 万')
    expect(popularityLabel(0)).toBe('暂无热度数据')
    expect(popularityLabel(5000)).toBe('5,000收藏')
  })

  it('formats resolutions and counts', () => {
    expect(formatResolution(1600, 1200)).toBe('1600 × 1200')
    expect(formatCount(1200, '幅作品')).toBe('1,200 幅作品')
  })

  it('derives initials including emoji and empty names', () => {
    expect(initialOf('MiyU')).toBe('M')
    expect(initialOf('')).toBe('?')
    expect(initialOf('🐟')).toBe('🐟')
    expect(initialOf('  kan')).toBe('K')
  })

  it('formats ISO dates', () => {
    expect(formatDate('2026-12-08T00:00:00Z')).toMatch(/2026/)
    expect(formatDate('not-a-date')).toBe('not-a-date')
    expect(formatBuildTime('2026-12-08T00:00:00Z')).toMatch(/2026/)
    expect(formatBuildTime('invalid')).toBe('invalid')
  })
})
