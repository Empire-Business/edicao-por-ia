# Cortez

Edite vídeos conversando com o Cortez. Escolha um formato de edição e uma identidade visual; gravações, trabalhos e memória ficam na sua pasta local.

## Instalação guiada pelo Claude

[Abra e baixe o guia em PDF](99%20-%20Sistema/method/CLAUDE_INSTALL_GUIDE.pdf), anexe-o ao Claude e envie. Não é preciso digitar um comando. O documento contém o pedido completo: a IA identifica macOS, Windows ou Linux, pergunta onde criar a pasta, dispensa conta no GitHub e prepara vídeo, fala, animações e Cortez Voz, adaptando a instalação ao computador. Use um ambiente com acesso real aos seus arquivos e terminal, como Claude Code; um chat sem essas ferramentas não instala no computador.

Não é preciso ter conta no GitHub. Criar uma conta gratuita é recomendado para enviar sugestões e colaborar, e pode ficar para depois. O download público é feito pela IA. A conta do Claude e o acesso local precisam estar disponíveis; no chat sem ferramentas, o PDF orienta a abertura da aba Code em ambiente local. Um plano compatível pode ser necessário, e nenhuma assinatura é contratada automaticamente. A escrita no central continua restrita a mantenedores autenticados; suas criações particulares ficam locais.

A origem ativa é **Empire-Business/edicao-por-ia**, branch **main**, ID **1408655066**. O anterior, **edicao-por-ia-antigo-nao-usar**, é apenas arquivo privado; não instalar, atualizar, publicar ou importar histórico dele.

## Escolher os modelos

[Abra a galeria visual](https://cortez.highticketai.com.br/) para ver exemplos, pesquisar e copiar o pedido. Formato e identidade são escolhas separadas; não há um par padrão.

| Código | Formato ativo |
| --- | --- |
| F01 | WhatsApp Narrado |
| F02 | Talking Head |
| F03 | Headline + Narração |
| F04 | Pessoa → Animação |
| F05 | Notícia Comentada |
| F06 | Diagramas |
| F07 | Motion Institucional |
| F08 | Pessoa + Tela |
| F09 | Personagem |
| F10 | Produto Explicado |
| F11 | Narração Ilustrada |
| F12 | Documentário |
| F13 | Dados Dark |
| F14 | Lista em Tela |
| F15 | Dois Lados |
| F16 | Comentário com B-roll |
| F17 | Colunas |
| F18 | Longo + Cortes |
| F19 | Print Repost |
| F20 | React |
| F21 | Mural de investigação |
| F22 | Corte de Live 3D |
| F23 | Corte de Live Editorial |
| F24 | Vitrine em Cilindro |
| F25 | Antes e Depois em Fita |
| F26 | Mesa de Papel 3D |
| F27 | Maquete Passo a Passo |
| F28 | Lente Reveladora |
| F29 | Camadas da Edição |
| F30 | Linha de Acabamento |
| F31 | Bastidor em Wireframe |
| F32 | Recibo de Valor |
| F33 | Câmera do Agente |
| F34 | Arquivo de Fichas |
| F35 | Blocos de Tempo |
| F36 | Interface em 3D |
| F37 | Depoimento em Chat 3D |
| F38 | Paisagem de Áudio |
| F39 | Escada de Testes |
| F40 | Íris de Depoimento |
| F41 | Gavetas de Pesquisa |
| F42 | Túnel da Pasta |
| F43 | Tomadas de Vidro |
| F44 | Cordilheira de Cortes |
| F45 | Estúdio de Marca |
| F46 | Molde de Peças |
| F47 | Linha do Tempo que se Organiza |
| F48 | Pilha de Versões |
| F49 | Celular de Teste |
| F50 | Lente Cultural |
| F51 | Sistema Aberto |

Os códigos e nomes consolidados são preservados. Novos formatos oficiais ocupam o menor número ativo disponível com identidade interna própria; um código reaproveitado não herda a geração retirada. Todo oficial novo também precisa aparecer na galeria com exemplo real.

## Uso diário

Depois da preparação, abra `00 - COMECE AQUI.html`. Envie materiais em `01 - Enviar vídeos` e confira entregas em `02 - Ver vídeos`. Consulte `04 - Formatos` e `05 - IDs Visuais` para escolher os códigos explicitamente. A parte técnica está em `99 - Sistema`.

A pessoa e os materiais vêm do seu trabalho, cores/fontes da identidade escolhida e mecanismo da receita do formato. Logos, assinaturas e textos de marca não entram automaticamente. A edição é planejada pela referência e a prévia/render real passa pelo QA; uma receita draft não é certificação artística.

## Oficial e particular

Oficiais usam F/ID; particulares novos usam FP/IDP. Nas cópias de uso, edições novas usam EP e revisões VP; códigos antigos são preservados. Para personalizar uma ID oficial, copie para IDP. Não fazer push, alterar oficiais ou publicar seus dados por iniciativa própria.

## Atualizar sem perder trabalhos

Peça ao Cortez: “Atualize esto Cortez pela main preservando meus dados.” O atualizador seguro fixa um commit, verifica o manifesto e usa backup/rollback. Trabalhos, originais, memória, cadastros particulares, chaves, configurações e gastos permanecem.

Não usar pull, reset, clean, mescla de históricos ou ZIP extraído por cima como instalação/atualização. Para cópias antigas ou misturadas, [leia o guia de recuperação](03%20-%20Ajuda/ATUALIZAR%20SEM%20PERDER%20TRABALHOS.html).

## Sugerir formatos e melhorias

Peça: “Cortez, prepare um PR com esta sugestão: [sua ideia]”. Um PR é uma proposta para revisão; ele não muda a versão oficial sozinho. O Cortez prepara uma cópia separada e confere os arquivos antes de enviar. [Veja o processo](99%20-%20Sistema/workflows/CONTRIBUTE_PULL_REQUEST.md).

## Integrações e referências

A preparação cria o arquivo de integrações local e fora do Git. Nunca compartilhar suas chaves. Pesquisas de TikTok/YouTube usam o provedor previsto nas regras; não há fallback por conta própria. Serviços pagos exigem consentimento.

Em qualquer formato é possível pedir a troca da roupa e/ou do cenário de um trecho curto de uma gravação. A imagem é gerada por um modelo de vídeo pela OpenRouter (chave própria, custo por segundo) e cada trecho exige o seu consentimento para o gasto e para o envio. Detalhes em `99 - Sistema/workflows/SWAP_OUTFIT_SCENERY.md`.

A distribuição contém receitas, ferramentas, fontes e as referências selecionadas do autor, verificadas por hash. Não inclui seus trabalhos nem bancos pessoais. Programas e ambiente precisam ser preparados na máquina nova; copiar a pasta não torna o ambiente executável portátil.
