# Usar o Cortez no OpenCode com modelos alternativos

O caminho oficial continua sendo o **Claude Code**: é nele que a maioria das pessoas edita e é
ele que recebe as atualizações primeiro. Este guia é para quem quer abrir a mesma pasta no
**OpenCode** e fazer o trabalho com modelos alternativos — DeepSeek, MiniMax e Kimi — em vez de
um modelo só.

O que já vem pronto na instalação:

| Arquivo | Papel |
|---|---|
| `.opencode/opencode.jsonc` | modelo do agente principal |
| `.opencode/agents/cortez-revisor-editorial.md` | revisa plano de cenas e legendas contra a fala |
| `.opencode/agents/cortez-critico-visual.md` | critica os quadros já renderizados |
| `.opencode/agents/cortez-revisor-texto.md` | revisa promessa, honestidade e português |

Nada disso é lido pelo Claude Code. Quem não usa OpenCode não precisa mexer em nada.

## Por que três revisores

Um modelo só revisando o próprio trabalho repete o próprio vício. No rodízio, o agente principal
monta e renderiza, e cada revisor olha por um ângulo diferente, em outro modelo:

- **editorial** (Kimi): a imagem serve à frase? sobrou promessa que a fala não sustenta?
- **visual** (MiniMax): recorte, legibilidade, sobreposição, vazio, área segura.
- **texto** (DeepSeek): número inventado, comparação ambígua, erro de português.

Os três são **somente leitura**: não editam arquivo, não rodam comando, não renderizam. Quem
decide o que aplicar é o agente principal, e ele registra o que aceitou e o que recusou no
`edit/decision_log.md` do trabalho.

## Como ligar

1. Instale o OpenCode e abra esta pasta nele.
2. Autentique o provedor que você vai usar (`opencode auth login`). Sem chave, o modelo não existe
   para a sua conta.
3. Confira o que a sua conta realmente oferece:

   ```sh
   opencode models
   ```

4. Se os nomes forem diferentes, ajuste `model:` em `.opencode/opencode.jsonc` e nos três arquivos
   de `.opencode/agents/`.

## Trocar de provedor

Os arquivos vêm apontados para o **OpenRouter**, porque uma chave só dá acesso aos três modelos.
Se você usa o gateway do OpenCode, troque o prefixo:

| OpenRouter | OpenCode Go |
|---|---|
| `openrouter/moonshotai/kimi-k3.1-pro` | `opencode-go/kimi-k3.1-pro` |
| `openrouter/minimax/minimax-m3` | `opencode-go/minimax-m3` |
| `openrouter/deepseek/deepseek-v4.1-flash-1017` | `opencode-go/deepseek-v4.1-flash` |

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
- **Revisor tentando editar**: as permissões dos três arquivos negam `edit` e `shell`. Se você
  editou esses arquivos, não remova essas regras.
- **Quer o caminho oficial**: use o Claude Code. Nada do OpenCode é requisito para editar.
