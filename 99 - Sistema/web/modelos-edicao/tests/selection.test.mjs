import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { buildPrompt, buildStarterPrompt, filterFormats, readStorage, writeStorage, selectionFromHash } from '../src/selection.js';

const catalog = JSON.parse(await readFile(new URL('../public/catalog.json', import.meta.url), 'utf8'));
const publication = JSON.parse(await readFile(new URL('../publication.json', import.meta.url), 'utf8'));

test('discarded formats cannot be offered again; F13 is present and F11 is consolidated', () => {
  assert.deepEqual(publication.excluded_codes.sort(), []);
  for (const uid of ['factory.f09','factory.f11','factory.f17','factory.f18']) assert.ok(publication.excluded_uids.includes(uid));
  assert.ok(publication.excluded_uids.includes('factory.f02'));
  assert.ok(publication.excluded_uids.includes('factory.f03'));
  assert.equal(catalog.formats.some(format => publication.excluded_codes.includes(format.code)), false);
  assert.equal(catalog.formats.some(format => format.code === 'F13'), true);
  assert.deepEqual(catalog.formats.map(format => format.code).sort(), publication.formats.map(format => format.code).sort());
});

test('search accepts accents and code; categories and favorites intersect', () => {
  assert.equal(filterFormats(catalog.formats, { query: 'documentario' })[0].code, 'F12');
  assert.equal(filterFormats(catalog.formats, { query: 'F13' })[0].name, 'Dados Dark');
  assert.equal(filterFormats(catalog.formats, { query: 'F02' })[0].name, 'Talking Head');
  assert.equal(filterFormats(catalog.formats, { query: 'F03' })[0].name, 'Headline + Narração');
  assert.deepEqual(filterFormats(catalog.formats, { category: 'products', favoritesOnly: true, favorites: ['F01', 'F10'] }).map(format => format.code), ['F10']);
});

test('a copyable request requires explicit format and identity and preserves local rules', () => {
  assert.throws(() => buildPrompt(catalog.formats[0], null), /Escolha/);
  assert.throws(() => buildPrompt(null, catalog.identities[0]), /Escolha/);
  const prompt = buildPrompt(catalog.formats[0], catalog.identities[2], '16:9');
  assert.match(prompt, /F01 \(WhatsApp Narrado\)/);
  assert.match(prompt, /ID03 \(Azul\)/);
  assert.match(prompt, /16:9/);
  assert.match(prompt, /Preserve os originais/);
  assert.match(prompt, /confira|Confira/);
  assert.match(prompt, /Logotipos somente se eu pedir/);
  assert.throws(() => buildPrompt(catalog.formats[0], catalog.identities[0], 'invalid'), /Tamanho/);
});

