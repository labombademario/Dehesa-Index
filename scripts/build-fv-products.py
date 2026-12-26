#!/usr/bin/env python3
"""Catalogo de frutas, hortalizas y frutos secos -> data/fv-products.json (12-oct-2026, a peticion de Mario: «que todos los cultivos que tenemos esten,
y que esten en la pagina de precios tambien»).
Junta, por producto, lo que ya publican otros pipelines:
- precio semanal por pais y tipo de la Comision Europea (data/eu/fruta.json: ultimo dato, semana anterior y hace un año; €/100 kg -> €/kg);
- precio percibido por el agricultor en España, mensual (MAPA; data/series/ES/*.json, series es-perc-*);
- superficie y produccion por provincia en España (MAPA; data/spain-crops/crops-<grupo>.json, codigo del cultivo).
No descarga nada: solo lee ficheros del repositorio. Lo usan js/precios-fv.js (pestaña «Frutas y hortalizas» de precios.html),
js/producto-hortaliza.js (producto.html?p=<id>) y el buscador. Uso: python3 scripts/build-fv-products.py"""
import datetime, glob, json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data' / 'fv-products.json'
# id, grupo, nombres (es|en|fr|it), familia de la Comision (parts[0] antes de « - »), variante por defecto, serie MAPA, (grupo de cultivos, codigo)
P = [
 ('tomate', 'veg', 'Tomate|Tomato|Tomate|Pomodoro', 'Tomatoes', 'Round', 'es-perc-tomate', ('hortalizas', 'HO2500')),
 ('pimiento', 'veg', 'Pimiento|Pepper|Poivron|Peperone', 'Peppers', None, 'es-perc-pimiento', ('hortalizas', 'HO2610')),
 ('pepino', 'veg', 'Pepino|Cucumber|Concombre|Cetriolo', 'Cucumbers', None, 'es-perc-pepino', ('hortalizas', 'HO2330')),
 ('calabacin', 'veg', 'Calabacín|Courgette|Courgette|Zucchina', 'Courgettes', None, 'es-perc-calabacin', ('hortalizas', 'HO2320')),
 ('berenjena', 'veg', 'Berenjena|Aubergine|Aubergine|Melanzana', 'Egg Plants', None, 'es-perc-berenjena', ('hortalizas', 'HO2400')),
 ('lechuga', 'veg', 'Lechuga|Lettuce|Laitue|Lattuga', 'Lettuces', None, 'es-perc-lechuga', ('hortalizas', 'HO1400')),
 ('escarola', 'veg', 'Escarola|Endive (escarole)|Scarole|Scarola', None, None, 'es-perc-escarola', ('hortalizas', 'HO1520')),
 ('espinaca', 'veg', 'Espinaca|Spinach|Épinard|Spinacio', None, None, 'es-perc-espinaca', ('hortalizas', 'HO1600')),
 ('acelga', 'veg', 'Acelga|Chard|Blette|Bietola', None, None, 'es-perc-acelga', ('hortalizas', 'HO1800')),
 ('col', 'veg', 'Col (repollo)|Cabbage|Chou|Cavolo', 'Cabbage', None, 'es-perc-col-repollo', ('hortalizas', 'HO1110')),
 ('coliflor', 'veg', 'Coliflor|Cauliflower|Chou-fleur|Cavolfiore', 'Cauliflowers', None, 'es-perc-coliflor', ('hortalizas', 'HO3220')),
 ('brocoli', 'veg', 'Brócoli|Broccoli|Brocoli|Broccolo', None, None, 'es-perc-col-broculi', ('hortalizas', 'HO3210')),
 ('alcachofa', 'veg', 'Alcachofa|Artichoke|Artichaut|Carciofo', None, None, 'es-perc-alcachofa', ('hortalizas', 'HO3100')),
 ('esparrago', 'veg', 'Espárrago|Asparagus|Asperge|Asparago', 'Asparagus', None, 'es-perc-esparrago', ('hortalizas', 'HO1200')),
 ('cebolla', 'veg', 'Cebolla|Onion|Oignon|Cipolla', 'Onions', None, 'es-perc-cebolla', ('hortalizas', 'HO4210')),
 ('ajo', 'veg', 'Ajo|Garlic|Ail|Aglio', 'Garlic', None, 'es-perc-ajo-seco', ('hortalizas', 'HO4100')),
 ('puerro', 'veg', 'Puerro|Leek|Poireau|Porro', 'Leeks', None, 'es-perc-puerro', ('hortalizas', 'HO4300')),
 ('zanahoria', 'veg', 'Zanahoria|Carrot|Carotte|Carota', 'Carrots', None, 'es-perc-zanahoria', ('hortalizas', 'HO4500')),
 ('judia-verde', 'veg', 'Judía verde|Green bean|Haricot vert|Fagiolino', 'Beans', None, 'es-perc-judia-verde', ('hortalizas', 'HO5200')),
 ('guisante-verde', 'veg', 'Guisante verde|Green pea|Petit pois|Pisello', None, None, 'es-perc-guisante', ('hortalizas', 'HO5100')),
 ('haba-verde', 'veg', 'Haba verde|Broad bean|Fève|Fava', None, None, 'es-perc-haba-verde', ('hortalizas', 'HO5300')),
 ('champinon', 'veg', 'Champiñón|Mushroom|Champignon|Champignon', 'Cultivated Mushrooms', None, 'es-perc-champinon', ('hortalizas', 'HO7100')),
 ('patata', 'veg', 'Patata|Potato|Pomme de terre|Patata', 'Ware potatoes', None, 'es-perc-patata', ('tuberculos', 'TH1100')),
 ('melon', 'fruit', 'Melón|Melon|Melon|Melone', 'Melons', None, 'es-perc-melon', ('hortalizas', 'HO2200')),
 ('sandia', 'fruit', 'Sandía|Watermelon|Pastèque|Anguria', 'Water Melons', None, 'es-perc-sandia', ('hortalizas', 'HO2100')),
 ('fresa', 'fruit', 'Fresa|Strawberry|Fraise|Fragola', 'Strawberries', None, 'es-perc-freson', ('hortalizas', 'HO6000')),
 ('manzana', 'fruit', 'Manzana|Apple|Pomme|Mela', 'Apples', None, 'es-perc-manzana-para-consumo-fresco', ('frutales', 'NC1100')),
 ('pera', 'fruit', 'Pera|Pear|Poire|Pera', 'Pears', None, 'es-perc-pera-para-consumo-fresco', ('frutales', 'NC1200')),
 ('melocoton', 'fruit', 'Melocotón|Peach|Pêche|Pesca', 'Peaches', None, 'es-perc-melocoton-total-para-consumo-fresco', ('frutales', 'NC2100')),
 ('nectarina', 'fruit', 'Nectarina|Nectarine|Nectarine|Nettarina', 'Nectarines', None, None, ('frutales', 'NC2200')),
 ('albaricoque', 'fruit', 'Albaricoque|Apricot|Abricot|Albicocca', 'Apricots', None, 'es-perc-albaricoque-para-consumo-fresco', ('frutales', 'NC2300')),
 ('cereza', 'fruit', 'Cereza|Cherry|Cerise|Ciliegia', 'Cherries', None, 'es-perc-cereza', ('frutales', 'NC2420')),
 ('ciruela', 'fruit', 'Ciruela|Plum|Prune|Susina', 'Plums', None, 'es-perc-ciruela', ('frutales', 'NC2500')),
 ('uva-mesa', 'fruit', 'Uva de mesa|Table grape|Raisin de table|Uva da tavola', 'Table Grapes', None, 'es-perc-uva-de-mesa', ('vinedo', 'VI1200')),
 ('kiwi', 'fruit', 'Kiwi|Kiwifruit|Kiwi|Kiwi', 'Kiwis Hayward', None, None, ('frutales', 'NC3200')),
 ('aguacate', 'fruit', 'Aguacate|Avocado|Avocat|Avocado', 'Avocados', None, 'es-perc-aguacate', ('frutales', 'NC3300')),
 ('platano', 'fruit', 'Plátano|Banana|Banane|Banana', 'Bananas', None, 'es-perc-platano', ('frutales', 'NC3400')),
 ('naranja', 'fruit', 'Naranja|Orange|Orange|Arancia', 'Oranges', None, 'es-perc-naranja-consumo-en-fresco', ('citricos', 'CI1000')),
 ('mandarina', 'fruit', 'Mandarina|Mandarin|Mandarine|Mandarino', 'Mandarins', None, 'es-perc-mandarina-total', ('citricos', 'CI3000')),
 ('clementina', 'fruit', 'Clementina|Clementine|Clémentine|Clementina', 'Clementines', None, None, ('citricos', 'CI3200')),
 ('satsuma', 'fruit', 'Satsuma|Satsuma|Satsuma|Satsuma', 'Satsumas', None, None, ('citricos', 'CI3100')),
 ('limon', 'fruit', 'Limón|Lemon|Citron|Limone', 'Lemons', None, 'es-perc-limon', ('citricos', 'CI4000')),
 ('nispero', 'fruit', 'Níspero|Loquat|Nèfle du Japon|Nespola', None, None, 'es-perc-nispero', ('frutales', 'NC1400')),
 ('higo', 'fruit', 'Higo y breva|Fig|Figue|Fico', None, None, 'es-perc-higos-y-brevas', ('frutales', 'NC3100')),
 ('chirimoya', 'fruit', 'Chirimoya|Cherimoya|Chérimole|Cherimoya', None, None, 'es-perc-chirimoya', ('frutales', 'NC3511')),
 ('mango', 'fruit', 'Mango|Mango|Mangue|Mango', None, None, 'es-perc-mango', ('frutales', 'NC3516')),
 ('caqui', 'fruit', 'Caqui|Persimmon|Kaki|Cachi', None, None, 'es-perc-caqui', ('frutales', 'NC3517')),
 ('granada', 'fruit', 'Granada|Pomegranate|Grenade|Melagrana', None, None, 'es-perc-granada', ('frutales', 'NC3513')),
 ('papaya', 'fruit', 'Papaya|Papaya|Papaye|Papaya', None, None, 'es-perc-papaya', ('frutales', 'NC3518')),
 ('pina', 'fruit', 'Piña|Pineapple|Ananas|Ananas', None, None, 'es-perc-pina-tropical', None),
 ('almendra', 'nut', 'Almendra|Almond|Amande|Mandorla', None, None, 'es-perc-almendra', ('frutales', 'NC5100')),
 ('avellana', 'nut', 'Avellana|Hazelnut|Noisette|Nocciola', None, None, 'es-perc-avellana-negretta', ('frutales', 'NC5300')),
 ('nuez', 'nut', 'Nuez|Walnut|Noix|Noce', None, None, None, None),
 ('pistacho', 'nut', 'Pistacho|Pistachio|Pistache|Pistacchio', None, None, None, None),
 ('pecana', 'nut', 'Nuez pecana|Pecan|Noix de pécan|Noce pecan', None, None, None, None),
 ('arandano', 'fruit', 'Arándano|Blueberry|Myrtille|Mirtillo', None, None, None, None),
 ('frambuesa', 'fruit', 'Frambuesa|Raspberry|Framboise|Lampone', None, None, None, None),
 ('mora', 'fruit', 'Mora|Blackberry|Mûre|Mora', None, None, None, None),
 ('grosella', 'fruit', 'Grosella|Currant|Groseille|Ribes', None, None, None, None),
 ('grosella-espinosa', 'fruit', 'Grosella espinosa|Gooseberry|Groseille à maquereau|Uva spina', None, None, None, None),
 ('ruibarbo', 'veg', 'Ruibarbo|Rhubarb|Rhubarbe|Rabarbaro', None, None, None, None),
 ('remolacha', 'veg', 'Remolacha de mesa|Beetroot|Betterave rouge|Barbabietola rossa', None, None, None, None),
 ('col-de-bruselas', 'veg', 'Col de Bruselas|Brussels sprout|Chou de Bruxelles|Cavolo di Bruxelles', None, None, None, None),
 ('apio', 'veg', 'Apio|Celery|Céleri|Sedano', None, None, None, None),
 ('apionabo', 'veg', 'Apionabo|Celeriac|Céleri-rave|Sedano rapa', None, None, None, None),
 ('chirivia', 'veg', 'Chirivía|Parsnip|Panais|Pastinaca', None, None, None, None),
 ('colinabo', 'veg', 'Colinabo|Swede|Rutabaga|Rapa svedese', None, None, None, None),
 ('nabo', 'veg', 'Nabo|Turnip|Navet|Rapa', None, None, None, None),
 ('maiz-dulce', 'veg', 'Maíz dulce|Sweetcorn|Maïs doux|Mais dolce', None, None, None, None),
 ('col-rizada', 'veg', 'Col rizada (kale)|Kale|Chou frisé|Cavolo riccio', None, None, None, None),
 ('pak-choi', 'veg', 'Pak choi|Pak choi|Pak-choï|Pak choi', None, None, None, None),
 ('rucula', 'veg', 'Rúcula|Rocket|Roquette|Rucola', None, None, None, None),
 ('cilantro', 'veg', 'Cilantro|Coriander|Coriandre|Coriandolo', None, None, None, None),
 ('col-china', 'veg', 'Col china|Chinese leaf|Chou chinois|Cavolo cinese', None, None, None, None),
 ('arandano-rojo', 'fruit', 'Arándano rojo|Cranberry|Canneberge|Mirtillo rosso', None, None, None, None),
]
# Codigo de aduana (HS 2022) de cada producto para el comercio exterior (Comext). «a-b» = suma de codigos. n = aviso cuando el codigo mezcla productos.
# Sin codigo propio (acelga, nispero, chirimoya, granada...) no hay bloque de comercio.
HS = {'tomate': {'c': '070200'}, 'pimiento': {'c': '070960', 'n': {'es': 'incluye otros frutos de Capsicum y Pimenta', 'en': 'includes other Capsicum and Pimenta fruit', 'fr': 'inclut les autres fruits des genres Capsicum et Pimenta', 'it': 'comprende altri frutti di Capsicum e Pimenta'}}, 'pepino': {'c': '070700', 'n': {'es': 'incluye pepinillos', 'en': 'includes gherkins', 'fr': 'inclut les cornichons', 'it': 'comprende i cetriolini'}}, 'calabacin': {'c': '070993', 'n': {'es': 'el código reúne calabazas, calabacines y similares', 'en': 'the code covers pumpkins, squash and courgettes', 'fr': 'le code réunit citrouilles, courges et courgettes', 'it': 'il codice riunisce zucche e zucchine'}}, 'berenjena': {'c': '070930'}, 'lechuga': {'c': '070511-070519'}, 'escarola': {'c': '070529', 'n': {'es': 'incluye otras achicorias, sin la endibia witloof', 'en': 'covers other chicory, not witloof', 'fr': 'autres chicorées, hors endive witloof', 'it': 'altre cicorie, esclusa la witloof'}}, 'espinaca': {'c': '070970'}, 'col': {'c': '070490', 'n': {'es': 'incluye otras coles (rizada, lombarda…)', 'en': 'includes other brassicas (kale, red cabbage…)', 'fr': 'inclut d’autres choux', 'it': 'comprende altri cavoli'}}, 'coliflor': {'c': '070410', 'n': {'es': 'coliflor y brécol juntos', 'en': 'cauliflower and broccoli together', 'fr': 'chou-fleur et brocoli ensemble', 'it': 'cavolfiore e broccoli insieme'}}, 'brocoli': {'c': '070410', 'n': {'es': 'coliflor y brécol juntos', 'en': 'cauliflower and broccoli together', 'fr': 'chou-fleur et brocoli ensemble', 'it': 'cavolfiore e broccoli insieme'}}, 'alcachofa': {'c': '070991'}, 'esparrago': {'c': '070920'}, 'cebolla': {'c': '070310', 'n': {'es': 'cebollas y chalotes', 'en': 'onions and shallots', 'fr': 'oignons et échalotes', 'it': 'cipolle e scalogni'}}, 'ajo': {'c': '070320'}, 'puerro': {'c': '070390', 'n': {'es': 'incluye otras hortalizas aliáceas', 'en': 'includes other alliaceous vegetables', 'fr': 'inclut d’autres légumes alliacés', 'it': 'comprende altri ortaggi agliacei'}}, 'zanahoria': {'c': '070610', 'n': {'es': 'zanahorias y nabos', 'en': 'carrots and turnips', 'fr': 'carottes et navets', 'it': 'carote e navoni'}}, 'judia-verde': {'c': '070820'}, 'guisante-verde': {'c': '070810'}, 'champinon': {'c': '070951', 'n': {'es': 'setas del género Agaricus', 'en': 'mushrooms of the genus Agaricus', 'fr': 'champignons du genre Agaricus', 'it': 'funghi del genere Agaricus'}}, 'patata': {'c': '0701'}, 'melon': {'c': '080719'}, 'sandia': {'c': '080711'}, 'fresa': {'c': '081010'}, 'manzana': {'c': '080810'}, 'pera': {'c': '080830'}, 'melocoton': {'c': '080930', 'n': {'es': 'melocotones y nectarinas juntos', 'en': 'peaches and nectarines together', 'fr': 'pêches et nectarines ensemble', 'it': 'pesche e nettarine insieme'}}, 'nectarina': {'c': '080930', 'n': {'es': 'melocotones y nectarinas juntos', 'en': 'peaches and nectarines together', 'fr': 'pêches et nectarines ensemble', 'it': 'pesche e nettarine insieme'}}, 'albaricoque': {'c': '080910'}, 'cereza': {'c': '080929', 'n': {'es': 'sin las guindas (cerezas ácidas)', 'en': 'sour cherries not included', 'fr': 'hors griottes', 'it': 'escluse le amarene'}}, 'ciruela': {'c': '080940', 'n': {'es': 'ciruelas y endrinas', 'en': 'plums and sloes', 'fr': 'prunes et prunelles', 'it': 'prugne e prugnole'}}, 'uva-mesa': {'c': '080610'}, 'kiwi': {'c': '081050'}, 'aguacate': {'c': '080440'}, 'platano': {'c': '080390', 'n': {'es': 'sin el plátano macho', 'en': 'plantains not included', 'fr': 'hors plantains', 'it': 'esclusi i plantani'}}, 'naranja': {'c': '080510'}, 'mandarina': {'c': '080521', 'n': {'es': 'incluye satsumas; las clementinas van aparte', 'en': 'includes satsumas; clementines are separate', 'fr': 'inclut les satsumas ; les clémentines à part', 'it': 'comprende i satsuma; clementine a parte'}}, 'clementina': {'c': '080522'}, 'satsuma': {'c': '080521', 'n': {'es': 'el código es el de las mandarinas en conjunto', 'en': 'the code is the one for mandarins as a whole', 'fr': 'le code couvre l’ensemble des mandarines', 'it': 'il codice copre tutti i mandarini'}}, 'limon': {'c': '080550', 'n': {'es': 'limones y limas', 'en': 'lemons and limes', 'fr': 'citrons et limes', 'it': 'limoni e lime'}}, 'higo': {'c': '080420', 'n': {'es': 'frescos y secos', 'en': 'fresh and dried', 'fr': 'fraîches et sèches', 'it': 'freschi e secchi'}}, 'mango': {'c': '080450', 'n': {'es': 'el código reúne mangos, guayabas y mangostanes', 'en': 'the code covers mangoes, guavas and mangosteens', 'fr': 'mangues, goyaves et mangoustans', 'it': 'mango, guaiave e mangostani'}}, 'caqui': {'c': '081070'}, 'pina': {'c': '080430', 'n': {'es': 'frescas y secas', 'en': 'fresh and dried', 'fr': 'frais et secs', 'it': 'freschi e secchi'}}, 'papaya': {'c': '080720'}, 'almendra': {'c': '080211-080212', 'n': {'es': 'con y sin cáscara', 'en': 'in shell and shelled', 'fr': 'en coque et décortiquées', 'it': 'con guscio e sgusciate'}}, 'avellana': {'c': '080221-080222', 'n': {'es': 'con y sin cáscara', 'en': 'in shell and shelled', 'fr': 'en coque et décortiquées', 'it': 'con guscio e sgusciate'}}, 'nuez': {'c': '080231-080232', 'n': {'es': 'con y sin cáscara', 'en': 'in shell and shelled', 'fr': 'en coque et décortiquées', 'it': 'con guscio e sgusciate'}}, 'pistacho': {'c': '080251-080252', 'n': {'es': 'con y sin cáscara', 'en': 'in shell and shelled', 'fr': 'en coque et décortiquées', 'it': 'con guscio e sgusciate'}}, 'arandano': {'c': '081040', 'n': {'es': 'el código reúne arándanos azules, rojos y otros Vaccinium', 'en': 'the code covers blueberries, cranberries and other Vaccinium', 'fr': 'myrtilles, canneberges et autres Vaccinium', 'it': 'mirtilli e altri Vaccinium'}}, 'arandano-rojo': {'c': '081040', 'n': {'es': 'el código reúne arándanos azules, rojos y otros Vaccinium', 'en': 'the code covers blueberries, cranberries and other Vaccinium', 'fr': 'myrtilles, canneberges et autres Vaccinium', 'it': 'mirtilli e altri Vaccinium'}}, 'frambuesa': {'c': '081020', 'n': {'es': 'el código reúne frambuesas, moras y similares', 'en': 'the code covers raspberries, blackberries and similar', 'fr': 'framboises, mûres et similaires', 'it': 'lamponi, more e simili'}}, 'mora': {'c': '081020', 'n': {'es': 'el código reúne frambuesas, moras y similares', 'en': 'the code covers raspberries, blackberries and similar', 'fr': 'framboises, mûres et similaires', 'it': 'lamponi, more e simili'}}, 'grosella': {'c': '081030', 'n': {'es': 'grosellas y grosellas espinosas juntas', 'en': 'currants and gooseberries together', 'fr': 'groseilles et groseilles à maquereau', 'it': 'ribes e uva spina insieme'}}, 'grosella-espinosa': {'c': '081030', 'n': {'es': 'grosellas y grosellas espinosas juntas', 'en': 'currants and gooseberries together', 'fr': 'groseilles et groseilles à maquereau', 'it': 'ribes e uva spina insieme'}}, 'col-de-bruselas': {'c': '070420'}, 'apio': {'c': '070940'}, 'remolacha': {'c': '070690', 'n': {'es': 'el código reúne remolacha de mesa, apionabo, rábanos y otras raíces', 'en': 'the code covers beetroot, celeriac, radishes and other roots', 'fr': 'betteraves, céleri-rave, radis et autres racines', 'it': 'barbabietole, sedano rapa, ravanelli e altre radici'}}, 'apionabo': {'c': '070690', 'n': {'es': 'el código reúne remolacha de mesa, apionabo, rábanos y otras raíces', 'en': 'the code covers beetroot, celeriac, radishes and other roots', 'fr': 'betteraves, céleri-rave, radis et autres racines', 'it': 'barbabietole, sedano rapa, ravanelli e altre radici'}}}

