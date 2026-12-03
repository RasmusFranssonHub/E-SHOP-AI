# Prompt log – Rasmus

### Prompt 1

I am responsible for the Orders functionality in the SOLÉ Studio e-commerce project.

Before writing any code, inspect the existing project.

Read:
- AGENTS.md
- docs/PRD.md
- docs/ER.md
- docs/tickets/orders.md
Also inspect the existing Next.js app structure, database setup, Supabase authentication setup and existing files under lib/.

I am responsible for:
1. ORDERS-01: Shopping cart
2. ORDERS-02: Checkout
3. ORDERS-03: Order creation and stock updates
4. ORDERS-04: Order history
Do not modify or create any files yet.

Explain:
- What is already implemented.
- What is missing.
- Which existing components and functions I should reuse.
- Which dependencies I need from the Products and Users developers.
- What should be implemented first.
- Any architectural or security issues you identify.
Follow AGENTS.md and the project requirements. Do not invent existing functionality.

### Prompt 2

![FIGMA](image.png)

Här kommer en bild från figma. När du bygger mina ticets vill jag att du följer designen visuellt som har gjorts i figma exakt. Men bygg bara de ticets som jag har blivit tilldelad i orders.md.

### Prompt 3

![PIC FOR AI TO READ](image-1.png)

Jag bygger kassavyn med leveransfält till vänster och ordersammanfattning till höger, som i Figma. Jag kontrollerar också om produktbilderna och Users-teamets serververifiering finns i checkouten.

### Prompt 4

![Order ticker 3 + 4](image-2.png)

Skapa orderhistorik enligt bilden nedan. placera tillsammans med mohammeds profilsida.

Gör "navbar" till en komponent, så att den ser exakt likadan ut på alla sidor. Mohammeds design av navbar är den som linar figman bäst.

Se till att knappen för att slutföra beställningen är aktiv och är redo att kopplas på till Stripe senare.

Koppla orderhistoriken till riktig inloggning. Är alla mina tickets klara efter detta?

### Prompt 5

Lägg till en "LOG IN" till höger om cart när man är utloggad. Då ska inte heller knappen ACCOUNT vara synlig.

När man är inloggad ska "LOG IN" bytas ut mot "LOG OUT" och ACCOUNT knappen ska dyka upp på samma ställe som den är nu. allt detta i navbar

### Prompt 6

