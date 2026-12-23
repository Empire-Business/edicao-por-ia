# Pattern Index

Starter patterns below are examples, not automatically user-approved house style.

| Pattern | Status | Use |
|---|---|---|
| `talking-head-clean-v1` | starter | Natural talking-head cleanup, minimal effects |
| `reels-dynamic-v1` | starter | Vertical short-form, tighter pace and selective punch-ins |
| `longform-clean-v1` | starter | Long-form speech with conservative cleanup |

Create client-specific patterns as new files rather than mutating these silently.

## Client-specific drafts
- `bruno-wpp-chat-v1` — draft: áudio sem rosto em conversa WhatsApp encenada; balões viram cenas, B-roll aparece como mensagem de vídeo. Direção em `context/clients/bruno-wpp/DIRECTION-v1.md`. Validar no primeiro job antes de aprovar.

## Version 2 starters — explicit automatic silence cleanup
- `talking-head-clean-v2` — natural pacing, optional flexible reference script.
- `reels-dynamic-v2` — tighter silence settings.
- `longform-clean-v2` — more relaxed pause preservation.

All remain starter proposals, not approved house styles. V1 files are preserved byte-for-byte; their previous silence thresholds remain respected by the planner.

## Client patterns
- `empire-reels-v1` — **approved** (empire1, 2026-10-02, a partir da prévia v13 do job IKEA). Bruno alternando com mídia real; tela dividida com
  profundidade (rembg), cartão de borda preta, gráfico verde; identidade verde/laranja/creme; filtro `look-empire-v1.cube`; destaques na altura da
  legenda surgindo de blur. Componentes congelados em `patterns/empire-reels-v1/` (SHA256SUMS).

## Formatos de edição v2 — independentes da ID visual

- F01 — WhatsApp Narrado: `f01-v1.yaml` (draft). Paleta e fonte vêm da ID escolhida.
- F02 — removido do cadastro ativo (código reservado; receita histórica): `f02-v1.yaml` (draft). Paleta e fonte vêm da ID escolhida.
- F03 — retirado do catálogo ativo; código e receita histórica preservados.
- F04 — Pessoa → Animação: `f04-v1.yaml` (draft). Paleta e fonte vêm da ID escolhida.
- F05 — Notícia Comentada: `f05-v1.yaml` (draft). Paleta e fonte vêm da ID escolhida.
- F06 — Diagramas: `f06-v1.yaml` (draft). Paleta e fonte vêm da ID escolhida.
- F07 — Motion Institucional: `f07-v2.yaml` (draft). Tour, recursos e formulários de plataforma; versões anteriores preservadas.
- F08 — Pessoa + Tela: `f08-v2.yaml` (draft). Pessoa integrada ou explicando telas/conversas; incorpora o F09.
- F09 — incorporado ao F08; código e receita histórica preservados.
- F10 — Produto Explicado: `f10-v1.yaml` (draft). Paleta e fonte vêm da ID escolhida.
- F11 — incorporado ao F07 — Motion Institucional. `f11-v1.yaml` preservado para o histórico; código reservado.
- F12 — Documentário: `f12-v3.yaml` (draft). Imagem real pesquisada dominante e vocabulário de estados animados; `f12-v1.yaml` e `f12-v2.yaml` preservadas. Paleta e fonte vêm da ID escolhida.

- F13 — Dados Dark: `f13-v2.yaml` (draft). Narração com mapas, pontos, contadores e comparações; sem apresentador. ID visual separada.

- F14 — Lista em Tela: `f14-v1.yaml` (draft). Lista cumulativa sincronizada com a fala.
- F15 — Dois Lados: `f15-v1.yaml` (draft). Classificação de itens em duas áreas.
- F16 — Comentário com B-roll: `f16-v1.yaml` (draft). Pesquisa, mídia real, múltiplas composições, gráficos, destaques e trilha. Mecanismos da referência histórica preservados sem marca/paleta/fontes fixas.

Novos formatos do catálogo do autor também precisam ser publicados na galeria pelo fluxo `workflows/PUBLISH_FORMAT_GALLERY.md`.



- Antigos F17 e F18 — retirados pelo autor; receitas e exemplos rejeitados ficam fora da distribuição. Os números foram reutilizados por novas gerações com UID próprio (F17 Colunas, F18 Longo + Cortes).

- `f02-talking-head-v2`: F02 Talking Head, revisão autorizada em 20/10/2026 a partir do feedback da equipe: fala e respirações, split, inserções, legenda de uma linha, música emocional e proibição de stock genérico. Draft até um piloto representativo; v1 permanece para reprodutibilidade.

- `f02-talking-head-v1`: F02 Talking Head, nova geração a partir do vídeo do ZIP de 07/10/2026. Draft; preserva as receitas anteriores.

