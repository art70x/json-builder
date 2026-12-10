const IS_APPLE = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgent)

/** Label for the primary shortcut modifier on this platform. */
export const MOD_KEY = IS_APPLE ? '⌘' : 'Ctrl+'
