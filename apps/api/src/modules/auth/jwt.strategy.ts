import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from './auth.service';
import { getJwtSecret } from './jwt-config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: { sub?: unknown }) {
    if (typeof payload?.sub !== 'string' || !payload.sub.trim()) {
      throw new UnauthorizedException('Invalid session');
    }
    const user = await this.authService.validateUser(payload.sub);

    // The signed-in user is carried as "sub", the name the token uses. "id"
    // is the same value under the name most of the codebase reaches for:
    // asking for @GetUser('id') used to hand back undefined, which reached
    // Prisma as a lookup with no id and surfaced as a 500 rather than as a
    // mistake anyone could see. Both names now answer.
    return { sub: user.id, id: user.id, role: user.role };
  }
}
