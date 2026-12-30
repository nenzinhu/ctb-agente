// Reindexação da coleção 'estrangeiros' para a Res. CONTRAN nº 1.020/2025.
//
// O que faz (idempotente — pode rodar de novo):
//   1) Marca o documento da Res. CONTRAN nº 933/2022 (coleção 'estrangeiros')
//      como 'substituido' e apaga os trechos dele de documento_trechos, que é
//      de onde a busca RAG lê — a norma revogada sai das respostas.
//   2) Registra o documento da Res. nº 1.020/2025 em documentos, com o mesmo
//      hash de deduplicação do app (sha256 do texto normalizado, igual a
//      hashConteudo em lib/ingestion/documents.ts), e insere os 9 trechos
//      locais r1020-* de lib/estrangeiros/acervo.ts (arts. 101 a 106) em
//      documento_trechos, com embedding Mistral (mistral-embed, 1024 dims)
//      calculado como no processTrechos: embeddingInput(titulo · seção).
//      Sem MISTRAL_API_KEY (ou com o provedor fora), insere sem vetor — a
//      busca por palavras funciona e o painel gera os vetores depois
//      (backfillEmbeddings), igual ao pipeline de upload.
//   3) Invalida o cache de respostas (RPC bump_corpus_version, a mesma que
//      indexarDocumento chama ao indexar).
//
// Alternativa sem código: aplicar scripts/migrations-016-estrangeiros-reindex-1020.sql
// no SQL Editor do Supabase (os trechos entram sem vetor nesse caminho).
//
// Run with: npm run reindex:estrangeiros
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const mistralKey = process.env.MISTRAL_API_KEY || '';

