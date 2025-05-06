// フルーツタイプの定義
export const FRUITS = [
  { radius: 15, color: '#FF7F7F', label: '1', next: 1 }, // チェリー
  { radius: 22, color: '#FFBF7F', label: '2', next: 2 }, // イチゴ
  { radius: 30, color: '#FFFF7F', label: '3', next: 3 }, // ぶどう
  { radius: 40, color: '#BFFF7F', label: '4', next: 4 }, // キウイ
  { radius: 50, color: '#7FFF7F', label: '5', next: 5 }, // みかん
  { radius: 60, color: '#7FFFFF', label: '6', next: 6 }, // りんご
  { radius: 70, color: '#7FBFFF', label: '7', next: 7 }, // パイナップル
  { radius: 80, color: '#7F7FFF', label: '8', next: 8 }, // メロン
  { radius: 90, color: '#FF7FFF', label: '9', next: 9 }, // すいか
  { radius: 100, color: '#FFFF00', label: '10', next: null }, // 最大フルーツ
];

// 上部境界ラインの位置 (ゲームオーバー判定用)
export const TOP_BOUNDARY = 100;

// フルーツ操作エリアの割合（キャンバスの高さに対する比率）
export const FRUIT_DROP_ZONE_RATIO = 0.8;

// UIのための上下のマージン
export const UI_MARGIN = 100;

// フルーツの初期位置
export const INITIAL_FRUIT_POSITION = 50;

// ゲームオーバー判定の遅延時間（ミリ秒）
export const GAME_OVER_DELAY = 500;

// 次のフルーツに設定できるレベル
export const NEXT_FRUIT_LEVEL = 4; 

export const CONTACT_URL = "https://form.jotform.com/251251782724457";