- `f03-dark-com-broll-v1`: F03 Dark com B-roll, nova geração criada em 10/10/2026 a partir da edição E34 V7 (F16 + animação do F12). Draft; F16 e F12 preservados.

- `f09-personagem-v1`: F09 Personagem, nova geração importada do ZIP 'F07 - Personagemz.zip' em 10/10/2026. Draft; não restaura o antigo F09.

- `f11-narracao-ilustrada-v1`: F11 Narração Ilustrada, nova geração importada do ZIP 'F08 - Narração Ilustradaz.zip' em 10/10/2026. Draft; não restaura o antigo F11.

- `f17-colunas-v1`: F17 Colunas, nova geração importada do ZIP 'F09 - 3Colunasz.zip' em 10/10/2026. Draft; não restaura o antigo F17.

- `f18-longo-cortes-v1`: F18 Longo + Cortes, criado pelo autor em 13/10/2026 a partir do exemplo https://youtu.be/zRIcmLPRWwc. Draft; novo UID, não restaura o antigo F18 retirado.

- `f03-dark-com-broll-v2`: F03 Headline + Narração revisado em 16/10/2026 a partir da edição BR04 Versão B (abertura do F02 com tarja, fundos pretos, B-roll real do caso). `f03-dark-com-broll-v1` preservada.

- `f19-print-repost-v1`: F19 Print Repost, criado pelo autor em 20/10/2026 a partir do vídeo de exemplo enviado por ele. Draft.