test('shared links do not assign a default identity or restore a retired format', () => {
  const formatOnly = selectionFromHash('#modelo=F01', catalog);
  assert.equal(formatOnly.identity, null);
  assert.equal(selectionFromHash('#modelo=F18&id=ID03', catalog).format.pattern, 'f18-longo-cortes-v1');
  assert.equal(selectionFromHash('#modelo=F18', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F19&id=ID03', catalog).format.pattern, 'f19-print-repost-v1');
  assert.equal(selectionFromHash('#modelo=F19', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F20&id=ID03', catalog).format.pattern, 'f20-react-v1');
  assert.equal(selectionFromHash('#modelo=F20', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F21&id=ID09', catalog).format.pattern, 'f21-mural-de-investigacao-v1');
  assert.equal(selectionFromHash('#modelo=F21', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F22&id=ID04', catalog).format.pattern, 'f22-corte-de-live-3d-v1');
  assert.equal(selectionFromHash('#modelo=F22', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F23&id=IDP02', catalog).format.pattern, 'f23-corte-de-live-editorial-v1');
  assert.equal(selectionFromHash('#modelo=F23', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F24&id=ID05', catalog).format.pattern, 'f24-vitrine-em-cilindro-v1');
  assert.equal(selectionFromHash('#modelo=F24', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F25&id=ID03', catalog).format.pattern, 'f25-antes-e-depois-em-fita-v1');
  assert.equal(selectionFromHash('#modelo=F25', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F26&id=ID08', catalog).format.pattern, 'f26-mesa-de-papel-3d-v1');
  assert.equal(selectionFromHash('#modelo=F26', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F27&id=ID06', catalog).format.pattern, 'f27-maquete-passo-a-passo-v1');
  assert.equal(selectionFromHash('#modelo=F27', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F28&id=ID07', catalog).format.pattern, 'f28-lente-reveladora-v1');
  assert.equal(selectionFromHash('#modelo=F28', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F29&id=IDP01', catalog).format.pattern, 'f29-camadas-da-edicao-v1');
  assert.equal(selectionFromHash('#modelo=F29', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F30&id=ID07', catalog).format.pattern, 'f30-linha-de-acabamento-v1');
  assert.equal(selectionFromHash('#modelo=F30', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F31&id=ID05', catalog).format.pattern, 'f31-bastidor-em-wireframe-v1');
  assert.equal(selectionFromHash('#modelo=F31', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F32&id=ID04', catalog).format.pattern, 'f32-recibo-de-valor-v1');
  assert.equal(selectionFromHash('#modelo=F32', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F33&id=IDP02', catalog).format.pattern, 'f33-camera-do-agente-v1');
  assert.equal(selectionFromHash('#modelo=F33', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F34&id=ID08', catalog).format.pattern, 'f34-arquivo-de-fichas-v1');
  assert.equal(selectionFromHash('#modelo=F34', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F35&id=ID01', catalog).format.pattern, 'f35-blocos-de-tempo-v1');
  assert.equal(selectionFromHash('#modelo=F35', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F36&id=ID05', catalog).format.pattern, 'f36-interface-em-3d-v1');
  assert.equal(selectionFromHash('#modelo=F36', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F37&id=ID01', catalog).format.pattern, 'f37-depoimento-em-chat-3d-v1');
  assert.equal(selectionFromHash('#modelo=F37', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F38&id=ID03', catalog).format.pattern, 'f38-paisagem-de-audio-v1');
  assert.equal(selectionFromHash('#modelo=F38', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F39&id=ID06', catalog).format.pattern, 'f39-escada-de-testes-v1');
  assert.equal(selectionFromHash('#modelo=F39', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F40&id=ID04', catalog).format.pattern, 'f40-iris-de-depoimento-v1');
  assert.equal(selectionFromHash('#modelo=F40', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F41&id=ID07', catalog).format.pattern, 'f41-gavetas-de-pesquisa-v1');
  assert.equal(selectionFromHash('#modelo=F41', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F42&id=ID06', catalog).format.pattern, 'f42-tunel-da-pasta-v1');
  assert.equal(selectionFromHash('#modelo=F42', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F43&id=IDP02', catalog).format.pattern, 'f43-tomadas-de-vidro-v1');
  assert.equal(selectionFromHash('#modelo=F43', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F44&id=ID03', catalog).format.pattern, 'f44-cordilheira-de-cortes-v1');
  assert.equal(selectionFromHash('#modelo=F44', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F45&id=ID05', catalog).format.pattern, 'f45-estudio-de-marca-v1');
  assert.equal(selectionFromHash('#modelo=F45', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F46&id=IDP01', catalog).format.pattern, 'f46-molde-de-pecas-v1');
  assert.equal(selectionFromHash('#modelo=F46', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F47&id=ID07', catalog).format.pattern, 'f47-linha-do-tempo-que-se-organiza-v1');
  assert.equal(selectionFromHash('#modelo=F47', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F48&id=ID01', catalog).format.pattern, 'f48-pilha-de-versoes-v1');
  assert.equal(selectionFromHash('#modelo=F48', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F49&id=ID08', catalog).format.pattern, 'f49-celular-de-teste-v1');
  assert.equal(selectionFromHash('#modelo=F49', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F50&id=ID05', catalog).format.pattern, 'f50-lente-cultural-v1');
  assert.equal(selectionFromHash('#modelo=F50', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F51&id=ID05', catalog).format.pattern, 'f51-sistema-aberto-v1');
  assert.equal(selectionFromHash('#modelo=F51', catalog).identity, null);
  assert.equal(selectionFromHash('#modelo=F09', catalog).format.pattern, 'f09-personagem-v1');
  assert.equal(selectionFromHash('#modelo=F11', catalog).format.pattern, 'f11-narracao-ilustrada-v1');
  assert.equal(selectionFromHash('#modelo=F17', catalog).format.pattern, 'f17-colunas-v1');
  assert.equal(selectionFromHash('#modelo=F03', catalog).format.pattern, 'f03-dark-com-broll-v2');
  assert.equal(selectionFromHash('#modelo=F02', catalog).format.pattern, 'f02-talking-head-v2');
  assert.equal(selectionFromHash('#modelo=F13&id=ID99', catalog).identity, null);
  const pair = selectionFromHash('#modelo=F13&id=ID06&tamanho=16%3A9', catalog);
  assert.equal(pair.format.code, 'F13'); assert.equal(pair.identity.code, 'ID06'); assert.equal(pair.aspect, '16:9');
});

test('storage failures and invalid values cannot break the library', () => {
  assert.deepEqual(readStorage({ getItem: () => '{broken' }, 'k', []), []);
  assert.equal(readStorage({ getItem: () => '"true"' }, 'k', false, value => typeof value === 'boolean'), false);
  assert.equal(writeStorage({ setItem: () => { throw Error('denied'); } }, 'k', true), false);
});

test('public catalogue contains no private factory records or machine paths', () => {
  const text = JSON.stringify(catalog);
  for (const privateMarker of ['memory_store', 'legacy_stores', 'example_videos', 'jobs/', 'context/clients', '/Users/', '/Volumes/', 'drive_id', 'registration_receipt']) assert.equal(text.includes(privateMarker), false, privateMarker);
  assert.equal(catalog.identities.length, 9);
});

test('retired media is absent and references without video have honest evidence labels', async () => {
  const files = await readdir(new URL('../public/assets/videos/', import.meta.url));
  assert.equal(files.some(name => /^F0?2\./.test(name)), false);
  for (const code of ['F12', 'F13']) {
    const data = catalog.formats.find(format => format.code === code);
    assert.equal(data.evidenceLabel, 'Exemplo produzido pelo Cortez', code);
    assert.match(data.evidenceNote, /Exemplo original produzido pelo Cortez/, code);
    if (data.vimeo) assert.equal(data.vimeo.source_sha256,publication.reference_media[code][0].sha256,code);
    else assert.match(data.video,new RegExp(`^assets/videos/${code}-cortez-2026-10\\.mp4$`),code);
  }
  for (const format of catalog.formats.filter(item => !item.video && !item.vimeo)) assert.notEqual(format.evidence, 'video');
});


test('descriptive search understands common words and camera constraints', () => {
  assert.equal(filterFormats(catalog.formats,{query:'mensagens'})[0].code,'F01');
  assert.equal(filterFormats(catalog.formats,{query:'zap'})[0].code,'F01');
  assert.equal(filterFormats(catalog.formats,{query:'whastapp'})[0].code,'F01');
  const voiceOnly=filterFormats(catalog.formats,{query:'eu nao quero aparecer'});
  assert.ok(voiceOnly.length>0 && voiceOnly.every(format=>!format.hasPersonOnScreen));
  assert.deepEqual(filterFormats(catalog.formats,{query:'pesquisa broll'}).map(format=>format.code),['F02','F03','F16']);
  assert.equal(filterFormats(catalog.formats,{material:'telas',presence:'person'}).some(format=>format.code==='F08'),true);
  assert.ok(filterFormats(catalog.formats,{category:'presenter'}).every(format=>format.hasPersonOnScreen));
});

test('branding is never inherited; F05 specifically forbids the reference signature', () => {
  const prompt=buildPrompt(catalog.formats.find(format=>format.code==='F05'),catalog.identities[0]);
  assert.match(prompt,/não escrever EMPIRE/);
  assert.match(prompt,/Não acrescente nome de marca/);
});

test('the rich research model remains independent and the combined format keeps variations', () => {
  const research=catalog.formats.find(format=>format.code==='F16');
  assert.match(research.mechanism,/pesquisadas/);
  assert.match(research.steps.join(' '),/ScrapeCreators/);
  const combined=catalog.formats.find(format=>format.code==='F08');
  assert.equal(combined.name,'Pessoa + Tela');
  assert.equal(combined.examples.some(example=>example.id==='pessoa-midia'),false);
  assert.equal(combined.examples.some(example=>example.id==='conversas'),false);
});


test('homepage quick copy names the code and leaves required choices explicit', () => {
 const starter=buildStarterPrompt(catalog.formats.find(format=>format.code==='F14'));
 assert.match(starter,/F14 \(Lista em Tela\)/);
 assert.match(starter,/Identidade visual: ainda vou escolher/);
 assert.match(starter,/antes de iniciar a edição/);
 assert.equal(/ID[0-9]{2}/.test(starter),false);
});

test('withdrawn models and unsolicited examples cannot return through search or shared links', async () => {
 // The old F18 (História com Apresentador, factory.f18) stays retired; the number now belongs to Longo + Cortes.
 const f18=catalog.formats.filter(format=>format.code==='F18');
 assert.equal(f18.length,1);
 assert.equal(f18[0].pattern,'f18-longo-cortes-v1');
 assert.equal(catalog.formats.some(format=>/Hist[oó]ria com Apresentador/i.test(format.name)),false);
 for (const folder of ['videos','posters']) {
  const files=await readdir(new URL(`../public/assets/${folder}/`,import.meta.url));
  assert.equal(files.filter(name=>/^F18(?:[.-])/.test(name)).every(name=>/^F18-longo-cortes[.-]/.test(name)),true);
 }
});

test("numeric code order is stable for library, favorites and searches", () => {
 const shuffled=[catalog.formats.find(x=>x.code==="F16"),catalog.formats.find(x=>x.code==="F04"),catalog.formats.find(x=>x.code==="F01")];
 assert.deepEqual(filterFormats(shuffled).map(x=>x.code),["F01","F04","F16"]);
 assert.deepEqual(filterFormats(shuffled,{favoritesOnly:true,favorites:["F16","F01"]}).map(x=>x.code),["F01","F16"]);
 assert.deepEqual(catalog.formats.map(x=>x.code),["F01","F02","F03","F04","F05","F06","F07","F08","F09","F10","F11","F12","F13","F14","F15","F16","F17","F18","F19","F20","F21","F22","F23","F24","F25","F26","F27","F28","F29","F30","F31","F32","F33","F34","F35","F36","F37","F38","F39","F40","F41","F42","F43","F44","F45","F46","F47","F48","F49","F50","F51"]);
});

test('the authorized new F02 uses its actual full example and a fresh media generation', () => {
 const item=catalog.formats.find(f=>f.code==='F02');
 assert.equal(item.name,'Talking Head');
 assert.equal(item.duration,185);
 assert.equal(item.evidenceLabel,'Referência externa');
 assert.equal(item.vimeo.source_sha256,publication.reference_media.F02[0].sha256);
 assert.equal(item.referenceFrames.length,3);
 assert.notEqual(publication.formats.find(f=>f.code==='F02').uid,'factory.f02');
 assert.equal(filterFormats(catalog.formats,{query:'talking head'})[0].code,'F02');
});


test('F03 asks only for the headline recording and F09 restores the pre-AI Personagem', () => {
  const f03=catalog.formats.find(f=>f.code==='F03');
  assert.equal(f03.name,'Headline + Narração');
  assert.match(f03.inputs,/somente a headline/);
  assert.equal(f03.pattern,'f03-dark-com-broll-v2');
  const f09=catalog.formats.find(f=>f.code==='F09');
  assert.equal(f09.pattern,'f09-personagem-v1');
  assert.equal(f09.duration,45);
  assert.equal(f09.evidenceLabel,'Referência externa');
  const reference=publication.reference_media.F09[0];
  assert.equal(reference.path,'examples/reference-library/F09/personagem/reference.mp4');
  assert.equal(reference.sha256,'36e208fd5de66ab3a0d436ee4252a659a30f0f71158a9219adc777d53fa50a8e');
});


test('Vimeo previews use only completed uploads of the exact approved sources', () => {
 const ids=new Set();
 for (const format of catalog.formats) {
  for (const sample of [format,...(format.examples||[])]) {
   if (!sample.vimeo) continue;
   assert.match(sample.vimeo.id,/^\d{1,15}$/);
   assert.equal(sample.vimeo.status,'complete');
   assert.match(sample.vimeo.source_sha256,/^[a-f0-9]{64}$/);
   assert.equal(sample.video,null);
   assert.ok(!ids.has(sample.vimeo.id));ids.add(sample.vimeo.id);
  }
 }
 assert.ok(ids.size>=19);
});
