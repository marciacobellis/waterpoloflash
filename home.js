// Home page e profilo locale (nessun account: niente server, niente password).
const Home = {
  nick: '',
  show(open) {
    $('home').hidden = !open;
    if (open) $('pause-menu').hidden = true;
    if (open) Teams.show(true);      // mette in pausa la partita
  },
  greet() { $('hello').textContent = this.nick ? 'Ciao, ' + this.nick : 'Benvenuto in vasca'; },
};
try { Home.nick = localStorage.getItem('wpf-nick') || ''; } catch (e) { /* salvataggio non disponibile */ }
$('nick').value = Home.nick;
Home.greet();

// Nella home Invio e Spazio devono premere i pulsanti, non arrivare al gioco
$('home').addEventListener('keydown', e => e.stopPropagation());

$('h-cpu').onclick = () => { Home.show(false); };
$('h-friend').onclick = () => {
  Home.show(false);
  Net.status('Scegli le squadre e crea la partita, oppure inserisci il codice');
};
$('h-profile').onclick = () => { $('profile').hidden = !$('profile').hidden; };
$('save').onclick = () => {
  Home.nick = $('nick').value.trim();
  try { localStorage.setItem('wpf-nick', Home.nick); } catch (e) { /* vale solo per questa visita */ }
  Home.greet();
  $('profile').hidden = true;
};
$('go-home').onclick = e => {
  e.target.blur();
  if (game.mode !== 'cpu') Net.leave();
  Net.status('Stai giocando contro il computer');
  Home.show(true);
};
