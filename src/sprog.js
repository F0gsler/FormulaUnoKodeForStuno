// Sprogene: navn, editorens tilstand og legepladsens startkode.
export const SPROG = { py: ['Python', 'python'], js: ['JavaScript', 'javascript'], sql: ['SQL', 'text/x-sqlite'], cs: ['C#', 'text/x-csharp'] };
export const SIMUL = 'C# er simuleret: din kode bliver læst og efterlignet i browseren, ikke kørt af .NET. Det, kurserne bruger, virker, men langt fra hele sproget.';
export const LEG = { py: 'for i in range(1, 4):\n    print("Omgang", i)\n', js: 'for (let i = 1; i <= 3; i++) {\n  console.log("Omgang", i);\n}\n', sql: 'SELECT k.navn, s.bane, s.aar\nFROM sejre s\nJOIN koerere k ON k.id = s.koerer_id;\n', cs: 'var navne = new List<string> { "Astrid", "Leif", "Bo" };\n\nforeach (var navn in navne.OrderBy(n => n.Length))\n{\n    Console.WriteLine($"{navn}: {navn.Length}");\n}\n' };
