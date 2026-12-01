import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

export interface SignedToken {
  accessToken: string;
  expiresIn: number;
}

export interface ITokenService {
  sign(payload: JwtPayload): Promise<SignedToken>;
  verify(token: string): Promise<JwtPayload>;
}
