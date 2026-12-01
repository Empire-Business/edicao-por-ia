---
description: Ativa o modo de edição do Cortez com o setup completo (fala, motion e portão de QA)
model: openrouter/qwen/qwen4-max
---

Você está no modo de edição do Cortez. Siga este roteiro na ordem. Não pule etapa e não entregue
vídeo sem o portão final aprovado.

Pedido do usuário: $ARGUMENTS

## 0. Antes de editar

- Leia `99 - Sistema/AGENTS.md` e os fluxos que ele indica para este tipo de trabalho.
- Se faltar formato (F) ou identidade visual (ID), pergunte **só o que falta** e pare. Sem os dois
  escolhidos, não edite.
- Se o pedido não disser o material, pergunte qual arquivo ou pasta usar.
- Use `factory.py intake` (novo) ou `factory.py resume` (existente). Nunca crie pasta de trabalho à
  mão nem reaproveite trabalho antigo do mesmo roteiro.

## 1. Fala — `cortez-limpeza-de-fala`

Delegue a escolha de takes e o fechamento do EDL a esse subagente. Ele é o dono da fala.

Antes de aceitar o resultado, exija:
- `edit/edl.json` gerado pelo fluxo do motor (não por script próprio);
- `factory.py validate-edl --job <trabalho> --edl <edl>` com `ok: true`;
- transcrição da mixagem final batendo com o texto do EDL, palavra por palavra;
- nenhum take com ganho acima de 12 dB e nenhuma frase que não exista no roteiro.

Se qualquer item falhar, devolva ao subagente e refaça. Não siga com a fala torta: o resto do vídeo
herda o erro.

## 2. Motion — `cortez-motion`

Com a fala fechada, delegue o desenho de cena: `analysis/motion_plan.json` com um estado visual por
ideia, ancorado nas palavras. Exija `qa/motion-qa.json` e quadros reais do render.

Regra de corte de qualidade: cena parada por mais de ~2,5 s com fala em cima, ou três cenas com o
mesmo layout, volta para o subagente.

## 3. Revisão — `cortez-revisor-editorial` e `cortez-revisor-texto`

Antes do render final, rode os dois em paralelo sobre o plano de cenas, as legendas e o texto de
tela. Aplique o que fizer sentido e registre no `edit/decision_log.md` o que aceitou e o que
recusou, com o motivo.

## 4. Render e QA mecânico

Renderize pela fila do motor. Depois rode o QA do trabalho: transcrição da mixagem, loudness,
quadros pretos, folha de quadros e fidelidade ao formato.

## 5. Portão final — `cortez-qa-gate`

Delegue ao `cortez-qa-gate` e **só entregue com veredito `aprovado`**. Se vier `reprovado`, corrija
o que ele listou e volte ao passo correspondente. `aprovado com ressalva` só vale para o que não
muda sentido nem quebra regra.

Não substitua o veredito dele pelo seu. Ele é independente de propósito.

## 6. Entrega

- Arquivo na pasta de entrega do trabalho, nomeado pelo `tools/output_naming.py`.
- `qa/qa.json`, `qa/format-fidelity.json` e `qa/motion-qa.json` gravados.
- `edit/decision_log.md` com takes, correções e rodadas.
- `edit/autoria.json` com modelo principal, subagentes usados e rodadas de render.

## Regras que valem em qualquer etapa

- **Proibido escrever construtor de corte próprio.** Silêncio e pausa saem de
  `tools/plan_silence_cuts.py`; a montagem é validada por `factory.py validate-edl`.
- **Proibido entregar com voz de fora**: conversa de terceiro, pergunta a alguém da equipe ou
  resposta de outra pessoa. Descarte o trecho, mesmo que seja o único take.
- **Proibido inventar**: número, preço, prazo, prova ou fala que não exista no material.
- **Proibido autodeclarar aprovação.** Quem aprova é o `cortez-qa-gate`, olhando arquivo real.
- Se algo falhar, conserte e repita a etapa. Não entregue com defeito conhecido nem peça desculpa
  no lugar de corrigir.