if (!url || !serviceKey) {
  console.error(
    '❌ Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY) no .env.local antes de rodar.'
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey);

const TITULO = 'Resolução CONTRAN nº 1.020/2025';
const FONTE_OFICIAL =
  'https://www.in.gov.br/web/dou/-/resolucao-contran-n-1.020-de-1-de-dezembro-de-2025-674131330';

// Os mesmos textos de lib/estrangeiros/acervo.ts (ids r1020-*). Manter em sincronia.
const TRECHOS: { referencia: string; texto: string }[] = [
  { referencia: "Art. 101", texto: "A Resolução CONTRAN nº 1.020/2025 disciplina o reconhecimento da habilitação obtida em outro país, subordinado às convenções e acordos internacionais e às normas do CONTRAN (CTB, art. 142). Os acordos internacionais de troca recíproca de habilitação prevalecem sobre a resolução (art. 101, parágrafo único)." },
  { referencia: "Art. 102, caput e § 1º", texto: "O condutor de veículo automotor, oriundo de país estrangeiro e nele habilitado, desde que penalmente imputável no Brasil, poderá dirigir no território nacional quando amparado por convenções ou acordos internacionais ratificados e aprovados pela República Federativa do Brasil e, igualmente, pela adoção do Princípio da Reciprocidade, no prazo máximo de 180 (cento e oitenta) dias, contados da data de entrada no País, respeitada a validade da habilitação estrangeira de origem." },
  { referencia: "Art. 102, § 3º", texto: "São documentos de porte obrigatório do condutor estrangeiro: I – documento de habilitação estrangeiro válido; II – Permissão Internacional para Dirigir (PID) acompanhada do documento de habilitação estrangeiro, válidos, quando expedidos por Parte Contratante da Convenção de Viena sobre Trânsito Viário de 1968; III – documento de identificação; IV – documento que comprove a data de entrada no País. A PID sozinha não autoriza dirigir: ela só vale acompanhada da habilitação que lhe deu origem. Para dirigir, não é exigida tradução juramentada da habilitação estrangeira." },
  { referencia: "Art. 102, § 4º", texto: "Após 180 (cento e oitenta) dias de estada regular no Brasil, o condutor habilitado em país com o qual o Brasil mantenha convenção, acordo ou reciprocidade deve obter a habilitação brasileira no órgão executivo de trânsito do seu domicílio ou residência, submetendo-se apenas ao exame de aptidão física e mental e à avaliação psicológica (CTB, art. 147), respeitada a categoria de origem — sem prova teórica e sem exame prático de direção." },
  { referencia: "Art. 102, § 6º", texto: "Os §§ 1º a 5º do art. 102 — incluídos o limite de 180 dias e os exames para a troca da habilitação — não são obrigatórios para agentes diplomáticos, funcionários consulares de carreira e equiparados em missão no Brasil, que podem dirigir com a habilitação estrangeira durante a missão." },
  { referencia: "Art. 103", texto: "O condutor habilitado em país estrangeiro cuja habilitação não seja reconhecida pelo Brasil deve trocar a habilitação pela equivalente nacional no órgão executivo de trânsito do seu domicílio ou residência, submetendo-se ao exame de aptidão física e mental, à avaliação psicológica e ao exame de direção veicular. Sem reconhecimento, a habilitação de origem não autoriza dirigir no Brasil, nem nos primeiros 180 dias." },
  { referencia: "Art. 104", texto: "O brasileiro habilitado no exterior segue as mesmas regras dos arts. 102 e 103, mas deve comprovar que mantinha residência normal no país emissor por período não inferior a seis meses à data da expedição da habilitação, mediante documento consular ou equivalente." },
  { referencia: "Art. 105", texto: "O estrangeiro não habilitado que queira dirigir no Brasil deve obter a primeira habilitação pelo processo completo previsto no CTB (arts. 140 a 147), nas mesmas exigências dos brasileiros." },
  { referencia: "Art. 106", texto: "Ao condutor habilitado no exterior que cometer infração cuja penalidade implique suspensão do direito de dirigir, a autoridade de trânsito recolhe e retém o documento de habilitação até expirar o prazo da suspensão ou até o condutor sair do País, comunica a autoridade expedidora para notificar o interessado e anota no documento a sua invalidade no território brasileiro, nos termos do art. 42 da Convenção de Viena. Tratando-se de missão diplomática ou consular, as medidas são tomadas pelo Ministério das Relações Exteriores (parágrafo único)." }
];

const TEXTO_COMPLETO = TRECHOS.map((t) => `${t.referencia}\n${t.texto}`).join('\n\n');

/** Igual a hashConteudo (lib/ingestion/documents.ts). */
function hashConteudo(texto: string): string {
  return crypto.createHash('sha256').update(texto.replace(/\s+/g, ' ').trim().toLowerCase()).digest('hex');
}

/** Igual a embeddingInput (lib/ingestion/processor.ts) para trechos. */
function embeddingInput(texto: string, secao: string): string {
  return `${TITULO} · ${secao}\n${texto}`;
}

async function embedBatch(texts: string[]): Promise<(number[] | null)[]> {
  if (!mistralKey) {
    console.warn('⚠️  MISTRAL_API_KEY não configurada: trechos entram sem vetor (busca por palavras ok; gere os vetores pelo painel).');
    return texts.map(() => null);
  }
  try {
    const response = await fetch('https://api.mistral.ai/v1/embeddings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${mistralKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'mistral-embed', input: texts }),
    });
    if (!response.ok) throw new Error(`Mistral respondeu ${response.status}`);
    const data = (await response.json()) as { data?: { index?: number; embedding?: number[] }[] };
    const items = [...(data.data ?? [])].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    const embeddings = items.map((item) => item.embedding ?? []);
    if (embeddings.length !== texts.length || embeddings.some((e) => e.length === 0)) {
      throw new Error('Mistral devolveu quantidade inesperada de embeddings');
    }
    return embeddings;
  } catch (error) {
    console.warn('⚠️  Embeddings indisponíveis; trechos entram sem vetor:', error);
    return texts.map(() => null);
  }
}

