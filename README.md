# 自分の好きな写真をフルーツにできるスイカゲーム

## develop

```bash
npm run dev
```

## deploy
```bash
npm run build
npx wrangler pages deploy dist --project-name oshi-suika-game
```

## TODO

- [ ] ゲームオーバー条件がおかしい。
- [ ] ゲームオーバーする線を表示する
- [ ] 3つ同じフルーツがあると1つになる（2つ合体するのが正解）
- [ ] 写真をどのフルーツにするか割り当てる
- [ ] 写真の説明。何枚アップロードするか、10枚未満ならランダムで、とか
- [ ] 画面下部でも左右にタップして落とす位置を指定したい
