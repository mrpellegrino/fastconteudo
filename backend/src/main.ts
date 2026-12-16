import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { resolve } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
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
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:3411').split(','),
    methods: ['GET', 'POST', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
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
