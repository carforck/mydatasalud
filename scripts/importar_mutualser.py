"""Convierte los extractos de Mutual SER (fuentes/) a src/data/eps.json para la app.
Solo conserva campos clínicos: descarta teléfonos, dirección, correo, barrio, etc.
Valida que todas las filas sean del documento esperado. Uso:
  python3 -I scripts/importar_mutualser.py <carpeta_fuentes> <salida.json> <CC esperada>
"""
import csv, json, sys, hashlib

src, out, cc = sys.argv[1], sys.argv[2], sys.argv[3]
num = lambda s: round(float((s or "0").replace("$", "").replace(",", "") or 0), 2)
TIPO = {"AC": "Consulta", "AP": "Procedimiento", "AM": "Medicamento", "AT": "Otro servicio", "MA": "Medicamento", "AU": "Urgencias", "AH": "Hospitalización"}

r = list(csv.DictReader(open(f"{src}/2026-12-01_mutualser_rips_dtc_2020_2023.csv", encoding="utf-8"), delimiter="|"))
d = list(csv.DictReader(open(f"{src}/2026-12-01_mutualser_dispensacion_dtc_2020_2023.csv", encoding="utf-8")))
assert all(x["NDOCUMENTO"].strip() == cc for x in r), "RIPS: hay filas de otro documento"
assert all(x["identificacion"].strip().lower() == "cc" + cc for x in d), "Dispensación: hay filas de otro documento"

def hid(*p):
    return hashlib.sha1("|".join(p).encode()).hexdigest()[:12]

atenciones = []
for i, x in enumerate(sorted(r, key=lambda x: x["FCDF_FECHA_RIPS"])):
    atenciones.append({
        "id": "eps-a-" + hid(str(i), x["ID"]),
        "fecha": x["FCDF_FECHA_RIPS"][:10],
        "tipo": TIPO.get(x["FCDC_ARCHIVO"].strip(), x["FCDC_ARCHIVO"].strip()),
        "dxCodigo": x["FCDC_DIAGNOSTICO"].strip() or None,
        "dxNombre": x["DIAC_NOMBRE"].strip().capitalize() or None,
        "servicio": x["CLAC_NOMBRE"].strip().capitalize(),
        "procedimiento": (x["PROC_NOMBRE"].strip().capitalize() or None),
        "cups": x["PRODUCTO"].strip() or None,
        "prestador": x["RAZON_SOCIAL"].strip().title(),
        "municipio": x["NOM_MUN_ATE"].strip().title(),
        "cantidad": num(x["FCDV_CANTIDAD"]),
        "valorCop": num(x["FCDV_TOTAL"]),
    })

dispensaciones = []
for i, x in enumerate(sorted(d, key=lambda x: x["Fecha_Entrega"])):
    dispensaciones.append({
        "id": "eps-d-" + hid(str(i), x["Fecha_Entrega"], x["Descripcion"]),
        "fecha": x["Fecha_Entrega"][:10],
        "medicamento": " ".join(x["Descripcion"].split()),
        "cantidad": num(x["Cantidad"]),
        "formulada": num(x["Cantidad_Formulada"]),
        "dispensario": (x["CAF"].strip() if x["CAF"].strip() not in ("", "0") else None),
        "tipo": x["Crónico"].strip(),
        "costoCop": num(x["costo_total"]),
    })

json.dump({"fuente": "Mutual SER EPS — extracto DTC 2020–2023 (2026-12-01)", "atenciones": atenciones, "dispensaciones": dispensaciones},
          open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"OK: {len(atenciones)} atenciones, {len(dispensaciones)} dispensaciones -> {out}")
