import { useState, useEffect, useCallback, useMemo } from 'react';
import { Toaster, toast } from 'sonner';

// ===================== 类型定义 =====================
type GameState = 'start' | 'playing' | 'gameOver';
type Direction = 'up' | 'down' | 'left' | 'right';

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  threshold: number;
}

interface Skin {
  id: string;
  name: string;
  price: number;
  unlocked: boolean;
  icon: string;
  color: string;
}

// ===================== 工具函数 =====================
// 音效工具（模拟实现，实际可替换为音频文件）
const playCorrectSound = () => {
  const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-achievement-bell-600.mp3');
  audio.volume = 0.5;
  audio.play().catch(() => {});
};

const playErrorSound = () => {
  const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-wrong-answer-tone-2870.mp3');
  audio.volume = 0.5;
  audio.play().catch(() => {});
};

const playTickSound = () => {
  const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-fast-small-sweep-transition-166.mp3');
  audio.volume = 0.3;
  audio.play().catch(() => {});
};

// 成就工具
const loadAchievements = (): Achievement[] => {
  try {
    const saved = localStorage.getItem('directionMazeAchievements');
    if (saved) return JSON.parse(saved);
  } catch (err) {
    toast.error('成就加载失败');
  }
  return [
    { id: '1', title: '新手入门', description: '获得10分', icon: '🏆', unlocked: false, threshold: 10 },
    { id: '2', title: '方向大师', description: '获得20分', icon: '🎯', unlocked: false, threshold: 20 },
    { id: '3', title: '迷宫王者', description: '获得30分', icon: '👑', unlocked: false, threshold: 30 },
    { id: '4', title: '极速挑战者', description: '获得40分', icon: '⚡', unlocked: false, threshold: 40 },
    { id: '5', title: '硬币收藏家', description: '累计获得100枚硬币', icon: '🪙', unlocked: false, threshold: 100 },
  ];
};

const saveAchievements = (achievements: Achievement[]) => {
  try {
    localStorage.setItem('directionMazeAchievements', JSON.stringify(achievements));
  } catch (err) {
    toast.error('成就保存失败');
  }
};

const checkAchievements = (score: number, coins: number, achievements: Achievement[]): Achievement[] => {
  return achievements.map(ach => {
    if (ach.unlocked) return ach;
    // 分数类成就 vs 硬币类成就
    const isScoreAch = ach.id !== '5';
    const thresholdMet = isScoreAch ? score >= ach.threshold : coins >= ach.threshold;
    return thresholdMet ? { ...ach, unlocked: true } : ach;
  });
};

const getNewlyUnlockedAchievements = (
  oldScore: number, newScore: number,
  oldCoins: number, newCoins: number,
  achievements: Achievement[]
): Achievement[] => {
  return achievements
    .filter(ach => !ach.unlocked)
    .map(ach => {
      const isScoreAch = ach.id !== '5';
      const oldMet = isScoreAch ? oldScore >= ach.threshold : oldCoins >= ach.threshold;
      const newMet = isScoreAch ? newScore >= ach.threshold : newCoins >= ach.threshold;
      return newMet && !oldMet ? { ...ach, unlocked: true } : null;
    })
    .filter(Boolean) as Achievement[];
};

// 皮肤工具
const loadSkins = (): Skin[] => {
  try {
    const saved = localStorage.getItem('directionMazeSkins');
    if (saved) return JSON.parse(saved);
  } catch (err) {
    toast.error('皮肤加载失败');
  }
  return [
    { id: 'default', name: '默认皮肤', price: 0, unlocked: true, icon: '🔵', color: '#3b82f6' },
    { id: 'red', name: '热血红', price: 50, unlocked: false, icon: '🔴', color: '#ef4444' },
    { id: 'green', name: '森林绿', price: 80, unlocked: false, icon: '🟢', color: '#22c55e' },
    { id: 'yellow', name: '阳光黄', price: 120, unlocked: false, icon: '🟡', color: '#eab308' },
    { id: 'purple', name: '梦幻紫', price: 150, unlocked: false, icon: '🟣', color: '#a855f7' },
  ];
};

const saveSkins = (skins: Skin[]) => {
  try {
    localStorage.setItem('directionMazeSkins', JSON.stringify(skins));
  } catch (err) {
    toast.error('皮肤保存失败');
  }
};