- `f20-react-v1`: F20 React, criado pelo autor em 21/10/2026 a partir do vídeo de exemplo enviado por ele e de um teste real de edição (3 prévias comparadas quadro a quadro). Draft; a trilha é escolhida com o usuário. Flare de transição em `tools/flare_transition.py`.
- `f21-mural-de-investigacao-v1`: F21 Mural de investigação, criado pelo autor em 21/10/2026 a partir de um Reel de referência (não distribuído) e de duas edições reais; exemplo público é o demo "O roubo da Mona Lisa (1911)". Draft. Renderizador em `tools/mural_board.py`; visual pensado para a ID09 Mural escuro, sem associação automática.
- `f22-corte-de-live-3d-v1`: F22 Corte de Live 3D, criado pelo autor em 27/11/2026 a partir da prévia aprovada E119 V1 (corte de live com cenas 3D de prova). Draft. Código-base da composição em `motion/templates/corte-de-live-3d`.
- `f23-corte-de-live-editorial-v1`: F23 Corte de Live Editorial, criado pelo autor em 28/11/2026 a partir do criativo real E118 V2. Draft. Código-base da composição em `motion/templates/corte-de-live-editorial`.
- `f24-vitrine-em-cilindro-v1`: F24 Vitrine em Cilindro, criado pelo autor em 28/11/2026 a partir do criativo real E121 V1. Draft. Código-base da composição em `motion/templates/vitrine-em-cilindro`.
- `f25-antes-e-depois-em-fita-v1`: F25 Antes e Depois em Fita, criado pelo autor em 28/11/2026 a partir do criativo real E122 V2. Draft. Código-base da composição em `motion/templates/antes-e-depois-em-fita`.
- `f26-mesa-de-papel-3d-v1`: F26 Mesa de Papel 3D, criado pelo autor em 28/11/2026 a partir do criativo real E123 V2. Draft. Código-base da composição em `motion/templates/mesa-de-papel-3d`.
- `f27-maquete-passo-a-passo-v1`: F27 Maquete Passo a Passo, criado pelo autor em 28/11/2026 a partir do criativo real E124 V2. Draft. Código-base da composição em `motion/templates/maquete-passo-a-passo`.
- `f28-lente-reveladora-v1`: F28 Lente Reveladora, criado pelo autor em 28/11/2026 a partir do criativo real E125 V2. Draft. Código-base da composição em `motion/templates/lente-reveladora`.
- `f29-camadas-da-edicao-v1`: F29 Camadas da Edição, criado pelo autor em 28/11/2026 a partir do criativo real E127 V1. Draft. Código-base da composição em `motion/templates/camadas-da-edicao`.
- `f30-linha-de-acabamento-v1`: F30 Linha de Acabamento, criado pelo autor em 28/11/2026 a partir do criativo real E128 V1. Draft. Código-base da composição em `motion/templates/linha-de-acabamento`.
- `f31-bastidor-em-wireframe-v1`: F31 Bastidor em Wireframe, criado pelo autor em 28/11/2026 a partir do criativo real E129 V1. Draft. Código-base da composição em `motion/templates/bastidor-em-wireframe`.
- `f32-recibo-de-valor-v1`: F32 Recibo de Valor, criado pelo autor em 28/11/2026 a partir do criativo real E130 V1. Draft. Código-base da composição em `motion/templates/recibo-de-valor`.
- `f33-camera-do-agente-v1`: F33 Câmera do Agente, criado pelo autor em 28/11/2026 a partir do criativo real E132 V1. Draft. Código-base da composição em `motion/templates/camera-do-agente`.
- `f34-arquivo-de-fichas-v1`: F34 Arquivo de Fichas, criado pelo autor em 28/11/2026 a partir do criativo real E133 V1. Draft. Código-base da composição em `motion/templates/arquivo-de-fichas`.
- `f35-blocos-de-tempo-v1`: F35 Blocos de Tempo, criado pelo autor em 28/11/2026 a partir do criativo real E134 V1. Draft. Código-base da composição em `motion/templates/blocos-de-tempo`.
- `f36-interface-em-3d-v1`: F36 Interface em 3D, criado pelo autor em 28/11/2026 a partir do criativo real E136 V1. Draft. Código-base da composição em `motion/templates/interface-em-3d`.
- `f37-depoimento-em-chat-3d-v1`: F37 Depoimento em Chat 3D, criado pelo autor em 28/11/2026 a partir do criativo real E120 V2. Draft. Código-base da composição em `motion/templates/depoimento-em-chat-3d`.
- `f38-paisagem-de-audio-v1`: F38 Paisagem de Áudio, criado pelo autor em 28/11/2026 a partir do criativo real E126 V2. Draft. Código-base da composição em `motion/templates/paisagem-de-audio`.
- `f39-escada-de-testes-v1`: F39 Escada de Testes, criado pelo autor em 28/11/2026 a partir do criativo real E131 V2. Draft. Código-base da composição em `motion/templates/escada-de-testes`.
- `f40-iris-de-depoimento-v1`: F40 Íris de Depoimento, criado pelo autor em 28/11/2026 a partir do criativo real E135 V2. Draft. Código-base da composição em `motion/templates/iris-de-depoimento`.
- `f41-gavetas-de-pesquisa-v1`: F41 Gavetas de Pesquisa, criado pelo autor em 28/11/2026 a partir do criativo real E137 V2. Draft. Código-base da composição em `motion/templates/gavetas-de-pesquisa`.
- `f42-tunel-da-pasta-v1`: F42 Túnel da Pasta, criado pelo autor em 28/11/2026 a partir do criativo real E138 V1. Draft. Código-base da composição em `motion/templates/tunel-da-pasta`.
- `f43-tomadas-de-vidro-v1`: F43 Tomadas de Vidro, criado pelo autor em 28/11/2026 a partir do criativo real E139 V1. Draft. Código-base da composição em `motion/templates/tomadas-de-vidro`.
- `f44-cordilheira-de-cortes-v1`: F44 Cordilheira de Cortes, criado pelo autor em 28/11/2026 a partir do criativo real E140 V1. Draft. Código-base da composição em `motion/templates/cordilheira-de-cortes`.
- `f45-estudio-de-marca-v1`: F45 Estúdio de Marca, criado pelo autor em 28/11/2026 a partir do criativo real E141 V1. Draft. Código-base da composição em `motion/templates/estudio-de-marca`.
- `f46-molde-de-pecas-v1`: F46 Molde de Peças, criado pelo autor em 28/11/2026 a partir do criativo real E142 V1. Draft. Código-base da composição em `motion/templates/molde-de-pecas`.
- `f47-linha-do-tempo-que-se-organiza-v1`: F47 Linha do Tempo que se Organiza, criado pelo autor em 28/11/2026 a partir do criativo real E143 V1. Draft. Código-base da composição em `motion/templates/linha-do-tempo-que-se-organiza`.
- `f48-pilha-de-versoes-v1`: F48 Pilha de Versões, criado pelo autor em 28/11/2026 a partir do criativo real E144 V1. Draft. Código-base da composição em `motion/templates/pilha-de-versoes`.
- `f49-celular-de-teste-v1`: F49 Celular de Teste, criado pelo autor em 28/11/2026 a partir do criativo real E145 V1. Draft. Código-base da composição em `motion/templates/celular-de-teste`.
- `f50-lente-cultural-v1`: F50 Lente Cultural, Reel de tese com sequências de B-roll literal, estudo em cartão sobre fundo borrado e legenda palavra a palavra, criado a pedido do autor em 15/12/2026 e refinado até 22/12/2026. Aprovado pelo autor em 23/12/2026. Motor de referência em `patterns/f50-lente-cultural-v1/`.
- `f51-sistema-aberto-v1`: F51 Sistema Aberto, aula longa 16:9 com o produto aberto na tela, criado a pedido do autor em 10/12/2026. Draft. Código-base da composição em `motion/templates/sistema-aberto`.
