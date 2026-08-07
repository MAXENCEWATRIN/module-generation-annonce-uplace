import { describe, expect, it, vi } from 'vitest';
import { Annonce } from '../../domain/dpe-annonce/annonce.js';
import { DpeReport } from '../../domain/dpe-annonce/dpe-report.js';
import { AnnonceAssistant } from '../../domain/_ports/annonce-assistant.port.js';
import {
  emptyExtractedDpeData,
  ExtractedDpeData,
  PdfDocument,
} from '../../domain/_ports/pdf-dpe-extractor.port.js';
import { AnnonceBuilderService } from '../_shared/annonce-builder.service.js';
import { AnnonceTextWriter } from '../_shared/annonce-text.writer.js';
import { GenerateAnnonceInput } from '../_shared/generate-annonce.input.js';
import { PrettifyAnnonceQueryHandler } from './query-handler.js';

const PDF: PdfDocument = { buffer: Buffer.from('x'), filename: 'dpe.pdf' };

function annonceLyon(): Annonce {
  const data: ExtractedDpeData = {
    ...emptyExtractedDpeData(),
    municipality: { value: 'Lyon', confidence: 1 },
  };
  return new Annonce('SALE', DpeReport.fromExtracted(data), null);
}

function makeHandler(assistant: AnnonceAssistant) {
  const builder = {
    build: vi.fn().mockResolvedValue(annonceLyon()),
  } as unknown as AnnonceBuilderService;
  const handler = new PrettifyAnnonceQueryHandler(
    builder,
    new AnnonceTextWriter(),
    assistant,
  );
  return { handler, builder };
}

const baseInput: GenerateAnnonceInput = { transactionType: 'SALE' };

describe('PrettifyAnnonceQueryHandler — assistant', () => {
  it("n'appelle pas l'assistant quand useAssistant est absent/false (accroche déterministe)", async () => {
    const generateHook = vi.fn();
    const { handler } = makeHandler({ generateHook });

    const text = await handler.execute({ input: baseInput, pdf: PDF });

    expect(generateHook).not.toHaveBeenCalled();
    expect(text).toContain('À vendre :');
  });

  it("remplace l'accroche par le texte de l'assistant quand useAssistant est true", async () => {
    const generateHook = vi.fn().mockResolvedValue('Accroche chaleureuse à Lyon.');
    const { handler } = makeHandler({ generateHook });

    const text = await handler.execute({
      input: { ...baseInput, useAssistant: true, assistantBrief: 'proche parc' },
      pdf: PDF,
    });

    expect(text).toContain('Accroche chaleureuse à Lyon.');
    expect(text).not.toContain('À vendre :');
    // Faits ancrants + consigne transmis à l'assistant
    expect(generateHook).toHaveBeenCalledWith({
      brief: 'proche parc',
      facts: expect.objectContaining({
        transactionType: 'SALE',
        municipality: 'Lyon',
        furnished: null,
      }),
    });
  });

  it("retombe sur l'accroche déterministe quand l'assistant renvoie null", async () => {
    const generateHook = vi.fn().mockResolvedValue(null);
    const { handler } = makeHandler({ generateHook });

    const text = await handler.execute({
      input: { ...baseInput, useAssistant: true, assistantBrief: '' },
      pdf: PDF,
    });

    expect(text).toContain('À vendre :');
  });

  it("retombe sur l'accroche déterministe si l'assistant lève (repli blindé)", async () => {
    const generateHook = vi.fn().mockRejectedValue(new Error('boom'));
    const { handler } = makeHandler({ generateHook });

    const text = await handler.execute({
      input: { ...baseInput, useAssistant: true },
      pdf: PDF,
    });

    expect(text).toContain('À vendre :');
  });
});
