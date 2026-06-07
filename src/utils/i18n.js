const messages = {
  ja: {
    gameTitle: '推しでスイカゲーム',
    menuAriaLabel: 'メニューを開く',
    menuSelectPhoto: '写真選択',
    menuReplay: 'リプレイ',
    menuContact: 'お問い合わせ',
    scoreLabel: 'スコア',
    highScoreLabel: '最高',
    gameOverTitle: 'ゲームオーバー!',
    gameOverScore: 'スコア',
    gameOverHighScore: '最高スコア',
    playAgain: 'もう一度プレイ',
    uploadTitle: 'フルーツにしたい写真を',
    uploadTitleLine2: 'アップロード',
    selectPhoto: '写真を選択',
    reset: 'リセット',
    noPhotoSelected: '写真を選択してください',
    photosSelected: (count) => `${count}枚の写真が選択されました`,
    uploadInstructionMain: '写真は10枚まで使えるよ！',
    uploadInstructionLessThan10: '10枚より少ないとき：同じ写真を使って10枚にするよ',
    uploadInstructionMoreThan10: '10枚より多いとき：ランダムで10枚選ぶよ',
    uploadInstructionPrivacy: '写真はゲーム以外に使わないから安心してね！',
    mappingTitle: 'フルーツへの割り当て',
    mappingInstruction: '長押ししながらドラッグすると入れ替えられるよ',
    startGame: 'ゲーム開始',
  },
  en: {
    gameTitle: '推し Suika Game',
    menuAriaLabel: 'Open menu',
    menuSelectPhoto: 'Select Photos',
    menuReplay: 'Replay',
    menuContact: 'Contact Us',
    scoreLabel: 'Score',
    highScoreLabel: 'High Score',
    gameOverTitle: 'Game Over!',
    gameOverScore: 'Score',
    gameOverHighScore: 'High Score',
    playAgain: 'Play Again',
    uploadTitle: 'Turn photos of your oshi',
    uploadTitleLine2: 'into fruits',
    selectPhoto: 'Choose Photos',
    reset: 'Reset',
    noPhotoSelected: 'Please choose photos.',
    photosSelected: (count) => `${count} photo(s) selected.`,
    uploadInstructionMain: 'You can use up to 10 photos!',
    uploadInstructionLessThan10: 'If fewer than 10 are selected, duplicates fill the rest.',
    uploadInstructionMoreThan10: 'If more than 10 are selected, 10 are chosen at random.',
    uploadInstructionPrivacy: 'Your photos are used only for this game.',
    mappingTitle: 'Fruit Assignment',
    mappingInstruction: 'Long-press and drag to swap.',
    startGame: 'Start Game',
  },
};

export const getLocale = () => {
  if (typeof navigator === 'undefined') {
    return 'ja';
  }

  const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];

  const isJapanese = candidates.some(
    (lang) => typeof lang === 'string' && lang.toLowerCase().startsWith('ja')
  );

  return isJapanese ? 'ja' : 'en';
};

export const getMessages = () => messages[getLocale()];
