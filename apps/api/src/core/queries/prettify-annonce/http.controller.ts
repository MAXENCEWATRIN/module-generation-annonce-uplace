import {
  Body,
  Controller,
  Header,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  toGenerateAnnonceInput,
  toPdfDocument,
} from '../_shared/annonce-request.mapper.js';
import { AnnonceRequestDto } from '../_shared/annonce-request.dto.js';
import { PrettifyAnnonceQueryHandler } from './query-handler.js';

/** POST /api/annonce/prettify -> texte prêt à copier-coller (text/plain). */
@ApiTags('Annonce')
@Controller('api/annonce')
export class PrettifyAnnonceHttpController {
  constructor(private readonly queryHandler: PrettifyAnnonceQueryHandler) {}

  @Post('prettify')
  @ApiOperation({
    summary: "Génère le texte de l'annonce, prêt à copier-coller",
  })
  @ApiConsumes('multipart/form-data')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @UseInterceptors(FileInterceptor('dpe'))
  async handle(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: AnnonceRequestDto,
  ): Promise<string> {
    return this.queryHandler.execute({
      input: toGenerateAnnonceInput(dto),
      pdf: toPdfDocument(file),
    });
  }
}
