// Kurser, stier og SQL-kursernes data. Lektionerne ligger i kurser/<fil>.txt - formatet er beskrevet i README.md.
export const KURSER = [
  { id: 'py', fil: 'python', navn: 'Lær Python', kort: 'Python', sprog: 'py', om: 'Fra den første linje til programmer, der henter data fra et API. Begynd her, hvis du aldrig har kodet.' },
  { id: 'oop', fil: 'oop', navn: 'Objekter i Python', kort: 'Objekter', sprog: 'py', om: 'Klasser, indkapsling, arv og polymorfi. Lær at holde styr på større programmer.' },
  { id: 'fp', fil: 'fp', navn: 'Funktionel Python', kort: 'Funktioner', sprog: 'py', om: 'Rene funktioner, comprehensions og closures. Skriv kode med færre overraskelser.' },
  { id: 'al', fil: 'algo', navn: 'Algoritmer', kort: 'Algoritmer', sprog: 'py', om: 'Big O, søgning, sortering, rekursion, stakke og grafer.' },
  { id: 'js', fil: 'js', navn: 'Lær JavaScript', kort: 'JavaScript', sprog: 'js', om: 'Sproget i browseren: funktioner, arrays, objekter og async.' },
  { id: 'ht', fil: 'http', navn: 'HTTP og API’er', kort: 'HTTP', sprog: 'js', om: 'Hvordan programmer taler sammen over nettet. Kræver lidt JavaScript.' },
  { id: 'cs', fil: 'csharp', navn: 'Lær C#', kort: 'C#', sprog: 'cs', om: 'Typer, klasser, LINQ, async, JSON og API-kald. Sproget bag .NET, her i en simulator.' },
  { id: 'ef', fil: 'efcore', navn: 'EF Core', kort: 'EF Core', sprog: 'cs', om: 'Gem C#-objekter i en database: DbContext, LINQ til SQL, relationer, migrationer og import fra et API. Kræver C# og gerne SQL.' },
  { id: 'sq', fil: 'sql', navn: 'Lær SQL', kort: 'SQL', sprog: 'sql', om: 'Spørg, saml, forbind og design data i en rigtig database.' },
];
export const STIER = [
  { id: 'backend', navn: 'Backend', om: 'Byg det, brugeren ikke ser: logik, data og servere.', kurser: ['py', 'oop', 'al', 'sq', 'js', 'ht'] },
  { id: 'dotnet', navn: '.NET', om: 'Byg med C#, og gem data med EF Core.', kurser: ['cs', 'sq', 'ef'] },
  { id: 'web', navn: 'Web', om: 'Få sider til at reagere og hente data.', kurser: ['js', 'ht', 'sq'] },
  { id: 'data', navn: 'Data', om: 'Find svar i tal med Python og SQL.', kurser: ['py', 'sq', 'fp'] },
];
export const SQL_DATA = `
CREATE TABLE koerere (id INTEGER PRIMARY KEY, navn TEXT, hold TEXT, alder INTEGER, point INTEGER);
INSERT INTO koerere VALUES (1,'Astrid','Ferrari',27,120),(2,'Leif','McLaren',41,300),(3,'Bo','Ferrari',19,15),
 (4,'Selma','McLaren',30,210),(5,'Ulf','Audi',52,80),(6,'Signe',NULL,35,175),(7,'Noor','McLaren',24,60);
CREATE TABLE sejre (id INTEGER PRIMARY KEY, koerer_id INTEGER, bane TEXT, aar INTEGER, praemie INTEGER);
INSERT INTO sejre VALUES (1,1,'Monaco',2020,90),(2,2,'Suzuka',2022,140),(3,2,'Spa',2024,40),
 (4,4,'Suzuka',2022,75),(5,4,'Silverstone',2021,200),(6,1,'Monza',2025,55),(7,1,'Suzuka',2023,30),(8,6,'Spa',2019,20);`;
