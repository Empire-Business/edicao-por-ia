# Usar o Cortez no OpenCode com modelos alternativos

O caminho oficial continua sendo o **Claude Code**: é nele que a maioria das pessoas edita e é
ele que recebe as atualizações primeiro. Este guia é para quem quer abrir a mesma pasta no
**OpenCode** e fazer o trabalho com modelos alternativos — Qwen4 Max, DeepSeek, MiniMax e Kimi — em
vez de um modelo só.

O que já vem pronto na instalação:

| Arquivo | Papel |
|---|---|
| `.opencode/opencode.jsonc` | modelo do agente principal |
| `.opencode/agents/cortez-limpeza-de-fala.md` | escolhe takes e fecha o EDL sem cortar palavra |
| `.opencode/agents/cortez-motion.md` | desenha o movimento de cada cena |
| `.opencode/agents/cortez-qa-gate.md` | portão final: confere e reprova |
| `.opencode/agents/cortez-revisor-editorial.md` | revisa plano de cenas e legendas contra a fala |
| `.opencode/agents/cortez-critico-visual.md` | critica os quadros já renderizados |
| `.opencode/agents/cortez-revisor-texto.md` | revisa promessa, honestidade e português |
| `.opencode/commands/cortez.md` | o comando `/cortez`: liga o modo de edição com todos os gates |

Nada disso é lido pelo Claude Code. Quem não usa OpenCode não precisa mexer em nada.

## Ativar: `/cortez`

Depois de abrir a pasta no OpenCode, digite:

```text
/cortez
```

e, na mesma linha, o que você quer editar:

```text
/cortez edita esse vídeo com o F25 e a ID03: 01 - Enviar vídeos/meu-video.mp4
```

O comando faz três coisas de uma vez: troca o modelo da sessão para o principal do setup, carrega o
roteiro de execução e exige o portão de QA antes de qualquer entrega. Se você não disser o formato,
a identidade ou o material, ele pergunta só o que falta e espera — não inventa escolha.

## O que cada papel faz

Um modelo só revisando o próprio trabalho repete o próprio vício. No setup, quem monta não é quem
aprova:

- **limpeza de fala** (Qwen4 Max): escolhe takes, corta erro e pausa, fecha o EDL. É o dono da fala.
- **motion** (Qwen4 Max): desenha o estado visual de cada ideia e recusa cena parada.
- **editorial** (Kimi): a imagem serve à frase? sobrou promessa que a fala não sustenta?
- **visual** (MiniMax): recorte, legibilidade, sobreposição, vazio, área segura.
- **texto** (DeepSeek): número inventado, comparação ambígua, erro de português.
- **portão final** (MiniMax, independente): confere arquivo real e **reprova**.

Os quatro revisores e o portão são **somente leitura**: não editam, não rodam comando, não
renderizam. Quem aplica é o agente principal, e ele registra no `edit/decision_log.md` o que aceitou
e o que recusou.

## O que o setup impede

Estas quatro falhas já aconteceram em teste real e agora têm trava:

| Falha | Trava |
|---|---|
| corte dentro da palavra | EDL só pelo `tools/plan_silence_cuts.py`, validado por `factory.py validate-edl` |
| voz de terceiro no vídeo | take com ganho > 12 dB é descartado; trecho fora do roteiro é recusado |
| animação pobre | `motion_plan.json` com estado por ideia; cena parada > 2,5 s volta |
| autoaprovação | veredito só do `cortez-qa-gate`, olhando arquivo real |

## Como ligar

1. Instale o OpenCode e abra esta pasta nele.
2. Autentique o provedor que você vai usar (`opencode auth login`). Sem chave, o modelo não existe
   para a sua conta.
3. Confira o que a sua conta realmente oferece:

   ```sh
   opencode models
   ```

4. Se os nomes forem diferentes, ajuste `model:` em `.opencode/opencode.jsonc`, no cabeçalho de
   `.opencode/commands/cortez.md` e nos cinco arquivos de `.opencode/agents/`.

## Trocar de provedor

Os arquivos vêm apontados para o **OpenRouter**, porque uma chave só dá acesso a todos os modelos.
Se você usa o gateway do OpenCode, troque o prefixo:

| OpenRouter | OpenCode Go |
|---|---|
| `openrouter/qwen/qwen4-max` | `opencode-go/qwen4-max` |
| `openrouter/moonshotai/kimi-k3.1-pro` | `opencode-go/kimi-k3.1-pro` |
| `openrouter/minimax/minimax-m3` | `opencode-go/minimax-m3` |
| `openrouter/deepseek/deepseek-v4.1-flash-1017` | `opencode-go/deepseek-v4.1-flash` |

Trocar o modelo principal de um arquivo só não basta: o comando `/cortez` também declara o modelo,
para a sessão não voltar ao padrão antigo. Se você mudar de provedor, ajuste os dois — o
`opencode.jsonc` e o cabeçalho de `.opencode/commands/cortez.md`.

**Custo:** o modelo principal e o de motion são os caros (Qwen4 Max custa cerca de 10× o Flash).
A troca vale a pena porque corte de fala e desenho de cena são exatamente onde o modelo barato
falha; texto e legendas continuam no barato.

Também é possível apontar para a API de cada fabricante; nesse caso use o provedor que você
configurou e mantenha a chave em variável de ambiente, nunca escrita no arquivo.

## Limites, ditos com clareza

- **Modelo escrito não é modelo disponível.** Cada conta vê um conjunto diferente. O guia não
  presume acesso; quem confirma é `opencode models`.
- **Nada de troca silenciosa.** Se um modelo não existir, o certo é ajustar o arquivo ou pedir ao
  agente principal que use o modelo da sessão — nunca cair sozinho para um serviço pago.
- **Custo é do provedor escolhido.** OpenRouter e APIs diretas cobram por uso. O rodízio não
  autoriza gasto: narração, isolamento e geração paga continuam exigindo o seu sim, por chamada.
- **A revisão não substitui o QA.** `qa/qa.json`, `qa/format-fidelity.json`, transcrição da
  mixagem e folha de quadros continuam obrigatórios. Revisor que elogia não aprova vídeo.
- **Os gates não mudam.** Escolher formato (F) e identidade (ID), memória do formato, orçamento,
  originais imutáveis e área segura valem igual no OpenCode.

## Quando o revisor não puder ver

O crítico visual precisa abrir imagens. Se o modelo da sessão não aceitar imagem, ele deve dizer
isso e devolver "não inspecionado" em vez de descrever um quadro que não viu. O mesmo vale para
qualquer revisor: evidência que não foi aberta é pendência, não aprovação.

## Solução de problemas

- **"model not found"**: o nome do provedor ou do modelo não bate com a sua conta. Rode
  `opencode models` e copie o identificador exato.
- **Agente não aparece**: confira se o arquivo está em `.opencode/agents/` e se o frontmatter tem
  `mode: subagent`.
- **Revisor tentando editar**: os revisores e o portão negam `edit` e `shell`; só a limpeza de fala
  e o motion podem escrever. Não remova essas regras.
- **O comando não aparece**: confira se o arquivo está em `.opencode/commands/cortez.md`. O comando
  é descoberto por pasta, não por configuração.
- **Quer o caminho oficial**: use o Claude Code. Nada do OpenCode é requisito para editar.