# Precio ANUAL al productor por pais (nueces y pistachos no tienen cotizacion semanal con licencia clara). Se copian series ya publicadas, sin cambiar valores:
# (pais, fichero, id de la serie, fuente del registro de licencias, enlace a la fuente). Ultimos 15 anyos.
ANNUAL = {
 'nuez': [('US', 'data/us-nass-extra-stats.json', 'us-nass-x-walnuts-english-price-received-usd-short-ton', 'usda_nass', 'https://quickstats.nass.usda.gov/'),
          ('AT', 'data/austria-stats.json', 'at-crop-06194110', 'eurostat', 'https://ec.europa.eu/eurostat/databrowser/view/apri_ap_crpouta'),
          ('IT', 'data/italy-eurostat-stats.json', 'it-es-crop-06194110', 'eurostat', 'https://ec.europa.eu/eurostat/databrowser/view/apri_ap_crpouta'),
          ('PT', 'data/portugal-eurostat-stats.json', 'pt-es-crop-06194110', 'eurostat', 'https://ec.europa.eu/eurostat/databrowser/view/apri_ap_crpouta'),
          ('HU', 'data/hu-ksh-stats.json', 'hu-ksh-a0020-walnuts-in-shell-weight', 'ksh_hu', 'https://www.ksh.hu/stadat_eng')],
 'pistacho': [('US', 'data/us-nass-extra-stats.json', 'us-nass-x-pistachios-price-received-usd-lb', 'usda_nass', 'https://quickstats.nass.usda.gov/')],
 'pecana': [('US', 'data/us-nass-extra-stats.json', 'us-nass-x-pecans-price-received-usd-lb', 'usda_nass', 'https://quickstats.nass.usda.gov/')],
 'arandano-rojo': [('US', 'data/us-nass-extra-stats.json', 'us-nass-x-cranberries-price-received-usd-barrel', 'usda_nass', 'https://quickstats.nass.usda.gov/')],
 # arandano: dos series del mismo pais; la etiqueta (es|en|fr|it) distingue el tipo
 'arandano': [('US', 'data/us-nass-extra-stats.json', 'us-nass-x-blueberries-tame-price-received-usd-lb', 'usda_nass', 'https://quickstats.nass.usda.gov/', 'cultivado|cultivated|cultivée|coltivato'),
              ('US', 'data/us-nass-extra-stats.json', 'us-nass-x-blueberries-wild-price-received-usd-lb', 'usda_nass', 'https://quickstats.nass.usda.gov/', 'silvestre|wild|sauvage|selvatico')],
}
UNITS = {'USD/short ton': 'USD/short ton', 'USD/lb': 'USD/lb', 'USD/barrel': 'USD/barrel', 'EUR per 100 kg': 'EUR/100 kg', 'HUF/kilogramme': 'HUF/kg'}
# Precio mayorista semanal del Reino Unido (Defra, Inglaterra y Gales): producto -> prefijos de las series de data/uk-fv-stats.json que se muestran en su ficha.
# La ficha lee la serie directamente de ese fichero (se actualiza solo); aqui solo se guarda cuales y como se llaman.
UK = {'manzana': ['apples-'], 'pera': ['pears-'], 'cereza': ['cherries-'], 'ciruela': ['plums-'], 'fresa': ['strawberries-'], 'arandano': ['blueberries-'], 'esparrago': ['asparagus-'],
 'haba-verde': ['beans-broad'], 'judia-verde': ['beans-dwarf'], 'col': ['cabbage-'], 'brocoli': ['calabrese-'], 'pimiento': ['capsicum-'], 'zanahoria': ['carrots-'], 'coliflor': ['cauliflower-'],
 'puerro': ['leeks-'], 'lechuga': ['lettuce-'], 'cebolla': ['onion-'], 'guisante-verde': ['peas-'], 'espinaca': ['spinach-'], 'tomate': ['tomatoes-'], 'calabacin': ['courgettes-'], 'pepino': ['cucumbers-'],
 'frambuesa': ['raspberries-'], 'mora': ['blackberries-'], 'grosella': ['currants-'], 'grosella-espinosa': ['gooseberries-'], 'ruibarbo': ['rhubarb-'], 'remolacha': ['beetroot-'],
 'col-de-bruselas': ['brussels-sprouts-'], 'apio': ['celery-'], 'apionabo': ['celeriac-'], 'chirivia': ['parsnips-'], 'colinabo': ['swede-'], 'nabo': ['turnip-'], 'maiz-dulce': ['sweetcorn-'],
 'col-rizada': ['curly-kale-'], 'pak-choi': ['pak-choi-'], 'rucula': ['rocket-'], 'cilantro': ['coriander-'], 'col-china': ['chinese-leaf-']}
