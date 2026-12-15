# Plano operacional do Cortez na VPS

**Data:** 15/12/2026  
**Repositório lido:** Empire-Business/edicao-por-ia  
**Base examinada:** branch main, commit 3445a94dec58318a442a98b1b8c0a55b793d4991 (10/12/2026)  
**Tipo desta entrega:** plano técnico e operacional. Não altera código, não instala nada na VPS, não cria agentes, não troca modelos, não usa chaves e não faz pagamentos.

---

## 0. Decisão executiva

O repositório contém uma fábrica de edição local relativamente ampla. Ele ainda não contém o Cortez operacional completo que foi descrito para o agentes.chat.

O caminho recomendado é:

1. **Estabilizar a próxima edição antes de ampliar o catálogo.** Um render por vez, limite de memória, processo monitorado, saída direta por link HTTPS e um formato visual aprovado.
2. **Fazer o gestor Cortez ser a única porta de entrada.** O estrategista não escolhe especialista nem modelo. O gestor distribui para os quatro especialistas fixos, de acordo com etapa e capacidade.
3. **Separar agentes de execução de mídia.** Agentes decidem e produzem planos estruturados; um serviço controlado na VPS executa FFmpeg, Playwright, downloads, chamadas pagas e entrega.
4. **Não depender do Google Drive para devolver o vídeo.** O vídeo final deve ser entregue por link HTTPS temporário, com download retomável. Uma cópia no Drive pode acontecer depois, sem bloquear a entrega.
5. **Não declarar equivalência ao Claude Code local antes do comparativo.** A aprovação interna não substitui a avaliação do dono do vídeo.
6. **Não pagar agora o upgrade para 10 GB.** Primeiro medir e corrigir concorrência, limites e processos. Os 10 GB podem ser necessários depois, mas não são a primeira correção.

A meta de 45 minutos é uma meta de engenharia para vídeo bruto de até 2 minutos, em formato já aprovado, com modelos e dependências preparados, sem geração pesada e sem espera por autorização. **Ainda não está comprovada.** Só deve virar compromisso depois de cinco execuções reais medidas.

### O que está pronto e o que não está

| Área | O que existe | Situação para o Cortez |
|---|---|---|
| Formatos | 50 formatos registrados e receitas versionadas | Catálogo pronto; receitas ainda não certificam execução artística na VPS |
| Identidade visual | 9 IDs visuais | Presets registrados; falta validar fontes, fontes locais e saída na VPS |
| Edição mecânica | FFmpeg, EDL, cortes, escala, áudio e montagem | Código existe; faltam limites de recursos, timeout geral e prova na VPS |
| Transcrição | faster-whisper e caminho MLX | Código existe; modelo e desempenho na VPS não estão comprovados |
| Silêncio e retakes | Detecção, plano de cortes e busca de retakes | Ferramentas existem; precisam ser ligadas e validadas com áudio real |
| Legendas | Retiming de transcrição, cartões e receitas de formato | Peças existem; falta provar o caminho completo em um vídeo real |
| B-roll | Pesquisa TikTok/YouTube com ScrapeCreators e fallback Apify | Integração existe; falta chave segura, orçamento e prova de direitos de uso |
| Voz e áudio | FFmpeg, TTS, isolamento ElevenLabs e biblioteca local | Parcial; DeepFilterNet preparado não cobre Linux da VPS |
| Motion | Playwright, HTML/Canvas, HyperFrames, templates e efeitos | Catálogo amplo; precisa limitar workers e renderizar em partes |
| Memória | Memória local por cliente e formato | Código existe; precisa ficar sob controle central e isolado por cliente |
| Estado do trabalho | SQLite e etapas com retomada | Base útil; não é fila multiagente, não mede heartbeat e não é protegida contra agentes com acesso ao disco |
| agentes.chat | Não há adaptador no repositório | Integração nova; confirmar os meios de chamada disponíveis na plataforma |
| Google Drive | Não há integração de entrada/saída no repositório | Integração nova |
| Monitor | Não há supervisor completo com alertas | Integração nova |
| Entrega | Há arquivos locais e publicação de referências no Vimeo | Não existe entrega privada confiável para o estrategista |

---

## 1. Inventário confirmado do repositório

### 1.1 Tamanho e estrutura lidos

Na branch main, o inventário contém:

- 90 ferramentas Python em 99 - Sistema/tools.
- 34 fluxos de trabalho em 99 - Sistema/workflows.
- 50 formatos ativos no catálogo: F01–F49 e F51. **F50 não aparece no catálogo atual.**
- 89 arquivos de receitas/padrões, incluindo versões e histórico; não são 89 formatos ativos.
- 9 identidades visuais ID01–ID09.
- 29 diretórios de templates de motion correspondentes aos formatos F22–F49 e F51.
- 50 efeitos no catálogo de motion.
- Configurações de execução, modelos, áudio, formatos, memória e testes.

O último commit da main acrescentou F51 — Sistema Aberto, um formato 16:9 de aula longa com o produto aberto na tela. A mensagem do commit contém [skip ci], portanto esse commit não é prova de execução em CI.

### 1.2 Formatos F01–F51

Todos os formatos abaixo estão registrados. A lista não significa que todos foram executados, aprovados ou medidos na VPS. O checklist do próprio sistema informa que as receitas atuais permanecem em estado de rascunho: referência e mecanismo descritos não equivalem a homologação de uma edição nova.

| Código | Formato | O que exige na prática | Teste mínimo antes de liberar |
|---|---|---|---|
| F01 | WhatsApp Narrado | Conversa/prints, narração e composição de tela | 15 s com prints autorizados, voz e sincronismo |
| F02 | Talking Head | Pessoa falando, cortes, legendas, B-roll contextual e trilha licenciada | 20 s com fala real, legenda, B-roll autorizado e trilha |
| F03 | Dark com B-roll | Narração, B-roll e texto de impacto | 15 s com duas cenas autorizadas e leitura em celular |
| F04 | Pessoa → Animação | Pessoa e transformação/composição animada | 10 s com rosto preservado e transição sem deformação |
| F05 | Notícia Comentada | Material de notícia, comentário e apoio visual | 20 s com fonte, contexto e direitos conferidos |
| F06 | Diagramas | Elementos gráficos, relações e sequência explicativa | 15 s com diagrama legível e sem sobreposição |
| F07 | Motion Institucional | Identidade, texto e motion de marca | 10 s com ID aprovado e render dentro do limite |
| F08 | Pessoa + Tela | Pessoa e captura de tela sincronizadas | 20 s com tela legível, rosto e áudio sincronizados |
| F09 | Personagem | Personagem, voz e composição | 10 s com identidade consistente e áudio conferido |
| F10 | Produto Explicado | Produto real, telas e demonstração | 20 s com captura real e sem tela inventada |
| F11 | Narração Ilustrada | Narração, imagens e sequência de ilustrações | 15 s com imagens autorizadas e sentido preservado |
| F12 | Documentário | Narração, material de arquivo e encadeamento narrativo | 30 s com origem de cada material registrada |
| F13 | Dados Dark | Dados, gráficos e texto em composição escura | 15 s conferindo números contra a fonte |
| F14 | Lista em Tela | Itens sequenciais e texto | 15 s com leitura e ritmo em celular |
| F15 | Dois Lados | Comparação simultânea | 15 s com ambos os lados legíveis |
| F16 | Comentário com B-roll | Comentário, cortes e cenas de apoio | 20 s com cada cena ligada ao trecho falado |
| F17 | Colunas | Composição em colunas | 15 s com margens e hierarquia conferidas |
| F18 | Longo + Cortes | Vídeo principal e derivados curtos | 30 s do principal e um corte derivado sincronizado |
| F19 | Print Repost | Print/post e contexto | 15 s com origem e autorização do print |
| F20 | React | Reação, vídeo de apoio e transição específica | 15 s com áudio original preservado e transição conferida |
| F21 | Mural de Investigação | Quadro/mural e movimento de câmera | 10 s com textos legíveis e render retomável |
| F22 | Corte de Live 3D | Live e composição 3D | 8 s em 720p, um worker, depois 1080p |
| F23 | Corte de Live Editorial | Live com acabamento editorial | 15 s com cortes, legenda e ritmo |
| F24 | Vitrine em Cilindro | Elementos em composição 3D | 8 s em 720p e medição de memória |
| F25 | Antes e Depois em Fita | Comparação e animação de fita | 8 s com sincronismo e leitura |
| F26 | Mesa de Papel 3D | Camadas e objetos 3D | 8 s com câmera e sombras estáveis |
| F27 | Maquete Passo a Passo | Construção progressiva de maquete | 8 s com sequência sem saltos |
| F28 | Lente Reveladora | Revelação visual em camadas | 8 s com foco e legibilidade |
| F29 | Camadas da Edição | Camadas visuais e composição | 8 s com transparência e alinhamento |
| F30 | Linha de Acabamento | Linha/traçado e acabamento visual | 8 s com movimento sem engasgos |
| F31 | Bastidor em Wireframe | Wireframe e cena de bastidor | 8 s com geometria estável |
| F32 | Recibo de Valor | Cartão/recibo e dados | 8 s conferindo todos os números |
| F33 | Câmera do Agente | Cena de câmera/interface do agente | 8 s sem informação privada |
| F34 | Arquivo de Fichas | Fichas e organização visual | 8 s com texto legível |
| F35 | Blocos de Tempo | Blocos e sequência temporal | 8 s com ordem correta |
| F36 | Interface em 3D | Interface e profundidade 3D | 8 s com captura real e sem dados fictícios |
| F37 | Depoimento em Chat 3D | Conversa/depoimento em composição 3D | 8 s com autorização e texto fiel |
| F38 | Paisagem de Áudio | Visualização de áudio | 8 s sincronizados com a faixa |
| F39 | Escada de Testes | Etapas de teste em composição | 8 s com critérios e resultados reais |
| F40 | Íris de Depoimento | Depoimento e abertura visual | 8 s sem alterar o sentido da fala |
| F41 | Gavetas de Pesquisa | Cartões/arquivos de pesquisa | 8 s com origem e legibilidade |
| F42 | Túnel da Pasta | Pastas e navegação espacial | 8 s sem expor arquivos privados |
| F43 | Tomadas de Vidro | Camadas e superfícies de vidro | 8 s com transparência e contraste |
| F44 | Cordilheira de Cortes | Sequência de cortes em composição 3D | 8 s com cortes reais e ordem correta |
| F45 | Estúdio de Marca | Identidade e ambiente visual | 8 s com ID aprovado |
| F46 | Molde de Peças | Peças e composição | 8 s com proporções consistentes |
| F47 | Linha do Tempo que se Organiza | Timeline e reorganização | 8 s com eventos na ordem correta |
| F48 | Pilha de Versões | Versões e comparação | 8 s sem confundir versão final e rascunho |
| F49 | Celular de Teste | Celular e demonstração | 8 s com interface real e legível |
| F51 | Sistema Aberto | Aula longa 16:9 com produto aberto na tela | 15 s em 16:9 com captura real, rosto e texto legíveis |

