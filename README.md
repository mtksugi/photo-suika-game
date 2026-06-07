# 自分の好きな写真をフルーツにできるスイカゲーム

## develop

```bash
nvm use
npm run dev
```

## deploy
```bash
nvm use
npm run build
npx wrangler pages deploy dist --project-name oshi-suika-game
```

## TODO

- [x] ゲームオーバー条件がおかしい。
- [x] ゲームオーバーする線を表示する
- [x] 3つ同じフルーツがあると1つになる（2つ合体するのが正解）
- [x] 写真をどのフルーツにするか割り当てる
- [x] 写真の説明。何枚アップロードするか、10枚未満ならランダムで、とか
- [x] 画面下部でも左右にタップして落とす位置を指定したい
- [x] 写真リセットボタンを追加
- [x] ゲーム中の下の余白をトル
- [x] 写真選択・リプレイをメニューバーにいれる
- [x] faviconをオリジナルにする
