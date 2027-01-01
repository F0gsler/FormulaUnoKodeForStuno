// C#, kørt af simulatoren i csharp-simulator.js.
function cs(m) {
  hent(...FILER.cs);
  const ud = lavUd(), r = CS.koerProgram(m, ud);
  return { ...r, ud: r.fejl?.comp ? '' : ud.tekst }; // en compilerfejl betyder, at intet blev kørt
}
