/**
 * @jest-environment node
 */
import { promptProfessor } from '@/lib/rag/professor';

describe('promptProfessor — seção Professor Emérito explica', () => {
  const prompt = promptProfessor('Posso usar o celular parado no semáforo?', [], [
    {
      n: 1,
      tipo: 'mbft',
      titulo: 'MBFT 763-31 — Dirigir segurando telefone celular',
      texto: 'Amparo: Art. 252, parágrafo único · Gravidade: gravíssima',
    },
  ]);

  it('exige a seção didática com o título exato após a resposta técnica', () => {
    expect(prompt).toContain('**Professor Emérito explica:**');
    expect(prompt).toContain('linguagem simples');
    expect(prompt).toContain('exemplo concreto do dia a dia');
  });

  it('mantém a exigência de citações validadas, inclusive na seção didática', () => {
    expect(prompt).toContain('Cite a fonte de cada afirmação');
    expect(prompt).toContain('inclusive dentro da seção "Professor Emérito explica"');
    expect(prompt).toContain('Nunca misture uma ficha MBFT com um POP nem invente');
  });
});
