#!/usr/bin/env python3
"""Prueba sin red de la logica de direcciones de scripts/sdmx_heal.py (ABS sin version, ISTAT con otros sufijos)."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import sdmx_heal as h
assert h.abs_unversioned("https://data.api.abs.gov.au/rest/data/ABS,LSTOCK_SLAUGHT,1.0.0/all?a=1") == "https://data.api.abs.gov.au/rest/data/ABS,LSTOCK_SLAUGHT/all?a=1"
assert h.abs_unversioned("https://data.api.abs.gov.au/rest/data/ABS,CPI/all") is None
assert h.abs_unversioned("https://example.org/x,1.0.0/") is None
h._ISTAT_FLOWS["ids"] = ["X_DF_A_1", "X_DF_A_10", "X_DF_A_2", "X_DF_B_3"]
u = "https://esploradati.istat.it/SDMXWS/rest/data/IT1,X_DF_A_2/k?s=1"
assert h.istat_candidates(u) == ["https://esploradati.istat.it/SDMXWS/rest/data/IT1,X_DF_A_10/k?s=1", "https://esploradati.istat.it/SDMXWS/rest/data/IT1,X_DF_A_1/k?s=1"], h.istat_candidates(u)
assert h.istat_candidates("https://esploradati.istat.it/SDMXWS/rest/data/IT1,X_DF_Z_1/k") == []
assert h.alternatives("https://example.org/a") == []
print("OK test-sdmx-heal")