**Regra de liberação:** cada formato precisa de uma amostra real pequena, com o ID visual escolhido, entradas reais ou autorizadas, relatório técnico, reprodução integral por uma pessoa e aprovação do dono. O formato não recebe selo de produção apenas por existir um YAML ou template.

### 1.3 Identidades visuais

O catálogo tem nove IDs:

- ID01 Verde
- ID02 Lima
- ID03 Azul
- ID04 Dourado
- ID05 Roxo
- ID06 Azul Claro
- ID07 Laranja
- ID08 Azul e Papel
- ID09 Mural Escuro

O formato e o ID são escolhas separadas. A receita não deve inventar uma combinação. A primeira edição de um cliente precisa registrar o par F + ID escolhido. O teste de cada ID é um cartão de 10 s com texto, rosto, fundo, fontes e exportação na resolução final.

**Conflito importante com a experiência desejada:** o contrato atual de entrada exige F e ID explícitos e não permite inferir um padrão pelo dono, sessão ou cliente. Portanto, um link do Drive sozinho não basta hoje. Para que o estrategista passe apenas o link em trabalhos futuros, é preciso Bruno aprovar e o código criar um registro explícito de preset por cliente, com F + ID autorizados. Até isso existir, o gestor deve perguntar o que falta; não pode adivinhar.

### 1.4 Motion e efeitos

O repositório tem 29 templates de motion para F22–F49 e F51. A lista é:

F22 Corte de Live 3D; F23 Corte de Live Editorial; F24 Vitrine em Cilindro; F25 Antes e Depois em Fita; F26 Mesa de Papel 3D; F27 Maquete Passo a Passo; F28 Lente Reveladora; F29 Camadas da Edição; F30 Linha de Acabamento; F31 Bastidor em Wireframe; F32 Recibo de Valor; F33 Câmera do Agente; F34 Arquivo de Fichas; F35 Blocos de Tempo; F36 Interface em 3D; F37 Depoimento em Chat 3D; F38 Paisagem de Áudio; F39 Escada de Testes; F40 Íris de Depoimento; F41 Gavetas de Pesquisa; F42 Túnel da Pasta; F43 Tomadas de Vidro; F44 Cordilheira de Cortes; F45 Estúdio de Marca; F46 Molde de Peças; F47 Linha do Tempo que se Organiza; F48 Pilha de Versões; F49 Celular de Teste; F51 Sistema Aberto.

O catálogo de efeitos tem 50 entradas, agrupadas assim:

- **Texto:** Kinetic Title, Kinetic Word, Subtitle Punch, Label Stamp, Typewriter, Ticker, Chapter Card, Metric Counter, Text Mask, Split Headline.
- **Interface:** Phone Frame, Browser Window, App Window, Chat Bubble, Notification Toast, Cursor Click, Button Pulse, Scroll Reveal, UI Highlight, Panel Slide, Card Stack, Dashboard Reveal.
- **Composição:** Picture in Picture, Split Screen, Vertical Split, Horizontal Split, Frame in Frame, Device Mockup, Perspective Card, Depth Parallax, Floating Panel.
- **Ênfase:** Punch In, Freeze Frame, Spotlight, Blur Background, Glow Outline, Circle Highlight, Arrow Callout.
- **Imagem:** Image Reveal, Photo Stack, Collage, Ken Burns.
- **Dados:** Bar Chart, Line Chart, Donut Chart, Number Roll, Progress Bar, Comparison Bars.
- **Transição:** Match Cut, Wipe.

**Status real:** as 50 entradas estão em estado de prévia; o catálogo marca suporte como exigindo revisão ou apenas estudo. Não tratar o catálogo como 50 efeitos prontos para produção.

### 1.5 Ferramentas: inventário das 90 ferramentas

A lista abaixo cobre os 90 arquivos Python encontrados. Ferramentas de manutenção e catálogo não são executadas em toda edição.

**Entrada, inspeção, transcrição e cortes**

- **probe_media.py:** lê streams, duração, resolução, FPS e metadados via FFprobe.
- **extract_frames.py:** extrai quadros e folhas de contato para inspeção.
- **transcribe.py:** transcrição local por faster-whisper; o padrão atual usa modelo medium em CPU.
- **detect_silence.py:** detecta intervalos de silêncio.
- **find_hidden_retakes.py:** procura retakes, falsos começos e trechos falados que a transcrição pode não ter capturado.
- **plan_silence_cuts.py:** transforma intervalos de silêncio em plano de corte.
- **prepare_script_comparison.py:** compara roteiro de referência com a transcrição, sem substituir a fala gravada como fonte da verdade.
- **retime_transcript.py:** reposiciona palavras e tempos depois de mudanças na edição.
- **render_edl.py:** aplica EDL, cortes, trim, escala, crop, zoom, fade, concatenação e exportação.
- **split_media.py:** divide mídia em partes/trabalhos menores.
- **score_two_act.py:** posiciona a queda musical do ato 1 e a entrada/finalização do ato 2 em momentos definidos da fala, com ducking da música.
- **reel_variations.py:** cria variações e derivados de Reels.
- **edit_support.py:** apoio à execução e validação de edição.
- **caption_cards.py:** prepara cartões visuais de legenda/texto.
- **prepare_supporting_assets.py:** transforma imagens em clipes de apoio e inspeciona vídeos fornecidos.

**Áudio, música e voz**

