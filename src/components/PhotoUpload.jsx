import { useCallback, useState, useEffect } from 'react';
import { FRUITS } from '../utils/constants';

const PhotoUpload = ({ uploadedTextures, setUploadedTextures, startGame }) => {
  // 写真とフルーツラベルのマッピング
  const [fruitMapping, setFruitMapping] = useState([]);

  // 画像を円形にクロップしてDataURL化
  const loadAndCropImage = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.beginPath();
        ctx.arc(size/2, size/2, size/2, 0, Math.PI*2);
        ctx.clip();
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w)/2, (size - h)/2, w, h);
        ctx.restore();
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // アップロードされた写真にランダムなフルーツラベルを割り当てる
  useEffect(() => {
    if (uploadedTextures.length > 0) {
      generateFruitMapping(uploadedTextures);
    } else {
      setFruitMapping([]);
    }
  }, [uploadedTextures]);

  // フルーツマッピングを生成する関数
  const generateFruitMapping = (textures) => {
    // 1~10のインデックス配列を作成
    const fruitIndices = Array.from({ length: FRUITS.length }, (_, i) => i);
    
    // インデックス配列をシャッフル
    const shuffledIndices = [...fruitIndices].sort(() => Math.random() - 0.5);
    
    // テクスチャの数に応じてマッピングを作成
    const mapping = textures.map((texture, index) => {
      // 10枚を超える場合は無視
      if (index >= FRUITS.length) return null;
      
      return {
        texture,
        fruitIndex: shuffledIndices[index % shuffledIndices.length],
      };
    }).filter(item => item !== null); // nullを除外
    
    setFruitMapping(mapping);
  };

  // ファイル選択時ハンドラ
  const handleFileChange = useCallback((e) => {
    const files = Array.from(e.target.files);
    
    // 選択されたファイルが0の場合は処理しない
    if (files.length === 0) return;
    
    // 画像を読み込む
    Promise.all(files.map(loadAndCropImage)).then(imageDataList => {
      // 10枚を超える場合はランダムに10枚選択
      let selectedImages = imageDataList;
      if (imageDataList.length > FRUITS.length) {
        // 画像をシャッフル
        selectedImages = [...imageDataList].sort(() => Math.random() - 0.5).slice(0, FRUITS.length);
      }
      // 10枚未満の場合はランダムに追加して10枚にする
      else if (imageDataList.length < FRUITS.length && imageDataList.length > 0) {
        selectedImages = [...imageDataList];
        // 不足分をランダムに追加
        while (selectedImages.length < FRUITS.length) {
          // ランダムに1枚選択して追加
          const randomIndex = Math.floor(Math.random() * imageDataList.length);
          selectedImages.push(imageDataList[randomIndex]);
        }
      }
      
      // 処理済みの画像をセット
      setUploadedTextures(selectedImages);
    });
  }, [setUploadedTextures]);

  // ゲーム開始前に調整済みのテクスチャをGameCanvasに渡す
  const handleStartGame = () => {
    // フルーツマッピングに基づいてテクスチャを準備
    let preparedTextures = [];
    
    // 各フルーツインデックスに対応するテクスチャを設定
    for (let i = 0; i < FRUITS.length; i++) {
      // そのインデックスに対応するマッピングを探す
      const mapped = fruitMapping.find(item => item.fruitIndex === i);
      
      if (mapped) {
        preparedTextures[i] = mapped.texture;
      } else {
        // マッピングがない場合はnull（通常は発生しない）
        preparedTextures[i] = null;
      }
    }
    
    // テクスチャを設定してゲーム開始
    setUploadedTextures(preparedTextures);
    startGame();
  };

  return (
    <div className="upload-container">
      <div className="upload-header">
        推しでスイカゲーム
      </div>
      <h2 className="upload-title">フルーツにしたい写真を<br />アップロード</h2>
      <div className="file-input-container">
        <input 
          type="file" 
          id="file-upload" 
          accept="image/*" 
          multiple 
          onChange={handleFileChange} 
          className="file-input" 
        />
        <label htmlFor="file-upload" className="file-input-label">
          写真を選択
        </label>
        <div className="file-input-text">
          {uploadedTextures.length > 0 
            ? `${uploadedTextures.length}枚の写真が選択されました` 
            : "写真を選択してください"}
        </div>
        {uploadedTextures.length == 0 && (
          <div className="upload-instructions">
            <p className="upload-instruction-main">写真は10枚まで使えるよ！</p>
            <div className="upload-instruction-details">
              <p><span className="instruction-point">★</span>10枚より少ないとき：同じ写真を使って10枚にするよ</p>
              <p><span className="instruction-point">★</span>10枚より多いとき：ランダムで10枚選ぶよ</p>
            </div>
          </div>
        )}
      </div>
      
      {fruitMapping.length > 0 && (
        <div className="fruit-mapping-container">
          <h3 className="mapping-title">フルーツへの割り当て</h3>
          <div className="fruit-mapping-list">
            {Array.from({ length: FRUITS.length }).map((_, fruitIndex) => {
              // 該当するフルーツインデックスのマッピングを探す
              const mappedItem = fruitMapping.find(item => item.fruitIndex === fruitIndex);
              
              // マッピングが見つからない場合はスキップ
              if (!mappedItem) return null;
              
              return (
                <div key={fruitIndex} className="fruit-mapping-item">
                  <img src={mappedItem.texture} alt={`fruit-${fruitIndex}`} className="mapping-image" />
                  <div className="fruit-label">
                    <span className="fruit-number">{FRUITS[fruitIndex].label}</span>
                  </div>
                </div>
              );
            }).filter(Boolean)}
          </div>
        </div>
      )}
      
      <button 
        disabled={uploadedTextures.length === 0} 
        onClick={handleStartGame}
        className="start-button"
      >
        ゲーム開始
      </button>
    </div>
  );
};

export default PhotoUpload; 