import { VendorMailService } from '../src/modules/vendors/vendor-mail.service';

const prismaStub = { auditLog: { create: async () => ({}) } } as never;

/** Builds the service with the environment a deployment would have. */
function serviceWith(env: Record<string, string | undefined>) {
  const saved = { ...process.env };
  for (const key of ['BREVO_API_KEY', 'SMTP_HOST', 'SMTP_FROM', 'MAIL_FROM']) delete process.env[key];
  Object.assign(process.env, env);
  const service = new VendorMailService(prismaStub);
  process.env = saved;
  return service;
}

describe('Vendor mail transport', () => {
  afterEach(() => { (global.fetch as unknown) = undefined; });

  it('skips when nothing is configured', async () => {
    const result = await serviceWith({}).sendRegistrationReceived({ email: 'a@b.c' });
    expect(result).toEqual({ sent: false, skipped: true });
  });

  it('sends over HTTPS when an API key is set, so a blocked SMTP port cannot stop it', async () => {
    const calls: { url: string; key: string; sender: unknown }[] = [];
    (global.fetch as unknown) = async (url: string, init: { headers: Record<string, string>; body: string }) => {
      calls.push({ url, key: init.headers['api-key'], sender: JSON.parse(init.body).sender });
      return { ok: true, status: 201, text: async () => '' };
    };
    const service = serviceWith({ BREVO_API_KEY: 'key-1', SMTP_FROM: 'PrimeDrive4U <no-reply@example.com>' });
    const result = await service.sendRegistrationReceived({ email: 'vendor@example.com' });
    expect(result).toEqual({ sent: true });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(calls[0].key).toBe('key-1');
    // The display name and address must be split, or Brevo rejects the sender.
    expect(calls[0].sender).toEqual({ name: 'PrimeDrive4U', email: 'no-reply@example.com' });
  });

  it('reports why Brevo refused rather than claiming success', async () => {
    (global.fetch as unknown) = async () => ({ ok: false, status: 400, text: async () => '{"message":"Sender not valid"}' });
    const service = serviceWith({ BREVO_API_KEY: 'key-1', SMTP_FROM: 'x@example.com' });
    const result = await service.sendRegistrationReceived({ email: 'vendor@example.com' });
    expect(result.sent).toBe(false);
    expect(result.error).toContain('Sender not valid');
  });
});
