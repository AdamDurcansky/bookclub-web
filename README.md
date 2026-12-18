# Knižný kompas

Responzívna stránka v slovenčine pre čitateľský klub skautského zboru. Verejnosť môže prezerať knihy, poznámky a priemerné hodnotenia na škále 1–10; členovia s oprávnením sa prihlasujú e-mailovým odkazom a môžu pridávať a upravovať knihy aj svoje hodnotenia. Priemer sa automaticky počíta zo všetkých členských hodnotení a zobrazuje sa iba súhrnne.

## Spustenie ukážky

Stránka funguje aj bez backendu v ukážkovom režime. Na spustenie cez lokálny web server použite napríklad `python3 -m http.server 8000` a otvorte `http://localhost:8000`.

## Zapnutie zdieľanej databázy a prihlasovania

1. Vytvorte Supabase projekt a v jeho SQL Editore spustite `supabase/schema.sql`. Ak už bola staršia verzia schémy spustená, spustite aktualizovaný súbor znova; upraví existujúcu tabuľku hodnotení na škálu 1–10 a pridá polia pre historický klubový priemer a obálku knihy.
2. V Supabase Auth povoľte e-mailové prihlasovanie. V URL Configuration pridajte adresu stránky (aj lokálnu adresu pri testovaní) medzi povolené redirect URLs.
3. V Auth pozvite alebo vytvorte účty pre členov, ktorým chcete povoliť prihlásenie. Prihlasujú sa e-mailom a heslom; ak účet doteraz používal prihlasovací odkaz, cez „Zabudol/-la som heslo alebo ho nastavujem prvýkrát“ si nastaví heslo jednorazovo.
4. V Supabase SQL Editore udeľte práva len vybraným e-mailom. Nové riadky v `club_members` majú predvolenú rolu `editor`, takže pri vložení cez Table Editor stačí vyplniť e-mail:

   ```sql
   insert into public.club_members (email, role)
   values ('clen@vaszbor.sk', 'editor')
   on conflict (email) do update set role = excluded.role;
   ```

   E-mail musí byť malými písmenami. Rola `editor` povoľuje pridávanie kníh a vlastné hodnotenia. Prístupové roly sa menia iba cez SQL Editor, nie cez verejnú stránku.
5. Doplňte URL a verejný `anon` kľúč z Project Settings → API do `supabase-config.js`.

`anon` kľúč je určený pre klientsku aplikáciu. **Nikdy nevkladajte do prehliadača `service_role` kľúč.** Prístup chránia databázové RLS politiky v schéme. Aplikácia nepovoľuje vytvorenie nových účtov z prihlasovacieho formulára; účty treba najprv pozvať/vytvoriť v Supabase.

## Obsah

- Ukážkové knihy a tipy v `app.js` treba nahradiť skutočným obsahom klubu; po pripojení Supabase sa knihy načítavajú z databázy.
- Hodnotenie každého člena sa ukladá samostatne; ten istý člen môže svoje hodnotenie upraviť. Priemer aj počet hodnotení sa prepočítajú zo zdieľaných záznamov.
- Historické skupinové priemery možno importovať cez `supabase/import-discord-books.sql`; ukladajú sa oddelene od osobných hlasov a zobrazujú sa ako klubový priemer.
- Pri pridávaní knihy alebo úprave existujúcej knihy možno nájsť a potvrdiť obálku cez Google Books; jej URL a ISBN sa ukladajú v databáze. Ak vyhľadávanie nič nenájde, knihu možno uložiť aj bez obálky.
- Individuálne známky ani hodnotiace poznámky sa vo verejnom zobrazení neukazujú, iba súhrnný priemer.
- Návrhy kníh a hlasy v sekcii „Čo si dáme nabudúce?“ sa zatiaľ ukladajú iba v danom prehliadači.
- Logo je zatiaľ typografický zástupný symbol; možno ho vymeniť po dodaní návrhu.

Stránka používa HTML, CSS a JavaScript bez build kroku. Supabase JS klient a Google Fonts sa načítavajú z CDN; písma majú systémové náhrady.
