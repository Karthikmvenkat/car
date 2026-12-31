process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-value-at-least-32-chars-long';

import { JwtStrategy } from '../src/modules/auth/jwt.strategy';

describe('Session identity', () => {
  const strategy = () =>
    new JwtStrategy({ validateUser: async (id: string) => ({ id, role: 'CUSTOMER' }) } as any);

  it('answers to both names for the signed-in user', async () => {
    // A route asking for either name must get the same person. Asking for
    // the name that was missing used to yield undefined, which reached the
    // database as a lookup with no id and failed as a server error.
    const user: any = await strategy().validate({ sub: 'user-1' });
    expect(user.sub).toBe('user-1');
    expect(user.id).toBe('user-1');
    expect(user.role).toBe('CUSTOMER');
  });

  it('refuses a token that names nobody', async () => {
    await expect(strategy().validate({} as any)).rejects.toThrow('Invalid session');
    await expect(strategy().validate({ sub: '   ' } as any)).rejects.toThrow('Invalid session');
  });
});
