import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { USER_READ_ROLES } from '../../common/auth-roles';
import { SaveSiteBrandingDto } from './site-branding.dto';
const sharp: typeof import('sharp').default = require('sharp');
export const DEFAULT_BRANDING = {
  siteName: 'PrimeDrive4U',
  websiteTitle: 'PrimeDrive4U — Your Automotive Partner',
  adminTitle: 'PrimeDrive4U Admin',
};
export async function normalizeBrandIcon(
  input: string,
): Promise<Buffer | null> {
  if (!input) return null;
  const match =
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(input);
  if (!match || input.length > 700000)
    throw new BadRequestException(
      'Upload a PNG, JPEG or WebP icon up to 512 KB.',
    );
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > 512 * 1024)
    throw new BadRequestException('Icon must be at most 512 KB.');
  try {
    const options = {
      limitInputPixels: 16_000_000,
      failOn: 'warning' as const,
    };
    const metadata = await sharp(bytes, options).metadata();
    if (
      !['png', 'jpeg', 'webp'].includes(metadata.format ?? '') ||
      (metadata.pages ?? 1) !== 1
    )
      throw new Error('Unsupported icon');
    return await sharp(bytes, options)
      .rotate()
      .resize(128, 128, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();
  } catch {
    throw new BadRequestException(
      'Upload a valid, non-animated icon up to 16 megapixels.',
    );
  }
}
@Injectable()
export class SiteBrandingService {
  constructor(private readonly db: PrismaService) {}
  async get() {
    const saved = await this.db.siteBranding.findUnique({
      where: { id: 'default' },
      select: {
        siteName: true,
        websiteTitle: true,
        adminTitle: true,
        version: true,
        iconPng: true,
      },
    });
    if (!saved) return { ...DEFAULT_BRANDING, version: 0, hasIcon: false };
    const { iconPng, ...fields } = saved;
    return { ...fields, hasIcon: Boolean(iconPng) };
  }
  async icon() {
    const saved = await this.db.siteBranding.findUnique({
      where: { id: 'default' },
      select: { iconPng: true },
    });
    if (!saved?.iconPng) throw new NotFoundException('No custom site icon');
    return saved.iconPng;
  }
  async save(dto: SaveSiteBrandingDto, actorId: string) {
    const icon =
      dto.iconDataUrl === undefined
        ? undefined
        : await normalizeBrandIcon(dto.iconDataUrl);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.db.$transaction(
          async (tx) => {
            const actor = await tx.user.findUnique({
              where: { id: actorId },
              select: { role: true, status: true },
            });
            if (
              !actor ||
              actor.status !== 'ACTIVE' ||
              !USER_READ_ROLES.includes(actor.role)
            )
              throw new ForbiddenException();
            const current = await tx.siteBranding.findUnique({
              where: { id: 'default' },
            });
            if ((current?.version ?? 0) !== dto.expectedVersion)
              throw new ConflictException(
                'Branding changed. Reload settings before saving again.',
              );
            const fields = {
              siteName: dto.siteName,
              websiteTitle: dto.websiteTitle,
              adminTitle: dto.adminTitle,
              iconPng: icon,
              updatedById: actorId,
            };
            const saved = current
              ? await tx.siteBranding.update({
                  where: { id: 'default' },
                  data: { ...fields, version: { increment: 1 } },
                })
              : await tx.siteBranding.create({
                  data: { id: 'default', ...fields, version: 1 },
                });
            await tx.auditLog.create({
              data: {
                userId: actorId,
                action: 'SITE_BRANDING_UPDATED',
                entity: 'SiteBranding',
                entityId: 'default',
                metadata: {
                  version: saved.version,
                  hasIcon: Boolean(saved.iconPng),
                },
              },
            });
            return {
              siteName: saved.siteName,
              websiteTitle: saved.websiteTitle,
              adminTitle: saved.adminTitle,
              version: saved.version,
              hasIcon: Boolean(saved.iconPng),
            };
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          ['P2034', 'P2002'].includes(error.code)
        ) {
          if (attempt < 2) continue;
          throw new ConflictException('Branding changed. Reload settings.');
        }
        throw error;
      }
    }
    throw new ConflictException('Branding changed.');
  }
}
