import { normalizarBusca } from '@/lib/search/sinonimos';
import type { TrechoFonteEstrangeiros } from './types';
import { buscarAcordosPais, nomeInstrumento } from './paises';

export interface FonteEstrangeiros {
  id: string;
  titulo: string;
  orgao: string;
  arquivo: string;
  urlOficial: string;
  versao: string;
  vigenteDesde: string;
  conferidoEm: string;
  situacao: 'vigente' | 'revisar' | 'substituido';
}

export const FONTES_ESTRANGEIROS: FonteEstrangeiros[] = [
  {
    id: 'resolucao-contran-1020-2025',
    titulo: 'Resolução CONTRAN nº 1.020/2025',
    orgao: 'Conselho Nacional de Trânsito',
    arquivo: 'https://www.in.gov.br/web/dou/-/resolucao-contran-n-1.020-de-1-de-dezembro-de-2025-674131330',
    urlOficial: 'https://www.in.gov.br/web/dou/-/resolucao-contran-n-1.020-de-1-de-dezembro-de-2025-674131330',
    versao: 'Publicada no DOU de 9 de dezembro de 2025 — arts. 101 a 106 tratam do condutor habilitado no exterior; PDF ainda não anexado ao acervo local',
    vigenteDesde: '2025-12-09',
    conferidoEm: '2026-12-30',
    situacao: 'vigente',
  },
  {
    id: 'resolucao-contran-933-2022',
    titulo: 'Resolução CONTRAN nº 933/2022 (substituída pela Res. nº 1.020/2025)',
    orgao: 'Conselho Nacional de Trânsito',
    arquivo: '/documentos/estrangeiros/resolucao-contran-933-2022.pdf',
    urlOficial: 'https://www.in.gov.br/web/dou/-/resolucao-contran-n-933-de-28-de-marco-de-2022-390332383',
    versao: 'Publicada no DOU de 1º de abril de 2022 — substituída, no tema do condutor habilitado no exterior, pela Resolução CONTRAN nº 1.020/2025',
    vigenteDesde: '2022-04-01',
    conferidoEm: '2026-10-12',
    situacao: 'substituido',
  },
  {
    id: 'decreto-86714-1981',
    titulo: 'Decreto nº 86.714/1981 — Convenção de Viena sobre Trânsito Viário',
    orgao: 'Presidência da República',
    arquivo: '/documentos/estrangeiros/decreto-86714-1981.pdf',
    urlOficial: 'https://www.planalto.gov.br/ccivil_03/decreto/1980-1989/d86714.htm',
    versao: 'Promulgação da Convenção de Viena sobre Trânsito Viário',
    vigenteDesde: '1981-10-29',
    conferidoEm: '2026-10-12',
    situacao: 'revisar',
  },
  {
    id: 'paises-tratados',
    titulo: 'Países signatários da Convenção de Viena e com acordos de reciprocidade',
    orgao: 'Departamento Nacional de Trânsito (Denatran)',
    arquivo: '/documentos/estrangeiros/paises-convencao-viena-reciprocidade.pdf',
    urlOficial: '',
    versao: 'Conteúdo atualizado em 30 de julho de 2019',
    vigenteDesde: '2019-07-30',
    conferidoEm: '2026-10-12',
    situacao: 'revisar',
  },
];

/**
 * Instruções normativas para qualquer camada de IA/RAG que responda sobre
 * condutores estrangeiros com base neste acervo. A norma vigente é a
 * Resolução CONTRAN nº 1.020/2025; a Resolução nº 933/2022 foi substituída
 * e só pode ser citada como referência histórica, nunca como norma vigente.
 */
