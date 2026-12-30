import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { createHash, randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';

export interface StoredObject {
  storageKey: string;
  /** Public URL path. Always "/uploads/<key>", whichever backend stored it. */
  url: string;
  sizeBytes: number;
  contentHash: string;
}

/** Content types for the handful of things this service actually stores. */
const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.json': 'application/json',
};

export function contentTypeFor(key: string): string {
  return CONTENT_TYPES[path.extname(key).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * Object storage adapter, backed by S3 where it is configured and by local
 * disk otherwise.
 *
 * Disk is right for development and wrong everywhere else: every free host
 * wipes it on restart, so an image uploaded through the admin survives only
 * until the instance next sleeps. The bucket is Neon's own object storage,
 * in the same region as the database.
 *
 * Both backends return the same "/uploads/<key>" URL. The API serves that
 * path, streaming from the bucket when one is configured, so nothing stored
 * in the database has to change and the bucket need not be public.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  readonly rootDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
  readonly publicPrefix = '/uploads';

  readonly bucket = process.env.S3_BUCKET || 'uploads';
  private readonly s3: S3Client | null = StorageService.makeClient();

  /** True when uploads go to the bucket rather than to disk. */
  get usesBucket(): boolean {
    return this.s3 !== null;
  }

  private static makeClient(): S3Client | null {
    const endpoint = process.env.AWS_ENDPOINT_URL_S3;
    if (!endpoint || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      return null;
    }
    return new S3Client({
      region: process.env.AWS_REGION || 'auto',
      endpoint,
      // Path style: the bucket is a path on the endpoint host, not a
      // subdomain of it.
      forcePathStyle: true,
    });
  }

  static hash(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex');
  }

  async put(folder: string, filename: string, buffer: Buffer): Promise<StoredObject> {
    const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '_').replace(/\.\./g, '_');
    const ext = path.extname(filename).toLowerCase().replace(/[^.a-z0-9]/g, '');
    const base = path
      .basename(filename, path.extname(filename))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 60);
    const storageKey = `${safeFolder}/${base || 'file'}-${randomBytes(4).toString('hex')}${ext}`;

    if (this.s3) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
          Body: buffer,
          ContentType: contentTypeFor(storageKey),
        }),
      );
    } else {
      const absolute = this.resolveKey(storageKey);
      await fs.mkdir(path.dirname(absolute), { recursive: true });
      await fs.writeFile(absolute, buffer);
    }

    return {
      storageKey,
      url: `${this.publicPrefix}/${storageKey}`,
      sizeBytes: buffer.length,
      contentHash: StorageService.hash(buffer),
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    if (!this.s3) return fs.readFile(this.resolveKey(storageKey));

    try {
      const out = await this.s3.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: this.normaliseKey(storageKey) }),
      );
      const body = out.Body as { transformToByteArray?: () => Promise<Uint8Array> } | undefined;
      if (!body?.transformToByteArray) throw new Error('Empty response body');
      return Buffer.from(await body.transformToByteArray());
    } catch (err) {
      const name = (err as { name?: string }).name;
      if (name === 'NoSuchKey' || name === 'NotFound') {
        throw new NotFoundException(`No stored object at ${storageKey}`);
      }
      throw err;
    }
  }

  async remove(storageKey: string): Promise<void> {
    try {
      if (this.s3) {
        await this.s3.send(
          new DeleteObjectCommand({ Bucket: this.bucket, Key: this.normaliseKey(storageKey) }),
        );
      } else {
        await fs.unlink(this.resolveKey(storageKey));
      }
    } catch (err) {
      this.logger.warn(`Could not delete ${storageKey}: ${(err as Error).message}`);
    }
  }

  /**
   * Strip a leading slash or "/uploads/" prefix.
   *
   * Callers hold keys, but what is in the database is the URL, and the two
   * differ by that prefix. Accepting either keeps the serving path simple.
   */
  normaliseKey(storageKey: string): string {
    const trimmed = storageKey.replace(/^\/+/, '');
    const prefix = `${this.publicPrefix.replace(/^\/+/, '')}/`;
    const key = trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
    if (key.includes('..')) throw new Error('Invalid storage key');
    return key;
  }

  /** Resolve a key to an absolute path, refusing anything that escapes the storage root. */
  private resolveKey(storageKey: string): string {
    const absolute = path.resolve(this.rootDir, this.normaliseKey(storageKey));
    if (!absolute.startsWith(this.rootDir + path.sep)) {
      throw new Error('Invalid storage key');
    }
    return absolute;
  }
}
