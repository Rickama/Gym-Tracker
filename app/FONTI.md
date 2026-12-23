# Fonti degli alimenti

Valori nutrizionali letti il 23 dicembre 2026 dalle fonti pubbliche qui sotto, per 100 g di parte edibile. Nessun valore è stato stimato o scritto a memoria.

- **CREA**, Centro di ricerca Alimenti e Nutrizione, *Tabelle di Composizione degli Alimenti*: `https://www.alimentinutrizione.it/tabelle-nutrizionali/` seguito dal codice della tabella.
- **USDA**, *FoodData Central, SR Legacy* (aprile 2018), per gli alimenti che CREA non riporta: `https://fdc.nal.usda.gov/food-details/` seguito dal codice e da `/nutrients`. I carboidrati disponibili sono quelli totali meno la fibra.

## Criteri

- Crudo e cotto sono voci distinte per pasta, riso, legumi e carne, ciascuna con la propria scheda. Alcuni tagli di carne esistono in una sola forma perché la fonte ha solo quella; il macinato usa per crudo e cotto due voci USDA.
- "tr" (tracce) nella fonte diventa 0. Un valore assente resta "non indicato": riguarda solo la fibra della crema di nocciole e cacao.
- Ogni voce è stata confrontata con l'energia ricalcolata dai macronutrienti. Unico scarto oltre l'8%: i semi di chia (486 kcal nella fonte, circa 440 ricalcolate), per il diverso conteggio della fibra. È stato mantenuto il valore USDA.
- Pesce e frutti di mare sono esclusi per scelta.

## Porzioni e unità

La porzione media delle voci CREA è quella indicata da CREA; piccola e grande sono circa il 60% e il 150%. Eccezioni scelte per l'app, perché il valore della fonte non corrisponde a un piatto: pizza (250 g) e ceci cotti (150 g). Le porzioni delle voci USDA e i pesi di pezzi, fette, cucchiai, cucchiaini e bicchieri sono **stime indicative dell'app**, per questo le quantità così inserite sono segnate come "stimato".

## Prodotti confezionati

Open Food Facts (`https://world.openfoodfacts.org`), dati con licenza ODbL, inseriti dagli utenti e non sempre completi. L'app li legge solo su richiesta. Regole verificate nella documentazione ufficiale: 15 letture di prodotto e 10 ricerche al minuto, nessuna ricerca a ogni lettera. Lettura del prodotto con l'API v3.4; la ricerca per testo usa `/cgi/search.pl`, l'unica a testo libero documentata sul server principale.

## Elenco

