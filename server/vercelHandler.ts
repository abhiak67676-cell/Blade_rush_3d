import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const rawUrl = req.url || '/api';
    const parsed = new URL(rawUrl, 'http://localhost');
    const vpath = parsed.searchParams.get('__vpath');
    if (vpath !== null) {
      parsed.searchParams.delete('__vpath');
      const cleanPath = vpath.startsWith('/') ? vpath : `/${vpath}`;
      const qs = parsed.searchParams.toString();
      req.url = `/api${cleanPath}${qs ? `?${qs}` : ''}`;
    } else if (parsed.pathname === '/api/index') {
      const qs = parsed.searchParams.toString();
      req.url = `/api${qs ? `?${qs}` : ''}`;
    } else if (!parsed.pathname.startsWith('/api')) {
      const qs = parsed.searchParams.toString();
      req.url = `/api${parsed.pathname.startsWith('/') ? '' : '/'}${parsed.pathname}${qs ? `?${qs}` : ''}`;
    }
    return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Temporary server error. Please try again.' }));
    }
  }
}
