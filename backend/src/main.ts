import 'dotenv/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { CorsOptionsCallback } from '@nestjs/common/interfaces/external/cors-options.interface';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { resolve } from 'node:path';
import { AppModule } from './app.module';
import { SiteAccess } from './modules/sites/authorization/site-access';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  // Ative apenas em instalações expostas exclusivamente por um proxy confiável.
  if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1);
  app.use(helmet());
  // Funciona na raiz de um domínio próprio ou sob a rota exclusiva do proxy.
  const prefix = '/fastconteudo';
  app.use(
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (req.path === prefix) {
        res.redirect(308, prefix + '/');
        return;
      }
      if (req.path.startsWith(prefix + '/')) {
        req.url = req.url.slice(prefix.length);
      }
      next();
    },
  );
  app.use(
    '/media',
    helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }),
  );
  app.use(
    '/admin/login',
    rateLimit({
      windowMs: 60_000,
      limit: 10,
      skipSuccessfulRequests: true,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { message: 'Muitas tentativas. Tente novamente em um minuto.' },
    }),
    express.json({ limit: '8kb' }),
  );
  app.use(
    '/mcp',
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      if (req.method === 'POST' && req.headers.origin !== undefined) {
        res
          .status(403)
          .json({ message: 'Use o cliente MCP fora do navegador.' });
        return;
      }
      next();
    },
    rateLimit({
      windowMs: 60000,
      limit: 180,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  );
  app.use(
    '/mcp/agent',
    rateLimit({
      windowMs: 60000,
      limit: 30,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
    express.json({ limit: '8kb' }),
  );
  app.use(express.json({ limit: '8mb' }));
  app.use(
    '/admin',
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  );
  app.use(
    ['/admin', '/api/v1/posts'],
    (
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      res.setHeader('Cache-Control', 'private, no-store');
      next();
    },
  );
  const sites = app.get(SiteAccess);
  app.use(
    '/api/v1/posts',
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      skipSuccessfulRequests: true,
      requestWasSuccessful: (_req, res) => res.statusCode !== 401,
    }),
  );
  const panelOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3411')
    .split(',')
    .map((value) => value.trim());
  app.enableCors((req: express.Request, callback: CorsOptionsCallback) => {
    const reader = req.path.match(
      /^\/api\/v1\/posts(?:\/([^/]+)\/[^/]+)?\/?$/i,
    );
    const site = reader?.[1] ?? req.query.site;
    const origins = reader
      ? sites.origins(typeof site === 'string' ? site : '')
      : panelOrigins;
    callback(null, {
      origin: origins,
      methods: reader ? ['GET'] : ['GET', 'POST', 'PUT'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });
  });
  app.useGlobalPipes(
    new ValidationPipe({
      validateCustomDecorators: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  if (process.env.FRONTEND_DIR)
    app.use(express.static(resolve(process.env.FRONTEND_DIR)));
  app.enableShutdownHooks();
  await app.listen(
    Number(process.env.PORT ?? 3410),
    process.env.HOST ?? '127.0.0.1',
  );
}
void bootstrap();
