# Kode GP

Interaktive kodekurser på dansk i Python, JavaScript, SQL og C#. Ingen installation eller byggetrin.

## Start

Du skal have Python 3.8 eller nyere. Mangler du det, så hent det på https://www.python.org/downloads/ (sæt flueben ved "Add to PATH" på Windows).

- **Windows:** dobbeltklik på `start.bat`
- **Mac:** åbn Terminal, skriv `python3 ` med et mellemrum efter, træk `start.py` ind i vinduet, og tryk Enter. `start.command` kan også dobbeltklikkes, men macOS blokerer den første gang, fordi den er hentet fra nettet og ikke er signeret. Tillad den under Systemindstillinger → Anonymitet og sikkerhed → Åbn alligevel
- **Linux eller terminal:** `python3 start.py`

Browseren åbner http://localhost:4321. Bogmærk den. Starter du igen, mens den kører, åbner den bare siden. Stop med Ctrl+C.

Din fremgang ligger i `fremgang.json` i mappen. Den kommer ikke med i Git, så `git pull` rører den ikke. Tag en kopi af filen, hvis du skifter computer.

Uden internet vises siden med computerens egne skrifttyper.

Åbn http://localhost:4321/test.html for at teste, at alle løsninger består.

## Tilføj en lektion

Skriv den i en fil i `kurser/`. `# Navn` starter et kapitel, og `## id | Navn | XP` starter en lektion. id'et begynder med kursets id og må ikke ændres senere, for fremgangen er gemt på det. Derefter kommer teksten og så disse dele:

| Del | Indhold |
|---|---|
| `--- start` | Koden, eleven begynder med |
| `--- sol` | Løsningen |
| `--- test` | `udtryk :: forventet` eller `navn :: udtryk :: forventet` |
| `--- prep` | Kode, der kører før testene |
| `--- foer` | C#: givet kode (klasser, startdata), der vises for eleven og kører først |
| `--- out` | Forventet udskrift |
| `--- need` / `--- forbid` | `regex :: besked` for ting, der skal eller ikke må bruges |
| `--- hint` | Ét hint pr. linje, fra vagt til konkret |
| `--- quiz` | `* rigtigt svar :: hvorfor` og `- forkert svar :: hvorfor` |
| `--- check` | SQL: forespørgsel, der tjekker databasen bagefter |
| `--- ordered` / `--- cols` | SQL: rækkefølge og kolonnenavne skal passe |

Nye kurser og stier tilføjes i `src/kurser.js`. Nye skakåbninger tilføjes i `src/skak/aabninger.js`, hvor hver linje er `træk | forklaring`.

## C# og EF Core er simuleret

`src/motor/csharp-simulator.js` er en lille fortolker, skrevet til kurserne. Den er ikke .NET: den læser et udsnit af C#, giver fejl med de samme koder som compileren, og efterligner EF Core med en database i hukommelsen. Typefejl opdages først, når linjen bliver kørt. SQL'en er skrevet, så den ligner EF Cores, men kan afvige i detaljer. I tests kan `Sql.Siden`, `Sql.Tekst` og `Sql.Nulstil()` bruges til at tælle og læse forespørgsler.

## Koden

| Sted | Indhold |
|---|---|
| `index.html`, `test.html` | Siden og testen af alle løsninger |
| `start.py` (`.bat`, `.command`) | Serveren, der viser siden og gemmer `fremgang.json` |
| `kurser/` | Lektionerne som tekst |
| `src/app.js` | Starter siden og vælger, hvad der vises |
| `src/sider/` | En fil pr. side: sti, kursus, lektion, repetér, legeplads, profil og skak |
| `src/skak/` | Skakåbningerne med teori (`aabninger.js`) og navne (`navne.js`), reglerne, brættet, brikkerne i 3D (`brikker/`, lavet af `lav.mjs`) og computermodstanderen (`taenk.js`, der kører i tråden `computer.js`) |
| `src/motor/` | Baggrundstråden, der kører elevens kode, med en fil pr. sprog |
| `src/` ellers | Det, siderne deler: fremgang, XP, editor, hjælp, fejlforklaringer og udseende |
| `vendor/` | Andres biblioteker |

Filerne i `src/` er almindelige JavaScript-moduler, så der er intet byggetrin. `src/motor/` bruger `importScripts`, fordi bibliotekerne kræver det.

## API-kald er øvelser

`requests` i Python og `HttpClient` i C# sender intet ud på nettet. De taler med `src/motor/api-server.js`, en lille server i hukommelsen på `https://api.kodegp.test`. Den starter forfra ved hver kørsel. Lektionerne om VM-stillingen bruger adressen på det rigtige API, Jolpica, men får en gemt kopi fra `src/motor/f1-stilling.js`. Kun tavlen på forsiden henter fra nettet, og den viser kopien, hvis det ikke lykkes. I C#-tests kan `Api.Antal` og `Api.Nulstil()` bruges til at tælle kald. I Python gør `import _kodesaga` det samme med `antal()` og `nulstil()`.

## Biblioteker

I `vendor/`: Skulpt 1.2.0 (Python), sql.js 1.14.0 (SQLite) og CodeMirror 5.65.18 (editor).