const getSelectedSkin = (): string => {
  try {
    return localStorage.getItem('directionMazeSelectedSkin') || 'default';
  } catch (err) {
    return 'default';
  }
};

const setSelectedSkin = (skinId: string) => {
  try {
    localStorage.setItem('directionMazeSelectedSkin', skinId);
  } catch (err) {
    toast.error('皮肤选择失败');
  }
};

const loadCoins = (): number => {
  try {
    const saved = localStorage.getItem('directionMazeCoins');
    return saved ? parseInt(saved, 10) : 0;
  } catch (err) {
    toast.error('硬币加载失败');
    return 0;
  }
};

const saveCoins = (coins: number) => {
  try {
    localStorage.setItem('directionMazeCoins', coins.toString());
  } catch (err) {
    toast.error('硬币保存失败');
  }
};
interface PurchaseResult {
  success: boolean;
  message: string;
  newSkins?: Skin[];
  newCoins?: number;
}

const purchaseSkin = (skins: Skin[], skinId: string, coins: number): PurchaseResult => {
  const skin = skins.find(s => s.id === skinId);
  if (!skin) return { success: false, message: '皮肤不存在' };
  if (skin.unlocked) return { success: false, message: '该皮肤已解锁' };
  if (skin.price > coins) return { success: false, message: '硬币不足' };

  const newSkins = skins.map(s => s.id === skinId ? { ...s, unlocked: true } : s);
  const newCoins = coins - skin.price;
  return { success: true, message: `成功解锁${skin.name}`, newSkins, newCoins };
};

// 通用工具函数
const directions: Direction[] = ['up', 'down', 'left', 'right'];

const getRandomDirection = (exclude?: Direction[]): Direction => {
  const available = exclude?.length ? directions.filter(d => !exclude.includes(d)) : directions;
  return available[Math.floor(Math.random() * available.length)];
};

const areSameDirections = (arr1: Direction[], arr2: Direction[]): boolean => {
  if (arr1.length !== arr2.length) return false;
  const sorted1 = [...arr1].sort();
  const sorted2 = [...arr2].sort();
  return sorted1.every((val, idx) => val === sorted2[idx]);
};

const getRandomDirections = (count: number, previousDirections?: Direction[]): Direction[] => {
  const generateUnique = () => {
    const result: Direction[] = [];
    while (result.length < count) {
      const dir = getRandomDirection(result);
      if (!result.includes(dir)) result.push(dir);
    }
    return result;
  };

  let result = generateUnique();
  let attempts = 0;
  const maxAttempts = 10;

  while (previousDirections && previousDirections.length > 1 && areSameDirections(result, previousDirections) && attempts < maxAttempts) {
    result = generateUnique();
    attempts++;
  }

  return result;
};

const getTimeLimit = (score: number): number => {
  if (score >= 40) return 1500;
  if (score >= 30) return 2000;
  if (score >= 20) return 2500;
  if (score >= 10) return 3000;
  return 3500;
};

// ===================== 组件实现 =====================
const StartScreen = ({
  highScore, coins, onStart, onShowAchievements, onShowShop, achievements
}: {
  highScore: number;
  coins: number;
  onStart: () => void;
  onShowAchievements: () => void;
  onShowShop: () => void;
  achievements: Achievement[];
}) => {
  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;

  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-4">
      <h1 className="text-4xl font-bold mb-6 text-gray-800">方向迷宫</h1>
      <p className="text-xl mb-2">最高分: <span className="font-bold">{highScore}</span></p>
      <p className="text-xl mb-6">硬币: <span className="font-bold text-yellow-500">{coins}</span></p>
      <p className="text-md mb-8">成就进度: {unlockedCount}/{totalCount}</p>

      <button
        onClick={onStart}
        className="bg-blue-500 hover:bg-blue-600 text-white py-3 px-8 rounded-lg text-xl mb-4 transition-all duration-200"
      >
        开始游戏
      </button>

      <div className="flex gap-4">
        <button
          onClick={onShowAchievements}
          className="bg-green-500 hover:bg-green-600 text-white py-2 px-6 rounded-lg transition-all duration-200"
        >
          成就
        </button>
        <button
          onClick={onShowShop}
          className="bg-purple-500 hover:bg-purple-600 text-white py-2 px-6 rounded-lg transition-all duration-200"
        >
          皮肤商店
        </button>
      </div>

      <div className="mt-8 text-sm text-gray-600 text-center">
        <p>游戏规则：点击与显示方向不同的按钮</p>
        <p>分数越高，时间越短，箭头越多！</p>
      </div>
    </div>
  );
};

