import { qualityRules } from '../quality-rules';
import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { editorialSchema } from '../../presentation/dtos/editorial.dto';
import type { EditorialFormatDto } from '../../presentation/dtos/post.dto';
import { acceptsFormat } from '../editorial-validation';

@Injectable()
export class EditorialSchemaUseCase {
  execute({ site, format }: EditorialFormatDto) {
    const shape = editorialSchema.options.find(
      (s) => s.shape.format.value === format,
    );
    if (!shape || !acceptsFormat(site, format))
      throw new BadRequestException('Formato incompatível com o site.');
    return Promise.resolve({
      format,
      qualityRules: qualityRules[format],
      schema: z.toJSONSchema(shape, { io: 'input', reused: 'inline' }),
    });
  }
}