- **audio_local.py:** limpeza local de áudio, com fallback FFmpeg quando o runtime de denoise não está disponível.
- **audio_remote.py:** chamadas remotas autorizadas à API ElevenLabs.
- **el_isolate_voice.py:** isolamento de voz, local ou ElevenLabs com autorização de uso pago.
- **el_music.py:** geração de música na ElevenLabs.
- **el_tts.py:** adaptador de compatibilidade para TTS ElevenLabs.
- **narrate.py:** narração/TTS por provedores locais ou ElevenLabs usando um voice_id existente.
- **mix_voice_music.py:** mistura voz e trilha, com ducking/controle de volume.
- **music_library.py:** biblioteca local de trilhas com licença/origem e confirmação de direitos.
- **voice_distribution.py:** baixa e extrai distribuições fixadas, com hosts HTTPS permitidos, limite de tamanho e verificação SHA-256.
- **prepare_local_audio.py:** prepara o ambiente local de áudio.
- **prepare_cortez_voice.py:** prepara o pacote Cortez Voz; não prova que o runtime Linux esteja instalado e funcionando.

**B-roll, imagem e vídeo generativo**

- **broll_research.py:** pesquisa cenas no YouTube e TikTok e organiza candidatos.
- **scrapecreators.py:** cliente HTTP da API ScrapeCreators.
- **apify_youtube.py:** fallback de download do YouTube via ator Apify quando ScrapeCreators não fornece arquivo.
- **gen_thumbnails.py:** gera opções de capa 16:9 usando modelo de imagem GPT mais recente disponível via OpenRouter; cada opção é uma chamada paga e gera recibo de custo.
- **gen_video_edit.py:** altera roupa e/ou cenário em trecho curto, preservando áudio original; máximo de 10 segundos por trecho.
- **composite_original_head.py:** recompõe a cabeça/pessoa original sobre um vídeo derivado, para preservar identidade.
- **reference_cache.py:** cache de referências.
- **export_reference_library.py:** exporta a biblioteca de referências.

**Motion, visual e revisão**

- **render_motion.py:** renderiza componentes visuais em quadros via Playwright.
- **composite_motion.py:** compõe quadros de motion sobre o vídeo principal.
- **product_motion.py:** apoio à criação de motion de produto.
- **mural_board.py:** animação do mural do F21.
- **flare_transition.py:** transição específica do F20.
- **studio_render.py:** render offline de HTML/Canvas em quadros.
- **studio_rerender_tail.py:** retoma/re-renderiza a parte final em blocos de quadros.
- **studio_review.py:** folhas de contato e recibos de revisão; o recibo não prova que alguém assistiu ao vídeo inteiro.
- **studio_audio.py:** análise de batidas e geração determinística de efeitos sonoros.
- **studio_cli.py:** interface de linha de comando do Studio.
- **visual_direction.py:** estrutura mapa de cenas, storyboard e plano visual; não é um gerador de imagens/vídeos.
- **visual_identity.py:** resolve e valida IDs visuais.
- **effect_catalog.py:** consulta o catálogo de efeitos.
- **lucide_extract.py:** extrai/organiza ícones para uso visual.

**Memória, formatos, projetos e arquivos**

- **client_memory.py:** registra fatos, preferências, correções, aprovações e rejeições por cliente; não deve inferir memória automaticamente.
- **format_memory.py:** memória por formato e cliente.
- **resolve_client_context.py:** resolve contexto/memória do cliente.
- **resolve_format_context.py:** resolve contexto do formato.
- **design_catalog.py:** catálogo de identidades visuais.
- **format_catalog.py:** catálogo de formatos.
- **format_fidelity.py:** verifica integridade/fidelidade de receita e referências.
- **format_guides.py:** guias dos formatos.
- **edition_codes.py:** códigos de edição/revisão.
- **make_job.py:** cria estrutura de trabalho.
- **output_naming.py:** padroniza nomes de saída.
- **project_layout.py:** estrutura de pastas por projeto/cliente.
- **workspace_files.py:** resolução segura de arquivos dentro do workspace.
- **workspace_navigation.py:** navegação no workspace.
- **organize_workspace.py:** organização do workspace.
- **reorganize_project.py:** reorganização do projeto.
- **memory_hook.py:** captura/consulta de memória por hook.
- **install_memory_hooks.py:** instalação dos hooks de memória.

**Fábrica, estado, instalação, segurança e manutenção**

- **factory_cli.py:** interface geral da fábrica.
- **factory_common.py:** utilitários comuns, caminhos, identificadores, locks e recibos.
- **factory_doctor.py:** diagnóstico de capacidade e estado de instalação.
- **factory_runner.py:** executor local controlado para hosts Claude Code/Codex; não é integração com agentes.chat.
- **factory_setup.py:** prepara a integração local suportada com Claude Code/Codex.
- **factory_state.py:** estado SQLite, etapas, reservas e registros locais.
- **factory_cleanup.py:** limpeza restrita de partes/arquivos de render específicos.
- **service_keys.py:** procura chaves em arquivo privado local, .env, ambiente e configuração antiga.
- **doctor.py:** diagnóstico geral.
- **doctor_motion.py:** diagnóstico de motion.
- **install_environment.py:** instalação do ambiente.
- **recover_installation.py:** recuperação de instalação.
- **bootstrap_update.py:** preparação de atualização.
- **update_local.py:** atualização local.
- **verify_package.py:** validação do pacote.
- **build_release.py:** montagem de release.
- **check_release.py:** checagem de release.
- **build_install_guide.py:** geração do guia de instalação.
- **build_format_examples.py:** geração de exemplos de formato.
- **post_update.py:** tarefas posteriores à atualização.
- **global_skill.py:** instala a skill de entrada Cortez para Claude e registra a pasta de trabalho; não integra agentes.chat.
- **github_access.py:** checagem de acesso ao GitHub.
- **vimeo_publish.py:** publicação retomável de referências públicas da galeria no Vimeo; não é entrega privada de vídeo ao cliente.

### 1.6 Fluxos de trabalho

Foram encontrados 34 workflows:

ANALYZE_REFERENCE, ASSISTED_START, BATCH_FACTORY, CACHE_FORMAT_REFERENCES, CLEANUP_STORAGE, CLEAN_SPEECH, CLIENT_MEMORY, CONTRIBUTE_PULL_REQUEST, CREATE_JS_ANIMATIONS, DEFINE_PATTERN, DIRECT_VISUALS, EDIT_PARTIAL, EDIT_VIDEO, EFFECT_CATALOG, FORMAT_MEMORY, GENERATE_STYLE_OPTIONS, INGEST, INSTALL_WITH_CLAUDE, LEARN_FROM_RESULT, MATCH_REFERENCE_SCRIPT, MOTION_STUDIO, PERSONALIZATION_QA, PRODUCT_MOTION, PUBLISH_FORMAT_GALLERY, QA, REEL_VARIATIONS, REMOVE_SILENCE, RESUME_JOB, REVIEW, SETUP_LOCAL, SPLIT_MULTI_VIDEO, SWAP_OUTFIT_SCENERY, UPDATE_FACTORY e USE_INSERTION_ASSETS.

Os workflows definem procedimentos e regras. Eles não substituem os conectores de Drive, agentes.chat, monitoramento e entrega que não existem no repositório.

---

## 2. O que precisa para cada capacidade funcionar na VPS

### 2.1 Programas e componentes locais

