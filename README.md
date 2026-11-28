# Kravspecifikation – E-Shop

## 1. Startsida

**Obligatorisk**

- [ ] Logotyp och navigation.
- [ ] Sökfält för produkter.
- [ ] Kategorier för att filtrera produkter.
- [ ] Visa produkter med bild, namn och pris.
- [ ] Knapp för att visa produktinformation.
- [ ] Knapp för att lägga produkter i varukorgen.
- [ ] Ikon för varukorg med antal produkter.
- [ ] Länk till inloggning och profil.

## 2. Produktkatalog

**Obligatorisk**

- [ ] Visa alla tillgängliga produkter.
- [ ] Filtrera produkter efter kategori.
- [ ] Visa produktbild.
- [ ] Visa produktnamn.
- [ ] Visa pris.
- [ ] Visa produktbeskrivning.
- [ ] Kunna öppna en enskild produkt.
- [ ] Hantera fall där produkter saknas.

## 3. Produktsida

**Obligatorisk**

- [ ] Stor produktbild.
- [ ] Produktnamn och beskrivning.
- [ ] Pris.
- [ ] Kategori.
- [ ] Knapp för att lägga till i varukorgen.
- [ ] Välja antal produkter (om ni stödjer det).
- [ ] Bekräftelse när produkten lagts till.

## 4. Varukorg

**Obligatorisk**

- [ ] Visa produkter som lagts till.
- [ ] Visa produktbild, namn och pris.
- [ ] Ändra antal.
- [ ] Ta bort produkter.
- [ ] Beräkna totalsumma automatiskt.
- [ ] Visa antal produkter.
- [ ] Knapp för att gå till kassan.
- [ ] Visa ett meddelande om varukorgen är tom.

## 5. Kassa och beställning

**Obligatorisk**

- [ ] Visa sammanställning av varukorgen.
- [ ] Formulär för kundens uppgifter.
- [ ] Namn och e-postadress.
- [ ] Leveransadress.
- [ ] Postnummer och ort.
- [ ] Kontrollera att obligatoriska fält är ifyllda.
- [ ] Visa ordersammanfattning.
- [ ] Knapp för att slutföra beställningen.
- [ ] Spara beställningen i databasen.
- [ ] Visa bekräftelse efter genomförd beställning.
- [ ] Töm varukorgen efter genomförd beställning.

## 6. Registrering och inloggning

**Obligatorisk**

- [ ] Registrera nytt konto.
- [ ] Ange e-postadress och lösenord.
- [ ] Logga in med befintligt konto.
- [ ] Logga ut.
- [ ] Hantera felaktiga inloggningsuppgifter.
- [ ] Skydda sidor som kräver inloggning.
- [ ] Använd Supabase Authentication.

## 7. Profilsida

**Obligatorisk**

- [ ] Visa användarens information.
- [ ] Visa namn och e-postadress.
- [ ] Kunna se orderhistorik.
- [ ] Visa tidigare beställningar.
- [ ] Visa ordernummer, datum och totalsumma.
- [ ] Kunna öppna en tidigare beställning.

## 8. Databas och relationer

**Förslag på databasstruktur**

| Tabell | Innehåll |
|---|---|
| `users` | Användarinformation |
| `products` | Produkter, priser och beskrivningar |
| `categories` | Produktkategorier |
| `orders` | Beställningar |
| `order_items` | Produkterna i varje beställning |

**Relationer:**

- [ ] En kategori kan innehålla flera produkter.
- [ ] En användare kan ha flera beställningar.
- [ ] En beställning kan innehålla flera produkter.
- [ ] Varje orderrad kopplas till en produkt och en beställning.

## 9. Tekniska krav

**Obligatorisk**

- [ ] Next.js 16.4.6.
- [ ] React.
- [ ] Supabase för databas.
- [ ] Supabase Authentication för inloggning.
- [ ] PostgreSQL.
- [ ] `postgres.js` för databasanslutning.
- [ ] `DATABASE_URL` i miljövariabler.
- [ ] Responsiv design för mobil och dator.
- [ ] Ingen hemlig API-nyckel får exponeras i webbläsaren.
- [ ] Projektet ska klara `npm run build`.
- [ ] Projektet ska kunna startas enligt README.

## 10. Dokumentation och GitHub

- [ ] `README.md` – installations- och körinstruktioner.
- [ ] `AGENTS.md` – instruktioner till AI-agenten.
- [ ] `db/setup.sql` – SQL för databasen.
- [ ] ER-diagram.
- [ ] `docs/PRD.md` – kravspecifikation.
- [ ] `docs/tickets/` – en ticketfil per person.
- [ ] `docs/design/` – Figma-design.
- [ ] `docs/prompts/` – promptlogg per person.
- [ ] Löpande commits från alla gruppmedlemmar.
- [ ] Läraren ska ha tillgång till repot.

## 11. Frivilliga funktioner

**Efter att alla grundkrav fungerar**

- [ ] Favoritmarkera produkter.
- [ ] Produktrecensioner och betyg.
- [ ] Rabattkoder.
- [ ] Lagerstatus.
- [ ] Adminpanel.
- [ ] Sortering efter pris.
- [ ] Relaterade produkter.
- [ ] Mörkt läge.

---

## Prioriteringsordning

1. **Steg 1 – Grund**
   - [ ] Databas.
   - [ ] Produkter.
   - [ ] Kategorier.
   - [ ] Startsida.

2. **Steg 2 – Shopping**
   - [ ] Produktsida.
   - [ ] Varukorg.

3. **Steg 3 – Användare**
   - [ ] Registrering.
   - [ ] Inloggning.
   - [ ] Profilsida.

4. **Steg 4 – Beställningar**
   - [ ] Kassa.
   - [ ] Spara order.
   - [ ] Orderhistorik.

5. **Steg 5 – Testning och lansering**
   - [ ] Integrationstester.
   - [ ] Mobilanpassning.
   - [ ] Godkänd production build.
   - [ ] Deployment till Vercel.