def uk_series(pid, ukst, ukv):
    pre = ['uk-fv-' + x for x in UK.get(pid, [])]
    c = [s for s in ukst if any(s['id'].startswith(x) for x in pre) and len([q for q in s['points'] if q[1] is not None]) > 8]
    if not c: return None
    c.sort(key=lambda s: (s['latestPeriod'] or '', len(s['points'])), reverse=True)
    ref = c[0]['latestPeriod']
    c = [s for s in c if (s['latestPeriod'] or '') >= str(int(ref[:4]) - 1) + ref[4:]][:3]   # solo las publicadas en el último año
    out = []
    for s in c:
        n = ukv.get(s['id'], {}).get('n')
        lab = None
        if n and ' · ' in n[0]: lab = dict(zip(['es', 'en', 'fr', 'it'], [x.split(' · ', 1)[1] for x in n]))
        o = {'id': s['id'], 'unit': s['unit']}
        if lab: o['label'] = lab
        out.append(o)
    return out
def annual(pid):
    out = []
    for cc, f, sid, src, url, *lab in ANNUAL[pid]:
        d = json.loads((ROOT / f).read_text(encoding='utf-8'))
        s = [x for x in d['countries'][cc]['series'] if x['id'] == sid]
        if not s: raise SystemExit('serie anual no encontrada: %s' % sid)
        s = s[0]; pts = [[str(a), b] for a, b in s['points'] if b is not None][-15:]
        if s['unit'] not in UNITS: raise SystemExit('unidad sin traducir: %s' % s['unit'])
        o = {'cc': cc, 'id': sid, 'unit': UNITS[s['unit']], 'src': src, 'url': url, 'pts': pts}
        if lab: o['label'] = dict(zip(['es', 'en', 'fr', 'it'], lab[0].split('|')))
        out.append(o)
    return out
