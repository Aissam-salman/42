/** Avatars live under public/, served by the static middleware and kept in a Docker volume in production. */
export const AVATAR_DIR = 'public/uploads/avatars'
/** Public path of the folder above (relative to the backend origin). */
export const AVATAR_URL_PREFIX = '/uploads/avatars'
export const DEFAULT_AVATAR_URL = `${AVATAR_URL_PREFIX}/default-avatar.png`