| Capacidade | Programa/conta necessária | Já existe | Falta | Prova pequena |
|---|---|---|---|---|
| Inspeção de vídeo | FFmpeg e FFprobe | Scripts probe_media e doctor | Instalar/validar versões na StayCloud | Inspecionar MP4 de 30 s e conferir metadados com FFprobe independente |
| Transcrição | Python 3.11+, faster-whisper, modelo baixado | transcribe.py; padrão medium em CPU | Baixar/cachear modelo, medir tempo, limitar threads | Transcrever 30 s em português e comparar palavra por palavra com transcrição humana |
| Cortes e montagem | FFmpeg, EDL validada | render_edl.py | Timeout, limite de threads, memória, render por segmentos e retomada | Vídeo de 30 s com 5 cortes, áudio sincronizado e nenhum OOM |
| Silêncio e retakes | FFmpeg, transcrição e áudio analisável | detect_silence, find_hidden_retakes, plan_silence_cuts | Provar a cadeia em fala real; revisar cap de silêncio por formato | Clipe de 30 s com pausa, falso começo e palavra curta conhecidos |
| Legendas | Transcrição com timestamps, retiming e renderer do formato | retime_transcript, caption_cards e receitas | Provar legenda no vídeo final, fonte, safe area e sincronismo | 15 s com fala rápida e duas linhas de legenda, revisão em celular |
| B-roll | ScrapeCreators; Apify só como fallback | broll_research e clientes API | Chaves isoladas, limite de crédito e direitos de uso | Uma pesquisa, um detalhe e um clipe autorizado; registrar URL, origem, hash e crédito |
| Áudio local | FFmpeg; runtime de denoise compatível com Linux | audio_local e fallback FFmpeg | DeepFilterNet Linux ainda não aprovado | Áudio de 30 s com ruído conhecido; comparar original e tratado em escuta |
| Isolamento ElevenLabs | Conta/API key ElevenLabs | el_isolate_voice e audio_remote | Chave segura, orçamento, aceite de chamada paga | Isolar 10–30 s, ouvir antes/depois e registrar custo |
| TTS/narração | ElevenLabs ou runtime local Cortez Voz | narrate e el_tts | Voice ID autorizado; Cortez Voz Linux não homologado | Gerar 10 s de texto conhecido e ouvir pronúncia, ritmo e artefatos |
| Música | Biblioteca local licenciada ou ElevenLabs Music | music_library, mix_voice_music e el_music | Trilha licenciada cadastrada ou autorização para geração paga | Mix de 15 s, conferir ducking, pico, licença e volume da fala |
| Motion simples | Node, Playwright, Chromium, Pillow e FFmpeg | render_motion e composite_motion | Dependências fixadas e render em blocos | Um overlay de 8 s em 720p, um worker, depois 1080p |
| Studio/Canvas | Playwright, Chromium, HTML/Canvas e assets locais | studio_render e studio_review | Render segmentado e medição de memória | Uma cena de 8 s, render repetível e hashes iguais |
| HyperFrames/3D | Node compatível, npm/npx, HyperFrames fixado e Chromium | 29 templates | Reduzir workers; instalar e medir na VPS | Um template de 8 s em 720p com um worker; não iniciar vídeo de 2 min antes |
| Capa | OPENROUTER_API_KEY e modelo de imagem disponível | gen_thumbnails | Chave protegida, limite de custo e referência aprovada | Uma capa 16:9; confirmar arquivo e recibo de custo |
| Edição generativa de vídeo | OPENROUTER_API_KEY, modelo de vídeo compatível e link HTTPS público | gen_video_edit | Consentimento para enviar trecho a terceiro e orçamento | Um trecho não sensível de 5 s; conferir pessoa, cenário, áudio e custo |
| Memória por cliente | SQLite e diretórios isolados | client_memory e format_memory | Serviço central, controle de acesso e retenção | Criar duas memórias de clientes diferentes e provar que uma não lê a outra |
| Múltiplos vídeos | Fila e diretórios de jobs | split_media e BATCH_FACTORY | Concorrência e isolamento comprovados | Dois filhos de um vídeo, sem colisão de arquivos |
| QA técnico | FFmpeg/FFprobe e qa_media | Testes de mídia, folhas de contato e recibos | Regras ligadas ao produto e revisão integral | Um arquivo bom passa; um arquivo com falha conhecida reprova |
| Limpeza | Sistema de arquivos e política de retenção | factory_cleanup limitado | Limpeza de proxies, stems, frames e temporários | Dry-run, depois job de teste; fonte e final permanecem |
| Drive | OAuth Google Drive ou rclone com conta autorizada | Nada no repositório | Adaptador de download retomável | Baixar arquivo de teste, conferir tamanho e SHA-256 |
| Entrega | Domínio, TLS, serviço HTTPS e links assinados | Nada no repositório | Endpoint de download com Range e expiração | Baixar arquivo grande, interromper e retomar sem corromper |
| Monitoramento | systemd, cgroups v2, logs e alertas | Não existe supervisor completo | Heartbeat, métricas, watchdog e avisos | Simular render travado e processo encerrado; alerta chega ao gestor |
| Integração agentes.chat | Mecanismo de chamada da plataforma a confirmar | Nenhum adaptador no repositório | Bridge HTTP ou interface equivalente aprovada | Criar job de teste, receber status e baixar resultado sem shell/SSH do agente |

### 2.2 Dependências locais para instalar e fixar

Na VPS Linux, verificar e registrar versões antes de instalar:

- Python 3.11 ou superior.
- FFmpeg e FFprobe.
- Node.js e npm/npx para os templates HyperFrames.
- Playwright e Chromium para renderização visual.
- Pillow e dependências Python dos scripts.
- faster-whisper e pesos do modelo escolhido.
- Bibliotecas de áudio efetivamente usadas no caminho selecionado.
- HyperFrames na versão fixada pela receita, não em versão flutuante.
- systemd e cgroups v2 para limitar e medir processos.
- rclone para entrada do Drive, caso seja a solução aprovada.
- Caddy ou Nginx para HTTPS e entrega de arquivo, com domínio e TLS.

O arquivo de dependências opcionais não significa que tudo deva ser instalado no mesmo ambiente. Instalar somente o que o formato escolhido exige e fixar versões.

### 2.3 Estado de testes: o que a prova atual significa

O relatório detalhado v1.7 registra 331 testes Python e 42 JavaScript; o Studio tem 38/38 testes sintéticos e a memória tem 34/34 testes sintéticos. Esses resultados provam partes do código e contratos locais, não uma edição real de 2 minutos na StayCloud.

O factory_doctor registra capacidades sem teste ponta a ponta. O teste de integração do Studio usa mídia sintética. Não encontrei prova de execução completa na VPS, de entrega ao Drive, de link privado de download, de monitoramento de OOM ou de aceitação do dono do vídeo.

A prova exigida a partir daqui é por capacidade e por formato: entrada real pequena, resultado reproduzível, teste positivo, teste negativo, memória e tempo medidos, arquivo aberto e assistido.

---

## 3. ScrapeCreators e ElevenLabs

### 3.1 ScrapeCreators

**Onde entra:** pesquisa de cenas de apoio/B-roll. O código usa pesquisa de palavras-chave no TikTok e YouTube e consulta detalhes dos vídeos. O resultado ajuda Direção a encontrar candidatos; não escolhe sozinho o que entra na edição.

**Ferramentas do repositório:**

- broll_research.py: pesquisa e organiza candidatos.
- scrapecreators.py: cliente da API.
- apify_youtube.py: fallback de download do YouTube quando ScrapeCreators não devolve arquivo.
- service_keys.py: leitura da chave.

**Chave:** SCRAPECREATORS_API_KEY.

O arquivo .env.example documenta a chave. O service_keys.py também procura a chave em CHAVES DAS INTEGRAÇÕES.txt, arquivos .env e configuração antiga. Esse mecanismo local não é seguro se os agentes tiverem acesso de leitura ao workspace.

**Preço e estimativa:**

- A página oficial informa 100 créditos gratuitos, pacote de US$ 47 por 25.000 créditos e US$ 497 por 500.000 créditos; os créditos comprados não expiram.
- Os endpoints de busca e detalhe usados pelo código custam normalmente 1 crédito por chamada.
- Para uma pesquisa curta de B-roll, estimar 5–10 chamadas: duas buscas e três a oito consultas de detalhes. A US$ 47/25.000, isso dá aproximadamente US$ 0,0094–0,0188 por vídeo.
- É uma estimativa de uso, não uma cobrança garantida: repetir consultas, endpoints com custo diferente, download específico e fallback Apify alteram o total.
- O provedor informa que não há limite geral de taxa por conta e recomenda ficar abaixo de 500 chamadas simultâneas. Para a VPS, usar somente uma chamada de cada vez.

**Limite recomendado para o Cortez:** chave separada, com limite de 100 créditos para o piloto; máximo inicial de 8 créditos por vídeo; duas buscas e no máximo seis consultas de detalhe; sem repetição automática. Se não encontrar cena adequada, informar o gestor e pedir decisão, em vez de consumir créditos em loop. A API permite limite de crédito por chave.

**Direitos de uso:** encontrar um vídeo público não dá licença para reutilizá-lo. ScrapeCreators é pesquisa/coleta, não autorização de direitos. Só inserir material fornecido pelo cliente, licenciado ou explicitamente autorizado. Guardar origem, URL, autor, autorização/licença, hash e trecho utilizado. Sem isso, o material não entra na edição.

**Apify:** fallback separado, com APIFY_API_TOKEN e cobrança variável por execução. O código registra usageTotalUsd e permite retomar por run_id. Não usar automaticamente no piloto; habilitar apenas depois de Bruno autorizar o gasto e o gestor confirmar que ScrapeCreators não trouxe arquivo.

**Teste pequeno:**

1. Configurar chave exclusiva para Cortez com teto de 100 créditos.
2. Fazer uma busca de uma palavra-chave e uma consulta de detalhe.
3. Conferir o número de créditos consumidos no painel.
4. Não baixar nem inserir o vídeo sem autorização de uso.
5. Guardar resposta, URL, custo/credit count e hash no job.
6. Testar erro de chave inválida e saldo insuficiente sem travar a fila.

