import { OptionalJwtAuthGuard } from '../src/modules/auth/optional-jwt-auth.guard';

describe('Vendor application ownership', () => {
  const contextFor = () =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }), getResponse: () => ({}) }),
      getHandler: () => undefined,
      getClass: () => undefined,
      getType: () => 'http',
    }) as never;

  it('lets an anonymous application through', async () => {
    // Applying must not require an account: the guard reports success and
    // simply leaves nobody attached to the request.
    const guard = new OptionalJwtAuthGuard();
    await expect(guard.canActivate(contextFor())).resolves.toBe(true);
  });

  it('attaches nobody when the token is unusable', () => {
    const guard = new OptionalJwtAuthGuard();
    expect(guard.handleRequest(new Error('jwt expired'), undefined as never)).toBeUndefined();
    expect(guard.handleRequest(null, false as never)).toBeUndefined();
  });

  it('attaches the signed-in user when there is one', () => {
    const guard = new OptionalJwtAuthGuard();
    const user = { sub: 'user-1', id: 'user-1', role: 'CUSTOMER' };
    expect(guard.handleRequest(null, user as never)).toEqual(user);
  });
});
