export const listStateStyles = {
  stack: { display: 'grid', justifyItems: 'start', gap: '12px', minWidth: 0 },
  heading: {
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '1.125em',
    fontWeight: 600,
    color: 'var(--dsw-alias-label-primary)',
  },
  paragraph: { margin: 0 },
  detail: { margin: 0, color: 'var(--dsw-alias-label-secondary)' },
  query: { margin: 0, color: 'var(--dsw-alias-label-secondary)', overflowWrap: 'anywhere' },
  skeleton: { display: 'grid', gap: '48px', padding: '24px 16px' },
  skeletonRow: { display: 'grid', gap: '8px' },
  skeletonBar: { blockSize: '14px', background: 'var(--dsw-alias-bg-layer-2)' },
} as const
