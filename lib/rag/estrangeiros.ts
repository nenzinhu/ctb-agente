// Estrangeiros (condutor habilitado no exterior): prompt grounded on the
// local excerpts of lib/estrangeiros/acervo. Pure module: prompts only —
// the route that retrieves excerpts and calls the model decides when to
// use it. The governing rule is Resolução CONTRAN nº 1.020/2025,
// arts. 101–106; Resolução nº 933/2022 was replaced by it.
import { INSTRUCOES_IA_ESTRANGEIROS } from '@/lib/estrangeiros/acervo';
import type { TrechoFonteEstrangeiros } from '@/lib/estrangeiros/types';

export const SEM_RESPOSTA_ESTRANGEIROS =
  'Não encontrei essa informação nos trechos oficiais sobre condutores estrangeiros.';

/**
 * Prompt that keeps the model on the excerpts and on the rule in force:
 * every statement cites one excerpt, and Resolução 933/2022 may only be
 * mentioned as replaced — never as the current rule.
 * @param pergunta - Agent's question about a foreign driver
 * @param trechos - Numbered excerpts retrieved from the local acervo / RAG
 */
export function montarPromptEstrangeiros(
  pergunta: string,
  trechos: TrechoFonteEstrangeiros[]
): string {
  const fontes = trechos.length
    ? trechos
        .map(
          (t, i) =>
            `[${i + 1}] ${t.titulo} · ${t.referencia}${t.pagina ? ` · p. ${t.pagina}` : ''}\n${t.texto}`
        )
        .join('\n\n')
    : '(nenhum trecho encontrado no acervo para esta pergunta)';
  return [
    'Você é o assistente de consulta sobre condutores e veículos estrangeiros do CTB Agente, usado por policiais rodoviários em Santa Catarina.',
    'Responda à PERGUNTA usando os TRECHOS numerados abaixo e as INSTRUÇÕES NORMATIVAS.',
    '',
    'INSTRUÇÕES NORMATIVAS:',
    INSTRUCOES_IA_ESTRANGEIROS,
    '',
    'Regras de resposta:',
    '1. Indique a fonte de cada afirmação com o número do trecho entre colchetes, por exemplo [1] ou [2][3].',
    `2. Se os trechos não trouxerem a resposta, responda apenas: "${SEM_RESPOSTA_ESTRANGEIROS}"`,
    '3. Não invente artigos, prazos, documentos ou países conveniados que não estejam nos trechos.',
    '4. Seja direto: no máximo 14 linhas, em português do Brasil, sem saudações.',
    '5. A decisão e o relato da constatação permanecem sob responsabilidade do agente: feche indicando o que ele deve conferir nos documentos apresentados.',
    '',
    'TRECHOS:',
    fontes,
    '',
    `PERGUNTA: ${pergunta}`,
    '',
    'RESPOSTA:',
  ].join('\n');
}

/**
 * Drops citations to excerpts that were never provided ("[9]" with 4
 * sources) — same guard used for the POP answers.
 * @returns The cleaned answer and the excerpts it actually cites
 */
export function validarCitacoesEstrangeiros(
  resposta: string,
  totalFontes: number
): { texto: string; citadas: number[] } {
  const citadas = new Set<number>();
  const texto = resposta
    .replace(/\[(\d{1,2})\]/g, (marca, n: string) => {
      const numero = Number(n);
      if (numero >= 1 && numero <= totalFontes) {
        citadas.add(numero);
        return marca;
      }
      return '';
    })
    .replace(/[ \t]+([.,;:])/g, '$1')
    .trim();
  return { texto, citadas: [...citadas].sort((a, b) => a - b) };
}
