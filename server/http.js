/* 极简 HTTP 框架：路由、JSON body、静态文件、CORS、错误处理（零依赖） */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};

/* ---------------- 请求上下文 ---------------- */
class Ctx {
  constructor(req, res, url, ip) {
    this.req = req;
    this.res = res;
    this.url = url;
    this.pathname = decodeURIComponent(url.pathname);
    this.query = Object.fromEntries(url.searchParams.entries());
    this.params = {};
    this.body = null;
    this.ip = ip;
    this.state = {};
    this._sent = false;
  }
  header(name) { return this.req.headers[String(name).toLowerCase()]; }
  json(status, data) {
    if (this._sent) return;
    this._sent = true;
    const body = Buffer.from(JSON.stringify(data));
    this.res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': body.length,
      'cache-control': 'no-store'
    });
    this.res.end(body);
  }
  ok(data) {
    if (data && typeof data === 'object' && !Array.isArray(data)) this.json(200, Object.assign({ ok: true }, data));
    else this.json(200, { ok: true, data: data });
  }
  fail(status, message, extra) {
    this.json(status, Object.assign({ ok: false, error: message }, extra || {}));
  }
  send(status, body, type) {
    if (this._sent) return;
    this._sent = true;
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
    this.res.writeHead(status, {
      'content-type': type || 'text/plain; charset=utf-8',
      'content-length': buf.length
    });
    this.res.end(buf);
  }
}

/* ---------------- body 读取 ---------------- */
function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limitBytes) {
        reject(Object.assign(new Error('请求体过大'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseBody(ctx, limitBytes) {
  return readBody(ctx.req, limitBytes).then((buf) => {
    if (!buf.length) return null;
    const ct = String(ctx.header('content-type') || '');
    const text = buf.toString('utf8');
    if (ct.includes('application/json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
      try { return JSON.parse(text); } catch (e) { return null; }
    }
    if (ct.includes('application/x-www-form-urlencoded')) {
      return Object.fromEntries(new URLSearchParams(text).entries());
    }
    return text;
  });
}

/* ---------------- 路由匹配 ---------------- */
function matchRoute(pattern, pathname) {
  const p = pattern.split('/').filter(Boolean);
  const u = pathname.split('/').filter(Boolean);
  if (p.length !== u.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i][0] === ':') params[p[i].slice(1)] = u[i];
    else if (p[i] !== u[i]) return null;
  }
  return params;
}

/* ---------------- 静态文件 ---------------- */
function serveStatic(ctx, rootDir) {
  let rel = ctx.pathname;
  if (rel.endsWith('/')) rel += 'index.html';
  const full = path.join(rootDir, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!full.startsWith(path.resolve(rootDir))) { ctx.fail(403, 'forbidden'); return true; }

  let stat;
  try { stat = fs.statSync(full); } catch (e) { return false; }
  if (stat.isDirectory()) {
    const idx = path.join(full, 'index.html');
    if (!fs.existsSync(idx)) return false;
    return sendFile(ctx, idx);
  }
  return sendFile(ctx, full);
}

function sendFile(ctx, file) {
  const ext = path.extname(file).toLowerCase();
  const data = fs.readFileSync(file);
  const isHtml = ext === '.html';
  ctx.res.writeHead(200, {
    'content-type': MIME[ext] || 'application/octet-stream',
    'content-length': data.length,
    'cache-control': isHtml ? 'no-cache' : 'public, max-age=86400'
  });
  ctx._sent = true;
  ctx.res.end(data);
  return true;
}

/* ---------------- 应用 ---------------- */
function createApp(opts) {
  opts = opts || {};
  const routes = [];
  const statics = [];
  const maxBody = opts.maxBody || 12 * 1024 * 1024;
  let errorHandler = null;

  function route(method, pattern, handler) {
    routes.push({ method: method.toUpperCase(), pattern, handler });
  }
  function addStatic(prefix, dir) {
    statics.push({ prefix: prefix.replace(/\/$/, ''), dir: path.resolve(dir) });
  }

  async function dispatch(req, res) {
    const ip = (opts.trustProxy && req.headers['x-forwarded-for'])
      ? String(req.headers['x-forwarded-for']).split(',')[0].trim()
      : (req.socket && req.socket.remoteAddress) || 'unknown';

    const url = new URL(req.url, 'http://localhost');
    const ctx = new Ctx(req, res, url, ip);

    // CORS
    if (opts.cors) {
      const origin = req.headers.origin || '*';
      const allow = opts.corsOrigin || '*';
      res.setHeader('access-control-allow-origin', allow === '*' ? '*' : (allow.split(',').includes(origin) ? origin : allow.split(',')[0]));
      res.setHeader('access-control-allow-methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('access-control-allow-headers', 'content-type,authorization');
      res.setHeader('access-control-max-age', '86400');
      if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    }

    try {
      const method = req.method.toUpperCase();

      // 1. 路由优先
      for (const r of routes) {
        if (r.method !== method) continue;
        const params = matchRoute(r.pattern, ctx.pathname);
        if (!params) continue;
        ctx.params = params;
        if (method !== 'GET' && method !== 'HEAD') {
          ctx.body = await parseBody(ctx, maxBody);
        }
        await r.handler(ctx);
        if (!ctx._sent) ctx.ok();
        return;
      }

      // 2. 静态（GET only）
      if (method === 'GET' || method === 'HEAD') {
        for (const s of statics) {
          if (s.prefix && !(ctx.pathname === s.prefix || ctx.pathname.startsWith(s.prefix + '/'))) continue;
          const sub = s.prefix ? ctx.pathname.slice(s.prefix.length) || '/' : ctx.pathname;
          const subCtx = Object.create(ctx);
          subCtx.pathname = sub;
          if (serveStatic(subCtx, s.dir)) { ctx._sent = subCtx._sent; return; }
        }
      }

      ctx.fail(404, 'not found');
    } catch (e) {
      const status = e.statusCode || 500;
      if (status >= 500) console.error('[server]', e);
      if (errorHandler) { try { errorHandler(e, ctx); return; } catch (_) { /* ignore */ } }
      if (!ctx._sent) ctx.fail(status, e.message || 'internal error');
    }
  }

  const server = http.createServer((req, res) => { dispatch(req, res); });

  return {
    route, get: (p, h) => route('GET', p, h), post: (p, h) => route('POST', p, h),
    put: (p, h) => route('PUT', p, h), del: (p, h) => route('DELETE', p, h),
    static: addStatic,
    onError: (fn) => { errorHandler = fn; },
    listen: (port, host, cb) => server.listen(port, host, cb),
    server
  };
}

module.exports = { createApp, Ctx };
