import { describe, expect, it } from 'vitest';
import { explanationSchema } from '@/lib/study-explanation';

const explanation = 'OSI tem 7 camadas. TCP/IP estendido tem 5 camadas.';
const visual = { kind: 'comparison', title: 'Camadas dos modelos', items: [{ label: 'OSI', detail: '7 camadas' }, { label: 'TCP/IP estendido', detail: '5 camadas' }] };
describe('Esquemas fundamentados na explicação', () => {
  it('mantém um esquema cujos conceitos e valores já estão na explicação', () => {
    expect(explanationSchema.parse({ explanation, visual }).visual).toEqual(visual);
  });
  it('descarta esquema com informação nova sem perder o comentário', () => {
    const result = explanationSchema.parse({ explanation, visual: { ...visual, items: [{ label: 'OSI', detail: '9 camadas' }, { label: 'TCP/IP estendido', detail: '5 camadas' }] } });
    expect(result.visual).toBeNull();
    expect(result.explanation).toBe(explanation);
  });
  it('preserva o texto quando o visual opcional vem inválido', () => {
    const result = explanationSchema.parse({ explanation, visual: { kind: 'unknown' } });
    expect(result.visual).toBeNull();
    expect(result.explanation).toBe(explanation);
  });
  it('aceita comentário sem esquema quando uma imagem não é necessária', () => {
    expect(explanationSchema.parse({ explanation, visual: null })).toEqual({ explanation, visual: null });
  });
});