# Kodesaga

Interaktive kodekurser på dansk i Python, JavaScript, SQL og C#. Ingen installation eller byggetrin.

## Start

Du skal have Python 3.8 eller nyere. Mangler du det, så hent det på https://www.python.org/downloads/ (sæt flueben ved "Add to PATH" på Windows).

- **Windows:** dobbeltklik på `start.bat`
- **Mac:** åbn Terminal, skriv `python3 ` med et mellemrum efter, træk `start.py` ind i vinduet, og tryk Enter. `start.command` kan også dobbeltklikkes, men macOS blokerer den første gang, fordi den er hentet fra nettet og ikke er signeret. Tillad den under Systemindstillinger → Anonymitet og sikkerhed → Åbn alligevel
- **Linux eller terminal:** `python3 start.py`

Browseren åbner http://localhost:4321. Bogmærk den. Starter du igen, mens den kører, åbner den bare siden. Stop med Ctrl+C.

Din fremgang ligger i `fremgang.json` i mappen. Den kommer ikke med i Git, så `git pull` rører den ikke. Tag en kopi af filen, hvis du skifter computer.

AI-mentoren virker kun i udgaven på claude.ai. Hints og fejlforklaringer virker også her. Uden internet vises siden med computerens egne skrifttyper.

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

Nye kurser og stier tilføjes øverst i `kurser.js`.

## C# og EF Core er simuleret

`csharp.js` er en lille fortolker, skrevet til kurserne. Den er ikke .NET: den læser et udsnit af C#, giver fejl med de samme koder som compileren, og efterligner EF Core med en database i hukommelsen. Typefejl opdages først, når linjen bliver kørt. SQL'en er skrevet, så den ligner EF Cores, men kan afvige i detaljer. I tests kan `Sql.Siden`, `Sql.Tekst` og `Sql.Nulstil()` bruges til at tælle og læse forespørgsler.

## Biblioteker

I `vendor/`: Skulpt 1.2.0 (Python), sql.js 1.14.0 (SQLite) og CodeMirror 5.65.18 (editor).
