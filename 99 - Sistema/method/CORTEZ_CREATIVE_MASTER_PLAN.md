# CORTEZ — Plano mestre: edição de vídeo e produção de criativos

**Status:** proposta para revisão (não é release nem funcionalidade integrada). Base auditada: main `a16bbc4904cf06feca937a4906432c6434045178`. A edição convencional permanece como capacidade central e independente. Nenhuma alteração nos formatos oficiais, IDs, receitas, jobs, orçamento, memória, distribuição, galeria ou integrações em produção.

## 1. Tese de produto e regras supremos

**Inteligência artificial para edição de vídeos e produção de criativos em escala.** Grave uma vez, produza criativos continuamente, quando desejado. Não transformar toda edição em anúncio; não obrigar contexto comercial, gancho, CTA, avatar ou clonagem. Pedidos simples de edição continuam seguindo os workflows existentes. A inteligência comercial é um módulo opcional. Identificar intenção na conversa; nunca inferir autorização de uso de identidade, gasto, upload ou publicação. Manter escolha explícita de F e ID conforme AGENTS.md; sem mudanças silenciosas na política. Teste da Dona Maria: corrigir um texto sem tutorial, código, termos de edição ou necessidade de prompt complexo.

| Modo | Entrada | Saída |
|---|---|---|
| Edição convencional | Vídeo e pedido | Vídeo editado sem interferência comercial |
| Longo → criativos | Aula, live, lançamento, podcast | Anúncios independentes; não apenas cortes |
| Adaptar/multiplicar | Anúncio existente | Ganchos, CTAs e ofertas atualizados quando solicitados, sem alterações colaterais |
| Produzir novos | Materiais brutos, prova, roteiro, oferta | Criativos compostos com fontes reais e complementos autorizados |

## 2. Fluxos de produto

### Live → anúncios

Ingestão e hash dos originais → probe → transcrição e mapa de tempos → identificar dores, desejos, objeções, histórias, autoridade, mecanismo, provas, argumentos e demonstrações → selecionar trechos com evidência real → avaliar se a narrativa funciona fora da aula → planejar gancho, corpo, transição e fechamento → reutilizar falas reais antes de sintetizar → gerar só os complementos ausentes, se autorizados → editar com formato e ID escolhidos → QA visual, auditivo e comercial → aprovação/exportação. Cada peça é um job filho independente, com vínculo à fonte, EDL, revisão, hipótese e campanha. Aprovação de conceitos antes de geração cara é recomendada; autonomia configurável não elimina consentimento de API.

Exemplo: 40 s de argumento real + 5 s de gancho sintético + 8 s de CTA sintético = 53 s. Não atribuir ao especialista fatos, promessas, experiências ou depoimentos inventados. Corte orgânico continua possível sem CTA.

### Adaptar e multiplicar

Preservar o corpo aprovado, trocar somente começo e/ou final. Gerar combinações de hipóteses (ângulo, público, oferta, CTA, duração e formato), deduplicar semanticamente, compartilhar assets e trechos entre variantes permitidas. Não confundir variação visual existente (reel_variations.py) com substituição de fala. Manter controle e comparabilidade: uma mudança por hipótese quando teste controlado; permitir múltiplas mudanças explicitamente. Nunca copiar anúncio de referência literalmente. Não descartar uma variante por falta de dados de mídia: registrar pendência. Entregar em lote com metadados e links, preservar versões e E/EP/V/VP.

### Materiais brutos → criativos

Selecionar takes, depoimentos autorizados, demos, gravações, roteiro, imagens e B-roll pelo sentido comercial. Planejar narrativa e lacunas; pedir gravação complementar se geração não for permitida ou não atingir qualidade. CTA e oferta precisam de fonte atual. Não inventar claim, garantia ou depoimento.

## 3. Memória comercial e identidade digital

Contexto comercial isolado por cliente/projeto, separado de F (mecanismo de edição) e ID (tipografia/paleta). Empresa, público, ofertas, posicionamento, dores, objeções, provas autorizadas, tom, vocabulário, campanhas, CTAs, assets e hipóteses testadas. Versionamento, origem, permissões, datas de validade, recuperação mínima por tarefa. Não misturar clientes; dados privados fora do Git. Edição comum não consulta a memória comercial sem necessidade.

