-- Migration 016 — reindexação da coleção 'estrangeiros' para a Res. CONTRAN nº 1.020/2025
-- Aplique depois das migrations 008, 011 e 013. Idempotente: pode ser
-- executada de novo sem duplicar documento nem trechos.
--
-- O que faz:
--   1) Marca o documento da Res. CONTRAN nº 933/2022 (coleção 'estrangeiros')
--      como 'substituido' e APAGA os trechos dele de documento_trechos —
--      é de documento_trechos que a busca (search_trechos_texto/vetor) lê,
--      então a resolução revogada some das respostas na mesma hora.
--   2) Registra o documento da Res. CONTRAN nº 1.020/2025 (mesma chave de
--      deduplicação do app: UNIQUE (colecao, hash_conteudo), hash sha256 do
--      texto normalizado — lib/ingestion/documents.ts hashConteudo) e
--      insere os 9 trechos locais r1020-* de lib/estrangeiros/acervo.ts
--      (arts. 101 a 106), com secao = referência do artigo, como faz o
--      processTrechos (lib/ingestion/processor.ts).
--   3) Os trechos entram SEM embedding (NULL), igual ao pipeline quando o
--      provedor de vetores falha: a busca por palavras encontra de imediato
--      e o vetor é gerado depois pelo backfill (painel admin → gerar vetores
--      pendentes, ou scripts/reindexar-estrangeiros-1020.ts, que já insere
--      com embedding Mistral). trechos_sem_vetor reflete isso.
--   4) Invalida o cache de respostas: resposta antiga pode citar a
--      Res. 933/2022. Usa public.bump_corpus_version() SOMENTE se ela
--      existir — no banco real ela NÃO existe (a chamada direta
--      derrubou a transação com erro 42883); sem a função, o cache é
--      limpo apagando cache_respostas direto.
--
-- Estado real do banco (conferido em 2026-12-30): nenhum documento na
-- coleção 'estrangeiros', nenhum documento da Res. 933/2022, e a
-- Res. 1.020/2025 existe só na coleção 'ctb', sem trechos em
-- documento_trechos. Nesse estado o passo 1 é no-op e quem faz o
-- trabalho é o passo 2: cria o documento 'estrangeiros' da
-- 1.020/2025 e insere os 9 trechos. O documento da coleção 'ctb'
-- NÃO é tocado (a chave de dedupe é (colecao, hash_conteudo)).

-- 1) Res. 933/2022: marca substituída e remove os trechos do índice
UPDATE public.documentos
SET situacao = 'substituido', atualizado_em = now()
WHERE colecao = 'estrangeiros'
  AND (nome_arquivo = 'resolucao-contran-933-2022.pdf' OR titulo ILIKE '%933/2022%');

DELETE FROM public.documento_trechos t
USING public.documentos d
WHERE t.documento_id = d.id
  AND d.colecao = 'estrangeiros'
  AND (d.nome_arquivo = 'resolucao-contran-933-2022.pdf' OR d.titulo ILIKE '%933/2022%');

UPDATE public.documentos
SET trechos = 0, trechos_sem_vetor = 0, atualizado_em = now()
WHERE colecao = 'estrangeiros'
  AND (nome_arquivo = 'resolucao-contran-933-2022.pdf' OR titulo ILIKE '%933/2022%');

-- 2) Documento da Res. CONTRAN nº 1.020/2025
INSERT INTO public.documentos
  (colecao, titulo, nome_arquivo, formato, hash_conteudo, paginas, caracteres,
   trechos, trechos_sem_vetor, fonte_oficial, versao, vigente_desde, conferido_em, situacao)
VALUES
  ('estrangeiros', 'Resolução CONTRAN nº 1.020/2025', 'resolucao-contran-1020-2025.md', 'md',
   '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993', NULL, 3623, 9, 9,
   'https://www.in.gov.br/web/dou/-/resolucao-contran-n-1.020-de-1-de-dezembro-de-2025-674131330',
   'Publicada no DOU de 9 de dezembro de 2025 — arts. 101 a 106 tratam do condutor habilitado no exterior',
   '2025-12-09', '2026-12-30', 'vigente')
ON CONFLICT (colecao, hash_conteudo) DO NOTHING;