async function main(): Promise<void> {
  // 1) Res. 933/2022: substituída e fora do índice
  const { data: docs933, error: erroBusca933 } = await supabase
    .from('documentos')
    .select('id')
    .eq('colecao', 'estrangeiros')
    .or('nome_arquivo.eq.resolucao-contran-933-2022.pdf,titulo.ilike.%933/2022%');
  if (erroBusca933) {
    console.error('❌ Falha ao localizar o documento da Res. 933/2022:', erroBusca933.message);
    process.exit(1);
  }
  const ids933 = (docs933 ?? []).map((d) => d.id as string);
  if (ids933.length > 0) {
    const { error: erroTrechos } = await supabase.from('documento_trechos').delete().in('documento_id', ids933);
    if (erroTrechos) {
      console.error('❌ Falha ao remover os trechos da Res. 933/2022:', erroTrechos.message);
      process.exit(1);
    }
    const { error: erroDoc } = await supabase
      .from('documentos')
      .update({ situacao: 'substituido', trechos: 0, trechos_sem_vetor: 0, atualizado_em: new Date().toISOString() })
      .in('id', ids933);
    if (erroDoc) {
      console.error('❌ Falha ao marcar a Res. 933/2022 como substituída:', erroDoc.message);
      process.exit(1);
    }
  }
  console.log(`✅ Res. 933/2022: ${ids933.length} documento(s) marcado(s) como substituído e sem trechos no índice.`);

  // 2) Documento da Res. 1.020/2025 (deduplicação por (colecao, hash_conteudo))
  const hash = hashConteudo(TEXTO_COMPLETO);
  let { data: documento, error: erroBusca } = await supabase
    .from('documentos')
    .select('id')
    .eq('colecao', 'estrangeiros')
    .eq('hash_conteudo', hash)
    .maybeSingle();
  if (erroBusca) {
    console.error('❌ Falha ao procurar o documento da Res. 1.020/2025:', erroBusca.message);
    process.exit(1);
  }
  if (!documento) {
    const { data: criado, error: erroCriar } = await supabase
      .from('documentos')
      .insert({
        colecao: 'estrangeiros',
        titulo: TITULO,
        nome_arquivo: 'resolucao-contran-1020-2025.md',
        formato: 'md',
        hash_conteudo: hash,
        paginas: null,
        caracteres: TEXTO_COMPLETO.length,
        trechos: 0,
        trechos_sem_vetor: 0,
        fonte_oficial: FONTE_OFICIAL,
        versao:
          'Publicada no DOU de 9 de dezembro de 2025 — arts. 101 a 106 tratam do condutor habilitado no exterior',
        vigente_desde: '2025-12-09',
        conferido_em: '2026-12-30',
        situacao: 'vigente',
      })
      .select('id')
      .single();
    if (erroCriar) {
      console.error('❌ Falha ao registrar o documento da Res. 1.020/2025:', erroCriar.message);
      process.exit(1);
    }
    documento = criado;
  }
  const documentoId = documento!.id as string;

  // Reexecução: substitui os trechos deste documento pelos atuais.
  const { error: erroLimpar } = await supabase.from('documento_trechos').delete().eq('documento_id', documentoId);
  if (erroLimpar) {
    console.error('❌ Falha ao limpar os trechos anteriores:', erroLimpar.message);
    process.exit(1);
  }

  const vetores = await embedBatch(TRECHOS.map((t) => embeddingInput(t.texto, t.referencia)));
  const linhas = TRECHOS.map((t, i) => ({
    documento_id: documentoId,
    ordem: i,
    secao: t.referencia,
    pagina: null,
    texto: t.texto,
    embedding: vetores[i],
  }));
  const { error: erroInserir } = await supabase.from('documento_trechos').insert(linhas);
  if (erroInserir) {
    console.error('❌ Falha ao inserir os trechos da Res. 1.020/2025:', erroInserir.message);
    process.exit(1);
  }
  const semVetor = vetores.filter((v) => v === null).length;
  const { error: erroFinalizar } = await supabase
    .from('documentos')
    .update({
      trechos: TRECHOS.length,
      trechos_sem_vetor: semVetor,
      caracteres: TEXTO_COMPLETO.length,
      atualizado_em: new Date().toISOString(),
    })
    .eq('id', documentoId);
  if (erroFinalizar) console.warn('⚠️  Contagens do documento não atualizadas:', erroFinalizar.message);
  console.log(`✅ Res. 1.020/2025: ${TRECHOS.length} trechos inseridos (${semVetor} sem vetor).`);

  // 3) Cache de respostas invalidado (a base mudou)
  const { error: erroCache } = await supabase.rpc('bump_corpus_version');
  if (erroCache) console.warn('⚠️  Cache de respostas não invalidado:', erroCache.message);
  else console.log('✅ Cache de respostas invalidado.');

  console.log('🎉 Reindexação da coleção estrangeiros concluída.');
}

main().catch((error) => {
  console.error('❌ Reindexação falhou:', error);
  process.exit(1);
});
