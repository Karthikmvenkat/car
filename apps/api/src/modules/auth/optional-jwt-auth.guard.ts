import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Lets a route see who is signed in without requiring it.
 *
 * Vendor registration is open to the public, but someone who is signed in
 * while they apply should have their application tied to their account, so
 * that coming back to the page shows them where it stands. Matching on the
 * email typed into the form is not enough: a business address is often not
 * the one the account was opened with.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext) {
    try {
      await super.canActivate(context);
    } catch {
      // No token, an expired one, or a user that no longer exists: the
      // request carries on as an anonymous application.
    }
    return true;
  }

  handleRequest<T>(_error: unknown, user: T): T {
    return (user || undefined) as T;
  }
}
