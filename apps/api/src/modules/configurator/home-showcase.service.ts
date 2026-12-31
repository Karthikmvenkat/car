import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Which car stands for each body type on the home page.
 *
 * The tile used to show whichever matching car was newest, so the picture a
 * visitor met first changed on its own as stock was added. These pins let an
 * admin choose it instead. A pin is only ever a vehicle id: the photograph
 * still comes from that car, so a colour change or a better photo follows
 * without anyone editing the home page.
 *
 * An unpinned body type is not an error — the tile falls back to the newest
 * car of that type, which is what it did before.
 */
@Injectable()
export class HomeShowcaseService {
  constructor(private readonly db: PrismaService) {}

  /** The pins, with any that no longer point at a published car dropped. */
  async pins(): Promise<Record<string, string>> {
    const row = await this.db.homeShowcase.findUnique({ where: { id: 'default' } });
    const stored = this.read(row?.values);
    const ids = Object.values(stored);
    if (!ids.length) return {};

    // A pinned car can be deleted or unpublished long after it was chosen.
    // Serving a stale id would blank the tile, so the pin is ignored until
    // an admin picks again, and the tile falls back on its own.
    const live = await this.db.vehicle.findMany({
      where: { id: { in: ids }, publicationStatus: 'PUBLISHED' },
      select: { id: true },
    });
    const usable = new Set(live.map((v) => v.id));
    return Object.fromEntries(Object.entries(stored).filter(([, id]) => usable.has(id)));
  }

  async save(values: Record<string, string>, actorId: string) {
    const entries = Object.entries(values).filter(([, id]) => id);
    const ids = entries.map(([, id]) => id);

    if (ids.length) {
      const found = await this.db.vehicle.findMany({
        where: { id: { in: ids } },
        select: { id: true, bodyStyle: true, publicationStatus: true },
      });
      const byId = new Map(found.map((v) => [v.id, v]));
      for (const [bodyStyle, id] of entries) {
        const vehicle = byId.get(id);
        if (!vehicle) throw new NotFoundException(`That car is no longer in the catalogue (${bodyStyle}).`);
        if (vehicle.publicationStatus !== 'PUBLISHED')
          throw new BadRequestException(`Publish the car before showing it on the home page (${bodyStyle}).`);
        if (vehicle.bodyStyle.toLowerCase() !== bodyStyle.toLowerCase())
          throw new BadRequestException(`That car is a ${vehicle.bodyStyle}, not a ${bodyStyle}.`);
      }
    }

    const next = Object.fromEntries(entries) as Prisma.InputJsonValue;
    await this.db.homeShowcase.upsert({
      where: { id: 'default' },
      create: { id: 'default', values: next, updatedById: actorId },
      update: { values: next, updatedById: actorId, version: { increment: 1 } },
    });
    return this.pins();
  }

  private read(values: unknown): Record<string, string> {
    if (!values || typeof values !== 'object' || Array.isArray(values)) return {};
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(values as Record<string, unknown>))
      if (typeof value === 'string' && value) out[key] = value;
    return out;
  }
}
