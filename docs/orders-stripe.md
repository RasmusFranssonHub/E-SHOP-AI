# ORDERS-06 · Stripe Hosted Checkout

Applicera migration 001 och 002 i ordning på en befintlig testdatabas. Använd
`db/setup.sql` vid nyinstallation. Kör inte seed-scriptet för att migrera en
befintlig butik eftersom seedningen skriver över produktlager. Fyll i
`STRIPE_SECRET_KEY` med en testnyckel och `APP_URL` med butikens basadress. Ange även testlägets kortkonfiguration i `STRIPE_PAYMENT_METHOD_CONFIGURATION_ID`.
Kassan öppnar Stripe Hosted Checkout. Avbrott leder tillbaka till kassan. Efter betalningsförsök visar returvyn en neutral sida. Varukorgen behålls i båda fallen. Betalningsstatus visas först i ORDERS-10.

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

## Förslag inför ORDERS-08 och ORDERS-09

En redan utlämnad session kan betalas strax före förfallotiden medan
betalningshändelsen når oss senare. Utgångstiden ensam bevisar därför inte
att lagret är fritt. Före nästa köp av en produkt med en passerad, fortfarande
oavstämd Stripe-reservation bör en separat kontroll tillfälligt stoppa det
köpet och stämma av sessionen med Stripe. Bekräftat obetalda, utgångna sessioner
kan frigöras via verifierad händelse. Betalda sessioner inväntar verifierad
betalningshändelse eller att händelsen levereras på nytt. Vid okänt utfall
blockeras berörda köp tills avstämningen lyckas. Den spärren kräver godkännande.
Den befintliga formeln för tillgängligt lager ändras inte i ORDERS-06.

Webhooken ska senare använda exakt matchande order- och sessions-ID och
övergången `pending → paid` som skydd mot dubbla lageravdrag. Sena betalhändelser
och utgångshändelser ska kunna levereras parallellt utan att en betald order
avbryts. Om ett verkligt lagerunderskott upptäcks ska det eskaleras för manuell
avstämning och eventuell återbetalning enligt PRD.
