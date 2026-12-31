// The custom hostname stays on its proxied DNS record while the route is staged.
const routing = process.env.WALLGO_ROUTING
if (routing !== 'stage' && routing !== 'live') {
  throw new Error('Set WALLGO_ROUTING to stage or live before deploying.')
}

export default {
  worker: {
    name: 'wallgo',
    compatibilityDate: '2026-12-31',
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: 'auto-trailing-slash', notFoundHandling: 'none' },
    triggers:
      routing === 'live'
        ? [{ type: 'fetch', pattern: 'wallgo.garyc.fyi/*', zone: 'garyc.fyi' }]
        : [],
    observability: {
      enabled: true,
      redactQueryString: true,
      logs: { invocationLogs: false },
      traces: { enabled: true, headSamplingRate: 0.01 },
    },
  },
}
