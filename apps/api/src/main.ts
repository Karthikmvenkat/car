import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
// Named explicitly, or Request and Response resolve to the DOM types and
// res.end does not exist.
import type { NextFunction, Request, Response } from 'express';
import * as path from 'path';
import compression = require('compression');
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { contentTypeFor, StorageService } from './modules/configurator/storage/storage.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // gzip JSON and GLB responses (Meshopt-compressed GLBs shrink a further ~40%)
  app.use(compression({ filter: (req, res) => /model\/gltf|json|octet-stream/.test(String(res.getHeader('Content-Type') || '')) || compression.filter(req, res) }));
  app.useBodyParser('json', { limit: '1mb' });

  // Uploaded models and images. On a host with no disk that survives a
  // restart - Render, Fly, most containers - they come from the bucket
  // instead, which is what StorageService wrote them to.
  const storage = app.get(StorageService);
  if (storage.usesBucket) {
    app.use('/uploads', (req: Request, res: Response, next: NextFunction) => {
      void (async () => {
        try {
          const key = storage.normaliseKey(decodeURIComponent(req.path));
          const body = await storage.read(key);
          res.setHeader('Content-Type', contentTypeFor(key));
          res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.end(body);
        } catch {
          // A missing object is a 404 from the normal pipeline, not a 500.
          next();
        }
      })();
    });
    console.log(`Uploads served from bucket '${storage.bucket}'`);
  } else {
    app.useStaticAssets(path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')), {
      prefix: '/uploads/',
      maxAge: '7d',
      immutable: true,
      index: false,
      dotfiles: 'deny',
      setHeaders: (res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    });
  }

  // Global prefix
  app.setGlobalPrefix('api');

  // CORS
  const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:3000',
    'http://localhost:3001',
  ];

  // In production, also allow Vercel preview/production URLs
  if (process.env.NODE_ENV === 'production' && process.env.FRONTEND_URL) {
    allowedOrigins.push(process.env.FRONTEND_URL);
  }

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);
      // Allow any .vercel.app domain (preview deployments)
      if (origin.endsWith('.vercel.app')) return callback(null, true);
      // Allow any .onrender.com domain
      if (origin.endsWith('.onrender.com')) return callback(null, true);
      if (origin.endsWith('.koyeb.app')) return callback(null, true);
      // Allow Firebase Hosting domains
      if (origin.endsWith('.web.app')) return callback(null, true);
      if (origin.endsWith('.firebaseapp.com')) return callback(null, true);
      // Allow the custom domains (new primary and legacy)
      if (
        origin === 'https://primedrive4u.com' ||
        origin.endsWith('.primedrive4u.com') ||
        origin === 'https://chakra-associates.com' ||
        origin.endsWith('.chakra-associates.com')
      )
        return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // In development, allow all origins
      if (process.env.NODE_ENV !== 'production') return callback(null, true);
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    // Downloads name themselves in Content-Disposition. A browser hides that
    // header from scripts unless it is listed here, so without this an
    // exported spreadsheet saves under a guessed name instead of the dated
    // one the API chose.
    exposedHeaders: ['Content-Disposition'],
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('CAR API')
    .setDescription('CAR automotive platform API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  // 0.0.0.0, not localhost: a container that binds only to the loopback
  // interface fails its host health check from outside.
  await app.listen(port, '0.0.0.0');
  console.log(`CAR API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}

bootstrap();