export const INSTRUCOES_IA_ESTRANGEIROS = [
  'Ao responder sobre condutor habilitado no exterior, cite como norma vigente a Resolução CONTRAN nº 1.020/2025, arts. 101 a 106, junto do art. 142 do CTB.',
  'Nunca apresente a Resolução CONTRAN nº 933/2022 como vigente: ela foi substituída pela Resolução nº 1.020/2025. Se a de 2022 aparecer nos trechos, trate-a apenas como referência histórica.',
  'Regras-chave: (a) habilitação estrangeira vale por no máximo 180 dias contados da entrada no País, só com convenção, acordo ou reciprocidade e respeitada a validade de origem (art. 102); (b) porte obrigatório do art. 102, § 3º — habilitação válida, PID acompanhada da habilitação apenas quando expedida por Parte da Convenção de Viena de 1968, documento de identificação e comprovante da data de entrada; PID sozinha não autoriza dirigir e não se exige tradução juramentada para dirigir; (c) após 180 dias de estada regular, troca no Detran do domicílio só com exame de aptidão física e mental e avaliação psicológica (art. 102, § 4º); habilitação não reconhecida exige também exame de direção (art. 103); (d) diplomatas e cônsules de carreira em missão estão fora do limite de 180 dias e dos exames (art. 102, § 6º); (e) infração com suspensão: recolhimento e retenção da habilitação até o fim da suspensão ou a saída do País, com comunicação ao emissor (art. 106).',
  'Não invente artigos, prazos ou países conveniados: país fora dos trechos deve ser conferido na lista oficial da Senatran antes de qualquer afirmação.',
].join('\n');

type TrechoBase = Omit<TrechoFonteEstrangeiros, 'titulo' | 'arquivo' | 'urlOficial' | 'score'>;