| Nell'app | Codice | Nome nella fonte |
|---|---|---|
| Pasta di semola, crudo | CREA 000800 | Pasta di semola |
| Pasta di semola, cotto | CREA 000805 | Pasta di semola, cotta, bollita |
| Pasta integrale, crudo | CREA 000850 | Pasta di semola, integrale |
| Pasta integrale, cotto | CREA 000855 | Pasta di semola, integrale, cotta, bollita |
| Pasta all'uovo secca, crudo | CREA 000870 | Pasta all'uovo, secca |
| Pasta all'uovo secca, cotto | CREA 000871 | Pasta all'uovo, secca, cotta, bollita |
| Tortellini freschi, crudo | CREA 000880 | Tortellini, freschi |
| Tortellini freschi, cotto | CREA 000885 | Tortellini, freschi, cotti |
| Gnocchi di patate, crudo | CREA 006590 | Gnocchi di patate, crudi |
| Gnocchi di patate, cotto | CREA 006591 | Gnocchi di patate, cotti |
| Riso brillato, crudo | CREA 000100 | Riso, brillato |
| Riso brillato, cotto | CREA 000105 | Riso, brillato, cotto, bollito |
| Riso integrale, crudo | CREA 000110 | Riso, integrale |
| Riso integrale, cotto | CREA 000115 | Riso, integrale, cotto, bollito |
| Riso basmati, crudo | CREA 000130 | Riso Basmati, crudo |
| Riso basmati, cotto | CREA 000135 | Riso Basmati, cotto, bollito |
| Farro perlato, crudo | CREA 000020 | Farro perlato, crudo |
| Farro perlato, cotto | CREA 000025 | Farro perlato, cotto, bollito |
| Couscous, crudo | CREA 000045 | Couscous, crudo |
| Couscous, cotto | CREA 000046 | Couscous, cotto |
| Quinoa, crudo | CREA 000096 | Quinoa, cruda |
| Quinoa, cotto | CREA 000097 | Quinoa, cotta, bollita |
| Polenta, crudo | CREA 000075 | Polenta, cruda |
| Polenta, cotto | CREA 000076 | Polenta, cotta |
| Farina di frumento tipo 00 | CREA 000220 | Farina di frumento, tipo 00 |
| Pane bianco | CREA 000530 | Pane bianco |
| Pane integrale | CREA 000550 | Pane di tipo integrale |
| Pane, rosetta | CREA 000560 | Pane formato rosetta |
| Pizza con pomodoro | CREA 000710 | Pizza con pomodoro |
| Pizza con pomodoro e mozzarella | CREA 000720 | Pizza con pomodoro e mozzarella |
| Fette biscottate | CREA 001500 | Fette biscottate |
| Crackers salati | CREA 001020 | Crackers, salati |
| Grissini | CREA 002000 | Grissini |
| Biscotti secchi | CREA 000950 | Biscotti, secchi |
| Biscotti frollini | CREA 000900 | Biscotti, frollini |
| Cornetto | CREA 002500 | Cornetti |
| Corn flakes | CREA 003020 | Corn flakes |
| Fiocchi d'avena | CREA 003030 | Fiocchi d'avena |
| Muesli | CREA 003040 | Muesli |
| Ceci secchi, crudo | CREA 004000 | Ceci, secchi |
| Ceci secchi, cotto | CREA 004005 | Ceci, secchi, cotti, bolliti |
| Ceci in scatola, scolati, cotto | CREA 004010 | Ceci, in scatola, scolati |
| Fagioli borlotti secchi, crudo | CREA 004120 | Fagioli, Borlotti, secchi |
| Fagioli borlotti secchi, cotto | CREA 004125 | Fagioli, Borlotti, secchi, cotti, bolliti |
| Lenticchie secche, crudo | CREA 004500 | Lenticchie, secche |
| Lenticchie secche, cotto | CREA 004505 | Lenticchie, secche, cotte, bollite |
| Lenticchie in scatola, scolate, cotto | CREA 004510 | Lenticchie, in scatola, scolate |
| Piselli freschi, crudo | CREA 004700 | Piselli, freschi |
| Piselli freschi in padella, cotto | CREA 004706 | Piselli, freschi, cotti, in padella |
| Tofu compatto | USDA 172475 | Tofu, raw, firm, prepared with calcium sulfate |
| Carote, crudo | CREA 005150 | Carote, crude |
| Carote, cotto | CREA 005155 | Carote, cotte, bollite |
| Lattuga, crudo | CREA 005410 | Lattuga, fresca |
| Pomodori da insalata, crudo | CREA 006600 | Pomodori, da insalata, freschi |
| Pomodorini ciliegino, crudo | CREA 006650 | Pomodorini ciliegino, freschi |
| Passata di pomodoro | CREA 006670 | Pomodori, passata |
| Pomodori pelati in scatola | CREA 006680 | Pomodori, pelati in scatola |
| Zucchine, crudo | CREA 005730 | Zucchine, crude |
| Zucchine, cotto | CREA 005735 | Zucchine, cotte, bollite |
| Melanzane, crudo | CREA 005500 | Melanzane, crude |
| Melanzane in padella, cotto | CREA 005506 | Melanzane, cotte, in padella |
| Peperoni rossi e gialli, crudo | CREA 005610 | Peperoni, rossi e gialli, crudi |
| Broccoli, crudo | CREA 005110 | Broccolo a testa, crudo |
| Broccoli, cotto | CREA 005105 | Broccolo a testa, cotto, bollito |
| Cavolfiore, crudo | CREA 005160 | Cavolfiore, crudo |
| Cavolfiore, cotto | CREA 005165 | Cavolfiore, cotto, bollito |
| Spinaci, crudo | CREA 005700 | Spinaci, crudi |
| Spinaci, cotto | CREA 005705 | Spinaci, cotti, bolliti |
| Cetrioli, crudo | CREA 005220 | Cetrioli, freschi |
| Fagiolini surgelati, cotto | CREA 004325 | Fagiolini, surgelati, cotti, bolliti |
| Funghi prataioli, crudo | CREA 006000 | Funghi coltivati, prataioli, crudi |
| Funghi prataioli in padella, cotto | CREA 006006 | Funghi coltivati, prataioli, cotti, in padella |
| Cipolle, crudo | CREA 005300 | Cipolle, crude |
| Patate, crudo | CREA 006500 | Patate, crude |
| Patate senza buccia, bollite, cotto | CREA 006515 | Patate, senza buccia, cotte, bollite |
| Patate arrosto, cotto | CREA 006511 | Patate, cotte, arrosto |
| Patate fritte, cotto | CREA 006517 | Patate, fritte |
| Minestrone, cotto | CREA 905010 | Minestrone, cotto |
| Mela con buccia | CREA 007120 | Mele, fresche, con buccia |
| Pera senza buccia | CREA 007260 | Pere, fresche, senza buccia |
| Banana | CREA 007510 | Banane, fresche |
| Arancia | CREA 008000 | Arance, fresche |
| Mandarino | CREA 008060 | Mandarini, freschi |
| Kiwi | CREA 007570 | Kiwi, freschi |
| Pesca senza buccia | CREA 007280 | Pesche, fresche, senza buccia |
| Albicocche | CREA 007000 | Albicocche, fresche |
| Fragole | CREA 007730 | Fragole, fresche |
| Mirtilli | CREA 007760 | Mirtilli, freschi |
| Uva | CREA 007380 | Uva, fresca |
| Cocomero | CREA 007040 | Cocomero, fresco |
| Melone d'estate | CREA 007230 | Melone, d'estate, fresco |
| Ananas | CREA 007460 | Ananas, fresco |
| Avocado | CREA 007490 | Avocado, fresco |
| Succo di arancia fresco | CREA 008010 | Arance succo, fresco |
| Datteri secchi | CREA 007630 | Datteri, secchi |
| Noci secche | CREA 008570 | Noci, secche |
| Mandorle | CREA 008540 | Mandorle dolci, secche |
| Nocciole | CREA 008550 | Nocciole, secche |
| Arachidi tostate | CREA 008500 | Arachidi, tostate |
| Burro d'arachidi | CREA 009010 | Burro d'arachidi |
| Semi di lino | USDA 169414 | Seeds, flaxseed |
| Semi di chia | USDA 170554 | Seeds, chia seeds, dried |
| Petto di pollo, crudo | CREA 106500 | Pollo, petto, crudo |
| Petto di pollo in padella, cotto | CREA 106506 | Pollo, petto, cotto, in padella |
| Sovracoscia di pollo senza pelle, crudo | CREA 106610 | Pollo, sovracoscia, senza pelle, crudo |
| Sovracoscia di pollo senza pelle al forno, cotto | CREA 106613 | Pollo, sovracoscia, senza pelle, cotto, al forno |
| Fesa di tacchino, crudo | CREA 106850 | Tacchino, fesa, crudo |
| Fesa di tacchino al forno, cotto | CREA 106856 | Tacchino, fesa, cotta, al forno |
| Bovino adulto, fesa, crudo | CREA 101160 | Bovino adulto o vitellone, fesa, crudo |
| Bovino adulto, costata, crudo | CREA 101150 | Bovino adulto o vitellone, costata, crudo |
| Vitello, filetto, crudo | CREA 101520 | Vitello, filetto, crudo |
| Vitello, filetto in padella, cotto | CREA 101521 | Vitello, filetto, cotto in padella |
| Bistecca di maiale, crudo | CREA 105230 | Maiale, bistecca, crudo |
| Bistecca di maiale in padella, cotto | CREA 105236 | Maiale, bistecca, cotto, in padella |
| Salsiccia di suino fresca, crudo | CREA 110710 | Salsiccia di suino, fresca |
| Salsiccia di suino fresca in padella, cotto | CREA 110716 | Salsiccia di suino, fresca, cotta, in padella |
| Macinato di manzo, 10% grassi, crudo | USDA 174030 | Beef, ground, 90% lean meat / 10% fat, raw |
| Macinato di manzo, 10% grassi, cotto | USDA 174031 | Beef, ground, 90% lean meat / 10% fat, patty, cooked, broiled |
| Manzo magro, fesa arrosto, cotto | USDA 174007 | Beef, round, top round roast, boneless, separable lean only, trimmed to 0" fat, all grades, cooked, roasted |
| Bresaola della Valtellina IGP | CREA 110020 | Bresaola della Valtellina IGP |
| Prosciutto cotto alta qualità | CREA 110410 | Prosciutto cotto, alta qualità |
| Prosciutto crudo di Parma DOP | CREA 110510 | Prosciutto crudo DOP, di Parma |
| Mortadella Bologna IGP | CREA 110200 | Mortadella Bologna IGP |
| Salame Milano | CREA 110640 | Salame Milano |
| Uovo di gallina intero, crudo | CREA 181100 | Uova di gallina, intero |
| Uovo di gallina alla coque o sodo, cotto | CREA 181105 | Uova di gallina, intero, cotto, alla coque o sodo |
| Uova a frittata o strapazzate, cotto | CREA 181117 | Uova di gallina, intero, cotto, a frittata o strapazzato |
| Albume di uovo, crudo | CREA 182010 | Uova di gallina, albume |
| Latte intero | CREA 135010 | Latte di vacca, pastorizzato, intero |
| Latte parzialmente scremato | CREA 135020 | Latte di vacca, pastorizzato, parzialmente scremato |
| Bevanda di soia | CREA 509010 | Soia, bevanda |
| Yogurt da latte intero | CREA 150010 | Yogurt, da latte intero |
| Yogurt 0% grassi | CREA 150015 | Yogurt, 0% lipidi |
| Yogurt greco da latte intero | CREA 150020 | Yogurt greco, da latte intero |
| Yogurt greco 0% grassi | CREA 150030 | Yogurt greco, 0% lipidi |
| Mozzarella di vacca | CREA 164820 | Mozzarella di vacca |
| Ricotta di vacca | CREA 166820 | Ricotta di vacca |
| Parmigiano Reggiano DOP | CREA 166000 | Parmigiano Reggiano DOP |
| Grana Padano DOP | CREA 162410 | Grana Padano, DOP |
| Fiocchi di formaggio magro | CREA 170010 | Fiocchi di formaggio magro |
| Stracchino | CREA 167250 | Stracchino |
| Formaggio cremoso spalmabile | CREA 162050 | Formaggio cremoso spalmabile |
| Feta | CREA 162000 | Feta |
| Emmenthal | CREA 161610 | Emmenthal |
| Olio extravergine di oliva | CREA 009210 | Olio di oliva extra vergine |
| Burro | CREA 190010 | Burro |
| Maionese | CREA 502760 | Maionese, industriale |
| Cioccolato fondente | CREA 203020 | Cioccolato, fondente |
| Cioccolato al latte | CREA 203010 | Cioccolato, al latte |
| Crema di nocciole e cacao | CREA 203500 | Crema di nocciole e cacao |
| Marmellata | CREA 204500 | Marmellata |
| Miele | CREA 210010 | Miele |
| Zucchero | CREA 201500 | Zucchero, saccarosio |
| Birra chiara | CREA 404010 | Bevanda alcolica, Birra chiara |
| Vino rosso | CREA 405020 | Bevanda alcolica, Vino da pasto rosso |
| Bevanda tipo cola | CREA 401100 | Bevanda tipo cola |
