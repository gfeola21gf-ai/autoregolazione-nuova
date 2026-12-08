# Autoregolazione (nuova) — guida

**Indirizzo:** https://gfeola21gf-ai.github.io/autoregolazione-nuova/
(sull'iPhone: aprilo in Safari → Condividi → «Aggiungi alla schermata Home»). Usa gli stessi dati della vecchia app.

## Come si usa
1. **Inizia un pomodoro** (Oggi): scegli l'esame, scrivi l'obiettivo, Inizia. Sul Mac la barra spaziatrice mette in pausa e riprende.
2. Quando suona (o premi ■) si apre il **feedback**: scrivi o detta cosa hai fatto («Mappa 6: 2 schede in 20 minuti»),
   l'IA lo divide in righe e calcola il ritmo. Poi qualità, emozioni, ✓ ✕ →, Salva.
   Sul Mac: i numeri 1–0 danno i voti, Invio salva.
3. Intanto parte la **pausa** (ogni 4 pomodori quella lunga). Il feedback puoi anche farlo «Più tardi».
4. Tocca il **cervello** in alto per il **mentore**: ti dice com'è andata e risponde alle domande, citando le dispense di Genio e i tuoi piani.

## Impostazioni
- **Pomodoro**: durate, pausa lunga ogni N, partenze automatiche, suono, «Ferma la musica», schermo acceso.
- **Mentore**: Sonnet (normale) o Opus (più bravo, costa il doppio). **Tetto del mese**: oltre il tetto l'IA si ferma.

## Fermare la musica sul Mac (una volta sola)
1. Apri l'app **Comandi rapidi** → **+** (nuovo comando).
2. Cerca l'azione **«Riproduci/Pausa»** (o «Metti in pausa») e aggiungila.
3. Chiama il comando esattamente **Pausa musica**.
4. Nell'app: Impostazioni → Pomodoro → attiva «Con il comando «Pausa musica»». La prima volta Safari chiede il permesso: consenti.
Sull'iPhone non serve niente: il suono del timer ferma Spotify da solo.

## Piani di studio
Si scrivono parlando con Claude: finiscono in `~/Documents/STUDIO/Piani/` e Claude li manda all'app
(`python3 supabase/ponte.py piani`). Il mentore li legge.

## Pubblicare una modifica
Dal Terminale, nella cartella `Applicazioni`: `bash pubblica.sh AutoregolazioneNuova`