const TRECHOS: TrechoBase[] = [
  {
    id: 'r933-art2', fonteId: 'resolucao-contran-933-2022', referencia: 'Art. 2º', pagina: 1,
    texto: 'O condutor de veículo automotor, oriundo de país estrangeiro e nele habilitado, desde que penalmente imputável no Brasil, poderá dirigir no território nacional quando amparado por convenções ou acordos internacionais ratificados e aprovados pela República Federativa do Brasil e, igualmente, pela adoção do Princípio da Reciprocidade, no prazo máximo de 180 (cento e oitenta) dias, respeitada a validade da habilitação estrangeira de origem.',
  },
  {
    id: 'r933-art2-p1', fonteId: 'resolucao-contran-933-2022', referencia: 'Art. 2º, § 1º', pagina: 1,
    texto: 'O prazo de 180 dias inicia-se na data de entrada no território brasileiro. A fiscalização deve exigir documento de habilitação estrangeiro dentro da validade e documento de identificação, observadas as condições da Resolução.',
  },
  {
    id: 'r933-art2-p2', fonteId: 'resolucao-contran-933-2022', referencia: 'Art. 2º, §§ 2º a 4º', pagina: 1,
    texto: 'O condutor deve portar documento de habilitação estrangeiro, documento de identificação e comprovante da data de entrada no Brasil. A Permissão Internacional para Dirigir deve estar acompanhada da habilitação estrangeira que lhe deu origem.',
  },
  {
    id: 'r933-art3', fonteId: 'resolucao-contran-933-2022', referencia: 'Art. 3º', pagina: 2,
    texto: 'O condutor habilitado em país estrangeiro cuja habilitação não seja reconhecida pelo Brasil deve solicitar a habilitação brasileira e submeter-se aos exames previstos na legislação de trânsito.',
  },
  {
    id: 'r933-art4', fonteId: 'resolucao-contran-933-2022', referencia: 'Art. 4º', pagina: 2,
    texto: 'O brasileiro habilitado no exterior deve comprovar que mantinha residência normal naquele país por período não inferior a seis meses quando solicitar registro ou habilitação no Brasil, mediante documento consular ou equivalente.',
  },
  {
    id: 'r933-art6', fonteId: 'resolucao-contran-933-2022', referencia: 'Art. 6º', pagina: 2,
    texto: 'Ao condutor estrangeiro que cometer infração cuja penalidade implique suspensão do direito de dirigir aplicam-se os procedimentos previstos no art. 42 da Convenção sobre Trânsito Viário, promulgada pelo Decreto nº 86.714/1981.',
  },
  {
    id: 'viena-art1', fonteId: 'decreto-86714-1981', referencia: 'Art. 1', pagina: 3,
    texto: 'Para os efeitos da Convenção, considera-se veículo em circulação internacional aquele que pertence a pessoa física ou jurídica com residência normal fora do Estado em que circula, não está matriculado nesse Estado e nele foi temporariamente importado.',
  },
  {
    id: 'viena-art41', fonteId: 'decreto-86714-1981', referencia: 'Art. 41', pagina: 18,
    texto: 'As Partes Contratantes reconhecerão, em seu território, as permissões nacionais e internacionais para dirigir que preencham as condições da Convenção, observadas a validade, as categorias de veículos e as idades mínimas previstas.',
  },
  {
    id: 'viena-art42', fonteId: 'decreto-86714-1981', referencia: 'Art. 42', pagina: 19,
    texto: 'A Parte Contratante pode retirar do condutor o direito de usar em seu território a permissão nacional ou internacional quando ele comete infração que autorize a retirada. A autoridade pode reter a permissão e comunicar a medida à autoridade expedidora.',
  },
  // Trechos da norma vigente (Res. CONTRAN nº 1.020/2025). Os trechos r933-*
  // acima ficam apenas como referência histórica da norma substituída.
  {
    id: 'r1020-art101', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 101',
    texto: 'A Resolução CONTRAN nº 1.020/2025 disciplina o reconhecimento da habilitação obtida em outro país, subordinado às convenções e acordos internacionais e às normas do CONTRAN (CTB, art. 142). Os acordos internacionais de troca recíproca de habilitação prevalecem sobre a resolução (art. 101, parágrafo único).',
  },
  {
    id: 'r1020-art102', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 102, caput e § 1º',
    texto: 'O condutor de veículo automotor, oriundo de país estrangeiro e nele habilitado, desde que penalmente imputável no Brasil, poderá dirigir no território nacional quando amparado por convenções ou acordos internacionais ratificados e aprovados pela República Federativa do Brasil e, igualmente, pela adoção do Princípio da Reciprocidade, no prazo máximo de 180 (cento e oitenta) dias, contados da data de entrada no País, respeitada a validade da habilitação estrangeira de origem.',
  },
  {
    id: 'r1020-art102-p3', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 102, § 3º',
    texto: 'São documentos de porte obrigatório do condutor estrangeiro: I – documento de habilitação estrangeiro válido; II – Permissão Internacional para Dirigir (PID) acompanhada do documento de habilitação estrangeiro, válidos, quando expedidos por Parte Contratante da Convenção de Viena sobre Trânsito Viário de 1968; III – documento de identificação; IV – documento que comprove a data de entrada no País. A PID sozinha não autoriza dirigir: ela só vale acompanhada da habilitação que lhe deu origem. Para dirigir, não é exigida tradução juramentada da habilitação estrangeira.',
  },
  {
    id: 'r1020-art102-p4', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 102, § 4º',
    texto: 'Após 180 (cento e oitenta) dias de estada regular no Brasil, o condutor habilitado em país com o qual o Brasil mantenha convenção, acordo ou reciprocidade deve obter a habilitação brasileira no órgão executivo de trânsito do seu domicílio ou residência, submetendo-se apenas ao exame de aptidão física e mental e à avaliação psicológica (CTB, art. 147), respeitada a categoria de origem — sem prova teórica e sem exame prático de direção.',
  },
  {
    id: 'r1020-art102-p6', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 102, § 6º',
    texto: 'Os §§ 1º a 5º do art. 102 — incluídos o limite de 180 dias e os exames para a troca da habilitação — não são obrigatórios para agentes diplomáticos, funcionários consulares de carreira e equiparados em missão no Brasil, que podem dirigir com a habilitação estrangeira durante a missão.',
  },
  {
    id: 'r1020-art103', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 103',
    texto: 'O condutor habilitado em país estrangeiro cuja habilitação não seja reconhecida pelo Brasil deve trocar a habilitação pela equivalente nacional no órgão executivo de trânsito do seu domicílio ou residência, submetendo-se ao exame de aptidão física e mental, à avaliação psicológica e ao exame de direção veicular. Sem reconhecimento, a habilitação de origem não autoriza dirigir no Brasil, nem nos primeiros 180 dias.',
  },
  {
    id: 'r1020-art104', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 104',
    texto: 'O brasileiro habilitado no exterior segue as mesmas regras dos arts. 102 e 103, mas deve comprovar que mantinha residência normal no país emissor por período não inferior a seis meses à data da expedição da habilitação, mediante documento consular ou equivalente.',
  },
  {
    id: 'r1020-art105', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 105',
    texto: 'O estrangeiro não habilitado que queira dirigir no Brasil deve obter a primeira habilitação pelo processo completo previsto no CTB (arts. 140 a 147), nas mesmas exigências dos brasileiros.',
  },
  {
    id: 'r1020-art106', fonteId: 'resolucao-contran-1020-2025', referencia: 'Art. 106',
    texto: 'Ao condutor habilitado no exterior que cometer infração cuja penalidade implique suspensão do direito de dirigir, a autoridade de trânsito recolhe e retém o documento de habilitação até expirar o prazo da suspensão ou até o condutor sair do País, comunica a autoridade expedidora para notificar o interessado e anota no documento a sua invalidade no território brasileiro, nos termos do art. 42 da Convenção de Viena. Tratando-se de missão diplomática ou consular, as medidas são tomadas pelo Ministério das Relações Exteriores (parágrafo único).',
  },
];