# icono de cada producto (el más parecido que existe; si no hay, un círculo del color de la fruta)
EMOJI = {"tomate": "🍅", "pimiento": "🫑", "pepino": "🥒", "calabacin": "🥒", "berenjena": "🍆", "lechuga": "🥬", "escarola": "🥬", "espinaca": "🥬", "acelga": "🥬", "col": "🥬", "coliflor": "🥦", "brocoli": "🥦", "alcachofa": "🌿", "esparrago": "🌱", "cebolla": "🧅", "ajo": "🧄", "puerro": "🌱", "zanahoria": "🥕", "judia-verde": "🫛", "guisante-verde": "🫛", "haba-verde": "🫛", "champinon": "🍄", "patata": "🥔", "melon": "🍈", "sandia": "🍉", "fresa": "🍓", "manzana": "🍎", "pera": "🍐", "melocoton": "🍑", "nectarina": "🍑", "albaricoque": "🍑", "cereza": "🍒", "ciruela": "🟣", "uva-mesa": "🍇", "kiwi": "🥝", "aguacate": "🥑", "platano": "🍌", "naranja": "🍊", "mandarina": "🍊", "clementina": "🍊", "satsuma": "🍊", "limon": "🍋", "nispero": "🟠", "higo": "🟣", "chirimoya": "🍈", "mango": "🥭", "caqui": "🟠", "granada": "🔴", "papaya": "🥭", "pina": "🍍", "almendra": "🌰", "pecana": "🌰", "arandano": "🫐", "avellana": "🌰"}
# desglose extra del tomate en la ficha (fresco / industria / invernadero)
EXTRA = {'tomate': {'fresh': 'HO2510', 'ind': 'HO2520', 'glass': 'HO2512'}}
STAGE = {'Ex-packaging station price': 'pack', 'Farmgate price': 'farm', 'Retail buying price': 'retail'}
SORD = ['pack', 'farm', 'retail']
def fam_of(p0):
    f = p0.split(' - ')[0].split(' – ')[0].split(',')[0].strip()
    return f
