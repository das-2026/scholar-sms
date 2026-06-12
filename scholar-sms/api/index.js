import { createApiApp } from '../server/api-app.js';

// Vercel's Node runtime accepts an Express app as the request handler.
// All /api/* requests are routed here by vercel.json.
export default createApiApp();
