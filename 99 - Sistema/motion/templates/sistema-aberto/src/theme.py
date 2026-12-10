"""Gera comp/theme.css a partir da ID visual escolhida (cores e fontes não pertencem ao formato).

Uso, dentro de jobs/<trabalho>/motion/:   python src/theme.py            (usa "visual_identity" do config.json)
                                          python src/theme.py --id ID03
"""
import argparse, json, shutil, sys
from pathlib import Path

MOT = Path(__file__).resolve().parents[1]
ENGINE = next((p for p in MOT.parents if (p / 'tools/design_catalog.py').is_file()), None)
if ENGINE is None:
    sys.exit('copie este modelo para dentro de "99 - Sistema/jobs/<trabalho>/motion/"')
sys.path.insert(0, str(ENGINE / 'tools'))
from design_catalog import visual_identity

ap = argparse.ArgumentParser(); ap.add_argument('--id', dest='code'); a = ap.parse_args()
config = MOT / 'config.json'
code = a.code or (json.loads(config.read_text()).get('visual_identity') if config.is_file() else None)
identity = visual_identity(ENGINE, code)
P = identity['palette']


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def mix(a, b, n):
    return '#' + ''.join(f'{round(x * (1 - n) + y * n):02x}' for x, y in zip(rgb(a), rgb(b)))


pri = P['primary']
night = mix(pri, '#000000', .91)
ink = mix(pri, '#000000', .82)
lil = mix(pri, '#ffffff', .62)
paper = mix(pri, '#ffffff', .96)
colors = {
    'night': night, 'ink': ink, 'ink2': mix(pri, '#000000', .73), 'ink3': mix(pri, '#000000', .55), 'pri': pri, 'lil': lil, 'paper': paper,
    'paper2': mix(pri, '#ffffff', .91), 'line': mix(pri, '#ffffff', .77), 'ink-soft': mix(pri, '#555555', .55), 'mut': mix(lil, night, .28),
    'red': P.get('error', '#FF5C7A'), 'bad': P.get('error', '#C2185B'), 'green': P.get('success', '#3DDC97'),
}
fonts_dir = MOT / 'comp/assets/fonts'; fonts_dir.mkdir(parents=True, exist_ok=True)
portable = ENGINE / 'assets/fonts/portable'


def face(alias, family, fallback):
    """Um @font-face por arquivo (peso) que a ID traz para a família."""
    found = [(ENGINE / f['path'], f['weight']) for f in identity.get('font_faces', [])
             if f['family'] == family and (ENGINE / f['path']).is_file()]
    if not found:
        print(f'AVISO: a ID {identity["code"]} não traz o arquivo da fonte "{family}"; usando {fallback}')
        found = [(portable / fallback, '100 900')]
    rules = []
    for src, weight in found:
        shutil.copyfile(src, fonts_dir / src.name)
        rules.append(f'@font-face {{ font-family: "{alias}"; src: url("assets/fonts/{src.name}"); font-weight: {weight}; }}')
    return '\n'.join(rules)


css = [f'/* Gerado por src/theme.py a partir da {identity["code"]} ({identity["name"]}). Não editar: troque a ID e gere de novo. */',
       face('VFMain', identity['typography']['headline'], 'manrope-variable.ttf'),
       face('VFMono', identity['typography']['labels'], 'jetbrains-mono-variable.ttf'),
       ':root {']
for name, value in colors.items():
    css.append(f'  --{name}: {value}; --{name}-rgb: {",".join(map(str, rgb(value)))};')
css.append('}')
(MOT / 'comp/theme.css').write_text('\n'.join(css) + '\n', encoding='utf-8')
print(f'comp/theme.css gerado com {identity["code"]} ({identity["name"]}). Confira o contraste num quadro antes de renderizar tudo.')