def var_of(p0):
    return p0.split(' - ', 1)[1].strip() if ' - ' in p0 else 'All types and varieties'
def var_rank(v, default):
    if default and v == default: return 0
    if v.startswith('All types and varieties'): return 1
    if v.startswith('National weighted average'): return 2
    return 3
def main():
    fr = json.loads((ROOT / 'data' / 'eu' / 'fruta.json').read_text(encoding='utf-8'))
    # series de la Comision por familia
    fams = {}
    for s in fr['series']:
        f = fam_of(s['parts'][0]); st = STAGE.get(s['parts'][1])
        if not st: continue
        fams.setdefault(f, []).append({'id': s['id'], 'variant': var_of(s['parts'][0]), 'stage': st, 'regions': s['regions']})
    # series del MAPA (precio percibido)
    perc = {}
    for f in sorted(glob.glob(str(ROOT / 'data' / 'series' / 'ES' / '*.json'))):
        try: d = json.loads(Path(f).read_text(encoding='utf-8'))
        except Exception: continue
        for s in d.get('series', []):
            if str(s.get('id', '')).startswith('es-perc-') and s.get('points'): perc[s['id']] = (Path(f).relative_to(ROOT).as_posix(), s)
    # cultivos del MAPA
    crops = {}
    for g in set(x[6][0] for x in P if x[6]):
        try: d = json.loads((ROOT / 'data' / 'spain-crops' / ('crops-%s.json' % g)).read_text(encoding='utf-8'))
        except Exception: continue
        camps = sorted(d.get('campaigns', {}))
        if camps: crops[g] = (camps[-1], {c['c']: c for c in d['campaigns'][camps[-1]]['crops']}, d['campaigns'][camps[-1]].get('status'))
    used = set(); out = []; ccs = set()
    ukst = json.loads((ROOT / 'data' / 'uk-fv-stats.json').read_text(encoding='utf-8'))['countries']['UK']['series']
    ukv = {i['id']: i for i in json.loads((ROOT / 'data' / 'views' / 'fv-uk.json').read_text(encoding='utf-8'))['items']}
    for pid, grp, names, fam, dvar, pc, cr in P:
        nm = dict(zip(['es', 'en', 'fr', 'it'], names.split('|')))
        doc = {'id': pid, 'group': grp, 'name': nm, 'emoji': EMOJI.get(pid, '')}
        series = fams.get(fam, []) if fam else []
        if fam and not series: raise SystemExit('familia sin series: %s' % fam)
        if series:
            used.add(fam)
            doc['eu'] = {'family': fam, 'series': [{'id': s['id'], 'variant': s['variant'], 'stage': s['stage']} for s in series]}
            # por pais: la variante por defecto (o «todos los tipos») y la fase de venta mas cercana al origen con dato
            best = {}
            for s in series:
                for r in s['regions']:
                    if not r.get('last'): continue
                    key = (var_rank(s['variant'], dvar), SORD.index(s['stage']), -(r.get('n') or 0))
                    if r['c'] not in best or key < best[r['c']][0]: best[r['c']] = (key, s, r)
            lat = {}
            for c, (k, s, r) in best.items():
                ccs.add(c)
                lat[c] = {'d': r['last'][0], 'v': round(r['last'][1] / 100, 4), 'p': round(r['prev'][1] / 100, 4) if r.get('prev') else None, 'pd': r['prev'][0] if r.get('prev') else None,
                          'y': round(r['yoy'][1] / 100, 4) if r.get('yoy') else None, 'variant': s['variant'], 'stage': s['stage'], 'series': s['id']}
            doc['eu']['latest'] = lat
        if pc:
            if pc not in perc: raise SystemExit('serie del MAPA no encontrada: %s' % pc)
            f, s = perc[pc]; pts = s['points']; last = pts[-1]
            ly = [p for p in pts if p[0] == '%d%s' % (int(last[0][:4]) - 1, last[0][4:])]
            doc['perc'] = {'file': f, 'id': pc, 'm': last[0], 'v': round(last[1] / 100, 4), 'y': round(ly[0][1] / 100, 4) if ly else None, 'first': pts[0][0]}
        if cr and cr[0] in crops and cr[1] in crops[cr[0]][1]:
            camp, cc, status = crops[cr[0]]; c = cc[cr[1]]
            doc['crops'] = {'group': cr[0], 'code': cr[1], 'campaign': camp, 'status': status, 'area': c['t'][0], 'production': c['t'][4]}
            if pid in EXTRA: doc['crops']['extra'] = EXTRA[pid]
        if pid in HS: doc['hs'] = HS[pid]
        if pid in ANNUAL: doc['annual'] = annual(pid)
        u = uk_series(pid, ukst, ukv)
        if u: doc['uk'] = u
        out.append(doc)
    left = sorted(set(fams) - used)
    if left: print('AVISO familias de la Comision sin producto:', left)
    res = {'schemaVersion': 1, 'generatedAt': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'unit': '€/kg', 'epoch': fr.get('epoch', '2000-01-01'),
           'note': 'Precios de la Comision Europea (semanal, por pais) y del MAPA (precio percibido, mensual, España) convertidos de €/100 kg a €/kg. stage: pack = salida de almacen de confeccion, farm = en finca, retail = compra del minorista.',
           'countries': sorted(ccs), 'products': out}
    OUT.write_text(json.dumps(res, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    # mapa del sitio: las fichas ya NO van aqui (producto?p=<id>): su pagina indexable es la estatica de scripts/build-fv-pages.mjs, que la ficha declara como canonical.
    # Se quita el bloque antiguo si sigue en el mapa.
    sm = (ROOT / 'sitemap.xml').read_text(encoding='utf-8'); A, B = '  <!-- fv-fichas:start -->\n', '\n  <!-- fv-fichas:end -->\n'
    if A in sm and B in sm: i = sm.index(A); j = sm.index(B) + len(B); sm = sm[:i] + sm[j:]; (ROOT / 'sitemap.xml').write_text(sm, encoding='utf-8')
    print('fv-products.json: %d productos (%d con precio de la Comision, %d con precio del MAPA, %d con cultivo), %d paises' % (
        len(out), sum(1 for x in out if 'eu' in x), sum(1 for x in out if 'perc' in x), sum(1 for x in out if 'crops' in x), len(ccs)))
if __name__ == '__main__': main()
