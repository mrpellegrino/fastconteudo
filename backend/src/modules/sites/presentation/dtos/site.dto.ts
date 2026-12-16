import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export const sitePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class SiteIdDto {
  @Matches(sitePattern) @MaxLength(64) site!: string;
}
export class SiteSettingsDto {
  @IsString() @Matches(/\S/) @MaxLength(100) name!: string;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  origins!: string[];
}
export class CreateSiteDto extends SiteSettingsDto {
  @Matches(sitePattern) @MaxLength(64) id!: string;
}
export class SiteKeyDto {
  @IsIn(['client', 'secret', 'both']) key!: 'client' | 'secret' | 'both';
}
export class RevokeSiteKeyDto {
  @IsIn(['apiKey', 'client', 'secret', 'both']) key!:
    SiteKeyDto['key'] | 'apiKey';
}
export interface SiteDto extends CreateSiteDto {
  clientId: string | null;
  hasSecret: boolean;
}
export interface SiteKeysDto {
  site: SiteDto;
  clientId?: string;
  clientSecret?: string;
  secret?: string;
}
