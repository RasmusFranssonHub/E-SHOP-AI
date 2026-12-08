# Prompt 1

Jag ska börja implementera mina tickets ORDERS-05 till ORDERS-10 för Etapp 2 (Orders / Stripe) i branchen `feat-stage2-stripe`.

Innan du börjar skriva eller ändra någon kod vill jag att du gör en grundlig genomgång av hela projektet.

**1. Läs igenom hela projektets befintliga arbete**

Börja med att läsa:
- `AGENTS.md`
- `docs/PRD.md`
- `docs/ER.md`
- Alla relevanta ticket-filer i `docs/`
- `README.md`
- `package.json`
- Databasschema och migrations
- Befintliga API-routes, server actions och komponenter
- Autentisering, behörigheter, produkter, kundvagn och checkout
- Befintliga integrationsfiler och deras typer och funktioner.

**Det är mycket viktigt att du även läser igenom allt som mina två gruppmedlemmar har implementerat eller dokumenterat.**

Den ena ansvarar för Products / Algolia och den andra för Customers / Resend. Läs deras filer, funktioner, API-routes, dokumentation och eventuella databasändringar. Jag vill att du förstår hur hela gruppens arbete hänger ihop och hur Orders / Stripe ska integreras med deras lösningar.

Utgå inte från att deras arbete saknas. Undersök hela projektstrukturen och återanvänd deras befintliga lösningar där det är lämpligt.

**2. Presentera din analys innan du ändrar något**

Berätta:
- Hur den nuvarande applikationen och checkout-processen fungerar.
- Hur order och databasen fungerar idag.
- Hur autentisering och kundbehörighet hanteras.
- Hur Algolia-integrationen fungerar och hur den ska få uppdaterat lagersaldo efter betalning.
- Hur Resend-integrationen fungerar och hur den ska skicka orderbekräftelser.
- Vilka befintliga filer du behöver ändra.
- Vilka nya filer du behöver skapa.
- Om du hittar konflikter, saknade delar eller motsägelser mellan dokumentationen och koden.

**Vänta på mitt godkännande innan du börjar ändra kod.**

**3. Viktiga beslut för Orders / Stripe**

Följ dessa beslut:

- Använd Stripe Hosted Checkout.
- Använd Stripe test mode under utvecklingen.
- Skapa order med status `pending` innan betalning.
- Hämta priser, produktnamn och lagersaldo från PostgreSQL på servern.
- Lita aldrig på priser eller totalsummor från webbläsaren.
- Använd en separat `stock_reservations`-tabell.
- Reservationer gäller i 30 minuter.
- Tillgängligt lager beräknas som `products.stock` minus summan av aktiva reservationer.
- En aktiv reservation har status `reserved` och `expires_at > NOW()`.
- Kontroll och skapande av reservationer ska ske atomiskt för att förhindra översäljning.
- Skapa order, orderrader och reservationer i en databastransaktion.
- Om Stripe-sessionen inte kan skapas ska aktiva reservationer släppas och ordern hanteras säkert.
- Order blir `paid` först efter en verifierad Stripe webhook.
- Order blir `cancelled` när Stripe skickar `checkout.session.expired`.
- En cancel URL är inte bevis på att betalningen har misslyckats eller sessionen löpt ut.
- Upprepade webhooks får inte minska lagret flera gånger.
- Kundvagnen ska finnas kvar om betalningen misslyckas eller avbryts.
- Kundvagnen ska endast tömmas efter bekräftad betalning.

**4. Samarbete med Algolia och Resend**

När Stripe bekräftar betalningen ska följande ske:

1. Uppdatera orderstatus till `paid`, minska produktlagret och markera reservationerna som `consumed` i samma databastransaktion.
2. Kör efterföljande integrationer endast om ordern faktiskt ändrats från `pending` till `paid`.
3. Använd gruppmedlemmens befintliga Resend-integration för orderbekräftelsen.
4. Använd gruppmedlemmens befintliga Algolia-integration för att uppdatera lagersaldot.
5. Om Resend misslyckas ska felet loggas, men Algolia ska ändå uppdateras.
6. Om Algolia misslyckas ska felet loggas, men ordern ska fortfarande vara betald.
7. Integrationsfel får inte rulla tillbaka en genomförd betalning.

