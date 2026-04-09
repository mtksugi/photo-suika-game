import { useCallback, useState, useEffect, useRef } from 'react';
import { FRUITS } from '../utils/constants';
import { getMessages } from '../utils/i18n';

const PhotoUpload = ({ uploadedTextures, setUploadedTextures, startGame }) => {
  const text = getMessages();
  // 写真とフルーツラベルのマッピング
  const [fruitMapping, setFruitMapping] = useState([]);
  // ドラッグ中のアイテムを追跡
  const [draggedItem, setDraggedItem] = useState(null);

  // ドラッグ用の追加状態
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [startPosition, setStartPosition] = useState({ x: 0, y: 0 });
  // ドロップ先の要素を保持
  const [dropTarget, setDropTarget] = useState(null);
  const ghostRef = useRef(null);
  const itemRefs = useRef({});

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

  // ドラッグ開始時のハンドラ（マウス用）
  const handleMouseDown = (e, index) => {
    // ドラッグを開始
    setDraggedItem(index);
    
    // 初期位置を記録
    const clientX = e.clientX;
    const clientY = e.clientY;
    setStartPosition({ x: clientX, y: clientY });
    
    // ゴースト要素を作成
    createGhost(itemRefs.current[index], clientX, clientY);
    
    // グローバルイベントを設定
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    e.preventDefault();
  };
  
  // マウス移動時のハンドラ
  const handleMouseMove = (e) => {
    if (draggedItem === null) return;
    
    // ゴースト要素を移動
    moveGhost(e.clientX, e.clientY);
    
    // ドロップ先を検出（ただし入れ替えは行わない）
    findDropTarget(e.clientX, e.clientY);
  };
  
  // マウスアップ時のハンドラ
  const handleMouseUp = () => {
    // ドロップターゲットが設定されていれば入れ替え
    if (dropTarget !== null && draggedItem !== null) {
      swapItems(draggedItem, dropTarget);
    }
    
    // ゴースト要素を削除
    removeGhost();
    
    // 状態をリセット
    setDraggedItem(null);
    setDropTarget(null);
    
    // グローバルイベントを削除
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };
  
  // タッチ開始時のハンドラ
  const handleTouchStart = (e, index) => {
    const touch = e.touches[0];
    setDraggedItem(index);
    setStartPosition({ x: touch.clientX, y: touch.clientY });
    
    // ゴースト要素を作成
    createGhost(itemRefs.current[index], touch.clientX, touch.clientY);
    
    e.preventDefault();
  };
  
  // タッチ移動時のハンドラ
  const handleTouchMove = (e) => {
    if (draggedItem === null) return;
    
    const touch = e.touches[0];
    
    // ゴースト要素を移動
    moveGhost(touch.clientX, touch.clientY);
    
    // ドロップ先を検出（ただし入れ替えは行わない）
    findDropTarget(touch.clientX, touch.clientY);
    
    e.preventDefault();
  };
  
  // タッチ終了時のハンドラ
  const handleTouchEnd = () => {
    // ドロップターゲットが設定されていれば入れ替え
    if (dropTarget !== null && draggedItem !== null) {
      swapItems(draggedItem, dropTarget);
    }
    
    // ゴースト要素を削除
    removeGhost();
    
    // 状態をリセット
    setDraggedItem(null);
    setDropTarget(null);
  };
  
  // ゴースト要素を作成する関数
  const createGhost = (element, x, y) => {
    // 既存のゴーストを削除
    removeGhost();
    
    // 要素のクローンを作成
    const rect = element.getBoundingClientRect();
    const ghost = element.cloneNode(true);
    
    // スタイル設定
    Object.assign(ghost.style, {
      position: 'fixed',
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      zIndex: 1000,
      opacity: 0.8,
      transform: 'scale(1.05)',
      transition: 'transform 0.1s ease',
      pointerEvents: 'none',
      boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)'
    });
    
    // bodyに追加
    document.body.appendChild(ghost);
    ghostRef.current = ghost;
    setDragPosition({ x, y });
  };
  
  // ゴースト要素を移動する関数
  const moveGhost = (x, y) => {
    if (!ghostRef.current) return;
    
    const dx = x - startPosition.x;
    const dy = y - startPosition.y;
    
    ghostRef.current.style.transform = `translate(${dx}px, ${dy}px) scale(1.05)`;
    setDragPosition({ x, y });
  };
  
  // ゴースト要素を削除する関数
  const removeGhost = () => {
    if (ghostRef.current) {
      document.body.removeChild(ghostRef.current);
      ghostRef.current = null;
    }
  };
  
  // ドロップ先を検出する関数（入れ替えは行わない）
  const findDropTarget = (x, y) => {
    const elements = document.elementsFromPoint(x, y);
    
    // フルーツマッピングアイテムを検索
    const targetElement = elements.find(el => 
      el.classList.contains('fruit-mapping-item') && 
      el.dataset.fruitIndex !== undefined &&
      parseInt(el.dataset.fruitIndex) !== draggedItem
    );
    
    if (targetElement) {
      const targetIndex = parseInt(targetElement.dataset.fruitIndex);
      setDropTarget(targetIndex);
    } else {
      setDropTarget(null);
    }
  };

  // アイテムを入れ替える関数
  const swapItems = (sourceIndex, targetIndex) => {
    // 入れ替え処理
    const newMapping = [...fruitMapping];
    const dragItem = newMapping[sourceIndex];
    const targetItem = newMapping[targetIndex];
    
    // フルーツインデックスを直接入れ替え
    const tempIndex = dragItem.fruitIndex;
    dragItem.fruitIndex = targetItem.fruitIndex;
    targetItem.fruitIndex = tempIndex;
    
    setFruitMapping(newMapping);
  };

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
    startGame(preparedTextures);
  };

  return (
    <div className="upload-container">
      <h2 className="upload-title">
        {text.uploadTitle}
        <br />
        {text.uploadTitleLine2}
      </h2>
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
          {text.selectPhoto}
        </label>
        {uploadedTextures.length > 0 && (
          <button 
            onClick={() => {
              setUploadedTextures([]);
              localStorage.removeItem('uploadedTextures');
            }}
            className="reset-button"
          >
            {text.reset}
          </button>
        )}
        <div className="file-input-text">
          {uploadedTextures.length > 0 
            ? text.photosSelected(uploadedTextures.length)
            : text.noPhotoSelected}
        </div>
        {uploadedTextures.length == 0 && (
          <div className="upload-instructions">
            <p className="upload-instruction-main">{text.uploadInstructionMain}</p>
            <div className="upload-instruction-details">
              <p>
                <span className="instruction-point">★</span>
                {text.uploadInstructionLessThan10}
              </p>
              <p>
                <span className="instruction-point">★</span>
                {text.uploadInstructionMoreThan10}
              </p>
              <p>
                <span className="instruction-point">★</span>
                {text.uploadInstructionPrivacy}
              </p>
            </div>
          </div>
        )}
      </div>
      
      {fruitMapping.length > 0 && (
        <div className="fruit-mapping-container">
          <h3 className="mapping-title">{text.mappingTitle}</h3>
          <p className="mapping-instructions">
            <span className="instruction-point">★</span>
            {text.mappingInstruction}
          </p>
          <div className="fruit-mapping-list">
            {Array.from({ length: FRUITS.length }).map((_, fruitIndex) => {
              // 該当するフルーツインデックスのマッピングを探す
              const mappedItem = fruitMapping.find(item => item.fruitIndex === fruitIndex);
              
              // マッピングが見つからない場合はスキップ
              if (!mappedItem) return null;
              
              // マッピングが見つかった場合、そのインデックスを取得
              const itemIndex = fruitMapping.indexOf(mappedItem);
              
              return (
                <div 
                  key={fruitIndex} 
                  className={`fruit-mapping-item ${draggedItem === itemIndex ? 'dragging' : ''}`}
                  data-fruit-index={itemIndex}
                  ref={el => itemRefs.current[itemIndex] = el}
                  onMouseDown={(e) => handleMouseDown(e, itemIndex)}
                  onTouchStart={(e) => handleTouchStart(e, itemIndex)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <img 
                    src={mappedItem.texture} 
                    alt={`fruit-${fruitIndex}`} 
                    className="mapping-image" 
                    draggable="false"
                  />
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
        {text.startGame}
      </button>
    </div>
  );
};

export default PhotoUpload; 