const GameScreen = ({
  score, highScore, currentDirections, onDirectionClick,
  timeLeft, maxTime, clickedButton, isError, isSuccess,
  isGameOver, currentSkin
}: {
  score: number;
  highScore: number;
  currentDirections: Direction[];
  onDirectionClick: (dir: Direction) => void;
  timeLeft: number;
  maxTime: number;
  clickedButton: Direction | null;
  isError: boolean;
  isSuccess: boolean;
  isGameOver: boolean;
  currentSkin?: Skin;
}) => {
  const progress = (timeLeft / maxTime) * 100;
  const timerColor = progress > 50 ? 'bg-green-500' : progress > 20 ? 'bg-yellow-500' : 'bg-red-500';
  const skinColor = currentSkin?.color || '#3b82f6';

  const dirButtonStyles = (dir: Direction) => {
    const base = `w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-2xl sm:text-3xl font-bold transition-all duration-200 shadow-md`;
    const active = clickedButton === dir ? 'scale-95' : 'hover:scale-105';
    const error = isError && clickedButton === dir ? 'bg-red-500 text-white' : '';
    const success = isSuccess && clickedButton === dir ? 'bg-green-500 text-white' : '';
    const disabled = isError || isSuccess || isGameOver ? 'cursor-not-allowed opacity-70' : '';

    return `${base} ${active} ${error} ${success} ${disabled}`;
  };



  const dirIcon = (dir: Direction) => {
    switch (dir) {
      case 'up': return '↑';
      case 'down': return '↓';
      case 'left': return '←';
      case 'right': return '→';
    }
  };

  return (
    <div className="flex flex-col items-center justify-between h-full p-4">
      <div className="w-full flex justify-between items-center">
        <p className="text-xl font-bold">分数: {score}</p>
        <p className="text-xl font-bold">最高分: {highScore}</p>
      </div>

      <div className="w-full max-w-md mb-8">
        <div className="h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
          <div
            className={`h-full ${timerColor} transition-all duration-100`}
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <p className="text-right text-sm mt-1">剩余时间: {Math.round(timeLeft / 1000)}s</p>
      </div>

      <div className="text-center mb-8 sm:mb-12">
      <p className="text-xl sm:text-2xl mb-4 font-medium">点击不同的方向！</p>
      <div className="flex justify-center gap-2 sm:gap-4">
        {currentDirections.map((dir, idx) => (
          <div
            key={idx}
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gray-800 text-white flex items-center justify-center text-xl sm:text-2xl shadow-lg"
          >
            {dirIcon(dir)}
          </div>
        ))}
      </div>
    </div>


      <div className="grid grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
      {directions.map((dir) => (
        <button
          key={dir}
          onClick={() => onDirectionClick(dir)}
          className={dirButtonStyles(dir)}
          style={{ backgroundColor: skinColor }}
          disabled={isError || isSuccess || isGameOver}
        >
          {dirIcon(dir)}
        </button>
      ))}
    </div>

    </div>
  );
};

