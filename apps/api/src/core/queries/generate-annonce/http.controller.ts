import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnnonceDto } from '@uplace/shared';
import {
  toGenerateAnnonceInput,
  toPdfDocument,
} from '../_shared/annonce-request.mapper.js';
import { AnnonceRequestDto } from '../_shared/annonce-request.dto.js';
import { GenerateAnnonceQueryHandler } from './query-handler.js';

/** POST /api/annonce -> AnnonceDto (JSON / POJO). */
@ApiTags('Annonce')
@Controller('api/annonce')
export class GenerateAnnonceHttpController {
  constructor(private readonly queryHandler: GenerateAnnonceQueryHandler) {}

  @Post()
  @ApiOperation({
    summary:
      "Génère le DTO structuré de l'annonce à partir du rapport DPE (PDF) et de la saisie",
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('dpe'))
  async handle(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: AnnonceRequestDto,
  ): Promise<AnnonceDto> {
    return this.queryHandler.execute({
      input: toGenerateAnnonceInput(dto),
      pdf: toPdfDocument(file),
    });
  }
}
