#!/usr/bin/env python3
"""Lee controles explícitos de MASTER_ROADMAP.md y calcula métricas de la edición Ionic."""
from collections import defaultdict
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parent.parent
groups = defaultdict(list)
for line in (root / 'MASTER_ROADMAP.md').read_text().splitlines():
    if not re.match(r'^\| [PVDA]\d{2} \|', line):
        continue
    key, name, implemented, verified, proof = [part.strip() for part in line.strip('|').split('|')]
    assert verified in {'Completo', 'Parcial', 'Pendiente'}, key
    assert implemented in {'Sí', 'No', '—'}, key
    if verified == 'Completo':
        assert proof and all((root / path.strip()).exists() for path in proof.split(', ')), key
    groups[key[0]].append((key, name, implemented == 'Sí', verified == 'Completo'))

assert {group: len(rows) for group, rows in groups.items()} == {'P': 23, 'V': 10, 'D': 6, 'A': 3}
all_controls = [row for rows in groups.values() for row in rows]

def score(rows, index):
    passed = sum(row[index] for row in rows)
    return {'aprobados': passed, 'criterios': len(rows), 'porcentaje': round(100 * passed / len(rows), 1)}

result = {
    'globalVerificable': score(all_controls, 3),
    'implementacionFuncional': score(groups['P'], 2),
    'paridadFuncionalVerificada': score(groups['P'], 3),
    'validacion': score(groups['V'], 3),
    'disenoUX': score(groups['D'], 3),
    'conservacionAcademica': score(groups['A'], 3),
}
print(json.dumps(result, ensure_ascii=False, indent=2))
