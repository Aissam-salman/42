import path from 'node:path'
import url from 'node:url'

/**
 * adonis-autoswagger config. Docs are built from routes, validators and the
 * JSDoc annotations on controller methods (see README "API conventions").
 */
export default {
  path: path.dirname(url.fileURLToPath(import.meta.url)) + '/../',
  info: {
    title: 'Transcendence API',
    version: '1.0.0',
    description:
      'Authenticate with POST /api/v1/auth/login, then click "Authorize" and paste the token.',
  },
  tagIndex: 3, // /api/v1/<tag>/...
  snakeCase: false, // API responses are camelCase
  ignore: ['/swagger', '/docs', '/'],
  preferredPutPatch: 'PATCH',
  common: {
    parameters: {},
    headers: {},
  },
  authMiddlewares: ['auth'],
  defaultSecurityScheme: 'BearerAuth',
  persistAuthorization: true,
  showFullPath: true,
}