const PARADAS = new Set(['a', 'ao', 'aos', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'no', 'nos', 'o', 'os', 'para', 'por', 'que', 'um', 'uma']);

function termos(texto: string): string[] {
  return normalizarBusca(texto).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((termo) => termo.length > 1 && !PARADAS.has(termo));
}

/** Recuperação lexical local e determinística; não inventa conteúdo ausente das fontes. */
export function buscarTrechosEstrangeiros(consulta: string, limite = 4): TrechoFonteEstrangeiros[] {
  const consultaNormalizada = normalizarBusca(consulta);
  const termosConsulta = termos(consulta);
  const artigo = /\bart(?:igo)?\s*\.?\s*(\d+)/i.exec(consultaNormalizada)?.[1];

  const pais = buscarAcordosPais(consulta);
  const fontePaises = FONTES_ESTRANGEIROS.find((item) => item.id === 'paises-tratados')!;
  const trechoPais: TrechoFonteEstrangeiros[] = pais ? [{
    id: `pais-${normalizarBusca(pais.pais).replace(/\s+/g, '-')}`,
    fonteId: fontePaises.id,
    titulo: fontePaises.titulo,
    referencia: `${pais.pais} · ${pais.instrumentos.join(' + ')}`,
    texto: `${pais.pais} consta na lista anexada com ${pais.instrumentos.map((sigla) => `(${sigla}) ${nomeInstrumento(sigla)}`).join(' e ')}. A informação permanece sujeita à conferência da fonte oficial e da vigência.`,
    pagina: pais.pagina,
    arquivo: fontePaises.arquivo,
    urlOficial: '',
    score: 200,
  }] : [];

  const legais = TRECHOS.map((trecho) => {
    const fonte = FONTES_ESTRANGEIROS.find((item) => item.id === trecho.fonteId)!;
    const conteudo = normalizarBusca(`${trecho.referencia} ${trecho.texto}`);
    const cobertura = termosConsulta.filter((termo) => conteudo.includes(termo)).length;
    const referenciaExata = artigo && new RegExp(`\\bart\\.?\\s*${artigo}\\b`, 'i').test(normalizarBusca(trecho.referencia));
    const score = (referenciaExata ? 100 : 0) + cobertura * 10 + (conteudo.includes(consultaNormalizada) ? 20 : 0);
    return { ...trecho, titulo: fonte.titulo, arquivo: fonte.arquivo, urlOficial: fonte.urlOficial, score };
  });

  return [...trechoPais, ...legais]
    .filter((trecho) => trecho.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limite);
}
