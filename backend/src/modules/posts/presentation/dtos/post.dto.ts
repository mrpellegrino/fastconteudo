import { Type } from 'class-transformer';
import { SiteIdDto } from '../../../sites/presentation/dtos/site.dto';
import type { Editorial } from './editorial.dto';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ArrayMaxSize,
} from 'class-validator';

export class PostKeyDto extends SiteIdDto {
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(160) slug!: string;
}
export class EditorialFormatDto extends SiteIdDto {
  @IsIn(['pontok-v1', 'pontok-radar-v1', 'biddinghand-v1'])
  format!: Editorial['format'];
}
export class VersionDto {
  @IsOptional()
  @Matches(
    /^(?:new|[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z)$/,
  )
  expectedVersion?: string;
}
export class SavePostDto {
  @IsString() @MinLength(1) @MaxLength(200) title!: string;
  @IsString() @MaxLength(500) excerpt!: string;
  @IsString() @MinLength(1) @MaxLength(200000) content!: string;
  @IsOptional()
  @Matches(/^\/media\/[a-f0-9]{64}\.(png|jpg|webp)$/)
  coverImage?: string;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags!: string[];
}
export class ListPostsDto extends SiteIdDto {
  @IsOptional() @IsIn(['editorial']) include?: 'editorial';
  @IsOptional()
  @IsIn(['pontok-v1', 'pontok-radar-v1', 'biddinghand-v1', 'markdown'])
  format?: Editorial['format'] | 'markdown';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}
export interface Post {
  editorial?: Editorial;
  site: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  tags: string[];
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}
export type PostSummary = Omit<Post, 'content' | 'editorial'> & {
  format: Editorial['format'] | 'markdown';
  media?: Editorial['media'];
  sourceOrder?: number;
  editorialDate?: string;
  category?: string;
  topic?: string;
  readingMinutes?: number;
  scope?: string;
  kind?: string;
  place?: string;
  featured?: boolean;
  position?: number;
  reviewed?: string;
  published?: string;
  seo?: Extract<Editorial, { format: 'pontok-v1' }>['document']['seo'];
};
export interface PostList {
  data: (PostSummary & { editorial?: Editorial })[];
  meta: { page: number; pageSize: number; total: number };
}
