#!/usr/bin/env python3
"""Pruebas de parse() de scripts/update-hr-diesel.py con textos de notas de la Vlada (recortados).
Caso clave: la nota del 17-nov-2026 cita antes de los precios las primas por litro («0,01 EUR/l za benzinsko gorivo ... 0,02 EUR/l za dizelsko gorivo»);
el parser las tomaba por precios, saltaba el control de rango y abortaba toda la carga (el gasoleo se quedo parado en el 10-nov).
Uso: python3 scripts/test-hr-diesel.py"""
import importlib.util, sys
from pathlib import Path
spec = importlib.util.spec_from_file_location("h", Path(__file__).with_name("update-hr-diesel.py")); h = importlib.util.module_from_spec(spec); spec.loader.exec_module(h)
TAIL = (" Nove cijene iznosit će: 1,56 EUR/l za benzinsko gorivo ( smanjenje 0,05 EUR/l ) 1,82 EUR/l za dizelsko gorivo ( smanjenje 0,03 EUR/l ) 1,32 EUR/l za plavi dizel"
        " ( smanjenje 0,06 EUR/l ) 1,76 EUR/kg UNP za spremnike. Da nema mjera Vlade ... iste bi iznosile: 1,66 EUR/l za benzinsko gorivo 2,06 EUR/l za dizelsko gorivo 1,38 EUR/l za plavi dizel 1,87 EUR/kg za UNP")
OK = 0
def check(name, cond):
    global OK
    print(("ok   " if cond else "FALLA"), name); OK += 0 if cond else 1
# 1) nota normal
n1 = "Vlada je donijela Uredbu. Uredba stupa na snagu 10. studenoga 2026., a ovakav režim vrijedit će 7 dana." + TAIL
check("nota normal", h.parse(n1) == ("2026-11-10", [1.56, 1.82, 1.32], [2.06, 1.38]))
# 2) nota con aviso de trosarina/primas antes de los precios (el fallo real)
n2 = ("Vlada je smanjila trošarinu: 0,01 EUR/l za benzinsko gorivo, 0,02 EUR/l za dizelsko gorivo i 0,00 EUR/l za plavi dizel. "
      "Uredba stupa na snagu 17. studenoga 2026., a ovakav režim vrijedit će 7 dana." + TAIL)
check("aviso de trosarina antes de los precios no cuenta", h.parse(n2) == ("2026-11-17", [1.56, 1.82, 1.32], [2.06, 1.38]))
# 3) nota sin la frase «Nove cijene iznosit će»: se mantiene el comportamiento antiguo (primer valor de cada tipo)
n3 = "Uredba stupa na snagu 3. veljače 2026. 1,50 EUR/l za benzinsko gorivo 1,40 EUR/l za dizelsko gorivo 0,90 EUR/l za plavi dizel Da nema mjera 1,60 EUR/l za dizelsko gorivo 1,00 EUR/l za plavi dizel"
check("sin frase ancla (formato antiguo)", h.parse(n3) == ("2026-02-03", [1.5, 1.4, 0.9], [1.6, 1.0]))
# 4) nota sin precios -> None
check("nota sin precios", h.parse("Vlada je održala sjednicu o proračunu.") is None)
print("TODO BIEN" if not OK else "%d FALLOS" % OK); sys.exit(1 if OK else 0)