Hitta inte på nya funktionsnamn eller parallella integrationer. Undersök först hur mina kollegor har byggt sina lösningar och använd dem.

**5. Mina tickets ska implementeras i denna ordning**

- ORDERS-05: Create Pending Order and Reserve Stock
- ORDERS-06: Create Stripe Checkout Session
- ORDERS-07: Redirect to Stripe Hosted Checkout
- ORDERS-08: Handle Stripe Webhook
- ORDERS-09: Handle Expired Checkout Session
- ORDERS-10: Payment Confirmation and Order Status

Använd innehållet i mina befintliga tickets som kravspecifikation. Ändra inte deras omfattning utan att fråga mig.

Implementera en ticket i taget. Slutför och testa den innan du går vidare till nästa.

**6. Regler under arbetet**

- Följ projektets befintliga arkitektur och kodstil.
- Bevara fungerande Etapp 1-funktionalitet.
- Ändra inte mina kollegors implementationer utan att först förklara varför och få mitt godkännande.
- Lägg inte till nya bibliotek utan att fråga. `stripe` är godkänt.
- Läs aldrig innehållet i `.env`-filer.
- Exponera aldrig hemliga nycklar i klientkod.
- Uppdatera `.env.example` med nödvändiga variabelnamn, men aldrig med riktiga värden.
- Använd Stripe test mode.
- Testa felhantering, behörighet, lagerreservationer och webhook-idempotens.
- Skicka inte riktiga betalningar eller riktiga kundmejl under testerna.
- Gör inga commits eller pushar utan mitt godkännande.
- Uppdatera dokumentationen om implementationen kräver det.

Börja nu med att läsa igenom hela projektet och mina gruppmedlemmars arbete. Presentera sedan din analys och din föreslagna plan.

**Ändra ingen kod förrän jag uttryckligen har godkänt din plan.**

# Prompt 2

Bra genomgång! Jag godkänner i huvudsak din föreslagna plan.

Innan du börjar vill jag förtydliga följande:

1. Ändra inte branch automatiskt. Behåll den aktiva branchen tills vi har bestämt vilken branch som ska användas. Gör inga branchbyten, commits eller pushar utan mitt godkännande.

2. Fortsätt inte med egna implementationer av Algolia eller Resend. Mina gruppmedlemmar ansvarar för dessa integrationer. Använd deras befintliga lösningar när de blir tillgängliga och samordna gränssnitten med dem innan ORDERS-08 implementeras.

3. Samordna reservationens `expires_at` med Stripe Checkout-sessionens faktiska utgångstid. Reservationen ska inte släppas innan betalningsstatusen har hanterats säkert. Utred även hur sena eller försenade webhooks ska hanteras för att undvika översäljning.

4. Bevara alla befintliga Etapp 1-order och deras lagerhantering. Ändra inte historiska order eller dra av lagret en gång till.

5. Börja med ORDERS-05. Implementera och testa endast den ticketen först. Redovisa vilka filer du har ändrat, vilka tester du har kört och resultatet. Vänta sedan på mitt godkännande innan du fortsätter med ORDERS-06.

Du har mitt godkännande att börja med ORDERS-05 enligt dessa förtydliganden.

# Prompt 3

Bra jobbat! Jag godkänner ORDERS-05 och du kan gå vidare till ORDERS-06.

Tack för att du identifierade risken med försenade Stripe-webhooks.

Inför ORDERS-06 vill jag att du:
1. Implementerar skapandet av Stripe Hosted Checkout Session enligt planen.
2. Synkar reservationens faktiska sluttid med Stripe-sessionens utgångstid.
3. Säkerställer att ett misslyckat eller osäkert sessionsskapande inte leder till att lagret släpps medan en betalning fortfarande kan vara aktiv.
4. Dokumenterar hur du föreslår att försenade webhooks och okänt betalningsutfall ska hanteras.

Ändra inte den beslutade beräkningen av tillgängligt lager utan att först presentera en lösning och få mitt godkännande.

