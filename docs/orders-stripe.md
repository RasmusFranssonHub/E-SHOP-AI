# ORDERS-06 · Stripe Hosted Checkout

Applicera migration 001, 002 och 003 i ordning på en befintlig testdatabas. Använd
`db/setup.sql` vid nyinstallation. Kör inte seed-scriptet för att migrera en
befintlig butik eftersom seedningen skriver över produktlager. Fyll i
`STRIPE_SECRET_KEY` med en testnyckel och `APP_URL` med butikens basadress. Ange även testlägets kortkonfiguration i `STRIPE_PAYMENT_METHOD_CONFIGURATION_ID`.
Kassan öppnar Stripe Hosted Checkout. Avbrott leder till en sida där kunden kan stänga en öppen Stripe-session. Efter betalningsförsök läser returvyn orderstatus från databasen.

Sessionsskapandet använder orderns sparade rader, SEK och kortbetalning.
Sessions-ID och reservationernas faktiska Stripe-sluttid sparas i samma
transaktion. Stripe kräver minst 30 minuter från sessionsskapandet.
Den stabila begärda sluttiden utgår från reservationens start plus 32 minuter,
vilket ger ungefär två minuter att initiera betalningen. Därefter kan Stripe
avvisa en ny session. Ett nytt försök använder samma order-ID och samma
Stripe-idempotensnyckel. Ändra inte basadressen för pågående försök.

Vid ett definitivt valideringsfel utan kopplad session avbryts ordern och
reservationerna släpps. Vid timeout, konflikt, serverfel eller misslyckad
databasskrivning lämnas ingen betalningsadress ut och ingen aktiv reservation
släpps explicit. Ett nytt försök kan återhämta samma session. När den
provisoriska reservationen går ut innan kopplingen sparats lämnas adressen
aldrig ut via appen. Ett borttappat klientkvittens efter lyckad commit är
säkert att försöka igen eftersom en redan kopplad session återanvänds.

## Sena betalningshändelser

En redan utlämnad session kan betalas strax före förfallotiden medan
betalningshändelsen når oss senare. Utgångstiden ensam bevisar därför inte
att lagret är fritt. Kassan skyddar motsvarande antal exemplar så länge en utgången reservation
har status reserved och dess pending-order har en sparad Stripe-session.
Kontrollen sker under samma produktlås som reservationsskapandet.
Formeln för tillgängligt lager är oförändrad. ORDERS-09 hanterar verifierad
utgång för obetalda sessioner och tar därmed bort spärren.
Betalningswebhooken använder exakt matchande order- och sessions-ID och
övergången `pending → paid` som skydd mot dubbla lageravdrag. Sena betalhändelser
och utgångshändelser ska kunna levereras parallellt utan att en betald order
avbryts. Om ett verkligt lagerunderskott upptäcks ska det eskaleras för manuell
avstämning och eventuell återbetalning enligt PRD.


## Prova betalningswebhooken lokalt

Kör Stripe CLI mot samma sandlåda som appen och vidarebefordra
checkout.session.completed och checkout.session.expired till http://localhost:3000/api/stripe/webhook.
Lägg lyssnarens signeringshemlighet i STRIPE_WEBHOOK_SECRET lokalt och starta
om appen. Skapa och betala en order via butikens kassa med ett Stripe-testkort.
Den signerade händelsen ska sätta ordern till paid, konsumera reservationerna
och dra lagret en gång. Retursidan uppdaterar väntande status i cirka 20 sekunder. När betalningen är bekräftad tas de köpta antalen bort från den varukorg som startade sessionen.
Algolia och Resend körs efter commit när ordern för första gången blir paid.
Resend använder RESEND_API_KEY och den valfria verifierade avsändaren
RESEND_FROM_EMAIL. Algolia använder de befintliga ALGOLIA-variablerna och
uppdaterar lagret för produkt-ID:n som betalningen berörde. Om ett anrop
misslyckas loggas det och betalningen står kvar. Samma Stripe-händelse
skickar inget nytt mejl. Följ upp misslyckade utskick och indexuppdateringar
separat från betalningen.