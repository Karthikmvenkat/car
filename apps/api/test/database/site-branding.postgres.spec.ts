import 'reflect-metadata';
import { PrismaClient } from '@prisma/client';
import { SiteBrandingService } from '../../src/modules/site-branding/site-branding.service';
const sharp: typeof import('sharp').default = require('sharp');
const { requireTestDatabaseUrl,requireOwnedSchema }=require('../../../../scripts/lib/test-database.cjs');
const url=requireTestDatabaseUrl(process.env.CAR_TEST_DATABASE_URL);
if(url.searchParams.get('schema')!==requireOwnedSchema(process.env.CAR_TEST_DATABASE_SCHEMA))throw new Error('Owned schema required');
describe('Persistent site branding',()=>{
  const db=new PrismaClient({datasources:{db:{url:url.toString()}}});const service=new SiteBrandingService(db as any);
  const data={siteName:'Synthetic brand',websiteTitle:'Synthetic website',adminTitle:'Synthetic admin',expectedVersion:0};
  beforeEach(async()=>{
    await db.siteBranding.deleteMany();await db.auditLog.deleteMany({where:{userId:'branding-staff'}});
    await db.user.upsert({where:{id:'branding-staff'},create:{id:'branding-staff',email:'branding@example.invalid',name:'Synthetic admin',passwordHash:'not-a-login',role:'ADMIN'},update:{role:'ADMIN',status:'ACTIVE'}});
  });
  afterAll(()=>db.$disconnect());
  it('allows one concurrent update and records one versioned audit',async()=>{
    const results=await Promise.allSettled(['Synthetic A','Synthetic B'].map(siteName=>service.save({...data,siteName},'branding-staff')));
    expect(results.filter(value=>value.status==='fulfilled')).toHaveLength(1);
    expect(results.filter(value=>value.status==='rejected')).toHaveLength(1);
    expect((await service.get()).version).toBe(1);
    expect(await db.auditLog.count({where:{userId:'branding-staff'}})).toBe(1);
  });
  it('preserves an icon on text-only updates and explicitly resets it to the default',async()=>{
    const png=await sharp({create:{width:64,height:64,channels:3,background:'#4488ee'}}).png().toBuffer();
    await service.save({...data,iconDataUrl:'data:image/png;base64,'+png.toString('base64')},'branding-staff');
    const bytes=await service.icon();
    await service.save({...data,websiteTitle:'Changed title',expectedVersion:1},'branding-staff');
    expect((await service.icon()).equals(bytes)).toBe(true);
    await service.save({...data,expectedVersion:2,iconDataUrl:''},'branding-staff');
    expect((await service.get()).hasIcon).toBe(false);
    await expect(service.icon()).rejects.toThrow('No custom site icon');
  });
  it('rejects current demoted and suspended actors without persisting branding',async()=>{
    for(const update of [{role:'CONTENT_EDITOR' as const},{role:'ADMIN' as const,status:'SUSPENDED' as const}]){
      await db.user.update({where:{id:'branding-staff'},data:update});await expect(service.save(data,'branding-staff')).rejects.toThrow();
    }
    expect(await db.siteBranding.count()).toBe(0);
  });
  it('rolls back branding if the audit write fails',async()=>{
    const broken=new SiteBrandingService({$transaction:(operation:any,options:any)=>db.$transaction(tx=>operation(new Proxy(tx,{get(target,key){if(key==='auditLog')return{create:async()=>{throw new Error('Synthetic audit failure')}};return Reflect.get(target,key)}})),options)} as any);
    await expect(broken.save(data,'branding-staff')).rejects.toThrow('Synthetic audit failure');
    expect(await db.siteBranding.count()).toBe(0);
  });
});
