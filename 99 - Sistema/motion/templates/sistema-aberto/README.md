# F51 Sistema Aberto — modelo de composição

Código-base do formato **F51 Sistema Aberto** (receita `patterns/f51-sistema-aberto-v1.yaml`): aula longa 16:9 em que a
pessoa ensina e o produto é aberto na tela peça por peça. É uma cópia limpa do motor usado no vídeo de exemplo, sem dados,
telas, transcrições, fotos, logos, cores ou fontes daquele trabalho. Cores e fontes vêm da ID visual escolhida.

Cada quadro é uma função do tempo: a página expõe `window.seek(t)` e `src/render.mjs` fotografa com o Chrome.

## Arquivos

| Arquivo | Papel |
|---|---|
| `config.example.json` | O que cada trabalho informa: ID, arquivos, capítulos, nomes das telas, correções de legenda, logo, marcas e pessoas |
| `comp/core/engine.js` | Palco, apresentador (cheio, janela, escondido), janela do produto com lente de foco, etiqueta de capítulo, contador, legendas |
| `comp/core/kit.js` | Blocos: tela, número gigante, verbete, lista, prompt, preços, lado a lado, título, cartões, carimbo, fluxo |
| `comp/core/chapters.js` | Cartões de capítulo, etiquetas, contador de passos e encerramento com logo (só se pedida) |
| `comp/brandkit.js` | Fotos de pessoas/agentes e logos de terceiros fornecidos pelo trabalho |
| `comp/sections/` | Um arquivo por trecho da fala; começa com um exemplo |
| `src/theme.py` | Gera cores e fontes da ID escolhida |
| `src/build_data.py` | Palavras, seções, legendas e áreas de zoom a partir do corte |
| `src/faces.py` | Centro do rosto em cada corte |
| `src/clip.py` | Gravação de tela para tocar dentro da janela |
| `src/render.mjs` | Prévias, conferências (erros, texto vazando, trecho parado) e render |
| `src/audio.py` | Voz à frente, trilha ~20 dB abaixo, efeitos sintetizados, master −14 LUFS |
| `src/final.py` | Um comando para o vídeo inteiro |

## Como usar num trabalho

1. Copiar esta pasta para `jobs/<trabalho>/motion/` e `config.example.json` para `config.json`.
2. Ter no trabalho o corte travado: `edit/edl.json`, `renders/voice.wav`, `renders/presenter.mp4` (16:9) e
   `analysis/voice-words.json`; as telas em `assets/screens/NN.png` (3840×2160) com `NN.json` das áreas de zoom.
3. `python src/theme.py` · `python src/faces.py` · `python src/build_data.py` · `python src/theme.py`
4. Apagar `comp/sections/01-exemplo.js`, rodar `build_data.py` e escrever cada seção prendendo os blocos às palavras
   (`S.w('frase falada')`).
5. Conferir: `node src/render.mjs --errors`, `--check 0.5`, `--static`, e `--section <id> --stills 16`.
6. `python src/final.py --name completo-v1`.

Precisa de FFmpeg, Node com `playwright` (instalado no trabalho ou apontado por `PLAYWRIGHT_FROM`), Google Chrome e o
Python do Cortez (numpy, scipy, Pillow).

## Regras que vieram das revisões do exemplo

- Mostrar o produto toda vez que ele for citado; quanto mais tela real, melhor. Desenho só para ligar peças.
- Abrir as configurações por dentro, inclusive a configuração com ajuda de IA.
- Telas simples; nada de automação densa que ninguém lê. O recurso aparece dentro da configuração onde ele mora.
- Ferramenta de terceiro citada aparece com a tela real, sem dados privados. Logo oficial só se o trabalho pedir.
- Pessoa ou agente chamado pelo nome aparece com a foto fornecida.
- Cortes sem borda de palavra engolida, sem tosse e sem frase recomeçada: transcrever frase a frase e ouvir as emendas.
- Nenhum texto sai do cartão (`--check`). Nada parado por mais de 12 s (`--static`).
- Legenda o tempo todo, com a palavra principal destacada.
- Dados de tela são de demonstração: nunca apresentar como resultado real.
