import { useCallback } from 'react';

const PhotoUpload = ({ uploadedTextures, setUploadedTextures, startGame }) => {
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

  // ファイル選択時ハンドラ
  const handleFileChange = useCallback((e) => {
    const files = Array.from(e.target.files);
    Promise.all(files.map(loadAndCropImage)).then(setUploadedTextures);
  }, [setUploadedTextures]);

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
      
      {uploadedTextures.length > 0 && (
        <div className="preview-list">
          {uploadedTextures.map((tex, idx) => (
            <img key={idx} src={tex} alt={`preview-${idx}`} className="preview-image" />
          ))}
        </div>
      )}
      
      <button 
        disabled={uploadedTextures.length === 0} 
        onClick={startGame}
        className="start-button"
      >
        ゲーム開始
      </button>
    </div>
  );
};

export default PhotoUpload; 