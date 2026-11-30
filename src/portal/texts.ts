// Texte, die es NUR in der Portal-Fassung gibt. Bewusst nicht in src/i18n.ts
// und src/locales/*: Dort landen sie in jedem Build, hier fallen sie aus dem
// normalen Web-Build und den Store-Apps heraus.
import { currentLang, type Lang } from '../i18n';

type Row = Record<Lang, string>;

const T: Record<string, Row> = {
  // Knopf statt „Video ansehen", solange das Portal keine Anzeigen ausspielt.
  free: {
    de: 'Gratis holen', en: 'Get it free', es: 'Consíguelo gratis', pt: 'Pegar grátis',
    fr: 'Obtenir gratuitement', it: 'Ottieni gratis', ja: '無料で受け取る',
  },
  doubleFree: {
    de: 'Münzen verdoppeln (gratis)', en: 'Double coins (free)', es: 'Duplicar monedas (gratis)',
    pt: 'Dobrar moedas (grátis)', fr: 'Doubler les pièces (gratuit)', it: 'Raddoppia monete (gratis)',
    ja: 'コイン2倍（無料）',
  },
  adblock: {
    de: 'Bitte schalte deinen Werbeblocker aus, um diese Belohnung zu bekommen.',
    en: 'Please turn off your ad blocker to get this reward.',
    es: 'Desactiva tu bloqueador de anuncios para obtener esta recompensa.',
    pt: 'Desative seu bloqueador de anúncios para receber esta recompensa.',
    fr: 'Désactive ton bloqueur de publicité pour obtenir cette récompense.',
    it: 'Disattiva il blocco degli annunci per ottenere questa ricompensa.',
    ja: 'この報酬を受け取るには広告ブロッカーをオフにしてください。',
  },
  shopCoins: {
    de: 'Gratis-Münzen', en: 'Free coins', es: 'Monedas gratis', pt: 'Moedas grátis',
    fr: 'Pièces gratuites', it: 'Monete gratis', ja: '無料コイン',
  },
  shopVideo: {
    de: 'Video ansehen', en: 'Watch video', es: 'Ver vídeo', pt: 'Ver vídeo',
    fr: 'Voir la vidéo', it: 'Guarda il video', ja: '動画を見る',
  },
  shopClaim: {
    de: 'Abholen', en: 'Claim', es: 'Recoger', pt: 'Pegar', fr: 'Récupérer', it: 'Ritira', ja: '受け取る',
  },
  shopTomorrow: {
    de: 'Morgen wieder', en: 'Back tomorrow', es: 'Vuelve mañana', pt: 'Volte amanhã',
    fr: 'Reviens demain', it: 'Torna domani', ja: 'また明日',
  },
  shopInfo: {
    de: 'Münzen bekommst du für jedes gewonnene Level, mit der Tagesbelohnung, in den Truhen der Welten und in den Bonus-Spielen.',
    en: 'You earn coins for every level you win, with the daily reward, from the world chests and in the bonus games.',
    es: 'Ganas monedas por cada nivel superado, con la recompensa diaria, en los cofres de los mundos y en los juegos extra.',
    pt: 'Você ganha moedas a cada nível vencido, com a recompensa diária, nos baús dos mundos e nos jogos bônus.',
    fr: 'Tu gagnes des pièces à chaque niveau réussi, avec la récompense du jour, dans les coffres des mondes et dans les jeux bonus.',
    it: 'Guadagni monete per ogni livello vinto, con la ricompensa giornaliera, nei forzieri dei mondi e nei giochi bonus.',
    ja: 'レベルクリア、デイリー報酬、ワールドの宝箱、ボーナスゲームでコインを獲得できます。',
  },
  privacy: {
    de: 'Diese Fassung speichert deinen Spielstand nur in deinem Browser bzw. in deinem CrazyGames-Konto. Das Spiel selbst sammelt keine persönlichen Daten.',
    en: 'This version only stores your progress in your browser or your CrazyGames account. The game itself collects no personal data.',
    es: 'Esta versión solo guarda tu progreso en tu navegador o en tu cuenta de CrazyGames. El juego no recopila datos personales.',
    pt: 'Esta versão só guarda seu progresso no navegador ou na sua conta CrazyGames. O jogo em si não coleta dados pessoais.',
    fr: 'Cette version n’enregistre ta progression que dans ton navigateur ou ton compte CrazyGames. Le jeu ne collecte aucune donnée personnelle.',
    it: 'Questa versione salva i tuoi progressi solo nel browser o nel tuo account CrazyGames. Il gioco non raccoglie dati personali.',
    ja: 'このバージョンは進行状況をブラウザまたはCrazyGamesアカウントにのみ保存します。ゲーム自体は個人データを収集しません。',
  },
  coach: {
    de: 'Tippe zwei gleiche freie Steine an, um sie abzuräumen.',
    en: 'Click two matching free tiles to remove them.',
    es: 'Pulsa dos fichas libres iguales para quitarlas.',
    pt: 'Clique em duas peças livres iguais para removê-las.',
    fr: 'Clique sur deux tuiles libres identiques pour les retirer.',
    it: 'Clicca due tessere libere uguali per rimuoverle.',
    ja: '同じ絵柄の空いている牌を2つ選んで消しましょう。',
  },
};

export function pt(key: keyof typeof T | string, vars?: Record<string, string | number>): string {
  const row = T[key];
  let s = row ? row[currentLang()] ?? row.en : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