Identidade digital separada: especialista, titular, autorização específica de voz/imagem, restrições de uso, revogação e validade; IDs privados do fornecedor, versões, amostras aprovadas, enquadramentos, cenários e permissões. O titular verifica seu próprio clone profissional no ElevenLabs; não criar clone profissional de terceiro na conta de um operador contornando a verificação. Usar compartilhamento autorizado quando aplicável. Não incluir amostras ou IDs pessoais no Git. Revogação impede novas gerações; invalidar reutilização sintética onde exigido e revisar retenção/eliminação com o titular.

## 4. Voz e avatar — P0

Preferir gravação real. Se faltar fala, produzir texto específico, confirmar factualidade, gerar áudio de voz autorizada, medir duração real, alinhar palavras e revisar voz/português/entonação. Se imagem da pessoa for necessária, usar áudio como entrada do avatar; caso contrário, áudio + B-roll/texto é opção menor custo e muitas vezes melhor estética. Lip sync de gravação real quando apropriado e autorizado. Integrar em cena independente e suavizar emendas de cor, enquadramento, luz, ruído, prosódia e volume. Guardar proveniência e marcar conteúdo sintético nas entregas/metadata conforme requisitos da plataforma e legislação aplicáveis.

### Fornecedores a validar com credenciais reais

Pesquisa de referência 09/12/2026, não orçamento garantido nem prova de disponibilidade na conta:
- ElevenLabs Professional Voice Cloning + Eleven v4 como candidato de qualidade. Testar v4 Turbo e Multilingual v2 como alternativas explicitamente aprovadas; confirmar compatibilidade do endpoint de timestamps já usado por narrate.py e fazer alinhamento offline quando necessário.
- OpenRouter HeyGen Avatar 6 Turbo: preço público a partir de US$ 0,05/s (1080p); Avatar 6: a partir de US$ 0,10/s. Ambos recebem áudio e referência de imagem/vídeo; testar movimento natural, identidade e qualidade em português. Para 13 s sintéticos, US$ 0,65 vs US$ 1,30 só de vídeo, antes de mínimos, arredondamento, voz, armazenamento, retries e taxas.
- Avatar IV, HeyGen direto (lip sync speed/precision), fal Sync Lipsync 2: alternativas para avaliar. Não pressupor disponibilidade no OpenRouter ou equivalência visual. Roteamento qualidade/custo deve respeitar modelo e provedor autorizados, sem fallback pago silencioso.
- Orçamento: estimar custo por caracteres/segundos com SKU atual e mínimos; reservar no batch existente antes de chamar; contabilizar tentativas e custo confirmado; se resposta ambígua, congelar reserva/reconciliar pelo ID remoto antes de retry; nunca resetar gastos em resume. Não confiar somente em preços fixos de documentação. Métrica principal: custo e tempo por criativo aprovado.