### 3.2 ElevenLabs

**Onde entra no fluxo:**

- Isolamento da voz original: limpar ruído, reverberação e interferência antes de avaliar pausas e retakes.
- TTS/narração: gerar uma fala a partir de texto, quando o formato realmente exige narração.
- Música: gerar trilha quando não houver faixa local licenciada e Bruno autorizar a despesa.
- Voz clonada: somente quando a pessoa dona da voz tiver autorizado e a modalidade da ElevenLabs permitir.

**Ferramentas do repositório:**

- audio_remote.py: cliente remoto e lista de vozes.
- el_isolate_voice.py: isolamento de voz.
- el_music.py: música gerada.
- el_tts.py: adaptador de TTS.
- narrate.py: geração de narração com voice_id existente.
- service_keys.py: leitura da chave.

**Chave:** ELEVENLABS_API_KEY.

O código atual não cria nem verifica clones. O TTS recebe um voice_id existente. A lista de vozes pode ser consultada, mas a criação de clone não está implementada no fluxo do repositório.

**Preço oficial de API e exemplo de vídeo de 2 minutos:**

| Uso | Preço publicado | Estimativa para o exemplo |
|---|---:|---:|
| TTS v4 | US$ 0,08 por 1.000 caracteres | 1.500 caracteres ≈ US$ 0,12 |
| TTS Flash/Turbo | US$ 0,04 por 1.000 caracteres | 1.500 caracteres ≈ US$ 0,06 |
| Voice Isolator | US$ 0,12 por minuto | 2 min ≈ US$ 0,24 |
| Music Generation | US$ 0,15 por minuto | 2 min ≈ US$ 0,30 |

Se o vídeo usar os três serviços, a estimativa é US$ 0,60–0,66 por vídeo de 2 minutos. Somando 5–10 créditos ScrapeCreators, a estimativa combinada fica perto de US$ 0,61–0,68, sem impostos, câmbio, assinatura e fallback Apify.

Se o vídeo preservar a voz original, usar uma trilha já licenciada e não exigir isolamento pago, o custo de ElevenLabs pode ser zero. Não chamar TTS, música ou isolamento só porque a API existe.

**Licença comercial e vozes da biblioteca:** a página oficial informa que a licença comercial de música gerada está disponível nos planos Starter ou superiores; o plano gratuito não acessa vozes da Voice Library pela API. O Starter aparece a US$ 6/mês na tabela consultada. Confirmar o plano efetivo da conta antes de gerar música para publicação comercial ou usar vozes da biblioteca.

**Limites e proteções:**

- A página de preços informa Music com limite de duração de 5 minutos. O el_music.py aceita até 600 segundos; corrigir o limite do código para não pedir 10 minutos ao provedor.
- Voice Isolator aceita arquivos de até 500 MB/1 hora, segundo a página oficial.
- TTS v4 informa limite de 10.000 caracteres; o código deve continuar segmentando e validando a entrada.
- O código atual exige confirmação explícita de uso pago em alguns comandos, mas não possui teto financeiro geral por job nem ledger unificado de custos externos.
- Criar ledger externo: provedor, endpoint, job_id, modelo, duração/caracteres, custo estimado, custo informado pelo provedor, resposta e idempotency key. Nunca repetir chamada paga sem verificar se a primeira foi concluída.
- Orçamento inicial proposto: até US$ 0,70 por vídeo de 2 minutos quando os três recursos ElevenLabs e B-roll forem autorizados. Qualquer uso de geração de vídeo/imagem fica fora desse teto e exige estimativa própria.

**Voz clonada da pessoa:**

- **IVC (Instant Voice Cloning):** a tela da ElevenLabs exige confirmar que se tem o direito e o consentimento para clonar. A recomendação oficial é aproximadamente 1–2 minutos de áudio limpo e consistente.
- **PVC (Professional Voice Cloning):** disponível no plano Creator ou superior. A documentação diz que só se pode criar PVC da própria voz, mesmo com consentimento de outra pessoa. Se outra pessoa quiser compartilhar a voz, ela própria deve criar e verificar o PVC na conta dela e compartilhá-lo privadamente. O treinamento costuma levar 3–6 horas e pode demorar mais.
- O preço publicado do Creator é US$ 22/mês na tabela consultada; PVC não é custo por vídeo, é capacidade do plano/conta.
- A elegibilidade exata do IVC deve ser confirmada na conta antes de contratar.
- Guardar autorização escrita com pessoa, finalidade, canais, prazo, escopo, data e forma de revogação. Sem autorização atual, não clonar nem sintetizar a voz daquela pessoa.
- Se a pessoa retirar autorização, bloquear novos trabalhos com aquela voz, remover o voice_id da memória do cliente e seguir o processo de exclusão/retirada da plataforma.

**Teste pequeno:**

1. Usar áudio próprio ou de pessoa que autorizou formalmente.
2. Isolar 10–30 segundos e ouvir antes/depois.
3. Gerar TTS de 300–500 caracteres com voice_id autorizado.
4. Gerar música de 10–15 segundos, se o plano/licença comercial estiver autorizado.
5. Conferir pronúncia, timbre, ruído, clipping, sincronismo e custo.
6. Testar chave inválida e saldo/limite insuficiente.
7. Não usar voz clonada em um vídeo de cliente antes de a autorização e o voice_id estarem registrados.

### 3.3 Outros serviços externos encontrados

| Serviço | Ferramenta | Chave/conta | Custo e limite | Uso no Cortez |
|---|---|---|---|---|
| OpenRouter | gen_thumbnails.py | OPENROUTER_API_KEY | Variável por modelo e opção; o recibo registra custo informado | Capas 16:9; uma chamada paga por opção |
| OpenRouter vídeo | gen_video_edit.py | OPENROUTER_API_KEY | Preço por segundo/modelo; ferramenta limita trecho a 10 s | Troca de roupa/cenário em trecho curto; não edita vídeo inteiro |
| Apify | apify_youtube.py | APIFY_API_TOKEN | Variável por execução; retorno inclui usageTotalUsd | Fallback de download do YouTube, não caminho padrão |
| Vimeo | vimeo_publish.py | VIMEO_ACCESS_TOKEN | Depende de quota da conta | Galeria pública de referências; não entrega privada ao estrategista |
| Google Drive | Não existe ferramenta no repositório | OAuth da conta autorizada | Quota/armazenamento da conta; confirmar projeto e acesso | Adaptador novo de entrada; saída não deve depender dele |

O gen_video_edit.py exige URL HTTPS pública ou link temporário Litterbox, removido após uma hora, com consentimento explícito para aquele clipe. Não enviar vídeo privado a esse serviço sem decisão específica de Bruno.

---

## 4. Fluxo completo do pedido à entrega

### 4.1 Arquitetura

**Uma única interface para o estrategista:** Cortez, o gestor. Os especialistas ficam internos e fixos. O estrategista não escolhe especialista nem modelo.

**Especialistas fixos:**

- **Direção:** entende o pedido, examina transcrição/quadros, define gancho, narrativa, formato, ID, ritmo, B-roll e plano de edição.
- **Montagem:** transforma o plano em EDL, executa cortes, áudio, legendas, motion e exportação.
- **Revisão:** faz revisão independente, assiste ao arquivo inteiro e verifica os critérios técnicos, editoriais e de preferência.
- **Monitor:** acompanha fila, heartbeat, memória, CPU, disco, tempo, erros e serviços. Não faz edição nem escolhe modelo.
- **Gestor Cortez:** recebe o pedido, valida Drive, cria job, escolhe o especialista fixo pela etapa/capacidade, cobra andamento, faz QA final ou solicita revisão independente, entrega link e fecha o job.

Cada especialista mantém seu modelo fixo. A capacidade pode mudar a fila, a prioridade e o momento da execução; não muda o modelo. Se um modelo/conta ficar indisponível, o gestor avisa e aguarda ou pede decisão. Não troca modelo silenciosamente.

### 4.2 Bridge da VPS

O repositório não tem integração agentes.chat. Criar um serviço pequeno, chamado aqui de Cortez Bridge, na VPS. A forma de o agentes.chat chamar esse serviço precisa ser confirmada na tela/documentação da plataforma antes da implementação.

Contrato mínimo proposto:

