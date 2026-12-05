# Leafline installieren (ca. 15 Minuten)

Du brauchst: Node.js (nodejs.org, "LTS" installieren) und ein kostenloses Konto bei supabase.com und netlify.com.

1. **Datenbank:** supabase.com -> New project (Region Frankfurt). Dann links "SQL Editor" -> New query ->
   kompletten Inhalt von `schema.sql` einfügen -> Run.
2. **Schlüssel:** Supabase -> Project Settings -> API. Kopiere "Project URL" und den "anon public" Key
   in die Datei `supabase.js` (statt DEIN-PROJEKT und DEIN-ANON-KEY).
3. **Anmeldung vereinfachen (zum Testen):** Supabase -> Authentication -> Providers -> Email ->
   "Confirm email" ausschalten, sonst muss jeder erst eine Mail bestätigen.
4. **Rechtliches:** Öffne `public/impressum.html` und `public/datenschutz.html` und ersetze alle [Platzhalter].
5. **Bauen:** Windows: Doppelklick auf `setup.bat`. Mac: im Terminal `sh setup.sh`.
6. **Online stellen:** https://app.netlify.com/drop öffnen und den entstandenen Ordner `dist` hineinziehen.
   Du bekommst eine Adresse. Trage sie in Supabase -> Authentication -> URL Configuration als "Site URL" ein.
7. **Aufs Handy:** Adresse öffnen. iPhone: Teilen -> Zum Home-Bildschirm. Android: Chrome-Menü -> App installieren.

## Moderation
Gemeldete Inhalte siehst du in Supabase -> Table Editor -> `reports`. Beiträge, Kommentare oder Nutzer
kannst du dort löschen. Nutzer können andere blockieren und ihr Konto selbst löschen (Tab "Mehr").

## Noch nicht drin
Video-Chat (braucht Video-Server, Moderation, echte Altersprüfung). Die 18+-Abfrage ist nur eine Bestätigung.
