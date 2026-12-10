/* Exemplo de uso dos blocos na primeira seção, com textos genéricos. Num trabalho real: apague este arquivo, rode
   build_data.py (ele cria um arquivo por seção) e prenda cada bloco às palavras ditas com S.w('frase falada'). */
SA.section(SA.D.SECTIONS[0].id, S => {
  const { K } = S;
  const at = f => S.a + (S.end - S.a) * f;              // num trabalho real: S.w('frase')
  const screen = Object.keys(SA.D.BOX)[0];              // primeira tela de assets/screens
  S.present(at(.08), 'win');
  if (screen) {
    const box = Object.keys(SA.D.BOX[screen])[0];
    K.screen({ a: at(.08), b: at(.32), shots: [{ t: at(.08), n: screen }],
      cam: [{ t: at(.08), box: null }, { t: at(.18), box: box || null, spot: !!box, tag: box ? 'olhe aqui' : '' }] });
  }
  K.term({ a: at(.32), b: at(.52), kicker: 'termo 1', word: 'palavra nova', syl: 'pa·la·vra no·va', cls: 's.f.',
    def: 'uma frase simples.', def2: 'e um exemplo do dia a dia.', art: 'db' });
  K.number({ a: at(.52), b: at(.68), value: 1234, at: at(.54), label: 'o que este número mede' });
  K.chips({ a: at(.52), b: at(.68), items: [{ text: 'primeiro', t: at(.55) }, { text: 'segundo', t: at(.59) }] });
  K.prompt({ a: at(.68), b: at(.96), label: 'PROMPT 1 · PARA COPIAR',
    text: ['Escreva aqui a instrução completa que a pessoa pode pausar o vídeo e copiar.', 'Ela é escrita para ser lida; não precisa ser narrada.'] });
  S.present(at(.96), 'full');
});