const GameOverScreen = ({
  score, highScore, onRestart, onBackToMenu, onShowAchievements, newAchievements
}: {
  score: number;
  highScore: number;
  onRestart: () => void;
  onBackToMenu: () => void;
  onShowAchievements: () => void;
  newAchievements: Achievement[];
}) => {
  return (
    <div className="flex flex-col items-center justify-center h-full p-4">
      <h1 className="text-4xl font-bold mb-4 text-red-500">游戏结束</h1>
      <p className="text-2xl mb-2">最终分数: <span className="font-bold">{score}</span></p>
      <p className="text-2xl mb-8">最高分: <span className="font-bold">{highScore}</span></p>

      {newAchievements.length > 0 && (
        <div className="mb-8 p-4 bg-yellow-50 rounded-lg border border-yellow-200 w-full max-w-md">
          <h3 className="text-xl font-bold mb-2">恭喜解锁新成就！</h3>
          <div className="flex flex-col gap-2">
            {newAchievements.map(ach => (
              <div key={ach.id} className="flex items-center gap-2">
                <span>{ach.icon}</span>
                <span>{ach.title}: {ach.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-4 mb-6">
        <button
          onClick={onRestart}
          className="bg-blue-500 hover:bg-blue-600 text-white py-3 px-8 rounded-lg text-xl transition-all duration-200"
        >
          重新开始
        </button>
        <button
          onClick={onBackToMenu}
          className="bg-gray-500 hover:bg-gray-600 text-white py-3 px-8 rounded-lg text-xl transition-all duration-200"
        >
          返回菜单
        </button>
      </div>

      <button
        onClick={onShowAchievements}
        className="bg-green-500 hover:bg-green-600 text-white py-2 px-6 rounded-lg transition-all duration-200"
      >
        查看成就
      </button>
    </div>
  );
};

const AchievementNotification = ({
  achievement, onClose
}: {
  achievement: Achievement | null;
  onClose: () => void;
}) => {
  if (!achievement) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-white p-4 rounded-lg shadow-lg border-l-4 border-yellow-500 flex items-center gap-3 z-50 animate-slide-up">
      <span className="text-2xl">{achievement.icon}</span>
      <div>
        <h3 className="font-bold text-lg">{achievement.title}</h3>
        <p className="text-gray-600 text-sm">{achievement.description}</p>
      </div>
      <button onClick={onClose} className="ml-2 text-gray-400 hover:text-gray-600">×</button>
    </div>
  );
};

const AchievementsPanel = ({
  achievements, onClose
}: {
  achievements: Achievement[];
  onClose: () => void;
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">成就列表</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
        </div>
        <div className="flex flex-col gap-3">
          {achievements.map(ach => (
            <div
              key={ach.id}
              className={`p-3 rounded-lg flex items-center gap-3 transition-all ${
                ach.unlocked ? 'bg-green-50 border border-green-100' : 'bg-gray-50 border border-gray-100 opacity-70'
              }`}
            >
              <span className="text-2xl">{ach.icon}</span>
              <div className="flex-1">
                <h3 className="font-bold">{ach.title}</h3>
                <p className="text-sm text-gray-600">{ach.description}</p>
              </div>
              <span className={`text-sm px-2 py-1 rounded ${
                ach.unlocked ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
              }`}>
                {ach.unlocked ? '已解锁' : `目标: ${ach.threshold}${ach.id === '5' ? '枚硬币' : '分'}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ShopPanel = ({
  skins, coins, selectedSkinId, onClose, onPurchase, onSelect
}: {
  skins: Skin[];
  coins: number;
  selectedSkinId: string;
  onClose: () => void;
  onPurchase: (skinId: string) => void;
  onSelect: (skinId: string) => void;
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">皮肤商店</h2>
          <div className="flex items-center gap-2">
            <span className="text-yellow-500 font-bold">🪙 {coins}</span>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {skins.map(skin => (
            <div
              key={skin.id}
              className={`p-4 rounded-lg border-2 transition-all flex items-center justify-between ${
                selectedSkinId === skin.id
                  ? 'border-blue-500 shadow-md'
                  : skin.unlocked
                    ? 'border-gray-200 hover:border-gray-300'
                    : 'border-gray-100 opacity-70'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-xl"
                  style={{ backgroundColor: skin.color, color: 'white' }}
                >
                  {skin.icon}
                </div>
                <div>
                  <h3 className="font-bold">{skin.name}</h3>
                  <p className="text-sm text-gray-600">{skin.unlocked ? '已解锁' : `价格: ${skin.price} 硬币`}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {skin.unlocked ? (
                  <button
                    onClick={() => onSelect(skin.id)}
                    className={`py-1 px-3 rounded text-sm transition-all ${
                      selectedSkinId === skin.id
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 hover:bg-gray-300'
                    }`}
                  >
                    {selectedSkinId === skin.id ? '已选中' : '选择'}
                  </button>
                ) : (
                  <button
                    onClick={() => onPurchase(skin.id)}
                    className="py-1 px-3 rounded text-sm bg-yellow-500 text-white hover:bg-yellow-600 transition-all"
                    disabled={coins < skin.price}
                  >
                    购买
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ===================== 主应用组件 =====================
export default function App() {
  // 游戏核心状态
  const [gameState, setGameState] = useState<GameState>('start');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [currentDirections, setCurrentDirections] = useState<Direction[]>([getRandomDirection()]);
  const [timeLeft, setTimeLeft] = useState(3500);
  const [maxTime, setMaxTime] = useState(3500);
  const [clickedButton, setClickedButton] = useState<Direction | null>(null);
  const [isError, setIsError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // 成就状态
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [currentAchievement, setCurrentAchievement] = useState<Achievement | null>(null);
  const [showAchievementsPanel, setShowAchievementsPanel] = useState(false);
  const [newAchievementsThisGame, setNewAchievementsThisGame] = useState<Achievement[]>([]);

  // 商店和皮肤状态
  const [skins, setSkins] = useState<Skin[]>([]);
  const [selectedSkinId, setSelectedSkinId] = useState<string>('');
  const [coins, setCoins] = useState(0);
  const [showShopPanel, setShowShopPanel] = useState(false);

  // 加载本地存储数据
  useEffect(() => {
    // 加载高分
    try {
      const savedHighScore = localStorage.getItem('directionMazeHighScore');
      if (savedHighScore) setHighScore(parseInt(savedHighScore, 10));
    } catch (err) {
      toast.error('高分加载失败');
    }

    // 加载成就、皮肤、选中皮肤
    setAchievements(loadAchievements());
    setSkins(loadSkins());
    setSelectedSkinId(getSelectedSkin());

    // 加载硬币（首次赠送100枚）
    const loadedCoins = loadCoins();
    if (loadedCoins === 0) {
      const bonusCoins = 100;
      setCoins(bonusCoins);
      saveCoins(bonusCoins);
      toast.success('首次登录赠送100枚硬币！');
    } else {
      setCoins(loadedCoins);
    }

    // 监听返回成就通知关闭
    const timer = setTimeout(() => setCurrentAchievement(null), 5000);
    return () => clearTimeout(timer);
  }, []);

  // 保存高分
  useEffect(() => {
    if (highScore > 0) {
      try {
        localStorage.setItem('directionMazeHighScore', highScore.toString());
      } catch (err) {
        toast.error('高分保存失败');
      }
    }
  }, [highScore]);

  // 倒计时逻辑
  useEffect(() => {
    if (gameState !== 'playing') return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 100) {
          handleGameOver();
          return 0;
        }

        if (prev <= 1000 && prev % 200 === 0) {
          playTickSound();
        }

        return prev - 100;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [gameState, score]);

  // 皮肤选中状态校验（确保选中的是已解锁皮肤）
  useEffect(() => {
    const selectedSkin = skins.find(s => s.id === selectedSkinId);
    if (!selectedSkin || !selectedSkin.unlocked) {
      const defaultSkin = skins.find(s => s.unlocked) || skins[0];
      if (defaultSkin) {
        setSelectedSkinId(defaultSkin.id);
        setSelectedSkin(defaultSkin.id);
      }
    }
  }, [skins, selectedSkinId]);

  // 游戏结束处理
  const handleGameOver = useCallback(() => {
    setIsGameOver(true);
    playErrorSound();

    setTimeout(() => {
      setGameState('gameOver');
      setIsGameOver(false);
      if (score > highScore) {
        setHighScore(score);
        toast.success(`刷新最高分：${score}！`);
      }
    }, 800);
  }, [score, highScore]);

  // 开始游戏
  const handleStart = () => {
    setScore(0);
    const initialTime = getTimeLimit(0);
    setMaxTime(initialTime);
    setTimeLeft(initialTime);
    setCurrentDirections([getRandomDirection()]);
    setGameState('playing');
    setClickedButton(null);
    setIsError(false);
    setIsSuccess(false);
    setNewAchievementsThisGame([]);
  };

  // 方向按钮点击
  const handleDirectionClick = useCallback((clickedDirection: Direction) => {
    if (isError || isSuccess || isGameOver) return;

    setClickedButton(clickedDirection);
    const isMatch = currentDirections.includes(clickedDirection);

    if (!isMatch) {
      // 点击了显示的方向 → 错误
      setIsError(true);
      handleGameOver();
    } else {
      // 点击了不同方向 → 正确
      setIsSuccess(true);
      playCorrectSound();

      const oldScore = score;
      const newScore = score + 1;
      setScore(newScore);

      // 奖励硬币
      const oldCoins = coins;
      const newCoins = coins + 1;
      setCoins(newCoins);
      saveCoins(newCoins);

      // 检查成就
      const newlyUnlocked = getNewlyUnlockedAchievements(oldScore, newScore, oldCoins, newCoins, achievements);
      if (newlyUnlocked.length > 0) {
        const updatedAchievements = checkAchievements(newScore, newCoins, achievements);
        setAchievements(updatedAchievements);
        saveAchievements(updatedAchievements);
        setCurrentAchievement(newlyUnlocked[0]);
        setNewAchievementsThisGame(prev => [...prev, ...newlyUnlocked]);
      }

      // 生成新方向和重置计时器
      setTimeout(() => {
        let newDirections: Direction[];
        if (newScore >= 40) {
          newDirections = getRandomDirections(3, currentDirections);
        } else if (newScore >= 20) {
          newDirections = getRandomDirections(2, currentDirections);
        } else {
          newDirections = [getRandomDirection(currentDirections)];
        }

        const newTimeLimit = getTimeLimit(newScore);
        setCurrentDirections(newDirections);
        setMaxTime(newTimeLimit);
        setTimeLeft(newTimeLimit);
        setIsSuccess(false);
        setClickedButton(null);
      }, 300);
    }
  }, [isError, isSuccess, isGameOver, currentDirections, score, coins, achievements, handleGameOver]);

  // 购买皮肤
  const handlePurchaseSkin = (skinId: string) => {
    const result = purchaseSkin(skins, skinId, coins);
    if (result.success && result.newSkins && result.newCoins !== undefined) {
      setSkins(result.newSkins);
      saveSkins(result.newSkins);
      setCoins(result.newCoins);
      saveCoins(result.newCoins);
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  // 选择皮肤
  const handleSelectSkin = (skinId: string) => {
    setSelectedSkinId(skinId);
    setSelectedSkin(skinId);
    toast.success('皮肤已切换！');
  };

  // 获取当前选中皮肤
  const getCurrentSkin = useMemo(() => {
    return skins.find(s => s.id === selectedSkinId);
  }, [skins, selectedSkinId]);

  return (
    <div className="w-full h-screen bg-gradient-to-br from-[#E3F2FD] via-[#FFF3E0] to-[#FCE4EC] overflow-hidden relative">
      {gameState === 'start' && (
        <StartScreen
          highScore={highScore}
          coins={coins}
          onStart={handleStart}
          onShowAchievements={() => setShowAchievementsPanel(true)}
          onShowShop={() => setShowShopPanel(true)}
          achievements={achievements}
        />
      )}

      {gameState === 'playing' && (
        <GameScreen
          score={score}
          highScore={highScore}
          currentDirections={currentDirections}
          onDirectionClick={handleDirectionClick}
          timeLeft={timeLeft}
          maxTime={maxTime}
          clickedButton={clickedButton}
          isError={isError}
          isSuccess={isSuccess}
          isGameOver={isGameOver}
          currentSkin={getCurrentSkin}
        />
      )}

      {gameState === 'gameOver' && (
        <GameOverScreen
          score={score}
          highScore={highScore}
          onRestart={handleRestart}
          onBackToMenu={handleBackToMenu}
          onShowAchievements={() => setShowAchievementsPanel(true)}
          newAchievements={newAchievementsThisGame}
        />
      )}

      {/* 成就通知 */}
      <AchievementNotification
        achievement={currentAchievement}
        onClose={() => setCurrentAchievement(null)}
      />

      {/* 成就面板 */}
      {showAchievementsPanel && (
        <AchievementsPanel
          achievements={achievements}
          onClose={() => setShowAchievementsPanel(false)}
        />
      )}

      {/* 商店面板 */}
      {showShopPanel && (
        <ShopPanel
          skins={skins}
          coins={coins}
          selectedSkinId={selectedSkinId}
          onClose={() => setShowShopPanel(false)}
          onPurchase={handlePurchaseSkin}
          onSelect={handleSelectSkin}
        />
      )}

      {/* 提示框 */}
      <Toaster position="top-center" />
    </div>
  );

  // 重新开始（复用handleStart）
  function handleRestart() {
    handleStart();
  }

  // 返回菜单
  function handleBackToMenu() {
    setGameState('start');
  }
}