- Criar job com link Drive, client_id, F, ID, briefing e direitos dos materiais.
- Consultar estado e previsão do job.
- Receber artefatos estruturados de Direção e Montagem: brief, EDL, seleção de cenas, legendas e decisões.
- Registrar revisão, correção e aprovação.
- Devolver link assinado do arquivo final.

A bridge é a única dona do banco de estado e dos diretórios. Os agentes não recebem shell, SSH, acesso ao banco, chaves ou permissão para ler jobs de outros clientes. Se agentes.chat não oferecer chamada HTTP, usar uma interface web simples acessada pelo computador do gestor, se isso for permitido pela plataforma. Não assumir essa capacidade sem conferir.

### 4.3 Etapas do job

O grafo existente em factory_state já tem etapas úteis: probe, transcript, scope, script, assembly, silence, visual, captions, preview, approval, final, qa e delivery. Reaproveitar esse estado, acrescentando fila, lease, heartbeat, eventos e métricas.

1. **Entrada:** gestor recebe link e pedido; valida acesso, cliente, arquivo, tamanho, duração e tipo.
2. **Cópia local:** Drive adapter baixa para o job; calcula SHA-256; confirma tamanho e integridade. O original fica intacto.
3. **Inspeção:** FFprobe mede vídeo/áudio; transcrição e extração de quadros começam.
4. **Direção:** recebe briefing, transcrição e quadros; decide cortes, sequência, F, ID, cenas e necessidades. Se faltar F ou ID, pergunta ao estrategista.
5. **Pesquisa de apoio:** em paralelo com Direção, pesquisar candidatos de B-roll e trilha. Só usar material com direito confirmado.
6. **Plano:** Direção entrega EDL, mapa de cenas, legenda, trilha e materiais. O gestor valida campos e referências.
7. **Montagem:** script fixo valida EDL, executa cortes, silêncio, áudio, legenda e motion. Agente não executa comandos livres no servidor.
8. **Prévia:** gerar amostra representativa de 15–20 segundos em resolução reduzida. Em formato/ID novo, aguardar aprovação do dono antes do render completo.
9. **Render final:** uma única execução por vez, em segmentos recuperáveis.
10. **Revisão:** Revisão assiste ao vídeo inteiro; QA técnico e editorial. Falha crítica volta à Montagem.
11. **Entrega:** criar link HTTPS assinado, testar download e enviar ao estrategista. O link é a entrega principal; espelho no Drive é opcional e posterior.
12. **Limpeza:** após confirmação de download ou prazo de retenção aprovado, apagar temporários e manter recibos/manifestos necessários.

### 4.4 O que roda em paralelo

Pode rodar em paralelo:

- Download do material e preparação do diretório, desde que o arquivo não seja aberto para edição antes de verificar hash.
- Probe, extração de quadros e transcrição depois de a cópia local estar íntegra.
- Direção analisando roteiro/transcrição enquanto o Monitor acompanha a máquina.
- Pesquisa de B-roll enquanto a Direção estrutura o corte, se a pesquisa estiver autorizada.
- Preparação de legendas e mapa visual depois de a EDL estar definida.

Não rodar em paralelo:

- Dois renders pesados.
- HyperFrames e FFmpeg final ao mesmo tempo.
- Duas tarefas de limpeza de áudio de alto consumo na mesma máquina.
- Duas chamadas pagas iguais sem idempotência e reconciliação.
- Revisão final antes de o arquivo completo estar fechado e reproduzível.

### 4.5 Script fixo versus decisão do agente

**Script fixo:** valida link, baixa, calcula hash, inspeciona mídia, transcreve, detecta silêncio, valida EDL, renderiza, aplica filtros, mistura áudio, retima legenda, verifica arquivo, registra métricas, gera link, testa download e limpa temporários.

**Decisão dos agentes:** gancho, narrativa, escolha de takes, ritmo, pausa que deve permanecer, cena de apoio, agrupamento de legendas, ênfase, estilo, trilha, enquadramento e avaliação editorial.

Cada decisão do agente precisa ficar em artefato estruturado no job. Não depender de texto perdido na conversa.

### 4.6 Avisos e cobrança de andamento

O Monitor registra heartbeat a cada 30 segundos e evento sempre que uma etapa muda. O gestor envia atualização ao estrategista em cada etapa relevante.

- 2 minutos sem heartbeat: avisar gestor e marcar como possível travamento.
- 5 minutos sem heartbeat: gestor cobra o especialista, verifica processo e decide retomada.
- Timeout da etapa: encerrar processo controladamente, preservar logs e estado, registrar motivo e tentar retomada apenas quando idempotente.
- Nunca repetir chamada paga sem conferir se a primeira terminou.
- Toda mensagem de status deve dizer: job, etapa, tempo decorrido, último progresso e próxima ação.

O agente não pode ficar parado esperando sem avisar.

---

## 5. Drive, entrega e limpeza

### 5.1 Entrada do Google Drive

O repositório atual aceita arquivos locais dentro do workspace e rejeita referências externas fora da pasta do job. Criar um adaptador de entrada.

Caminho recomendado:

1. Criar/usar uma conta Google autorizada para o Cortez.
2. Configurar OAuth no rclone ou Drive API; a pasta do material é compartilhada com essa conta.
3. O gestor recebe o link, extrai o ID do arquivo e confirma permissão.
4. Baixa com retomada, tamanho esperado e hash.
5. Copia para jobs/<job_id>/source e valida FFprobe.
6. Só então libera Direção e Montagem.

O token OAuth fica no cofre do serviço, nunca no agente. Não depender de link público anônimo para material privado.

### 5.2 Entrega principal: link direto

A entrega não deve depender do upload de um vídeo grande ao Drive ou de um limite de anexo do agentes.chat.

Criar endpoint HTTPS de download na VPS:

- TLS válido e domínio apontado para a VPS.
- URL assinada, difícil de adivinhar, com expiração de 72 horas como padrão inicial.
- Suporte a Range/retomada, Content-Length, Content-Disposition e ETag.
- Download sem login adicional para quem recebeu o link, mas sem listagem pública de arquivos.
- O link deve continuar válido após uma interrupção de download.
- O gestor testa HEAD e uma faixa de bytes antes de enviar.
- A mensagem final inclui nome, tamanho, duração e SHA-256.

Se o agentes.chat bloquear links externos, confirmar o limite de anexos da plataforma e testar uma alternativa. Não criar dependência de upload ao Drive para liberar o trabalho.

### 5.3 Cópia opcional no Drive

Depois que o link direto foi entregue, pode iniciar cópia retomável ao Drive. Se falhar, informar como cópia pendente; não segurar o vídeo pronto.

### 5.4 Limpeza

O cleanup atual é restrito: remove partes de render específicas depois de final/QA/delivery. Não limpa todo o conjunto de proxies, stems, frames, prévias e temporários.

Criar limpeza por allowlist, nunca apagar diretórios por nome genérico ou extensão:

- Apagar após entrega: frames temporários, partes de render, proxies, stems de áudio, arquivos intermediários e cópias de B-roll que não precisem ser retidas.
- Manter: fonte original, final, EDL, manifesto, relatório QA, hashes, recibos de custo e logs sem segredos.
- Política inicial proposta: temporários até 24 horas após entrega; fonte e final por 7 dias; registros técnicos sem mídia por 30 dias. Bruno aprova ou altera a retenção.
- Não apagar fonte ou final antes de confirmar entrega/download ou de vencer a retenção aprovada.
- Toda limpeza tem dry-run, lista de arquivos, tamanho liberado e recibo.

---

## 6. Qualidade: medir o que o dono do vídeo mede

### 6.1 Por que a nota 9,0 falhou

A revisão interna aprovou com 9,0 e o dono odiou o vídeo. Logo, a nota interna não representa a preferência de quem pediu. O sistema precisa registrar o que o dono quer ver, não só se o arquivo abre e se o revisor gostou.

O QA técnico é necessário, mas não é aprovação artística.

### 6.2 Critérios de reprovação antes da entrega

**Reprovação imediata, sem média:**

- Palavra, frase, informação ou intenção removida ou alterada.
- Corte que come sílaba, consoante, respiração necessária ou final de palavra.
- Retake/falso começo que deveria ter sido removido.
- Cena de apoio sem relação com o que está sendo dito.
- B-roll sem direito/licença/autorização registrados.
- Legenda errada, fora de sincronia, cortada, ilegível ou fora da área segura.
- Rosto, mão, objeto ou movimento deformado por geração/composição.
- Áudio estourado, voz abafada, música cobrindo fala, ruído novo ou dessincronismo.
- Tela, print, dado ou interface inventados.
- Quadro preto, congelamento, glitch, falha de decodificação ou arquivo incompleto.
- Formato ou ID diferente do aprovado.
- Fonte, logo, cor ou estilo fora do preset.
- Entrega sem download verificável.

