"""Corte de antiguedad de las series. Regla (2-ene-2027, pedida por Mario): lo que se mostraba en 2026 se sigue mostrando, con su ano a la vista.
El ano de referencia de los cortes 'ano - N' queda fijo en 2026: el suelo no avanza al cambiar de ano, asi que ninguna serie desaparece solo por el calendario.
Una serie que ya era vieja en 2026 sigue sin entrar."""
import datetime
TOPE = 2026


def ref_year(today=None):
    return min((today or datetime.date.today()).year, TOPE)