-- Reexecução limpa os trechos anteriores deste documento antes de reinserir.
DELETE FROM public.documento_trechos t
USING public.documentos d
WHERE t.documento_id = d.id
  AND d.colecao = 'estrangeiros'
  AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 0, $t0s$Art. 101$t0s$, NULL, $t0$A Resolução CONTRAN nº 1.020/2025 disciplina o reconhecimento da habilitação obtida em outro país, subordinado às convenções e acordos internacionais e às normas do CONTRAN (CTB, art. 142). Os acordos internacionais de troca recíproca de habilitação prevalecem sobre a resolução (art. 101, parágrafo único).$t0$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 1, $t1s$Art. 102, caput e § 1º$t1s$, NULL, $t1$O condutor de veículo automotor, oriundo de país estrangeiro e nele habilitado, desde que penalmente imputável no Brasil, poderá dirigir no território nacional quando amparado por convenções ou acordos internacionais ratificados e aprovados pela República Federativa do Brasil e, igualmente, pela adoção do Princípio da Reciprocidade, no prazo máximo de 180 (cento e oitenta) dias, contados da data de entrada no País, respeitada a validade da habilitação estrangeira de origem.$t1$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 2, $t2s$Art. 102, § 3º$t2s$, NULL, $t2$São documentos de porte obrigatório do condutor estrangeiro: I – documento de habilitação estrangeiro válido; II – Permissão Internacional para Dirigir (PID) acompanhada do documento de habilitação estrangeiro, válidos, quando expedidos por Parte Contratante da Convenção de Viena sobre Trânsito Viário de 1968; III – documento de identificação; IV – documento que comprove a data de entrada no País. A PID sozinha não autoriza dirigir: ela só vale acompanhada da habilitação que lhe deu origem. Para dirigir, não é exigida tradução juramentada da habilitação estrangeira.$t2$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 3, $t3s$Art. 102, § 4º$t3s$, NULL, $t3$Após 180 (cento e oitenta) dias de estada regular no Brasil, o condutor habilitado em país com o qual o Brasil mantenha convenção, acordo ou reciprocidade deve obter a habilitação brasileira no órgão executivo de trânsito do seu domicílio ou residência, submetendo-se apenas ao exame de aptidão física e mental e à avaliação psicológica (CTB, art. 147), respeitada a categoria de origem — sem prova teórica e sem exame prático de direção.$t3$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 4, $t4s$Art. 102, § 6º$t4s$, NULL, $t4$Os §§ 1º a 5º do art. 102 — incluídos o limite de 180 dias e os exames para a troca da habilitação — não são obrigatórios para agentes diplomáticos, funcionários consulares de carreira e equiparados em missão no Brasil, que podem dirigir com a habilitação estrangeira durante a missão.$t4$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 5, $t5s$Art. 103$t5s$, NULL, $t5$O condutor habilitado em país estrangeiro cuja habilitação não seja reconhecida pelo Brasil deve trocar a habilitação pela equivalente nacional no órgão executivo de trânsito do seu domicílio ou residência, submetendo-se ao exame de aptidão física e mental, à avaliação psicológica e ao exame de direção veicular. Sem reconhecimento, a habilitação de origem não autoriza dirigir no Brasil, nem nos primeiros 180 dias.$t5$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 6, $t6s$Art. 104$t6s$, NULL, $t6$O brasileiro habilitado no exterior segue as mesmas regras dos arts. 102 e 103, mas deve comprovar que mantinha residência normal no país emissor por período não inferior a seis meses à data da expedição da habilitação, mediante documento consular ou equivalente.$t6$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 7, $t7s$Art. 105$t7s$, NULL, $t7$O estrangeiro não habilitado que queira dirigir no Brasil deve obter a primeira habilitação pelo processo completo previsto no CTB (arts. 140 a 147), nas mesmas exigências dos brasileiros.$t7$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

INSERT INTO public.documento_trechos (documento_id, ordem, secao, pagina, texto, embedding)
SELECT d.id, 8, $t8s$Art. 106$t8s$, NULL, $t8$Ao condutor habilitado no exterior que cometer infração cuja penalidade implique suspensão do direito de dirigir, a autoridade de trânsito recolhe e retém o documento de habilitação até expirar o prazo da suspensão ou até o condutor sair do País, comunica a autoridade expedidora para notificar o interessado e anota no documento a sua invalidade no território brasileiro, nos termos do art. 42 da Convenção de Viena. Tratando-se de missão diplomática ou consular, as medidas são tomadas pelo Ministério das Relações Exteriores (parágrafo único).$t8$, NULL
FROM public.documentos d
WHERE d.colecao = 'estrangeiros' AND d.hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

-- 3) Contagens finais do documento novo
UPDATE public.documentos
SET trechos = 9, trechos_sem_vetor = 9, caracteres = 3623, atualizado_em = now()
WHERE colecao = 'estrangeiros' AND hash_conteudo = '78c7e658f9731ea9b6841164bd68b8e6fd19c065543dfbf384d320b197615993';

-- 4) Invalida o cache de respostas. A RPC que o app usa ao indexar
-- (lib/response/cache.ts → bump_corpus_version, migration 007) NÃO
-- existe no banco real: chamá-la direto derruba a transação inteira
-- com erro 42883 (function public.bump_corpus_version() does not
-- exist). Por isso ela só é executada se existir (checagem em
-- pg_proc); sem ela, o cache é limpo apagando cache_respostas,
-- que tem o mesmo efeito prático.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'bump_corpus_version'
  ) THEN
    PERFORM public.bump_corpus_version();
  ELSIF to_regclass('public.cache_respostas') IS NOT NULL THEN
    DELETE FROM public.cache_respostas;
  END IF;
END $$;