### 6.3 Rubrica do dono

Para cada edição, o dono deve poder marcar:

- **Aprovado:** pode ser publicado/usado.
- **Ajustar:** indicar trecho e correção.
- **Refazer:** a direção geral não corresponde ao pedido.

A avaliação deve registrar motivo e timecode. Exemplo: “corte rápido demais em 00:34”, “legenda grande”, “B-roll genérico”, “música alta”, “faltou pausa natural”, “o gancho ficou fraco”.

A memória do cliente guarda essas correções como dados estruturados, vinculados a F, ID e job. Não guardar segredo ou transcrição inteira como preferência. Não compartilhar memória entre clientes.

Para um formato/ID novo, gerar prévia representativa de 15–20 segundos e pedir aprovação do dono. Depois de um preset aprovado, o gestor pode usá-lo sem perguntar novamente, mas qualquer mudança importante de estilo volta à aprovação.

### 6.4 Comparativo obrigatório com Claude Code local

O comparativo deve ser feito com o mesmo:

- Vídeo bruto.
- Briefing.
- Formato F e ID.
- Materiais autorizados.
- Instruções e critérios.
- Resolução, proporção e áudio de saída.

Produzir duas versões: Claude Code local do Bruno e Cortez na VPS. Identificar como A/B sem dizer qual é qual ao avaliador.

Comparar pelo menos cinco vídeos representativos, não cinco renders do mesmo trecho. Avaliar em escala de 1 a 5:

1. Fidelidade ao conteúdo e às palavras.
2. Ritmo, cortes e naturalidade.
3. Legendas e sincronismo.
4. Clareza de áudio.
5. Relevância das cenas e qualidade visual.
6. Fidelidade ao formato e ID.
7. Preferência geral do dono.

**Critério de paridade proposto:** o dono considera Cortez igual ou melhor em pelo menos 4 dos 5 comparativos e não existe falha crítica. A diferença média por dimensão não pode ultrapassar 0,3 ponto em 5. Bruno pode ajustar o critério antes do teste.

Até passar, a comunicação correta é “piloto em validação”, nunca “qualidade igual ao Claude Code local”.

---

## 7. Velocidade e memória na VPS

### 7.1 Ponto de partida

Máquina informada: 3 CPUs e 6 GB de RAM. Upgrade para 10 GB pendente de pagamento. Não há acesso nesta tarefa para medir a máquina real, portanto os limites abaixo são ponto inicial a validar, não medições existentes.

**Com 6 GB:**

- Um único render pesado por vez.
- Reservar aproximadamente 1,5 GB para sistema, agentes e serviços leves.
- Começar com limite de 3,5 GB para o worker de render.
- Manter aproximadamente 1 GB de margem para picos e serviços.
- Limitar FFmpeg a 2 threads e filtros a 1 thread.
- Não rodar transcrição pesada junto com render final.

**Com 10 GB, se Bruno aprovar o upgrade depois da medição:**

- Continuar com um único render até provar que a fila e a memória estão estáveis.
- Reservar aproximadamente 2 GB para sistema e serviços.
- Começar com limite de 6–6,5 GB para o worker.
- Manter margem de segurança.
- Não aumentar concorrência só porque há mais RAM: a máquina continua com 3 CPUs.

Os limites são iniciais. O Monitor deve medir o pico real e ajustá-los.

### 7.2 Correções necessárias no código

1. **render_edl.py:** hoje não apresenta timeout geral nem limites explícitos de threads/memória. Adicionar execução em process group, timeout, cancelamento limpo, progresso FFmpeg, threads limitadas e logs por job.
2. **composite_motion.py e render_motion.py:** adicionar render por blocos e reinício do navegador entre blocos; não acumular todos os quadros em memória.
3. **HyperFrames:** há template com quatro workers. Na VPS de três CPUs, começar com um worker. Dois somente depois de medição; nunca quatro no piloto.
4. **studio_render.py:** o orçamento padrão de 1.800 quadros não cobre 2 minutos a 30 FPS, que exigem 3.600 quadros. Não aumentar o limite sem chunking e medição.
5. **studio_rerender_tail.py:** já existe retomada em blocos de 240 quadros. Generalizar o padrão para outros renderizadores.
6. **EDL:** dividir em segmentos de 10–30 segundos, renderizar um por vez e concatenar. Reutilizar segmentos cujo hash de entrada/EDL/config não mudou.
7. **Transcrição:** o padrão é medium em CPU. Comparar small e medium em português, cachear o modelo escolhido, usar int8 quando compatível e limitar threads. Não trocar modelo sem prova de que a transcrição continua correta.
8. **TMPDIR:** usar diretório temporário dentro do job, não o /tmp geral. Conferir espaço livre antes de render.
9. **systemd/cgroups:** definir MemoryHigh, MemoryMax, CPUQuota e limites de processos. Registrar memory.current, memory.peak, memory.events e OOM.
10. **Falha:** se o worker morrer, preservar o job, reiniciar o serviço e retomar do último checkpoint válido. Não repetir automaticamente serviço pago.

### 7.3 Métricas por edição

Registrar a cada segundo e resumir por etapa:

- RAM atual e pico do cgroup.
- RSS do FFmpeg, Chromium/Playwright e transcrição.
- CPU por processo e CPU total.
- Disco livre e pico de temporários.
- Tempo de download e upload.
- Tempo de probe, transcrição, Direção, montagem, áudio, legenda, motion, render, QA e entrega.
- Frames renderizados/total, velocidade e ETA.
- Código de saída, timeout, OOM e número de tentativas.
- Créditos ScrapeCreators e custo real/estimado de APIs.
- Tamanho e hash de entrada e saída.

### 7.4 Meta de 45 minutos

Orçamento inicial para vídeo bruto de até 2 minutos, em formato já aprovado, com modelos cacheados e sem geração pesada:

| Etapa | Meta |
|---|---:|
| Validar pedido e baixar Drive | 3 min |
| Probe, quadros e transcrição | 5 min |
| Direção e EDL | 5 min |
| Silêncio, áudio e legendas | 7 min |
| Prévia e aprovação, quando necessária | 4 min |
| Render final | 10 min |
| QA e correção pequena | 6 min |
| Link e entrega | 3 min |
| Margem | 2 min |
| **Total** | **45 min** |

São metas de planejamento, não tempos medidos. Se a edição exigir 3D, geração de vídeo, clonagem, pesquisa extensa ou material sem autorização, o gestor informa uma previsão diferente antes de consumir recursos.

**Prova para transformar em SLA:** cinco edições reais de até 2 minutos, sem OOM, sem silêncio de status, sem entrega quebrada e com tempo p95 de até 45 minutos. Se não passar, manter como meta, não promessa.

---

## 8. Plano de execução em etapas pequenas

A ordem abaixo prioriza a próxima edição boa e rápida; depois amplia o restante do repositório.