Fontes: [ElevenLabs modelos](https://elevenlabs.io/docs/overview/models), [PVC](https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning), [preços](https://elevenlabs.io/pricing/api), [Avatar 6 Turbo](https://openrouter.ai/heygen/heygen-avatar-6-turbo), [Avatar 6](https://openrouter.ai/heygen/heygen-avatar-6), [API vídeo](https://openrouter.ai/docs/api/api-reference/video-generation/submit-a-video-generation-request), [HeyGen direto](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-credits-explained), [fal lip sync](https://fal.ai/models/fal-ai/sync-lipsync/v2).

### Contrato de geração (planejado)

Pedido estruturado: job/cliente, identidade, versão, finalidade (gancho/CTA/transição/contexto), roteiro e hash, referência e hash, provedor/modelo, resolução, duração prevista, preço atual, orçamento/reserva, autorização específica de voz/imagem/upload/gasto, revisão/idempotência. Adapter retorna job remoto, estado, custo, arquivo verificado, hash, duração real, modelo efetivo, termos de uso e QA pendente. Só armazenar IDs de fornecedor no workspace privado. Bloquear uploads públicos de identidade sem consentimento específico; preferir URLs privadas com expiração quando suportadas, impedir SSRF, redirects autenticados e URLs arbitrárias. Não duplicar ferramentas existentes; reaproveitar service_keys.py, narrate.py, gen_video_edit.py e factory_state.py após auditoria e mock tests.

## 5. Motor de edição — P0

O projeto (EDL, timeline, assets, camadas, props, referências, revisão e QA) é a fonte de verdade; MP4 é derivado. Preservar originais, formatos e IDs. Uma representação editável para comandos conversacionais e ajustes visuais. Alterações tipadas por IDs, não regeneração do projeto. Patch exige revisão base e alvo; alterações stale rejeitadas, operações atômicas, desfazer por nova revisão, sem sobrescrever aprovado. Invalidação por dependências, duração, intervalos, halo de transições, fontes, efeitos, renderizador e configuração. Efeitos dependentes do relógio global/áudio/timing exigem invalidação conservadora, jamais reaproveitar incorretamente.

Três níveis: player/proxy com composição visual e overlays em tempo real; render parcial só quando necessário, reaproveitando segmentos com fingerprint e integridade verificados; exportação final com montagem validada, stream copy apenas se compatível e encode final quando inevitável. Não confundir renderização parcial com concatenação sem custo; áudio contínuo, GOP/PTS, FPS fracionário, codec, transições e loudness podem exigir processamento adicional. Cache de mídia/hash, probe, transcrição, análise, narração, avatar, motion e partes, com escopo e versionamento. Reaproveitamento entre jobs somente dentro de autorização/tenant e por dependências comprovadas. Sem uso de LLM para alterar propriedades simples.

### Auditoria inicial da main

| Componente existente | Decisão |
|---|---|
| tools/render_edl.py | EDL de cortes atual renderiza via concat/filter_complex e FFmpeg; manter; experimentar composição incremental sem regressão |
| tools/factory_state.py | State já persiste estágios, reservas e invalidação de descendentes; integrar granularidade sem reset de gasto |
| workflows/EDIT_PARTIAL.md | Já manda preservar segmentos; reforçar com ferramenta verificável |
| tools/studio_rerender_tail.py | Já reutiliza chunks anteriores a um ponto; helper com CH=240, FPS=30 e hardlink; não generalizar sem verificação de dependências, segurança e FPS |
| studio/CONTRACT.md | seek(t), hashes, estados, gates e revisão limitada; preservar contrato |
| tools/reel_variations.py | Variações visuais existentes; preservar e ampliar com fala/CTA como módulo separado |
| tools/narrate.py | ElevenLabs com consentimento atual e modelo explícito; reaproveitar rota, não tornar áudio pago padrão de toda edição |
| tools/gen_video_edit.py | OpenRouter edição generativa de roupa/cenário; aproveitar infraestrutura após revisão, não confundir com avatar |
| AGENTS.md / distribuição | Formato e ID explicitamente escolhidos, galeria guide.js, manifesto, updater seguro, códigos e memória protegidos |

O código deste PR é **experimental** e não ativa novo workflow. revision_plan.py cria fingerprints por intervalo e permite patches de texto somente em camadas identificadas. O retorno candidate_reuse é possibilidade, não certificação de cache; ainda é necessário validar arquivos e provar equivalência com render real. O esquema inicial tem FPS inteiro e texto limitado; não converte automaticamente jobs existentes. Halos e hashes devem vir do renderer real, não de suposições. O editor quick-review.html abre mídia local sem upload, apresenta os textos editáveis de um envelope gerado pelo planner, atualiza a prévia e salva um pedido de alteração JSON. Não é player composto completo nem exportador de MP4. A fixture é sintética, hashes ilustrativos, não evidência artística.

## 6. Editor para leigos

Chat como entrada principal, opção contextual “Ajustar vídeo” quando solicitada. Player com seleção por cena/tempo e texto clicável; abas simples Texto, Imagem, Áudio, Cena; botões como Corrigir texto, Trocar imagem, Aumentar legenda, Baixar música, Remover trecho, Trocar abertura/final. Se usuário apontar frame/região, enviar IDs/intervalo para IA em vez de analisar o vídeo inteiro. Mostrar antes/depois, desfazer, salvar automaticamente em revisão isolada, aprovar/exportar. Não mostrar múltiplas trilhas, curvas, codecs ou keyframes por padrão. Se precisar de operação complexa, IA faz, não exige habilidade de editor. Sem re-render para operações suportadas pelo player. Correções manuais e chat devem operar a mesma revisão. Sugestões de preferência persistente exigem escopo e recibo (formato vs ID vs cliente).

Local: abrir aplicação web no navegador a pedido, com acesso restrito ao trabalho e assets portáteis; não obrigar instalar Premiere/CapCut. Online/bot: mesma interface com sessão autenticada, links com expiração, tenant/job scope, nenhum acesso à máquina do operador ou ao diretório inteiro. Não publicar vídeos/clientes automaticamente. Atender telas pequenas e acessibilidade. Sem download de software ou servidor aberto em rede sem autorização.

## 7. Orquestração e operação

Cortez coordena estratégia, análise semântica, copy, direção, identidade digital, edição e QA como competências, não chamadas caras obrigatórias. Ferramentas determinísticas para cortes/probe/cache/props; modelo leve para intenção simples, adequado à complexidade para copy/estratégia, visual seletivo; registrar modelo efetivo e limites, política existente prevalece. Fluxo via bot/API/webhook em workers locais/remotos quando aprovado; router seleciona disponibilidade, capacidade e orçamento sem ler credenciais ou burlar limites. Idempotência, lease, heartbeat, cancelamento, retomada e recibos; arquivos pesados fora dos prompts, dentro de workspace autorizado e verificável por hash. Separação de operador, cliente, job e batch. Não implementar servidor multi-tenant antes de auth/RLS/isolamento/limites e testes. Dados privados nunca no repositório público.

## 8. Critérios de aceitação e métricas

- Regressão: pedido “edite, coloque legendas, tire pausas” executa o caminho convencional sem copy, CTA, avatar, custo remoto ou novo formulário comercial. Formatos/IDs e jobs anteriores intactos.
- 60 s com legenda de 2 s: prévia imediata sem chamada LLM/MP4; planner identifica apenas chunks impactados + dependências; medir tempo P50/P95, frames reprocessados e bytes reutilizados; comparar saída com referência de render completo. 83,3% de economia em exemplo 50 s intactos/10 s alterados é potencial de duração, não promessa de tempo.
- Trocar só CTA: gancho e corpo preservados em propriedades, assets e mídia onde possível; QA de áudio/visual e alinhamento de timeline; nova revisão.
- Trocar gancho sem fala gravada: solicitar identidade e gasto, sintetizar áudio, avatar opcional, registrar origem e revisar; ausência de autorização/chave/crédito bloqueia sem fallback.
- Rejeitar revisão stale, IDs duplicados, paths externos, campos arbitrários, cache corrompido, consentimento expirado, troca de cliente, webhook duplicado, orçamento excedido, retry ambíguo, acesso cross-job. Garantir nenhum segredo nos logs.
- Real QA: comparar preview/export, movimento e leitura, crop 9:16/16:9, FPS 29.97/59.94 sem arredondamento silencioso, sincronismo, loudness, claims e oferta, falas sintéticas e emendas, aprovação explícita. Medir custo por aprovado, taxa de retrabalho, latência de primeira prévia, chamadas LLM, falhas e vazão por lote.
- Teste com pessoa leiga sem treinamento. Corrigir uma palavra, mover legenda, trocar imagem, ouvir áudio e desfazer. Não avaliar sucesso só por screenshots ou teste de hash.

## 9. Backlog rastreável

| ID | Prioridade | Entrega / gate | Situação |
|---|---|---|---|
| CZ-01 | P0 | Auditoria dos caminhos existentes e baseline de tempos/custos reais | inspeção inicial, benchmark pendente |
| CZ-02 | P0 | Esquema versionado e ponte compatível EDL/studio/jobs | fundação experimental; ponte pendente |
| CZ-03 | P0 | Patches localizados com revisão, diff e undo | patch texto experimental; persistência/undo pendentes |
| CZ-04 | P0 | Plano de invalidação por chunks e dependências | planner experimental, integração pendente |
| CZ-05 | P0 | Cache verificado de assets e chunks, atomicidade, garbage collection segura | pendente |
| CZ-06 | P0 | Render incremental + equivalência FFmpeg/QA, FPS e áudio | pendente |
| CZ-07 | P0 | Player composto, proxies e prévias sem encode | protótipo local parcial; integração pendente |
| CZ-08 | P0 | Editor simplificado, seleção visual, texto, imagem, áudio, cena, autosave | protótipo texto; demais pendentes |
| CZ-09 | P0 | Sincronizar chat/editor com revisão e histórico | pendente |
| CZ-10 | P0 | Cadastro isolado de identidade, titular, consentimento e revogação | pendente |
| CZ-11 | P0 | ElevenLabs PVC/v4, alinhamento, modelo explícito, QA | rota TTS anterior existe; prova de clone/v4 pendente |
| CZ-12 | P0 | Avatar 6 Turbo/Avatar 6 via OpenRouter e prova qualidade/custo | pendente |
| CZ-13 | P0 | Lip sync e alternativas de qualidade/custo, sem fallback silencioso | pendente |
| CZ-14 | P0 | Orçamento, reservas, idempotência, receipts e retomada remota | estado anterior existe; integrar |
| CZ-15 | P0 | Live → análise de argumentos e conceitos comerciais com evidência | pendente |
| CZ-16 | P0 | Copy de ganchos, transições e CTAs + checagem de claims | pendente |
| CZ-17 | P0 | Composição híbrida e criação em lote de jobs independentes | pendente |
| CZ-18 | P0 | Adaptação/multiplicação com corpo preservado e variantes identificadas | reel_variations existente; extensão pendente |
| CZ-19 | P1 | Memória comercial/ativos versionados e produção de materiais brutos | pendente |
| CZ-20 | P1 | Operação online/bot, arquivos pesados, router, sessão/segurança | pendente |
| CZ-21 | P0 | Regressão convencional, QA, benchmark e piloto com pessoas leigas | pendente |
| CZ-22 | P0 | Galeria/guide.js, docs, pacote/manifesto, testes de atualização/rollback e revisão do mantenedor | pendente |

Ordem: auditoria/baseline; fundação não destrutiva; provas de voz/avatar; player/editor; live/adaptação; piloto; escala. Não lançar enquanto edição comum estiver em risco. As novas funcionalidades devem entrar sob opt-in e sem alterar contratos de F/ID, galeria ou atualização sem seus gates. O produto não é gestor de tráfego; futuras métricas de campanhas podem alimentar hipóteses, não fazem parte do MVP. Sem deploy, merge, migrations ou API paga neste PR.

## 10. Como verificar o experimento

Em uma cópia limpa do repositório, execute a partir de 99 - Sistema:
- `python -m unittest discover -s tests -p test_revision_plan.py`
- `python tools/revision_plan.py describe studio/examples/revision-project.json > /caminho/privado/novo/revisao.json` (usar um novo arquivo dentro do workspace autorizado).
- Abra studio/quick-review.html no navegador local, selecione uma base de teste sem texto incorporado e o envelope, ajuste o texto e salve o pedido. A fixture representa 60 s/30 FPS; não use a fixture para afirmar que um job real foi importado.
- `python tools/revision_plan.py patch studio/examples/revision-project.json /caminho/privado/novo/cortez-ajuste.json` retorna projeto candidato e plano; não aplica a job, não escreve MP4 e não aprova exportação.

Verificar código isolado, depois executar benchmarks com mídia sintética/autorizada no host local. Atualizar manifesto somente pelo processo oficial de release; este PR de fundação não é pacote instalável.
