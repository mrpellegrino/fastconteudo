import { IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString() @MinLength(1) @MaxLength(128) username!: string;
  @IsString() @MinLength(1) @MaxLength(1024) password!: string;
}
export interface SessionDto {
  token: string;
}