| Etapa | Dono | Trabalho | Prova de conclusão | O que destrava |
|---|---|---|---|---|
| 0. Levantar a VPS | Monitor | Medir SO, CPU, RAM, disco, cgroups, FFmpeg, Node, Python, OOM e processos | Relatório com versões, memória disponível e causas/logs do último OOM, se ainda existirem | Limites reais de execução |
| 1. Proteger render | Montagem + Monitor | Um render, timeout, threads, cgroup, TMPDIR por job, segmentos e retomada | Teste positivo/negativo de 30 s e 2 min; memória máxima registrada; nenhum OOM | Primeira edição controlada |
| 2. Bridge e fila | Gestor | API de jobs, fila, leases, eventos, heartbeat, idempotência e integração com factory_state | Job criado, consultado, retomado e encerrado por API; dois pedidos simultâneos entram em fila | Gestor único funcional |
| 3. Avisos automáticos | Monitor | Heartbeat de 30 s, alerta de 2 min, escalonamento de 5 min | Simular processo travado e morto; gestor recebe aviso e toma ação | Fim do silêncio dos agentes |
| 4. Entrega direta | Gestor + Montagem | Endpoint HTTPS com link assinado, Range, retomada e checksum | Download interrompido e retomado; hash final confere | Entrega sem bloqueio do Drive |
| 5. Entrada Drive | Gestor | OAuth/rclone, compartilhamento, download retomável e hash | Baixar arquivo real de teste e confirmar tamanho/hash | Estrategista envia link do Drive |
| 6. Segredos isolados | Gestor/infra | Separar usuário de agente, broker de APIs e credenciais do serviço | Agente não consegue ler arquivos/env/credenciais; serviço consegue fazer chamada de teste | Uso seguro de APIs pagas |
| 7. Primeiro preset | Direção | Bruno escolhe F e ID que combinam com o vídeo; registrar preset explícito | F + ID aprovados e cartão visual de 10 s | Repetir estilo sem rediscutir tudo |
| 8. Próxima edição real | Montagem + Direção | Editar vídeo de até 2 min com voz original, materiais autorizados e sem motion pesado | Vídeo completo, QA técnico, revisão integral e link baixável; tempo e memória medidos | Piloto real do Cortez |
| 9. Comparativo | Revisão + Bruno | Cinco comparativos cegos contra Claude Code local | Resultado por dimensão e decisão do dono | Só então declarar paridade, se passar |
| 10. ScrapeCreators | Montagem + Gestor | Chave separada, teto de crédito, pesquisa e recibos | Busca/detalhe, custo registrado e material autorizado | B-roll sob controle |
| 11. ElevenLabs | Montagem + Bruno | TTS, isolamento, música e política de voz | Testes curtos, custo registrado, autorização de voz arquivada | Recursos de voz/áudio |
| 12. Motion | Montagem + Monitor | Instalar Node/Playwright/HyperFrames; limitar worker; generalizar chunks | Amostra de 8 s por template prioritário, memória e tempo registrados | Motion progressivo |
| 13. Restante dos formatos | Direção + Montagem + Revisão | Testar F01–F51, um por vez, com entradas e ID corretos | Cada formato tem amostra, teste positivo/negativo, QA e aprovação do dono | Catálogo homologado |
| 14. Efeitos e variações | Montagem + Revisão | Avaliar 50 efeitos e fluxos de variação | Efeito classificado pronto, revisar ou estudo; teste pequeno por item | Uso controlado do catálogo |
| 15. Limpeza e retenção | Monitor + Gestor | Cleanup por allowlist, TTL e recibo | Dry-run e teste provando que fonte/final ficam e temporários saem | Operação sustentável |
| 16. Escala | Gestor + Monitor | Medir fila de vários estrategistas e decidir se 10 GB é necessário | 20 jobs sequenciais sem OOM, tempos e picos conhecidos; teste de fila | Decisão informada de upgrade |

### Critério de fechamento de etapa

Uma etapa só fecha com:

- Código ou configuração ligada ao fluxo real.
- Teste positivo e negativo.
- Evidência salva no job ou checkpoint.
- Tempo e memória medidos quando envolver execução.
- Estado explícito: pronto, parcial ou bloqueado.
- Sem chamar planejamento/documento de capacidade implementada.

---

## 9. O que só Bruno pode decidir ou fornecer

### 9.1 Decisões e acessos de Bruno

1. **Preset padrão:** escolher o formato F e ID para o primeiro piloto e decidir se autoriza um preset fixo por cliente para que o estrategista envie só o link depois.
2. **Conta Google:** autorizar a conta que terá acesso à pasta do Drive e concluir OAuth.
3. **Domínio:** fornecer/autorizar um domínio ou subdomínio para o link HTTPS de download da VPS.
4. **Chave ScrapeCreators:** criar chave separada para Cortez e definir o limite inicial de créditos.
5. **Chave ElevenLabs:** fornecer chave com permissões necessárias e decidir o orçamento.
6. **OpenRouter:** fornecer chave e orçamento somente se aprovar capa/vídeo generativo.
7. **Apify:** fornecer token e autorizar custo variável se quiser fallback.
8. **Vimeo:** token só se quiser manter publicação de referências públicas; não é necessário para entregar vídeos.
9. **Direitos de material:** autorizar uso de cenas, prints, músicas, logos e materiais de terceiros.
10. **Voz clonada:** autorização da própria pessoa, escopo e prazo; para PVC de outra pessoa, ela deve criar/verificar na própria conta e compartilhar.
11. **Retenção:** aprovar prazos de fonte, final e temporários.
12. **Upgrade:** decidir pagamento de 10 GB apenas depois do relatório de capacidade.

As chaves não devem ser enviadas em conversa com agente, prompt, issue, PR, arquivo de projeto ou log. Devem ser inseridas diretamente no cofre da VPS por Bruno ou por pessoa autorizada.

### 9.2 O que a equipe pode fazer sem Bruno

- Ler e documentar o repositório.
- Criar a Bridge, fila, estado, heartbeat e monitoramento.
- Corrigir limites de FFmpeg, chunking, timeout e retomada.
- Instalar dependências gratuitas e fixar versões, se houver acesso administrativo autorizado à VPS.
- Criar testes sintéticos e testes reais com material já autorizado.
- Implementar download e entrega HTTPS depois que domínio/credenciais forem fornecidos.
- Separar usuários e permissões da VPS.
- Integrar o estado SQLite ao serviço central.
- Implementar limpeza segura e relatórios.
- Testar formatos e efeitos com material de teste permitido.
- Preparar relatórios de custo e desempenho sem fazer compras.
- Manter modelos dos agentes fixos e apenas enfileirar tarefas conforme disponibilidade.

---

## 10. Fontes e arquivos conferidos

### Repositório

- [README.md](https://github.com/Empire-Business/edicao-por-ia/blob/main/README.md)
- [AGENTS.md da fábrica](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/AGENTS.md)
- [CLAUDE.md da fábrica](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/CLAUDE.md)
- [.env.example](https://github.com/Empire-Business/edicao-por-ia/blob/main/.env.example)
- [Contrato de entrada](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/method/INPUT_CONTRACT.md)
- [Serviços externos](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/method/EXTERNAL_SERVICES.md)
- [Barra de qualidade](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/method/QUALITY_BAR.md)
- [Checklist de execução dos formatos](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/method/FORMAT_EXECUTION_CHECKLIST.md)
- [Política de memória por formato](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/method/FORMAT_MEMORY_POLICY.md)
- [Política de assets inseridos](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/method/INSERTION_ASSETS_POLICY.md)
- [Workflow principal de edição](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/workflows/EDIT_VIDEO.md)
- [Retomada de job](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/workflows/RESUME_JOB.md)
- [Limpeza](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/workflows/CLEANUP_STORAGE.md)
- [Estado da fábrica](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tools/factory_state.py)
- [Diagnóstico de capacidades](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tools/factory_doctor.py)
- [Render EDL](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tools/render_edl.py)
- [Render Studio](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tools/studio_render.py)
- [Retomada do render Studio](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tools/studio_rerender_tail.py)
- [Chaves de serviços](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tools/service_keys.py)
- [Runtimes de áudio](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/config/audio-runtimes.json)
- [Cortez Voz](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/config/cortez-voice.json)
- [Catálogo de formatos](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/config/design-defaults.json)
- [Catálogo de efeitos](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/motion/effects/catalog.json)
- [QA visual](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/visual/VISUAL_QA.md)
- [Testes de aceitação](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/tests/ACCEPTANCE.md)
- [Relatório de revisão v1.7](https://github.com/Empire-Business/edicao-por-ia/blob/main/99%20-%20Sistema/REVISAO_V1_7.md)
- [Último commit da main: F51](https://github.com/Empire-Business/edicao-por-ia/commit/3445a94dec58318a442a98b1b8c0a55b793d4991)

### Preços e regras oficiais consultadas em 15/12/2026

- [ScrapeCreators — preços](https://scrapecreators.com/pricing)
- [ScrapeCreators — documentação de API](https://docs.scrapecreators.com/)
- [ScrapeCreators — créditos e limites por chave](https://docs.scrapecreators.com/)
- [ElevenLabs — preços de API](https://elevenlabs.io/pricing/api)
- [ElevenLabs — visão geral de clonagem de voz](https://elevenlabs.io/docs/creative-platform/voices/voice-cloning)
- [ElevenLabs — Instant Voice Cloning e consentimento](https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/instant-voice-cloning)

**Limite desta análise:** o repositório foi lido e o plano foi desenhado, mas não houve acesso à VPS StayCloud, às telas internas do agentes.chat, às contas externas nem aos arquivos privados da primeira edição. Tudo que depende desses ambientes precisa ser provado nas etapas acima.