Implementera och testa endast ORDERS-06. Stanna därefter och redovisa ändrade filer och testresultat innan du fortsätter till ORDERS-07.

Gör inga commits eller pushar.

# Prompt 4

Bra jobbat! Jag godkänner ORDERS-06.

Du kan gå vidare med ORDERS-07: Redirect to Stripe Hosted Checkout.

Följ dessa instruktioner:

1. Anslut kassans knapp till den nya serveråtgärden som skapar Stripe Checkout-sessionen.
2. Skicka kunden vidare till Stripe Hosted Checkout med den URL som servern returnerar.
3. Validera att redirecten använder den servergenererade Stripe-sessionens URL. Tillåt inte godtyckliga URL:er från klienten.
4. Visa tydliga felmeddelanden om sessionen inte kan skapas eller om redirecten misslyckas.
5. Behåll kundvagnen vid avbruten eller misslyckad betalning.
6. Töm inte kundvagnen vid redirect eller enbart för att kunden återvänder från Stripe.
7. Bevara fungerande Etapp 1-funktionalitet så långt det är möjligt.

Testa ORDERS-07 och kontrollera att kundvagnen och befintlig checkout fungerar korrekt.

Ändra inte ORDERS-08 ännu. Inför den ticketen vill jag först ta ställning till hur vi ska hantera utgångna Stripe-sessioner och sena webhooks, inklusive ditt förslag om att tillfälligt stoppa nya köp av berörda produkter.

Implementera och testa endast ORDERS-07. Stanna därefter och redovisa ändrade filer och testresultat.

Gör inga commits eller pushar.

# prompt 5

Jag vill förbereda och verifiera Stripe-integrationen för SOLÉ Studio, vårt skolprojekt. Sedan går vi vidare till Ticket 8, när detta är klart.


**Projektinformation**
- Webbplats: http://localhost:3000/
- Projekt: SOLÉ Studio
- Verksamhet: En fiktiv e-handel som säljer värmeljus.
- Syfte: Skolprojekt och testmiljö. Webbplatsen ska aldrig användas för riktiga betalningar.
- Betalningslösning: Stripe Hosted Checkout.
- Stripe-läge: Endast test mode.

Vi har redan implementerat ORDERS-05, ORDERS-06 och ORDERS-07. Läs igenom den befintliga implementationen innan du föreslår ändringar.

**Jag vill att du gör följande i ordning:**

1. Kontrollera om Stripe CLI redan är installerat. Om det saknas, förklara hur det kan installeras. Installera inte globala verktyg utan att först fråga mig.
2. Kontrollera om Stripe agent skills eller Stripe-agentverktyg redan finns tillgängliga. Om `stripe agent setup` stöds i miljön, förklara vad det gör innan du kör kommandot. Installera inget utan mitt godkännande.
3. Kontrollera om verktyget `stripe_implementation_planner` finns tillgängligt via MCP. Om det finns, använd det med projektinformationen ovan för att ta fram en integrationsplan. Om det inte finns, säg det tydligt och gör ingen låtsasanvändning.
4. Granska vår befintliga Stripe-implementation mot planen och identifiera förbättringar.
5. Kontrollera vilka Stripe-inställningar och miljövariabler som saknas för att kunna testa Hosted Checkout lokalt.
6. Förbered en plan för att testa betalning och webhook lokalt med Stripe CLI.

**Viktiga säkerhetsregler**
- Använd endast Stripe test mode.
- Läs aldrig innehållet i `.env` eller `.env.local`.
- Jag lägger själv in mina API-nycklar lokalt.
- Be aldrig om att jag klistrar in Secret Key i chatten.
- Lägg aldrig in API-nycklar i källkod, Git eller dokumentation.
- Ändra inte befintlig kod ännu.
- Bevara ORDERS-05, ORDERS-06 och ORDERS-07.
- Ändra inte mina gruppmedlemmars Algolia- eller Resend-integrationer.
- Gör inga commits eller pushar.

Börja med att undersöka miljön och den befintliga implementationen. Presentera sedan din integrationsplan och vad som behöver göras innan vi testar en betalning.

Vänta på mitt godkännande innan du installerar eller ändrar något.