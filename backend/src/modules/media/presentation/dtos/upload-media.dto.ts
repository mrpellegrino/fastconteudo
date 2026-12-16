import { IsBase64, MaxLength } from 'class-validator';
export class UploadMediaDto {
  @IsBase64() @MaxLength(7_000_000) base64!: string;
}
