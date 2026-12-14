// The logo choice for Bas (#325). A file, not inline: the CSP allows only scripts from our own site.
const designs = [
  [
    "ontwerp-1",
    "1. De boodschappendoos",
    "Dicht bij het voorbeeld: de doos met stokbrood, appel, wortel en melk, vlak en in ons groen. De naam vet in hoofdletters, de vraag eronder met ruime letterafstand.",
  ],
  [
    "ontwerp-2",
    "2. Beeldmerk",
    "Een open doos met een blad en een tomaat, wit op groen. Zo eenvoudig dat hij op 48 px nog herkenbaar is; de naam staat er rustig onder.",
  ],
  [
    "ontwerp-3",
    "3. Woordmerk",
    "“homemeal” in Inter, de o is een bord met een blaadje. Het app-icoon is dat bord.",
  ],
];
const grid = document.getElementById("grid");
for (const [dir, title, text] of designs) {
  const s = document.createElement("section");
  s.innerHTML = `
    <h2>${title}</h2><p>${text}</p>
    <div class="pair">
      <div class="light"><img src="${dir}/logo.svg" alt="${title}, op licht" /></div>
      <div class="dark"><img src="${dir}/logo-donker.svg" alt="${title}, op donker" /></div>
    </div>
    <div class="icons">
      <figure><img src="${dir}/icon-180.png" width="180" height="180" alt="" />180 px</figure>
      <figure><img src="${dir}/icon-48.png" width="48" height="48" alt="" />48 px</figure>
      <figure><img class="mask" src="${dir}/icon-maskable.svg" width="64" height="64" alt="" />rond</figure>
    </div>
    <div class="files">
      <a href="${dir}/logo.svg">logo</a><a href="${dir}/logo-zonder-tagline.svg">zonder tagline</a>
      <a href="${dir}/logo-donker.svg">donker</a><a href="${dir}/icon.svg">icoon</a>
      <a href="${dir}/icon-maskable.svg">maskable</a>
    </div>`;
  grid.append(s);
}
const c3 = document.createElement("section");
c3.innerHTML = `
  <h2>Ter vergelijking: C3 “Kom in huis” (#299)</h2>
  <p>Het icoon uit het eerdere onderzoek: een huis met een kom. Hoort niet bij het voorbeeld, staat hier zodat je kunt vergelijken.</p>
  <div class="icons">
    <figure><img src="c3/icon-180.png" width="180" height="180" alt="" />180 px</figure>
    <figure><img src="c3/icon-48.png" width="48" height="48" alt="" />48 px</figure>
  </div>`;
grid.append(c3);
