import { IsIn, IsString, Matches, MaxLength, IsUUID } from 'class-validator';
import { SiteIdDto } from '../../../sites/presentation/dtos/site.dto';

export class ConnectionKeyDto extends SiteIdDto {
  @IsUUID('4') id!: string;
}

export class CreateConnectionDto {
  @IsString() @Matches(/\S/) @MaxLength(60) name!: string;
  @IsIn(['read', 'write']) access!: 'read' | 'write';
  @IsIn([30, 90, 365]) days!: 30 | 90 | 365;
}
