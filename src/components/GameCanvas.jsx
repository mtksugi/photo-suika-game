import { useEffect, useRef, useState, useCallback } from 'react';
import Matter from 'matter-js';
import PhotoUpload from './PhotoUpload';
import HamburgerMenu from './HamburgerMenu';
import { 
  FRUITS, 
  TOP_BOUNDARY, 
  FRUIT_DROP_ZONE_RATIO, 
  UI_MARGIN, 
  INITIAL_FRUIT_POSITION, 
  GAME_OVER_DELAY, 
  NEXT_FRUIT_LEVEL 
} from '../utils/constants';
import { getMessages } from '../utils/i18n';

const GameCanvas = () => {
  const t = getMessages();
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const renderRef = useRef(null);
  const runnerRef = useRef(null);
  const nextFruitRef = useRef(0); // 次に落とすフルーツのインデックス
  const previewFruitRef = useRef(null); // プレビューフルーツの参照
  const gameOverTimerRef = useRef(null); // ゲームオーバー判定用タイマー
  const isInitializedRef = useRef(false); // 初期化済みフラグ

  const [canvasSize, setCanvasSize] = useState(() => {
    // 画面サイズに基づいて初期値を計算
    const width = Math.min(window.innerWidth - 20, 400);
    const height = window.innerHeight - UI_MARGIN;
    return { width, height };
  });
  const [score, setScore] = useState(() => {
    // localStorageからスコアを取得
    const savedScore = localStorage.getItem('currentScore');
    return savedScore ? parseInt(savedScore, 10) : 0;
  });
  const [highScore, setHighScore] = useState(() => {
    // localStorageから高得点を取得
    const saved = localStorage.getItem('suikaHighScore');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [isGameOver, setIsGameOver] = useState(() => {
    // localStorageからゲームオーバー状態を取得
    return localStorage.getItem('isGameOver') === 'true';
  });
  const [nextFruitType, setNextFruitType] = useState(0);
  // ゲーム開始フラグとアップロード画像管理
  const [hasStarted, setHasStarted] = useState(() => {
    return localStorage.getItem('gameStarted') === 'true';
  });
  const [uploadedTextures, setUploadedTextures] = useState(() => {
    const saved = localStorage.getItem('uploadedTextures');
    return saved ? JSON.parse(saved) : [];
  });
  const [fruitTextures, setFruitTextures] = useState(() => {
    const saved = localStorage.getItem('fruitTextures');
    return saved ? JSON.parse(saved) : [];
  });
  // フルーツ操作可能な高さ（計算値）
  const [dropZoneHeight, setDropZoneHeight] = useState(600 * FRUIT_DROP_ZONE_RATIO);

  // visibilitychangeイベントを監視して状態を保存
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        localStorage.setItem('gameStarted', hasStarted);
        localStorage.setItem('uploadedTextures', JSON.stringify(uploadedTextures));
        localStorage.setItem('fruitTextures', JSON.stringify(fruitTextures));
        
        // 追加：現在のスコアとゲーム状態を保存
        localStorage.setItem('currentScore', score.toString());
        localStorage.setItem('isGameOver', isGameOver.toString());
        
        // エンジンが存在する場合、フルーツの状態も保存
        if (engineRef.current) {
          try {
            const { Composite } = Matter;
            const bodies = Composite.allBodies(engineRef.current.world);
            const fruitsData = bodies
              .filter(body => body.label.startsWith('fruit-'))
              .map(body => ({
                x: body.position.x,
                y: body.position.y,
                fruitIndex: body.fruitIndex,
                vx: body.velocity.x,
                vy: body.velocity.y
              }));
            
            localStorage.setItem('fruitsData', JSON.stringify(fruitsData));
          } catch (error) {
            console.error('フルーツデータの保存に失敗:', error);
          }
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hasStarted, uploadedTextures, fruitTextures, score, isGameOver]);

  // ゲーム開始時処理: 10種へのテクスチャマッピング
  const startGame = useCallback((textures) => {
    // 引数からテクスチャが渡された場合はそれを使用し、
    // そうでない場合は現在のuploadedTexturesを使用
    const textureToUse = textures || uploadedTextures;
    setFruitTextures(textureToUse);
    setHasStarted(true);
  }, [uploadedTextures]);

  // 描画オプション取得ヘルパー
  const getRenderOptions = useCallback((fruitIndex, { opacity = 1 } = {}) => {
    const radius = FRUITS[fruitIndex].radius;
    if (hasStarted && fruitTextures.length === FRUITS.length) {
      const texture = fruitTextures[fruitIndex];
      const scale = (radius * 2) / 200;
      return { sprite: { texture, xScale: scale, yScale: scale }, opacity };
    } else {
      return { fillStyle: FRUITS[fruitIndex].color, strokeStyle: '#000', lineWidth: 2, opacity };
    }
  }, [hasStarted, fruitTextures]);

  // プレビューフルーツを更新する関数
  const updatePreviewFruit = useCallback((x) => {
    if (!engineRef.current || isGameOver) return;
    
    const { Bodies, Composite, Body } = Matter;
    
    // 既存のプレビューフルーツを削除
    if (previewFruitRef.current) {
      Composite.remove(engineRef.current.world, previewFruitRef.current);
    }
    
    // 画面上部にプレビューフルーツを表示
    const fruitType = FRUITS[nextFruitRef.current];
    const previewFruit = Bodies.circle(
      x, 
      INITIAL_FRUIT_POSITION, 
      fruitType.radius, 
      {
        isStatic: true, // 静的で物理演算の影響を受けない
        isSensor: true, // センサーなので衝突判定しない
        render: getRenderOptions(nextFruitRef.current, { opacity: 0.5 }),
        label: 'preview'
      }
    );
    
    previewFruitRef.current = previewFruit;
    Composite.add(engineRef.current.world, previewFruit);
  }, [isGameOver, hasStarted, fruitTextures]);

  // ゲームをリスタートする関数
  const restartGame = useCallback(() => {
    if (!engineRef.current) return;
    
    const { Composite, Runner } = Matter;
    
    // スコアをリセット
    setScore(0);
    
    // ゲームオーバー状態を解除
    setIsGameOver(false);
    
    // ゲーム状態をlocalStorageからクリア
    localStorage.setItem('currentScore', '0');
    localStorage.setItem('isGameOver', 'false');
    localStorage.removeItem('fruitsData');
    
    // タイマーをクリア
    if (gameOverTimerRef.current) {
      clearTimeout(gameOverTimerRef.current);
      gameOverTimerRef.current = null;
    }
    
    // エンジンがある場合、全てのフルーツを削除
    if (engineRef.current) {
      // 静的なボディ（壁と地面）以外を削除
      const bodies = Composite.allBodies(engineRef.current.world);
      const nonStaticBodies = bodies.filter(body => !body.isStatic);
      Composite.remove(engineRef.current.world, nonStaticBodies);
      
      // 古いランナーを破棄して新しいランナーを作成
      if (runnerRef.current) {
        Runner.stop(runnerRef.current);
        
        // 新しいランナーを作成して実行
        const newRunner = Runner.create();
        Runner.run(newRunner, engineRef.current);
        runnerRef.current = newRunner;
      }
    }
    
    // プレビューフルーツをリセット
    if (previewFruitRef.current) {
      Composite.remove(engineRef.current.world, previewFruitRef.current);
      previewFruitRef.current = null;
    }

    // 次のフルーツをリセット
    nextFruitRef.current = Math.floor(Math.random() * NEXT_FRUIT_LEVEL);
    setNextFruitType(nextFruitRef.current);

    // プレビューを再表示
    updatePreviewFruit(canvasSize.width / 2);
  }, [updatePreviewFruit, canvasSize.width]);
  
  // フルーツを追加する関数
  const addFruit = useCallback((x) => {
    if (!engineRef.current || isGameOver) return;
    
    const { Bodies, Composite } = Matter;
    
    // 現在のフルーツタイプ
    const fruitType = FRUITS[nextFruitRef.current];
    
    const fruit = Bodies.circle(x, INITIAL_FRUIT_POSITION, fruitType.radius, {
      restitution: 0.5, // 弾性を調整
      friction: 0.1,    // 摩擦を調整
      frictionAir: 0.001, // 空気抵抗
      density: 0.001,    // 密度
      render: getRenderOptions(nextFruitRef.current),
      label: `fruit-${nextFruitRef.current}`, // フルーツタイプを識別用ラベルに
      fruitIndex: nextFruitRef.current // フルーツ種類のインデックス
    });
    
    // プレビューフルーツを削除
    if (previewFruitRef.current) {
      Composite.remove(engineRef.current.world, previewFruitRef.current);
      previewFruitRef.current = null;
    }
    
    // 次のフルーツをセット
    nextFruitRef.current = Math.floor(Math.random() * NEXT_FRUIT_LEVEL);
    setNextFruitType(nextFruitRef.current);
    
    // 新しいフルーツを追加
    Composite.add(engineRef.current.world, fruit);
    
    // 少し待ってから次のプレビューを表示（常に中央）
    setTimeout(() => {
      if (renderRef.current && !isGameOver) {
        // 画面の中央にプレビューを表示
        updatePreviewFruit(canvasSize.width / 2);
      }
    }, 300);
  }, [isGameOver, canvasSize.width, hasStarted, fruitTextures]);

  // キャンバス上部のクリック/タップ処理
  const handleCanvasInteraction = useCallback((x, y) => {
    if (y < dropZoneHeight && !isGameOver) {
      addFruit(x);
    }
  }, [addFruit, isGameOver, dropZoneHeight]);

  useEffect(() => {
    if (!hasStarted) return;
    // 既に初期化済みなら再初期化しない
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;
    
    // Matter.jsのモジュール
    const { Engine, Render, Runner, Bodies, Body, Composite, Events, Mouse, MouseConstraint } = Matter;

    // 物理エンジンを作成
    const engine = Engine.create({
      positionIterations: 6,
      velocityIterations: 4
    });
    engineRef.current = engine;

    // ビューポートのサイズを取得
    const updateCanvasSize = () => {
      // スマホ向けに幅を調整（最大幅400px）
      const width = canvasSize.width;
      // 高さは幅の1.5倍で縦長に
      const height = canvasSize.height; 
      
      setCanvasSize({ width, height });
      // ドロップゾーンの高さを更新
      setDropZoneHeight(height * FRUIT_DROP_ZONE_RATIO);
      
      // レンダラーが存在する場合はサイズを更新
      if (renderRef.current) {
        renderRef.current.options.width = width;
        renderRef.current.options.height = height;
        renderRef.current.canvas.width = width;
        renderRef.current.canvas.height = height;
        Render.setPixelRatio(renderRef.current, window.devicePixelRatio);
      }
    };

    // 初期サイズ設定
    updateCanvasSize();

    // レンダラーを作成
    const render = Render.create({
      element: canvasRef.current,
      engine: engine,
      options: {
        width: canvasSize.width,
        height: canvasSize.height,
        wireframes: false,
        background: '#f0f8ff',
        pixelRatio: window.devicePixelRatio
      }
    });
    renderRef.current = render;

    // Matter.jsのマウスとConstraintは削除（自前で処理）
    
    // ドラッグ状態を管理する変数
    let isDragging = false;
    let dragStartPosition = { x: 0, y: 0 };
    let lastClickTime = 0;
    
    // フルーツを直接追加する関数
    const addFruitAt = (x) => {
      const now = Date.now();
      // 連続して素早くフルーツが追加されるのを防止（300ms以内）
      if (now - lastClickTime < 300) return;
      
      handleCanvasInteraction(x, INITIAL_FRUIT_POSITION);
      lastClickTime = now;
    };

    // PCでのクリックイベントハンドラー - シンプルなクリック用
    const handleSimpleClick = (event) => {
      // ドラッグ操作ではない場合のみクリックイベントを処理
      if (isDragging) {
        return;
      }
      
      event.preventDefault();
      event.stopPropagation();
      
      if (isGameOver) return;
      
      const rect = render.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      
      if (y < dropZoneHeight) {
        addFruitAt(x);
      }
    };
    
    // PCでのドラッグ処理用のイベントハンドラー
    const handleMouseDown = (event) => {
      if (isGameOver) return;
      
      const rect = render.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      
      if (y < dropZoneHeight) {
        isDragging = true;
        dragStartPosition = { x, y };
        
        // プレビューフルーツを表示
        if (previewFruitRef.current) {
          Body.setPosition(previewFruitRef.current, {
            x: x,
            y: INITIAL_FRUIT_POSITION
          });
        } else {
          updatePreviewFruit(x);
        }
      }
    };
    
    const handleMouseMove = (event) => {
      if (isGameOver) return;
      
      const rect = render.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      
      // ドラッグ中なら位置を更新
      if (isDragging && y < dropZoneHeight) {
        if (previewFruitRef.current) {
          Body.setPosition(previewFruitRef.current, {
            x: x,
            y: INITIAL_FRUIT_POSITION
          });
        }
      } else if (y < dropZoneHeight) {
        // 上部にマウスがある場合はプレビュー表示
        if (previewFruitRef.current) {
          Body.setPosition(previewFruitRef.current, {
            x: x,
            y: INITIAL_FRUIT_POSITION
          });
        } else {
          updatePreviewFruit(x);
        }
      }
    };
    
    const handleMouseUp = (event) => {
      
      if (!isDragging || isGameOver) return;
      
      const now = Date.now();
      const rect = render.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      
      // 連続クリック防止（300ms以内）
      if (now - lastClickTime > 300) {
        
        if (previewFruitRef.current) {
          addFruit(previewFruitRef.current.position.x);
        } else {
          addFruit(x);
        }
        
        lastClickTime = now;
      }
      
      // フラグをリセット
      isDragging = false;
    };
    
    // タッチイベント用のハンドラー
    const handleTouchStart = (event) => {
      event.preventDefault();
      
      if (isGameOver) return;
      
      if (event.touches && event.touches[0]) {
        const rect = render.canvas.getBoundingClientRect();
        const x = event.touches[0].clientX - rect.left;
        const y = event.touches[0].clientY - rect.top;
        
        if (y < dropZoneHeight) {
          isDragging = true;
          dragStartPosition = { x, y };
          
          // プレビューフルーツを表示
          if (previewFruitRef.current) {
            Body.setPosition(previewFruitRef.current, {
              x: x,
              y: INITIAL_FRUIT_POSITION
            });
          } else {
            updatePreviewFruit(x);
          }
        }
      }
    };
    
    const handleTouchMove = (event) => {
      event.preventDefault();
      
      if (!isDragging || isGameOver) return;
      
      if (event.touches && event.touches[0]) {
        const rect = render.canvas.getBoundingClientRect();
        const x = event.touches[0].clientX - rect.left;
        const y = event.touches[0].clientY - rect.top;
        
        if (y < dropZoneHeight && previewFruitRef.current) {
          Body.setPosition(previewFruitRef.current, {
            x: x,
            y: INITIAL_FRUIT_POSITION
          });
        }
      }
    };
    
    const handleTouchEnd = (event) => {
      event.preventDefault();
      
      if (!isDragging || isGameOver) return;
      
      const now = Date.now();
      // 連続追加防止
      if (now - lastClickTime < 300) {
        isDragging = false;
        return;
      }
      
      // タッチ終了時の位置ではなく、最後にプレビューが表示されていた位置
      if (previewFruitRef.current) {
        addFruit(previewFruitRef.current.position.x);
      } else {
        // プレビューがなければ開始位置
        addFruit(dragStartPosition.x);
      }
      
      lastClickTime = now;
      isDragging = false;
    };

    // イベントリスナーを追加（重複を避ける）
    render.canvas.addEventListener('mousedown', handleMouseDown);
    render.canvas.addEventListener('mousemove', handleMouseMove);
    render.canvas.addEventListener('mouseup', handleMouseUp);
    render.canvas.addEventListener('click', handleSimpleClick);
    render.canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    render.canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    render.canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    window.addEventListener('resize', updateCanvasSize);

    // 壁と地面を作成（サイズに合わせて調整）
    const centerX = canvasSize.width / 2;
    const wallHeight = canvasSize.height;
    const wallThickness = 20;

    const ground = Bodies.rectangle(
      centerX, 
      canvasSize.height - wallThickness/2, 
      canvasSize.width, 
      wallThickness, 
      { 
        isStatic: true,
        restitution: 0.2, // 地面の弾性を減らす
        friction: 0.8,    // 地面の摩擦を増やす
        render: { fillStyle: '#3f6f9f' },
        label: 'ground'
      }
    );

    const leftWall = Bodies.rectangle(
      wallThickness/2, 
      wallHeight/2, 
      wallThickness, 
      wallHeight, 
      { 
        isStatic: true,
        restitution: 0.3, // 壁の弾性
        friction: 0.1,    // 壁の摩擦
        render: { fillStyle: '#3f6f9f' },
        label: 'wall'
      }
    );

    const rightWall = Bodies.rectangle(
      canvasSize.width - wallThickness/2, 
      wallHeight/2, 
      wallThickness, 
      wallHeight, 
      { 
        isStatic: true,
        restitution: 0.3, // 壁の弾性
        friction: 0.1,    // 壁の摩擦
        render: { fillStyle: '#3f6f9f' },
        label: 'wall'
      }
    );

    // 上部境界線
    const topBoundary = Bodies.rectangle(
      centerX,
      TOP_BOUNDARY,
      canvasSize.width,
      1,
      {
        isStatic: true,
        isSensor: true, // センサーなので物理的には衝突しない
        render: { 
          fillStyle: 'rgba(255,0,0,0.2)',   // 赤色で不透明度を上げる
          strokeStyle: 'rgba(255,0,0,0.2)', // 輪郭も赤色で、さらに不透明に
          lineWidth: 1
        },
        label: 'topBoundary'
      }
    );

    // 初期の次のフルーツを設定
    const initialFruitIndex = Math.floor(Math.random() * NEXT_FRUIT_LEVEL);
    nextFruitRef.current = initialFruitIndex;
    setNextFruitType(initialFruitIndex);

    // 初期プレビューフルーツを表示
    updatePreviewFruit(canvasSize.width / 2);

    // 実行
    Render.run(render);
    const runner = Runner.create();
    Runner.run(runner, engine);
    runnerRef.current = runner;

    // 世界に追加
    Composite.add(engine.world, [ground, leftWall, rightWall, topBoundary]);
    
    // 保存されたフルーツデータがあれば復元
    const savedFruitsData = localStorage.getItem('fruitsData');
    if (savedFruitsData && !isGameOver) {
      try {
        const fruitsData = JSON.parse(savedFruitsData);
        
        // 保存されていたフルーツデータをもとにフルーツを復元
        fruitsData.forEach(fruitData => {
          const fruit = Bodies.circle(
            fruitData.x, 
            fruitData.y, 
            FRUITS[fruitData.fruitIndex].radius, 
            {
              restitution: 0.5,
              friction: 0.1,
              frictionAir: 0.001,
              density: 0.001,
              render: getRenderOptions(fruitData.fruitIndex),
              label: `fruit-${fruitData.fruitIndex}`,
              fruitIndex: fruitData.fruitIndex
            }
          );
          
          // 速度も復元
          Body.setVelocity(fruit, {
            x: fruitData.vx,
            y: fruitData.vy
          });
          
          Composite.add(engine.world, fruit);
        });
        
      } catch (error) {
        console.error('フルーツデータの復元に失敗:', error);
      }
    }

    // ゲームオーバー判定関数
    const checkGameOver = () => {
      if (isGameOver) return;
      
      const bodies = Composite.allBodies(engine.world);
      const fruitBodies = bodies.filter(body => body.label.startsWith('fruit-'));
      
      // 上部境界線よりも上にフルーツがあるか
      const fruitsAboveBoundary = fruitBodies.some(body => {
        // 停止していると判断する速度のしきい値
        const isAlmostStopped = 
          Math.abs(body.velocity.x) < 0.2 && 
          Math.abs(body.velocity.y) < 0.2;
        
        // 境界線より上で、ほぼ停止している
        return body.position.y < TOP_BOUNDARY && isAlmostStopped;
      });
      
      if (fruitsAboveBoundary) {
        // 一定時間後にゲームオーバー判定
        if (!gameOverTimerRef.current) {
          // ゲームオーバータイマー
          gameOverTimerRef.current = setTimeout(() => {
            // ゲームオーバー状態に設定
            setIsGameOver(true);
            
            // エンジンを停止
            if (runnerRef.current) {
              Runner.stop(runnerRef.current);
            }
            
            // プレビューフルーツを削除
            if (previewFruitRef.current) {
              Composite.remove(engine.world, previewFruitRef.current);
              previewFruitRef.current = null;
            }
            
            gameOverTimerRef.current = null;
          }, GAME_OVER_DELAY);
        }
      } else {
        // フルーツが境界線より下に下がったらタイマークリア
        if (gameOverTimerRef.current) {
          clearTimeout(gameOverTimerRef.current);
          gameOverTimerRef.current = null;
        }
      }
    };

    // 衝突検出のイベントリスナー
    Events.on(engine, 'collisionStart', (event) => {
      // 既に処理済みのボディを追跡するセット
      const processedBodies = new Set();
      
      // 全ての衝突ペアをチェック
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;
        
        // 既に処理済みのボディはスキップ
        if (processedBodies.has(bodyA.id) || processedBodies.has(bodyB.id)) {
          return;
        }
        
        // 両方がフルーツであるか確認
        if (bodyA.label.startsWith('fruit-') && bodyB.label.startsWith('fruit-')) {
          // フルーツインデックスが同じか確認
          if (bodyA.fruitIndex === bodyB.fruitIndex) {
            // 次のフルーツインデックス
            const nextIndex = bodyA.fruitIndex + 1;
            
            // 最大フルーツのインデックスを超えていないか確認
            if (nextIndex < FRUITS.length) {
              // 処理済みにマーク
              processedBodies.add(bodyA.id);
              processedBodies.add(bodyB.id);
              
              const fruitType = FRUITS[nextIndex];
              
              // 新しい合体フルーツの位置（2つのフルーツの間）
              const newX = (bodyA.position.x + bodyB.position.x) / 2;
              const newY = (bodyA.position.y + bodyB.position.y) / 2;
              
              // 2つのフルーツを削除
              Composite.remove(engine.world, [bodyA, bodyB]);
              
              // 次のサイズのフルーツを追加
              const newFruit = Bodies.circle(newX, newY, fruitType.radius, {
                restitution: 0.5, // 弾性を調整
                friction: 0.1,    // 摩擦を調整
                frictionAir: 0.001, // 空気抵抗
                density: 0.001,    // 密度
                render: getRenderOptions(nextIndex),
                label: `fruit-${nextIndex}`,
                fruitIndex: nextIndex
              });
              
              // 速度を保持して次のフルーツに引き継ぐ
              const avgVelocityX = (bodyA.velocity.x + bodyB.velocity.x) / 2;
              const avgVelocityY = (bodyA.velocity.y + bodyB.velocity.y) / 2;
              
              Composite.add(engine.world, newFruit);
              
              // 合体後のフルーツに速度を設定（自然な動きに）
              Body.setVelocity(newFruit, { 
                x: avgVelocityX * 0.8, 
                y: avgVelocityY * 0.8 
              });
              
              // スコア加算
              setScore(prevScore => {
                const newScore = prevScore + (nextIndex + 1) * 10;
                // 新しいスコアをlocalStorageに保存
                localStorage.setItem('currentScore', newScore.toString());
                return newScore;
              });
            }
          }
        }
      });
    });

    // 毎フレームの更新
    Events.on(engine, 'afterUpdate', () => {
      // ゲームオーバーチェック
      checkGameOver();
    });

    // クリーンアップ
    return () => {
      isInitializedRef.current = false;
      
      // エンジン停止
      if (runnerRef.current) {
        Runner.stop(runnerRef.current);
      }
      if (renderRef.current) {
        Render.stop(renderRef.current);
      }
      
      // イベントリスナーのクリーンアップ
      if (engineRef.current) {
        Events.off(engineRef.current, 'collisionStart');
        Events.off(engineRef.current, 'afterUpdate');
      }
      
      // ゲームオーバータイマークリア
      if (gameOverTimerRef.current) {
        clearTimeout(gameOverTimerRef.current);
        gameOverTimerRef.current = null;
      }
      
      // DOMイベントリスナーの削除
      if (renderRef.current && renderRef.current.canvas) {
        renderRef.current.canvas.removeEventListener('click', handleSimpleClick);
        renderRef.current.canvas.removeEventListener('mousedown', handleMouseDown);
        renderRef.current.canvas.removeEventListener('mousemove', handleMouseMove);
        renderRef.current.canvas.removeEventListener('mouseup', handleMouseUp);
        renderRef.current.canvas.removeEventListener('touchstart', handleTouchStart);
        renderRef.current.canvas.removeEventListener('touchmove', handleTouchMove);
        renderRef.current.canvas.removeEventListener('touchend', handleTouchEnd);
      }
      window.removeEventListener('resize', updateCanvasSize);
      
      // キャンバス要素のクリーンアップ
      if (renderRef.current && renderRef.current.canvas) {
        renderRef.current.canvas.remove();
        renderRef.current.canvas = null;
        renderRef.current.context = null;
      }
      
      // 参照のクリア
      engineRef.current = null;
      renderRef.current = null;
      runnerRef.current = null;
      previewFruitRef.current = null;
    };
  }, [hasStarted]);

  // ゲームオーバー後にハイスコアを更新してローカルストレージに保存
  useEffect(() => {
    if (isGameOver) {
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('suikaHighScore', score.toString());
      }
      
      // ゲームオーバー状態もlocalStorageに保存
      localStorage.setItem('isGameOver', 'true');
    }
  }, [isGameOver, score, highScore]);

  // 写真選択画面に戻る関数を追加
  const resetToPhotoUpload = useCallback(() => {
    // ゲーム状態をリセット
    setHasStarted(false);
    
    // 必要に応じて他の状態もリセット
    setScore(0);
    setIsGameOver(false);
    
    // ゲーム状態をlocalStorageからクリア（gameStartedはfalseに設定）
    localStorage.removeItem('currentScore');
    localStorage.removeItem('isGameOver');
    localStorage.removeItem('fruitsData');
    localStorage.setItem('gameStarted', 'false');
    
    // ゲームエンジン関連のクリーンアップ
    if (engineRef.current) {
      const { Composite, Runner } = Matter;
      
      // タイマーをクリア
      if (gameOverTimerRef.current) {
        clearTimeout(gameOverTimerRef.current);
        gameOverTimerRef.current = null;
      }
      
      // エンジンが動いている場合は停止
      if (runnerRef.current) {
        Runner.stop(runnerRef.current);
      }
      
      // エンジンをリセット
      isInitializedRef.current = false;
    }
  }, []);

  // ゲーム開始前のアップロードUI
  if (!hasStarted) {
    return (
      <>
        <div className="game-header">
          <h1>{t.gameTitle}</h1>
          <HamburgerMenu
            showGameMenuItems={false}
            onReplay={restartGame}
            onPhotoSelect={resetToPhotoUpload}
          />
        </div>
        <PhotoUpload 
          uploadedTextures={uploadedTextures}
          setUploadedTextures={setUploadedTextures}
          startGame={startGame}
        />
      </>
    );
  }

  return (
    <>
      <div className="game-header">
        <h1>{t.gameTitle}</h1>
        <HamburgerMenu
          showGameMenuItems={true}
          onReplay={restartGame}
          onPhotoSelect={resetToPhotoUpload}
        />
      </div>
      <div className="game-container">
        
        <div className="score-board">
          <div className="score-display">{t.scoreLabel}: {score}</div>
          <div className="high-score-display">{t.highScoreLabel}: {highScore}</div>
        </div>
        
        <div 
          ref={canvasRef} 
          className="canvas-container"
        />
        
        {isGameOver && (
          <div className="game-over-overlay">
            <div className="game-over-content">
              <h2>{t.gameOverTitle}</h2>
              <p>{t.gameOverScore}: {score}</p>
              <p>{t.gameOverHighScore}: {highScore}</p>
              <button className="restart-button" onClick={restartGame}>
                {t.playAgain}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default GameCanvas;