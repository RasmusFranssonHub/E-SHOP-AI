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



** Sammanfattning av grillningen

Vi har tillsammans fattat följande beslut:
Område	Beslut
Butik	Generell e-shop
Produkter	En bild och kort beskrivning
Varukorg	localStorage
Checkout	Enkel checkout
Betalning	Ingen integration
Användare	Supabase Auth
Profil	Egen profiles-tabell
Säkerhet	Supabase RLS
Design	Minimalistisk, varm och stilren
Startsida	Välkomstsektion och utvalda produkter
Filtrering	Endast kategorier
Databas	Fem tabeller
Testning	Manuella tester och integrationstester
Teknik	Next.js App Router och TypeScript
Grupp	Tre personer med egna ansvarsområden


## Figma Design – SOLÉ Studio

The design will be created in Figma based on the agreed SOLÉ Studio visual identity.

### Brand Identity
- [ ] Create the SOLÉ Studio brand identity.
- [ ] Create a simple SOLÉ Studio logo.
- [ ] Set up the color palette:
  - [ ] Warm Cream: `#F7F3EB`
  - [ ] Sand: `#E7D8C5`
  - [ ] Terracotta: `#B87955`
  - [ ] Dark Brown: `#49382F`
  - [ ] White: `#FFFFFF`
- [ ] Choose typography:
  - [ ] Playfair Display for headings.
  - [ ] Inter for body text.
- [ ] Create button styles and input field styles.

### Reusable Components
- [ ] Design the navigation header.
- [ ] Design the footer.
- [ ] Design reusable product cards.
- [ ] Design primary and secondary buttons.
- [ ] Design form fields.
- [ ] Design category filters.

### Desktop Pages
- [ ] Homepage
- [ ] Product Catalog
- [ ] Product Details
- [ ] Shopping Cart
- [ ] Checkout
- [ ] Login
- [ ] Register
- [ ] Customer Profile
- [ ] Order History

### Mobile Design
- [ ] Create a responsive homepage.
- [ ] Create a responsive product catalog.
- [ ] Create a responsive product detail page.
- [ ] Create a responsive shopping cart.
- [ ] Create a responsive checkout page.
- [ ] Create responsive authentication and profile pages.

### Final Review
- [ ] Check visual consistency across all pages.
- [ ] Check navigation between pages.
- [ ] Check typography, spacing and colors.
- [ ] Review the design with all group members.
- [ ] Make final small adjustments.
- [ ] Save the Figma link in `docs/design/`.
- [ ] Add exported design assets to `docs/design/` if needed.

## Algolia product search

### Set up Algolia

1. Create an Algolia application and a products index in the Algolia dashboard.
2. Create a search-only API key for searches.
3. Create a write API key with permission to add and edit records in the products index. The sync script does not need an admin key.
4. Copy the application ID, search key, write key, and index name into `.env.local` using the variables listed in `.env.example`.
5. Keep these values server-side. Do not prefix Algolia variables with `NEXT_PUBLIC_` or commit `.env.local`.

The index must make product `name`, `description`, and `category_name` searchable. The app searches three products per page.

### Sync active products

After configuring `DATABASE_URL` and Algolia in `.env.local`, run:

```bash
npm run algolia:sync
```

The command reads active products from the database and sends them to the configured Algolia index. It prints the number of products sent and exits with an error if the database or Algolia is unavailable.

## Run locally

Requires Node.js 24 and npm.

```powershell
git clone https://github.com/RasmusFranssonHub/E-SHOP-AI.git
cd E-SHOP-AI
npm ci
npm run dev
```

Open http://localhost:3000. Stop the server with Ctrl+C.

To check the production build, run `npm run build`.
