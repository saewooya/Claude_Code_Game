// =====================================================================
//  PIXEL SURVIVAL  -  퇴근길에 중세로 떨어졌다 (ERA I: 중세)
//  순수 Canvas + Web Audio. 그래픽은 전부 코드 안의 픽셀 매트릭스,
//  소리(효과음/BGM)는 전부 오실레이터로 직접 합성한 오리지널입니다.
// =====================================================================

// ===== 기본 설정 =====
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const CANVAS_WIDTH = canvas.width;
const CANVAS_HEIGHT = canvas.height;
const SPRITE_SCALE = 2;            // 도트 1칸 = 화면 2픽셀
const TILE_SIZE = 32;              // 16x16 타일 매트릭스 x 2배

// ===== 월드(맵) 설정 =====
const WORLD_TILES_X = 100;
const WORLD_TILES_Y = 75;
const WORLD_WIDTH = WORLD_TILES_X * TILE_SIZE;   // 3200
const WORLD_HEIGHT = WORLD_TILES_Y * TILE_SIZE;  // 2400
const WALL_THICKNESS_TILES = 1;
const ROAD_TILE_X = [48, 51];
const ROAD_TILE_Y = [36, 39];

// ===== 시대(ERA) 데이터 =====
// 이후 업데이트에서 이 배열에 새 시대(고대, 근대, 미래 ...)를 추가한다.
const ERAS = [
  {
    id: 1,
    name: '중세',
    englishName: 'MEDIEVAL AGE',
    storyLines: [
      '야근 3일차. 횡단보도에서 눈 한 번 감았다 떴더니',
      '...어라? 여긴 우리 회사 앞이 아닌데.',
      '성벽에, 말발굽 소리에, 발밑엔 웬 젤리가 꿈틀댄다.',
      '일단 살아남자. 그래야 퇴근하지.',
    ],
  },
];
const currentEra = ERAS[0];

// ===================================================================
//  픽셀 매트릭스 (각 글자 = 색상 코드, '.' = 투명)
// ===================================================================
// 플레이어: 머리가 큰 치비 스타일(20x26). 색상 코드를 팔레트로 분리해 두어
// 나중에 아바타(헤어/의상) 교체를 팔레트 교체만으로 구현할 수 있다.
const PLAYER_MATRIX = [
  "......OOOOOOOO......",
  "....OOHHHHHHHHOO....",
  "...OHHhhHHHHHHHHO...",
  "..OHHHhHHHHHHHHHHO..",
  ".OHHHHHHHHHHHHHHHHO.",
  ".OHHHHHHHHHHHHHHHHO.",
  ".OHHHHHHSSSSSSHHHHO.",
  ".OHHHHHSSSSSSSSHHHO.",
  ".OHHHSSSSSSSSSSSSHO.",
  ".OHSSEEESSSSEEESSHO.",
  ".OSSSSSSSSSSSSSSSSO.",
  ".OSSSEEESSSSEEESSSO.",
  ".OSSSWEESSSSWEESSSO.",
  ".OSSSEEESSSSEEESSSO.",
  ".OSBBSSSSMMSSSSBBSO.",
  "..OSSSSSSSSSSSSSSO..",
  "...OOOOOOOOOOOOOO...",
  "......OCCAACCO......",
  ".....OCCCAACCCO.....",
  "....SOCCCCCCCCOS....",
  "....SOCCCCCCCCOS....",
  ".....OOCCCCCCOO.....",
  "......OPPPPPPO......",
  "......OPPOOPPO......",
  "......OFFO.OFFO.....",
  "......OOO..OOO......",
];

// 아바타 프리셋 (추후 유료 아바타 상점 아이템으로 확장 예정)
const AVATAR_PRESETS = [
  { name: '야근러 (기본)', palette: { O: '#2b2230', S: '#ffdcbc', H: '#26222e', h: '#4d4560', E: '#241c2c', W: '#ffffff', B: '#ff9d9d', M: '#b5483f', C: '#e8e4dc', A: '#9ab6e8', P: '#3c4a78', F: '#d8d8d8' } },
  { name: '핑크 후드',   palette: { O: '#2b2230', S: '#ffdcbc', H: '#f5a0c5', h: '#ffd0e2', E: '#2f2038', W: '#ffffff', B: '#ff8aa0', M: '#b5483f', C: '#ff6fa5', A: '#fff1f6', P: '#4a4a6a', F: '#ffffff' } },
  { name: '민트 헤어',   palette: { O: '#2b2230', S: '#f6d2ae', H: '#35c4a4', h: '#9af2da', E: '#1f2a34', W: '#ffffff', B: '#ff9d9d', M: '#b5483f', C: '#33384a', A: '#ffd84a', P: '#2a3350', F: '#ffd84a' } },
  { name: '금발 전사',   palette: { O: '#2b2230', S: '#ffdcbc', H: '#e9b93a', h: '#fff0a0', E: '#3a2418', W: '#ffffff', B: '#ff9d9d', M: '#b5483f', C: '#d94b4b', A: '#ffe9a8', P: '#2f3a4f', F: '#5a3d2b' } },
];
let avatarIndex = 0;

const SLIME_MATRIX = [
  "................",
  "................",
  "................",
  ".....DDDDDD.....",
  "...DDGGGGGGDD...",
  "..DGGHHGGGGGGD..",
  "..DGHHGGGGGGGD..",
  ".DGGGGGGGGGGGGD.",
  ".DGGWEGGGGWEGGD.",
  ".DGGEEGGGGEEGGD.",
  ".DGGGGGGGGGGGGD.",
  ".DGGGGDDDDGGGGD.",
  "..DGGGGGGGGGGD..",
  "..DDGGGGGGGGDD..",
  "...DDDDDDDDDD...",
  "................",
];
const SLIME_PALETTE = { D: '#1b4d2b', G: '#4ccf6a', H: '#a8f0b4', E: '#111111', W: '#ffffff' };

const FIREBALL_MATRIX = [
  "...OO...",
  "..OYYO..",
  ".OYWWYO.",
  ".OYWWYO.",
  ".OYYYYO.",
  "..OYYO..",
  "...OO...",
  "........",
];
const FIREBALL_PALETTE = { O: '#e8531f', Y: '#ffb627', W: '#fff6c8' };

const GEM_MATRIX = [
  "...BB...",
  "..BCCB..",
  ".BCWCCB.",
  ".BCCCCB.",
  "..BCCB..",
  "...BB...",
];
const GEM_PALETTE = { B: '#1d5fa8', C: '#46c8ff', W: '#e8fbff' };

// --- 스킬 아이콘 / 투사체 (8x8) ---
const LIGHTNING_MATRIX = [
  "....YY..",
  "...YY...",
  "..YY....",
  ".YYYYY..",
  "...YY...",
  "..YY....",
  "..Y.....",
  ".Y......",
];
const BLADE_ICON_MATRIX = [
  "......LL",
  ".....LLS",
  "....LLS.",
  "...LLS..",
  "..GLS...",
  ".GGG....",
  "..H.....",
  ".HH.....",
];
const BLADE_ORBIT_MATRIX = [
  "...LL...",
  "...LL...",
  "..LSSL..",
  "LLSSSSLL",
  "LLSSSSLL",
  "..LSSL..",
  "...LL...",
  "...LL...",
];
const SHOCKWAVE_MATRIX = [
  "..WWWW..",
  ".W....W.",
  "W..WW..W",
  "W.WWWW.W",
  "W.WWWW.W",
  "W..WW..W",
  ".W....W.",
  "..WWWW..",
];
const ARROW_MATRIX = [
  "........",
  "R.....A.",
  "RR...AA.",
  ".WWWWWAA",
  "RR...AA.",
  "R.....A.",
  "........",
  "........",
];
const BOMB_MATRIX = [
  ".....Y..",
  "....O...",
  "..KKKK..",
  ".KKLKKK.",
  ".KLKKKK.",
  ".KKKKKK.",
  "..KKKK..",
  "........",
];
const SPEED_UP_MATRIX = [
  "Y...Y...",
  ".Y...Y..",
  "..Y...Y.",
  "...Y...Y",
  "..Y...Y.",
  ".Y...Y..",
  "Y...Y...",
  "........",
];
const BOOT_MATRIX = [
  "..BBB...",
  "..BBB...",
  "..BBB...",
  "..BBBB..",
  "..BBBBB.",
  ".BBBBBBB",
  ".KKKKKKK",
  "........",
];
const HEART_MATRIX = [
  ".RR.RR.",
  "RRRRRRR",
  "RRRRRRR",
  ".RRRRR.",
  "..RRR..",
  "...R...",
];

// --- 지형 타일 / 장식 매트릭스 ---
function buildGrassMatrix(speckList) {
  const rows = Array.from({ length: 16 }, () => Array(16).fill('g'));
  speckList.forEach(([x, y, code]) => { rows[y][x] = code; });
  return rows.map((row) => row.join(''));
}
const GRASS_MATRICES = [
  buildGrassMatrix([[3, 2, 'd'], [11, 5, 'd'], [6, 9, 'l'], [13, 12, 'd'], [2, 13, 'l'], [9, 14, 'd']]),
  buildGrassMatrix([[5, 1, 'l'], [12, 3, 'd'], [1, 7, 'd'], [8, 8, 'l'], [14, 10, 'l'], [4, 13, 'd']]),
  buildGrassMatrix([[9, 2, 'd'], [2, 4, 'l'], [13, 7, 'l'], [6, 11, 'd'], [11, 13, 'l'], [1, 15, 'd']]),
];
const GRASS_PALETTE = { g: '#4f9a4a', d: '#3f8340', l: '#69b85a' };

// 벽돌/돌길: 4줄 높이 벽돌이 엇갈려 쌓인 패턴
function buildBrickMatrix() {
  const rows = [];
  for (let y = 0; y < 16; y++) {
    let row = '';
    const brickRowIndex = Math.floor(y / 4);
    const jointOffset = brickRowIndex % 2 === 0 ? 0 : 4;
    for (let x = 0; x < 16; x++) {
      let code = 'k';
      if (y % 4 === 3) code = 'm';
      else if ((x - jointOffset + 16) % 8 === 0) code = 'm';
      else if (y % 4 === 0) code = 'n';
      row += code;
    }
    rows.push(row);
  }
  return rows;
}
const BRICK_MATRIX = buildBrickMatrix();
const ROAD_PALETTE = { k: '#a89b82', m: '#7d735f', n: '#bdb29a' };
const WALL_PALETTE = { k: '#5a5566', m: '#34303d', n: '#716b80' };

const FLOWER_MATRIX = [
  "........",
  "...PP...",
  "..PYYP..",
  "...PP...",
  "....G...",
  "..G.GG..",
  "....G...",
  "........",
];
const TUFT_MATRIX = [
  "........",
  "........",
  "..G..G..",
  "..G.GG..",
  ".GG.GG.G",
  ".GGGGGG.",
  "........",
  "........",
];
const ROCK_MATRIX = [
  "........",
  "........",
  "..KKKK..",
  ".KLLKKK.",
  ".KLKKKM.",
  ".KKKKMM.",
  "..MMMM..",
  "........",
];

// 매트릭스를 오프스크린 캔버스에 미리 그려 둔다 (매 프레임 재계산 방지)
function createSpriteCanvas(matrix, palette, scale) {
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = matrix[0].length * scale;
  spriteCanvas.height = matrix.length * scale;
  const spriteCtx = spriteCanvas.getContext('2d');
  matrix.forEach((row, y) => {
    [...row].forEach((code, x) => {
      if (code === '.') return;
      spriteCtx.fillStyle = palette[code];
      spriteCtx.fillRect(x * scale, y * scale, scale, scale);
    });
  });
  return spriteCanvas;
}

// 스프라이트의 불투명 픽셀을 모두 흰색으로 바꾼 피격 깜빡임용 실루엣
function createWhiteSilhouette(sprite) {
  const silhouetteCanvas = document.createElement('canvas');
  silhouetteCanvas.width = sprite.width;
  silhouetteCanvas.height = sprite.height;
  const silhouetteCtx = silhouetteCanvas.getContext('2d');
  silhouetteCtx.drawImage(sprite, 0, 0);
  silhouetteCtx.globalCompositeOperation = 'source-in';
  silhouetteCtx.fillStyle = '#ffffff';
  silhouetteCtx.fillRect(0, 0, sprite.width, sprite.height);
  return silhouetteCanvas;
}

let playerSprite, playerFlashSprite;
function rebuildPlayerSprite() {
  playerSprite = createSpriteCanvas(PLAYER_MATRIX, AVATAR_PRESETS[avatarIndex].palette, SPRITE_SCALE);
  playerFlashSprite = createWhiteSilhouette(playerSprite);
}
rebuildPlayerSprite();

const slimeSprite = createSpriteCanvas(SLIME_MATRIX, SLIME_PALETTE, SPRITE_SCALE);
const slimeFlashSprite = createWhiteSilhouette(slimeSprite);
const fireballSprite = createSpriteCanvas(FIREBALL_MATRIX, FIREBALL_PALETTE, SPRITE_SCALE);
const gemSprite = createSpriteCanvas(GEM_MATRIX, GEM_PALETTE, SPRITE_SCALE);

const LIGHTNING_PALETTE = { Y: '#ffe14d' };
const BLADE_ICON_PALETTE = { L: '#e6ecf5', S: '#9aa7c0', G: '#f2c14e', H: '#8a5a2b' };
const BLADE_ORBIT_PALETTE = { L: '#e6ecf5', S: '#7fdcff' };
const SHOCKWAVE_PALETTE = { W: '#7fdcff' };
const ARROW_PALETTE = { R: '#d6504a', W: '#c9a86a', A: '#dfe6f5' };
const BOMB_PALETTE = { K: '#3a3d4a', L: '#8a8fa8', O: '#e8531f', Y: '#ffe14d' };
const SPEED_UP_PALETTE = { Y: '#ffe14d' };
const BOOT_PALETTE = { B: '#c9824a', K: '#4a2f1f' };
const HEART_PALETTE = { R: '#ff4d5e' };

const grassTiles = GRASS_MATRICES.map((matrix) => createSpriteCanvas(matrix, GRASS_PALETTE, SPRITE_SCALE));
const roadTile = createSpriteCanvas(BRICK_MATRIX, ROAD_PALETTE, SPRITE_SCALE);
const wallTile = createSpriteCanvas(BRICK_MATRIX, WALL_PALETTE, SPRITE_SCALE);
const redFlowerSprite = createSpriteCanvas(FLOWER_MATRIX, { P: '#ff6f91', Y: '#ffd84a', G: '#2f7a3a' }, SPRITE_SCALE);
const whiteFlowerSprite = createSpriteCanvas(FLOWER_MATRIX, { P: '#ffffff', Y: '#ffd84a', G: '#2f7a3a' }, SPRITE_SCALE);
const tuftSprite = createSpriteCanvas(TUFT_MATRIX, { G: '#357a3a' }, SPRITE_SCALE);
const rockSprite = createSpriteCanvas(ROCK_MATRIX, { K: '#8a8f99', L: '#b8bcc6', M: '#5f6370' }, SPRITE_SCALE);

const arrowSprite = createSpriteCanvas(ARROW_MATRIX, ARROW_PALETTE, SPRITE_SCALE);
const bombSprite = createSpriteCanvas(BOMB_MATRIX, BOMB_PALETTE, SPRITE_SCALE);
const bladeOrbitSprite = createSpriteCanvas(BLADE_ORBIT_MATRIX, BLADE_ORBIT_PALETTE, 3);
const heartSprite = createSpriteCanvas(HEART_MATRIX, HEART_PALETTE, 2);

// ===================================================================
//  도트 글꼴 렌더러
//  시스템 글꼴로 작게 그린 뒤 픽셀을 이진화하고 정수배로 키워서
//  한글까지 도트처럼 보이게 한다 (외부 글꼴 파일 없음).
// ===================================================================
const TEXT_FONT_FAMILY = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR","NanumGothic",sans-serif';
const textSpriteCache = new Map();
const textScratchCanvas = document.createElement('canvas');
const textScratchCtx = textScratchCanvas.getContext('2d', { willReadFrequently: true });

function getTextSprite(text, size, color, outlineColor) {
  const cacheKey = `${text}|${size}|${color}|${outlineColor}`;
  const cached = textSpriteCache.get(cacheKey);
  if (cached) return cached;
  if (textSpriteCache.size > 600) textSpriteCache.clear();

  const scale = Math.max(1, Math.round(size / 14));
  const baseSize = Math.max(9, Math.round(size / scale));
  const font = `bold ${baseSize}px ${TEXT_FONT_FAMILY}`;
  textScratchCtx.font = font;
  const textWidth = Math.ceil(textScratchCtx.measureText(text).width) + 2;
  const textHeight = baseSize + 4;
  textScratchCanvas.width = textWidth;
  textScratchCanvas.height = textHeight;
  textScratchCtx.font = font;
  textScratchCtx.textBaseline = 'alphabetic';
  textScratchCtx.fillStyle = '#ffffff';
  textScratchCtx.fillText(text, 1, baseSize - 1);
  const pixels = textScratchCtx.getImageData(0, 0, textWidth, textHeight).data;

  const outlinePad = 1;
  const result = document.createElement('canvas');
  result.width = (textWidth + outlinePad * 2) * scale;
  result.height = (textHeight + outlinePad * 2) * scale;
  const resultCtx = result.getContext('2d');
  const filledPixels = [];
  for (let y = 0; y < textHeight; y++) {
    for (let x = 0; x < textWidth; x++) {
      if (pixels[(y * textWidth + x) * 4 + 3] > 110) filledPixels.push([x, y]);
    }
  }
  if (outlineColor) {
    resultCtx.fillStyle = outlineColor;
    for (const [x, y] of filledPixels) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          resultCtx.fillRect((x + outlinePad + dx) * scale, (y + outlinePad + dy) * scale, scale, scale);
        }
      }
    }
  }
  resultCtx.fillStyle = color;
  for (const [x, y] of filledPixels) resultCtx.fillRect((x + outlinePad) * scale, (y + outlinePad) * scale, scale, scale);

  const sprite = { canvas: result, width: result.width, height: result.height };
  textSpriteCache.set(cacheKey, sprite);
  return sprite;
}

// align: 'left' | 'center' | 'right', baseline: 'top' | 'middle'
function drawText(text, x, y, size = 16, color = '#ffffff', align = 'left', baseline = 'middle', outlineColor = '#1a1224') {
  const sprite = getTextSprite(String(text), size, color, outlineColor);
  let drawX = x;
  if (align === 'center') drawX = x - sprite.width / 2;
  else if (align === 'right') drawX = x - sprite.width;
  const drawY = baseline === 'middle' ? y - sprite.height / 2 : y;
  ctx.drawImage(sprite.canvas, Math.round(drawX), Math.round(drawY));
}

// 도트 느낌의 패널 (바깥 윤곽선 + 테두리 + 안쪽 + 윗면 하이라이트)
function drawPanel(x, y, width, height, fillColor = '#1d1830', borderColor = '#6b5b95', highlightColor = '#2c2547') {
  ctx.fillStyle = '#0c0814';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.fillStyle = borderColor;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fillColor;
  ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
  ctx.fillStyle = highlightColor;
  ctx.fillRect(x + 2, y + 2, width - 4, 3);
}

// ===================================================================
//  게임 상수
// ===================================================================
const PLAYER_SPEED = 170;
const PLAYER_MAX_HP = 100;
const PLAYER_HIT_RADIUS = 11;
const PLAYER_HALF_SIZE = 18;
const HIT_INVINCIBLE_TIME = 0.6;

const ENEMY_BASE_SPEED = 55;
const ENEMY_HIT_RADIUS = 12;
const ENEMY_CONTACT_DAMAGE = 10;
const ENEMY_BASE_HP = 20;
const ENEMY_SEPARATION_DISTANCE = 22;
const MAX_ENEMIES = 220;
const SPAWN_INTERVAL_START = 1.2;
const SPAWN_INTERVAL_MIN = 0.18;
const SPAWN_INTERVAL_DECAY = 0.985;
const SPAWN_MARGIN = 60;

const FIRE_INTERVAL = 1.0;
const AUTO_TARGET_RANGE = 460;
const FIREBALL_SPEED = 340;
const FIREBALL_HIT_RADIUS = 8;
const FIREBALL_MAX_DISTANCE = 600;
const FIREBALL_BASE_DAMAGE = 10;
const CRIT_CHANCE = 0.2;
const CRIT_MULTIPLIER = 2;

// ----- 타격감 연출 수치 (과하게!) -----
const HIT_FLASH_TIME = 0.12;
const HIT_STOP_NORMAL = 0.055;     // 타격 순간 시간이 멈추는 길이(초)
const HIT_STOP_CRIT = 0.09;
const HIT_STOP_KILL = 0.1;
const HIT_STOP_COOLDOWN = 0.09;    // 히트스톱이 연달아 걸려 게임이 굳는 것 방지
const ENEMY_KNOCKBACK_SPEED = 360;
const SHAKE_ON_HIT = 5;
const SHAKE_ON_KILL = 11;
const SHAKE_ON_HURT = 16;
const ZOOM_ON_KILL = 0.03;
const ZOOM_ON_HURT = 0.05;
const DAMAGE_TEXT_LIFETIME = 0.85;
const DAMAGE_TEXT_RISE_SPEED = 55;
const MAX_PARTICLES = 700;
const COMBO_WINDOW = 2.2;          // 이 시간 안에 연속 처치하면 콤보 유지

const GEM_EXP_VALUE = 1;
const GEM_MAGNET_RADIUS = 90;
const GEM_PICKUP_RADIUS = 14;
const GEM_MAGNET_SPEED = 400;

// ===================================================================
//  스킬 (자동 발동, 슬롯 2개, 레벨업 시 선택)
// ===================================================================
const SKILL_SLOT_COUNT = 2;
const MAX_SKILL_LEVEL = 5;

const SKILLS = [
  {
    id: 'lightning', name: '낙뢰', iconMatrix: LIGHTNING_MATRIX, iconPalette: LIGHTNING_PALETTE, color: '#ffe14d',
    stats: (level) => ({ cooldown: 2.6 - 0.25 * (level - 1), damage: 32 + 14 * (level - 1), count: [1, 2, 2, 3, 4][level - 1], radius: 48 }),
    describe: (stats) => [`번개 ${stats.count}줄기`, `피해 ${stats.damage}`],
    cast: castLightning,
  },
  {
    id: 'blades', name: '회전 칼날', iconMatrix: BLADE_ICON_MATRIX, iconPalette: BLADE_ICON_PALETTE, color: '#7fdcff',
    isContinuous: true,
    stats: (level) => ({ cooldown: 0, damage: 14 + 5 * (level - 1), count: level + 1, radius: 78 + 6 * (level - 1), spin: 3.2 + 0.3 * (level - 1) }),
    describe: (stats) => [`칼날 ${stats.count}개 회전`, `접촉 피해 ${stats.damage}`],
  },
  {
    id: 'shockwave', name: '충격파', iconMatrix: SHOCKWAVE_MATRIX, iconPalette: SHOCKWAVE_PALETTE, color: '#7fdcff',
    stats: (level) => ({ cooldown: 5.0 - 0.4 * (level - 1), damage: 28 + 12 * (level - 1), radius: 170 + 25 * (level - 1) }),
    describe: (stats) => [`사방으로 밀쳐내기`, `피해 ${stats.damage} · 범위 ${stats.radius}`],
    cast: castShockwave,
  },
  {
    id: 'arrows', name: '산탄 화살', iconMatrix: ARROW_MATRIX, iconPalette: ARROW_PALETTE, color: '#dfe6f5',
    stats: (level) => ({ cooldown: 3.0 - 0.25 * (level - 1), damage: 18 + 6 * (level - 1), count: 3 + (level - 1), pierce: 1 + Math.floor((level - 1) / 2) }),
    describe: (stats) => [`부채꼴로 화살 ${stats.count}발`, `피해 ${stats.damage} · 관통 ${stats.pierce}`],
    cast: castArrows,
  },
  {
    id: 'bomb', name: '폭탄', iconMatrix: BOMB_MATRIX, iconPalette: BOMB_PALETTE, color: '#ff8a3d',
    stats: (level) => ({ cooldown: 4.2 - 0.35 * (level - 1), damage: 45 + 18 * (level - 1), radius: 95 + 10 * (level - 1) }),
    describe: (stats) => [`던지면 쾅! 범위 폭발`, `피해 ${stats.damage} · 범위 ${stats.radius}`],
    cast: castBomb,
  },
];
// 아이콘 스프라이트를 슬롯(x4)과 카드(x6) 크기로 미리 만들어 둔다
SKILLS.forEach((skill) => {
  skill.iconSmall = createSpriteCanvas(skill.iconMatrix, skill.iconPalette, 4);
  skill.iconLarge = createSpriteCanvas(skill.iconMatrix, skill.iconPalette, 6);
});

// 능력치 업그레이드 (스킬 카드와 함께 레벨업 선택지에 섞여 나옴)
const STAT_UPGRADES = [
  { id: 'speed', name: '빨라지는 손', lines: ['공격·스킬 쿨타임 15% 감소'],
    iconMatrix: SPEED_UP_MATRIX, iconPalette: SPEED_UP_PALETTE,
    apply: () => { playerStats.fireInterval *= 0.85; } },
  { id: 'power', name: '묵직한 한 방', lines: ['공격력 +10', '(스킬 피해도 같이 증가)'],
    iconMatrix: FIREBALL_MATRIX, iconPalette: FIREBALL_PALETTE,
    apply: () => { playerStats.fireballDamage += 10; } },
  { id: 'move', name: '가벼운 발걸음', lines: ['이동속도 15% 증가'],
    iconMatrix: BOOT_MATRIX, iconPalette: BOOT_PALETTE,
    apply: () => { playerStats.moveSpeed *= 1.15; } },
];
STAT_UPGRADES.forEach((upgrade) => {
  upgrade.iconLarge = createSpriteCanvas(upgrade.iconMatrix, upgrade.iconPalette, 6);
});

const CARD_WIDTH = 230, CARD_HEIGHT = 300, CARD_GAP = 24, CARD_TOP = 170;

function getSkillById(skillId) {
  return SKILLS.find((skill) => skill.id === skillId);
}

// ===================================================================
//  오디오: Web Audio 신디사이저 (효과음 + 밴드 BGM)
// ===================================================================
let audioContext = null;
let masterGain, sfxGain, bgmGain, reverbInput, noiseBuffer, guitarDistortionCurve, softDistortionCurve;
let isMuted = false;
const MASTER_VOLUME = 0.85;
const lastPlayedTime = {};

function activateAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();

    // 모든 소리가 컴프레서를 지나게 해서 베이스가 커도 찢어지지 않고 묵직하게 만든다
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.ratio.value = 6;
    masterGain = audioContext.createGain();
    masterGain.gain.value = isMuted ? 0 : MASTER_VOLUME;
    sfxGain = audioContext.createGain();
    sfxGain.gain.value = 1;
    bgmGain = audioContext.createGain();
    bgmGain.gain.value = 0.5;
    sfxGain.connect(compressor);
    bgmGain.connect(compressor);
    compressor.connect(masterGain).connect(audioContext.destination);

    // 리버브(공간감): 감쇠하는 노이즈를 임펄스로 쓰는 컨볼버
    const convolver = audioContext.createConvolver();
    convolver.buffer = createReverbImpulse(1.8, 2.6);
    const reverbReturn = audioContext.createGain();
    reverbReturn.gain.value = 0.45;
    reverbInput = audioContext.createGain();
    reverbInput.connect(convolver).connect(reverbReturn).connect(compressor);

    noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

    guitarDistortionCurve = createDistortionCurve(180);
    softDistortionCurve = createDistortionCurve(30);
  }
  if (audioContext.state === 'suspended') audioContext.resume();
}

function toggleMute() {
  isMuted = !isMuted;
  if (masterGain) masterGain.gain.value = isMuted ? 0 : MASTER_VOLUME;
}

function createReverbImpulse(seconds, decay) {
  const length = Math.floor(audioContext.sampleRate * seconds);
  const impulse = audioContext.createBuffer(2, length, audioContext.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
  }
  return impulse;
}

// 일렉기타 느낌의 찌그러진 소리를 만드는 웨이브쉐이퍼 곡선
function createDistortionCurve(amount) {
  const sampleCount = 2048;
  const curve = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const x = (i / (sampleCount - 1)) * 2 - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  return curve;
}

function midiToFreq(midiNote) {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

// 소리를 출력 버스에 연결하고, reverb 값이 있으면 리버브로도 보낸다
function routeOutput(node, bus, reverbAmount) {
  node.connect(bus || sfxGain);
  if (reverbAmount > 0) {
    const sendGain = audioContext.createGain();
    sendGain.gain.value = reverbAmount;
    node.connect(sendGain).connect(reverbInput);
  }
}

// 오실레이터 하나로 음 하나를 재생. 주파수는 startFreq -> endFreq로 부드럽게 변함
function playTone({ startFreq, endFreq = startFreq, duration, type = 'square', volume = 0.06, delay = 0,
                    startTime, filterFreq, detune = 0, bus, reverb = 0 }) {
  if (!audioContext) return;
  const time = startTime ?? audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.type = type;
  oscillator.detune.value = detune;
  oscillator.frequency.setValueAtTime(startFreq, time);
  if (endFreq !== startFreq) oscillator.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
  gainNode.gain.setValueAtTime(volume, time);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  let outputNode = oscillator;
  if (filterFreq) {
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    oscillator.connect(filter);
    outputNode = filter;
  }
  outputNode.connect(gainNode);
  routeOutput(gainNode, bus, reverb);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.02);
}

// 필터를 건 노이즈 한 번 (타격의 "퍽", 스네어, 심벌, 폭발)
function playNoise({ duration, volume = 0.2, filterType = 'lowpass', filterStart = 2000, filterEnd = filterStart,
                     delay = 0, startTime, bus, reverb = 0 }) {
  if (!audioContext) return;
  const time = startTime ?? audioContext.currentTime + delay;
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterStart, time);
  if (filterEnd !== filterStart) filter.frequency.exponentialRampToValueAtTime(filterEnd, time + duration);
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(volume, time);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  source.connect(filter).connect(gainNode);
  routeOutput(gainNode, bus, reverb);
  source.start(time, Math.random() * 0.5);
  source.stop(time + duration + 0.02);
}

function canPlay(soundName, minGapSeconds) {
  if (!audioContext) return false;
  if (audioContext.currentTime - (lastPlayedTime[soundName] ?? -1) < minGapSeconds) return false;
  lastPlayedTime[soundName] = audioContext.currentTime;
  return true;
}

function playShootSound() {
  if (!canPlay('shoot', 0.05)) return;
  playNoise({ duration: 0.16, volume: 0.16, filterType: 'bandpass', filterStart: 500, filterEnd: 2600 });
  playTone({ startFreq: 720, endFreq: 240, duration: 0.12, type: 'square', volume: 0.04 });
  playTone({ startFreq: 110, endFreq: 60, duration: 0.12, type: 'sine', volume: 0.3 });
}

// 타격음: 묵직한 서브베이스 "쿵" + 노이즈 "퍽" + 날카로운 "딱"
function playHitSound(isCritical) {
  if (!canPlay('hit', 0.03)) return;
  playTone({ startFreq: 150, endFreq: 36, duration: 0.28, type: 'sine', volume: isCritical ? 1.0 : 0.85 });
  playNoise({ duration: 0.1, volume: 0.35, filterType: 'lowpass', filterStart: 3600, filterEnd: 260 });
  playTone({ startFreq: 300, endFreq: 70, duration: 0.08, type: 'square', volume: 0.1 });
  if (isCritical) {
    playTone({ startFreq: 1500, endFreq: 600, duration: 0.1, type: 'square', volume: 0.08 });
    playTone({ startFreq: 70, endFreq: 26, duration: 0.5, type: 'sine', volume: 0.9 });
    playNoise({ duration: 0.25, volume: 0.25, filterType: 'bandpass', filterStart: 4000, filterEnd: 600, reverb: 0.3 });
  }
}

function playKillSound() {
  if (!canPlay('kill', 0.04)) return;
  playTone({ startFreq: 110, endFreq: 26, duration: 0.5, type: 'sine', volume: 1.0 });
  playNoise({ duration: 0.3, volume: 0.4, filterType: 'lowpass', filterStart: 2400, filterEnd: 100, reverb: 0.2 });
  playTone({ startFreq: 480, endFreq: 90, duration: 0.15, type: 'square', volume: 0.09 });
}

function playHurtSound() {
  if (!canPlay('hurt', 0.1)) return;
  playTone({ startFreq: 90, endFreq: 30, duration: 0.45, type: 'sine', volume: 1.0 });
  playTone({ startFreq: 150, endFreq: 45, duration: 0.3, type: 'sawtooth', volume: 0.15, filterFreq: 900 });
  playNoise({ duration: 0.22, volume: 0.4, filterType: 'lowpass', filterStart: 1800, filterEnd: 120 });
}

function playGemSound() {
  if (!canPlay('gem', 0.05)) return;
  playTone({ startFreq: 988, duration: 0.05, type: 'square', volume: 0.04 });
  playTone({ startFreq: 1319, duration: 0.09, type: 'square', volume: 0.04, delay: 0.05 });
}

function playLightningSound() {
  playNoise({ duration: 0.35, volume: 0.5, filterType: 'highpass', filterStart: 1500, filterEnd: 6000, reverb: 0.4 });
  playTone({ startFreq: 1800, endFreq: 90, duration: 0.25, type: 'sawtooth', volume: 0.14, filterFreq: 5000 });
  playTone({ startFreq: 60, endFreq: 24, duration: 0.7, type: 'sine', volume: 1.0 });
}
function playShockwaveSound() {
  playTone({ startFreq: 220, endFreq: 28, duration: 0.6, type: 'sine', volume: 1.0 });
  playNoise({ duration: 0.4, volume: 0.35, filterType: 'lowpass', filterStart: 2000, filterEnd: 80, reverb: 0.3 });
}
function playArrowSound() {
  playNoise({ duration: 0.18, volume: 0.22, filterType: 'bandpass', filterStart: 1200, filterEnd: 4200 });
  playTone({ startFreq: 600, endFreq: 1400, duration: 0.08, type: 'triangle', volume: 0.08 });
}
function playBombThrowSound() {
  playTone({ startFreq: 300, endFreq: 700, duration: 0.15, type: 'triangle', volume: 0.1 });
}
function playExplosionSound() {
  playTone({ startFreq: 100, endFreq: 22, duration: 1.0, type: 'sine', volume: 1.0 });
  playNoise({ duration: 0.8, volume: 0.6, filterType: 'lowpass', filterStart: 3500, filterEnd: 60, reverb: 0.5 });
  playTone({ startFreq: 200, endFreq: 40, duration: 0.4, type: 'sawtooth', volume: 0.2, filterFreq: 1200 });
}
function playBladeSound() {
  if (!canPlay('blade', 0.06)) return;
  playTone({ startFreq: 1900, endFreq: 1500, duration: 0.07, type: 'triangle', volume: 0.07 });
}

function playLevelUpSound() {
  playTone({ startFreq: 65, endFreq: 65, duration: 0.7, type: 'sine', volume: 0.8 });
  [523, 659, 784, 1047].forEach((freq, index) => {
    playTone({ startFreq: freq, duration: 0.13, type: 'square', volume: 0.06, delay: index * 0.1, reverb: 0.2 });
  });
  playTone({ startFreq: 1047, duration: 0.45, type: 'triangle', volume: 0.1, delay: 0.4, reverb: 0.3 });
}

function playGameOverSound() {
  [392, 330, 262, 196].forEach((freq, index) => {
    playTone({ startFreq: freq, endFreq: freq * 0.95, duration: 0.3, type: 'triangle', volume: 0.12, delay: index * 0.25, reverb: 0.3 });
  });
  playTone({ startFreq: 80, endFreq: 28, duration: 1.4, type: 'sine', volume: 0.9 });
}

function playStartSound() {
  [392, 523, 659].forEach((freq, index) => {
    playTone({ startFreq: freq, duration: 0.09, type: 'square', volume: 0.05, delay: index * 0.07 });
  });
  playTone({ startFreq: 90, endFreq: 38, duration: 0.4, type: 'sine', volume: 0.8 });
}

// ----- BGM: 오리지널 하드록 밴드 루프 -----
// 더블 베이스 드럼, 팜뮤트 기타 리프, 디스토션 리드, 스트링 패드를 합성한다.
// E 마이너(프리지안 느낌), 168 BPM, 8마디 루프. 마디별 코드 루트(MIDI):
//   Em  Em  F  Em  |  C  D  F  B
const BGM_TEMPO = 168;
const BGM_STEPS_PER_BAR = 16;
const BGM_BAR_ROOTS = [40, 40, 41, 40, 36, 38, 41, 47];
const BGM_BAR_COUNT = BGM_BAR_ROOTS.length;
const BGM_STEP_SECONDS = 60 / BGM_TEMPO / 4;
// 기타 리프 (0 = 쉼, 1 = 팜뮤트 칭, 2 = 길게 울리는 파워코드)
const GUITAR_RIFF = [2, 1, 1, 0, 1, 1, 0, 1, 2, 1, 1, 0, 1, 0, 1, 1];
const GUITAR_RIFF_FILL = [2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1];
const KICK_STEPS = [0, 3, 6, 8, 10, 11];
const KICK_STEPS_FILL = [0, 2, 4, 6, 8, 10, 12, 13, 14, 15];
const SNARE_STEPS = [4, 12];
// 리드 기타 멜로디: [시작 스텝, MIDI 음, 길이(스텝)]  마디별
const BGM_LEAD_MELODY = [
  [[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 83, 3], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
  [[0, 74, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 83, 4], [12, 81, 2], [14, 79, 2]],
  [[0, 77, 2], [2, 81, 1], [3, 84, 1], [4, 84, 3], [8, 83, 2], [10, 81, 2], [12, 77, 4]],
  [[0, 76, 2], [2, 79, 2], [4, 83, 2], [6, 86, 2], [8, 83, 4], [12, 79, 2], [14, 76, 2]],
  [[0, 79, 3], [4, 84, 3], [8, 83, 2], [10, 79, 2], [12, 76, 4]],
  [[0, 81, 3], [4, 86, 3], [8, 85, 2], [10, 81, 2], [12, 78, 4]],
  [[0, 84, 2], [2, 81, 2], [4, 77, 2], [6, 81, 2], [8, 84, 4], [12, 89, 4]],
  [[0, 83, 2], [2, 84, 1], [3, 83, 1], [4, 87, 4], [8, 86, 2], [10, 83, 2], [12, 83, 4]],
];
let bgmCurrentStep = 0;
let bgmNextStepTime = 0;
let bgmTimerId = null;

function playKick(time) {
  playTone({ startFreq: 160, endFreq: 40, duration: 0.18, type: 'sine', volume: 1.0, startTime: time, bus: bgmGain });
  playNoise({ duration: 0.03, volume: 0.35, filterType: 'highpass', filterStart: 2200, startTime: time, bus: bgmGain });
}
function playSnare(time, volume = 0.6) {
  playNoise({ duration: 0.2, volume, filterType: 'bandpass', filterStart: 2400, startTime: time, bus: bgmGain, reverb: 0.35 });
  playTone({ startFreq: 220, endFreq: 130, duration: 0.12, type: 'triangle', volume: volume * 0.7, startTime: time, bus: bgmGain });
}
function playTom(midiNote, time) {
  playTone({ startFreq: midiToFreq(midiNote), endFreq: midiToFreq(midiNote - 7), duration: 0.22, type: 'sine', volume: 0.7, startTime: time, bus: bgmGain, reverb: 0.2 });
}
function playHiHat(time, isOpen) {
  playNoise({ duration: isOpen ? 0.14 : 0.04, volume: isOpen ? 0.17 : 0.11, filterType: 'highpass', filterStart: 7500, startTime: time, bus: bgmGain });
}
function playCrash(time) {
  playNoise({ duration: 1.3, volume: 0.28, filterType: 'highpass', filterStart: 4500, startTime: time, bus: bgmGain, reverb: 0.5 });
}
function playBass(midiNote, duration, time) {
  const freq = midiToFreq(midiNote);
  playTone({ startFreq: freq, duration, type: 'sawtooth', volume: 0.32, filterFreq: 650, startTime: time, bus: bgmGain });
  playTone({ startFreq: freq, duration, type: 'sine', volume: 0.55, startTime: time, bus: bgmGain });
}
// 일렉기타: 톱니파 3겹 -> 강한 디스토션 -> 캐비닛 필터. 좌우로 나눠 이중 녹음처럼 넓게 만든다.
function playGuitarChord(notes, duration, volume, time, panPosition) {
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(volume, time);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  notes.forEach((midiNote, index) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = midiToFreq(midiNote);
    oscillator.detune.value = (index % 2 === 0 ? -1 : 1) * 6;
    oscillator.connect(gainNode);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  });
  const preGain = audioContext.createGain();
  preGain.gain.value = 3;
  const distortion = audioContext.createWaveShaper();
  distortion.curve = guitarDistortionCurve;
  distortion.oversample = '2x';
  const highpass = audioContext.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 90;
  const lowpass = audioContext.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 3400;
  const panner = audioContext.createStereoPanner();
  panner.pan.value = panPosition;
  gainNode.connect(preGain).connect(distortion).connect(highpass).connect(lowpass).connect(panner);
  routeOutput(panner, bgmGain, 0.12);
}
// 리드 기타: 비브라토를 넣은 디스토션 솔로 톤
function playLeadGuitar(midiNote, duration, time) {
  const freq = midiToFreq(midiNote);
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(0.16, time + 0.02);
  gainNode.gain.setValueAtTime(0.16, time + Math.max(0.03, duration - 0.06));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  const vibrato = audioContext.createOscillator();
  vibrato.frequency.value = 5.5;
  const vibratoDepth = audioContext.createGain();
  vibratoDepth.gain.value = freq * 0.012;
  vibrato.connect(vibratoDepth);
  [-7, 7].forEach((detune) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = freq;
    oscillator.detune.value = detune;
    vibratoDepth.connect(oscillator.frequency);
    oscillator.connect(gainNode);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  });
  vibrato.start(time);
  vibrato.stop(time + duration + 0.02);
  const distortion = audioContext.createWaveShaper();
  distortion.curve = softDistortionCurve;
  const lowpass = audioContext.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 4200;
  gainNode.connect(distortion).connect(lowpass);
  routeOutput(lowpass, bgmGain, 0.35);
}
// 스트링 패드: 느리게 차오르는 톱니파 화음으로 웅장한 느낌을 깐다
function playStringPad(notes, duration, time) {
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(0.05, time + 0.3);
  gainNode.gain.setValueAtTime(0.05, time + duration - 0.3);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  const lowpass = audioContext.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 1500;
  notes.forEach((midiNote) => {
    [-9, 9].forEach((detune) => {
      const oscillator = audioContext.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = midiToFreq(midiNote);
      oscillator.detune.value = detune;
      oscillator.connect(gainNode);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.02);
    });
  });
  gainNode.connect(lowpass);
  routeOutput(lowpass, bgmGain, 0.4);
}

function playBgmStep(stepIndex, time) {
  const bar = Math.floor(stepIndex / BGM_STEPS_PER_BAR);
  const step = stepIndex % BGM_STEPS_PER_BAR;
  const rootNote = BGM_BAR_ROOTS[bar];
  const isFillBar = bar === 3 || bar === 7;

  // 드럼: 일반 마디는 킥 6개, 필인 마디는 더블 베이스 드럼 질주 + 탐 필인
  const kickSteps = isFillBar ? KICK_STEPS_FILL : KICK_STEPS;
  if (kickSteps.includes(step)) playKick(time);
  if (SNARE_STEPS.includes(step) && !(isFillBar && step === 12)) playSnare(time);
  if (isFillBar && step >= 12) playTom(step === 12 ? 62 : step === 13 ? 59 : step === 14 ? 55 : 50, time);
  if (step === 0 && (bar === 0 || bar === 4)) playCrash(time);
  if (step % 2 === 0 && !isFillBar) playHiHat(time, step === 14);

  // 베이스: 8분음표로 밀어붙인다
  if (step % 2 === 0) playBass(rootNote, BGM_STEP_SECONDS * 1.8, time);

  // 기타 리프 (좌우로 나눠 이중 녹음)
  const riff = isFillBar ? GUITAR_RIFF_FILL : GUITAR_RIFF;
  const guitarHit = riff[step];
  if (guitarHit === 2) {
    const chord = [rootNote + 12, rootNote + 19, rootNote + 24];
    playGuitarChord(chord, BGM_STEP_SECONDS * 3.4, 0.12, time, -0.55);
    playGuitarChord(chord, BGM_STEP_SECONDS * 3.4, 0.12, time, 0.55);
  } else if (guitarHit === 1) {
    const chug = [rootNote + 12, rootNote + 19];
    playGuitarChord(chug, BGM_STEP_SECONDS * 0.75, 0.1, time, -0.55);
    playGuitarChord(chug, BGM_STEP_SECONDS * 0.75, 0.1, time, 0.55);
  }

  // 스트링 패드: 마디마다 한 번
  if (step === 0) playStringPad([rootNote + 24, rootNote + 31, rootNote + 36], BGM_STEP_SECONDS * 15.5, time);

  // 리드 기타 멜로디
  BGM_LEAD_MELODY[bar].forEach(([startStep, midiNote, lengthSteps]) => {
    if (startStep === step) playLeadGuitar(midiNote, BGM_STEP_SECONDS * lengthSteps * 0.95, time);
  });
}

function scheduleBgm() {
  if (!audioContext) return;
  while (bgmNextStepTime < audioContext.currentTime + 0.15) {
    playBgmStep(bgmCurrentStep, bgmNextStepTime);
    bgmNextStepTime += BGM_STEP_SECONDS;
    bgmCurrentStep = (bgmCurrentStep + 1) % (BGM_BAR_COUNT * BGM_STEPS_PER_BAR);
  }
}
function startBgm() {
  if (!audioContext || bgmTimerId !== null) return;
  bgmCurrentStep = 0;
  bgmNextStepTime = audioContext.currentTime + 0.1;
  bgmTimerId = setInterval(scheduleBgm, 25);
}
function stopBgm() {
  if (bgmTimerId === null) return;
  clearInterval(bgmTimerId);
  bgmTimerId = null;
}

// ===================================================================
//  게임 상태
// ===================================================================
let scene = 'title';               // 'title' -> 'story' -> 'play'
let player, enemies, projectiles, gems, damageTexts, particles, effects, bombs, decals, activeBlades;
let playerStats;
let level, currentExp, expToNextLevel, killCount;
let isLevelUpPending, hoveredCardIndex, upgradeChoices;
let survivalTime, spawnTimer, spawnInterval, fireTimer;
let isGameOver;
let hitStopTimer = 0, hitStopCooldown = 0, shakePower = 0, hurtFlashTimer = 0, zoomPunch = 0, screenFlash = 0;
let comboCount = 0, comboTimer = 0, comboPop = 0, bladeAngle = 0;
let storyCharCount = 0;
const camera = { x: 0, y: 0 };
const pressedKeys = new Set();

function resetGame() {
  player = {
    x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2,
    hp: PLAYER_MAX_HP, invincibleTimer: 0, facingLeft: false, walkTimer: 0,
    skills: Array(SKILL_SLOT_COUNT).fill(null), // { id, level, cooldownTimer, cooldownDuration }
  };
  playerStats = {
    moveSpeed: PLAYER_SPEED,
    fireInterval: FIRE_INTERVAL,
    fireballDamage: FIREBALL_BASE_DAMAGE,
  };
  enemies = [];
  projectiles = [];
  gems = [];
  damageTexts = [];
  particles = [];
  effects = [];
  bombs = [];
  decals = [];
  activeBlades = [];
  level = 1;
  currentExp = 0;
  expToNextLevel = 5;
  killCount = 0;
  isLevelUpPending = false;
  hoveredCardIndex = -1;
  upgradeChoices = [];
  survivalTime = 0;
  spawnTimer = 0;
  spawnInterval = SPAWN_INTERVAL_START;
  fireTimer = 0;
  hitStopTimer = 0; hitStopCooldown = 0; shakePower = 0; hurtFlashTimer = 0; zoomPunch = 0; screenFlash = 0;
  comboCount = 0; comboTimer = 0; comboPop = 0; bladeAngle = 0;
  isGameOver = false;
  camera.x = clamp(player.x - CANVAS_WIDTH / 2, 0, WORLD_WIDTH - CANVAS_WIDTH);
  camera.y = clamp(player.y - CANVAS_HEIGHT / 2, 0, WORLD_HEIGHT - CANVAS_HEIGHT);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// ===== 입력 =====
function startStory() {
  scene = 'story';
  storyCharCount = 0;
}
function startPlaying() {
  scene = 'play';
  resetGame();
  playStartSound();
  startBgm();
}
function getStoryTotalLength() {
  return currentEra.storyLines.join('\n').length;
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key.startsWith('arrow') || key === ' ') event.preventDefault();
  pressedKeys.add(key);
  activateAudio();
  if (key === 'm') toggleMute();

  if (scene === 'title') {
    if (key === ' ') startStory();
    if (key === 'c') {
      avatarIndex = (avatarIndex + 1) % AVATAR_PRESETS.length;
      rebuildPlayerSprite();
    }
    return;
  }
  if (scene === 'story') {
    if (key === ' ') {
      // 첫 입력은 글자를 전부 보여주고, 다시 누르면 게임 시작
      if (storyCharCount < getStoryTotalLength()) storyCharCount = getStoryTotalLength();
      else startPlaying();
    }
    return;
  }
  if (key === 'r' && isGameOver) {
    resetGame();
    startBgm();
  }
  if (isLevelUpPending && ['1', '2', '3'].includes(key)) chooseUpgrade(Number(key) - 1);
});
window.addEventListener('keyup', (event) => pressedKeys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => pressedKeys.clear());
canvas.addEventListener('mousemove', (event) => {
  hoveredCardIndex = isLevelUpPending ? getCardIndexAt(event) : -1;
});
canvas.addEventListener('click', (event) => {
  activateAudio();
  if (scene !== 'play' || !isLevelUpPending) return;
  const cardIndex = getCardIndexAt(event);
  if (cardIndex >= 0) chooseUpgrade(cardIndex);
});

// ===== 레벨업 =====
function getCardIndexAt(mouseEvent) {
  const rect = canvas.getBoundingClientRect();
  const mouseX = (mouseEvent.clientX - rect.left) * (CANVAS_WIDTH / rect.width);
  const mouseY = (mouseEvent.clientY - rect.top) * (CANVAS_HEIGHT / rect.height);
  for (let index = 0; index < upgradeChoices.length; index++) {
    const cardX = getCardX(index);
    if (mouseX >= cardX && mouseX <= cardX + CARD_WIDTH &&
        mouseY >= CARD_TOP && mouseY <= CARD_TOP + CARD_HEIGHT) return index;
  }
  return -1;
}

function getCardX(index) {
  const totalWidth = upgradeChoices.length * CARD_WIDTH + (upgradeChoices.length - 1) * CARD_GAP;
  return (CANVAS_WIDTH - totalWidth) / 2 + index * (CARD_WIDTH + CARD_GAP);
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// 레벨업 선택지 3장: 새 스킬(빈 슬롯이 있을 때) / 보유 스킬 강화 / 능력치 중에서 뽑는다.
// 빈 슬롯이 있으면 새 스킬 카드가 최소 1장은 반드시 섞이게 한다.
function buildUpgradeChoices() {
  const hasFreeSlot = player.skills.some((slot) => slot === null);
  const ownedIds = player.skills.filter(Boolean).map((slot) => slot.id);
  const newSkillCards = hasFreeSlot
    ? SKILLS.filter((skill) => !ownedIds.includes(skill.id)).map((skill) => ({ kind: 'newSkill', skill }))
    : [];
  const skillUpCards = player.skills.filter((slot) => slot && slot.level < MAX_SKILL_LEVEL)
    .map((slot) => ({ kind: 'skillUp', skill: getSkillById(slot.id), nextLevel: slot.level + 1 }));
  const statCards = STAT_UPGRADES.map((upgrade) => ({ kind: 'stat', upgrade }));

  const pool = shuffleArray([...newSkillCards, ...skillUpCards, ...statCards]);
  const choices = pool.slice(0, 3);
  if (newSkillCards.length > 0 && !choices.some((card) => card.kind === 'newSkill')) {
    choices[0] = newSkillCards[Math.floor(Math.random() * newSkillCards.length)];
  }
  return choices;
}

function checkLevelUp() {
  if (isLevelUpPending || currentExp < expToNextLevel) return;
  currentExp -= expToNextLevel;
  level++;
  expToNextLevel = Math.round(expToNextLevel * 1.4) + 2;
  isLevelUpPending = true;
  upgradeChoices = buildUpgradeChoices();
  playLevelUpSound();
  spawnParticles(player.x, player.y, 28, ['#ffe14d', '#ffffff', '#46c8ff'], 80, 260, 0.8, 2);
  screenFlash = 0.35;
}

function chooseUpgrade(cardIndex) {
  const card = upgradeChoices[cardIndex];
  if (!card) return;
  if (card.kind === 'stat') {
    card.upgrade.apply();
  } else if (card.kind === 'newSkill') {
    const slotIndex = player.skills.findIndex((slot) => slot === null);
    player.skills[slotIndex] = { id: card.skill.id, level: 1, cooldownTimer: 0.5, cooldownDuration: 1 };
  } else {
    const slot = player.skills.find((owned) => owned && owned.id === card.skill.id);
    slot.level++;
  }
  isLevelUpPending = false;
  hoveredCardIndex = -1;
  upgradeChoices = [];
  checkLevelUp(); // 경험치가 남아 연속 레벨업이 가능한 경우
}

// ===== 연출 도우미 =====
function spawnParticles(x, y, count, colors, minSpeed, maxSpeed, life, size) {
  const available = Math.max(0, MAX_PARTICLES - particles.length);
  for (let i = 0; i < Math.min(count, available); i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
    particles.push({
      x, y,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      life, maxLife: life,
      size: size * (Math.random() < 0.5 ? 1 : 2),
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }
}

function addShake(power) {
  shakePower = Math.max(shakePower, power);
}

// 히트스톱: 너무 자주 걸려 게임이 굳지 않도록 쿨다운을 둔다
function requestHitStop(duration) {
  if (hitStopCooldown > 0 && hitStopTimer <= 0) return;
  hitStopTimer = Math.max(hitStopTimer, duration);
}

// ===== 업데이트 로직 =====
function updatePlayer(deltaTime) {
  let moveX = 0, moveY = 0;
  if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) moveX -= 1;
  if (pressedKeys.has('d') || pressedKeys.has('arrowright')) moveX += 1;
  if (pressedKeys.has('w') || pressedKeys.has('arrowup')) moveY -= 1;
  if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) moveY += 1;

  // 대각선 이동 시 속도가 빨라지지 않도록 정규화 (8방향 이동)
  const length = Math.hypot(moveX, moveY);
  if (length > 0) {
    player.x += (moveX / length) * playerStats.moveSpeed * deltaTime;
    player.y += (moveY / length) * playerStats.moveSpeed * deltaTime;
    if (moveX !== 0) player.facingLeft = moveX < 0;
    player.walkTimer += deltaTime;
  } else {
    player.walkTimer = 0;
  }
  const wallEdge = WALL_THICKNESS_TILES * TILE_SIZE + PLAYER_HALF_SIZE;
  player.x = clamp(player.x, wallEdge, WORLD_WIDTH - wallEdge);
  player.y = clamp(player.y, wallEdge, WORLD_HEIGHT - wallEdge);

  if (player.invincibleTimer > 0) player.invincibleTimer -= deltaTime;
}

function updateCamera(deltaTime) {
  const targetX = clamp(player.x - CANVAS_WIDTH / 2, 0, WORLD_WIDTH - CANVAS_WIDTH);
  const targetY = clamp(player.y - CANVAS_HEIGHT / 2, 0, WORLD_HEIGHT - CANVAS_HEIGHT);
  const followRate = Math.min(1, deltaTime * 9);
  camera.x += (targetX - camera.x) * followRate;
  camera.y += (targetY - camera.y) * followRate;
}

function spawnEnemy() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const side = Math.floor(Math.random() * 4);
    let x, y;
    if (side === 0) { x = camera.x + Math.random() * CANVAS_WIDTH; y = camera.y - SPAWN_MARGIN; }
    else if (side === 1) { x = camera.x + Math.random() * CANVAS_WIDTH; y = camera.y + CANVAS_HEIGHT + SPAWN_MARGIN; }
    else if (side === 2) { x = camera.x - SPAWN_MARGIN; y = camera.y + Math.random() * CANVAS_HEIGHT; }
    else { x = camera.x + CANVAS_WIDTH + SPAWN_MARGIN; y = camera.y + Math.random() * CANVAS_HEIGHT; }

    const inset = WALL_THICKNESS_TILES * TILE_SIZE + 16;
    if (x < inset || x > WORLD_WIDTH - inset || y < inset || y > WORLD_HEIGHT - inset) continue;

    const speed = ENEMY_BASE_SPEED + survivalTime * 0.5 + Math.random() * 15;
    const hp = ENEMY_BASE_HP + Math.floor(survivalTime / 20) * 5;
    enemies.push({
      x, y, speed, hp, flashTimer: 0, squash: 0,
      knockbackX: 0, knockbackY: 0, bladeCooldown: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
    return;
  }
}

function updateEnemies(deltaTime) {
  spawnTimer -= deltaTime;
  while (spawnTimer <= 0) {
    if (enemies.length < MAX_ENEMIES) spawnEnemy();
    spawnInterval = Math.max(SPAWN_INTERVAL_MIN, spawnInterval * SPAWN_INTERVAL_DECAY);
    spawnTimer += spawnInterval;
  }

  const knockbackDecay = Math.exp(-deltaTime * 9);
  const squashDecay = Math.exp(-deltaTime * 14);
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.x += ((dx / distance) * enemy.speed + enemy.knockbackX) * deltaTime;
    enemy.y += ((dy / distance) * enemy.speed + enemy.knockbackY) * deltaTime;
    enemy.knockbackX *= knockbackDecay;
    enemy.knockbackY *= knockbackDecay;
    enemy.squash *= squashDecay;
    enemy.bobPhase += deltaTime * 6;
    if (enemy.flashTimer > 0) enemy.flashTimer -= deltaTime;
    if (enemy.bladeCooldown > 0) enemy.bladeCooldown -= deltaTime;

    if (distance < PLAYER_HIT_RADIUS + ENEMY_HIT_RADIUS && player.invincibleTimer <= 0) {
      hurtPlayer(ENEMY_CONTACT_DAMAGE);
    }
  }

  // 슬라임끼리 한 점에 겹치지 않도록 서로 살짝 밀어낸다
  for (let i = 0; i < enemies.length; i++) {
    for (let j = i + 1; j < enemies.length; j++) {
      const a = enemies[i], b = enemies[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared >= ENEMY_SEPARATION_DISTANCE * ENEMY_SEPARATION_DISTANCE || distanceSquared === 0) continue;
      const distance = Math.sqrt(distanceSquared);
      const push = (ENEMY_SEPARATION_DISTANCE - distance) / 2;
      a.x -= (dx / distance) * push; a.y -= (dy / distance) * push;
      b.x += (dx / distance) * push; b.y += (dy / distance) * push;
    }
  }
}

function hurtPlayer(damage) {
  player.hp = Math.max(0, player.hp - damage);
  player.invincibleTimer = HIT_INVINCIBLE_TIME;
  hurtFlashTimer = 0.35;
  addShake(SHAKE_ON_HURT);
  zoomPunch = Math.max(zoomPunch, ZOOM_ON_HURT);
  hitStopTimer = Math.max(hitStopTimer, 0.09);
  playHurtSound();
  spawnParticles(player.x, player.y, 18, ['#ff5a5a', '#ffffff', '#ffb0b0'], 100, 320, 0.5, 2);
  effects.push({ type: 'ring', x: player.x, y: player.y, age: 0, life: 0.3, color: '#ff6a6a', maxRadius: 46 });
  if (player.hp === 0) {
    isGameOver = true;
    stopBgm();
    playGameOverSound();
    spawnParticles(player.x, player.y, 50, ['#ff5a5a', '#ffffff', '#ffe14d'], 100, 420, 1.0, 2);
  }
}

function findNearestEnemy(range = AUTO_TARGET_RANGE) {
  let nearest = null;
  let nearestDistance = range;
  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance < nearestDistance) { nearest = enemy; nearestDistance = distance; }
  }
  return nearest;
}

// 기본 공격: 가장 가까운 적에게 파이어볼 자동 발사
function updateWeapon(deltaTime) {
  fireTimer -= deltaTime;
  if (fireTimer > 0) return;
  const target = findNearestEnemy();
  if (!target) return;

  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy) || 1;
  projectiles.push({
    kind: 'fireball', x: player.x, y: player.y,
    velocityX: (dx / distance) * FIREBALL_SPEED,
    velocityY: (dy / distance) * FIREBALL_SPEED,
    damage: playerStats.fireballDamage,
    traveled: 0, pierceLeft: 0, hitEnemies: new Set(),
  });
  fireTimer = playerStats.fireInterval;
  playShootSound();
  spawnParticles(player.x + (dx / distance) * 14, player.y + (dy / distance) * 14, 8, ['#ffb627', '#fff6c8'], 60, 200, 0.3, 2);
}

// ===== 타격 처리 (모든 공격이 공통으로 사용) =====
// hit: { x, y, dirX, dirY, knockback?, noHitStop? }
function damageEnemy(enemy, baseDamage, hit) {
  if (enemy.dead) return;
  const isCritical = Math.random() < CRIT_CHANCE;
  const damage = Math.round(isCritical ? baseDamage * CRIT_MULTIPLIER : baseDamage);
  enemy.hp -= damage;
  enemy.flashTimer = HIT_FLASH_TIME;
  enemy.squash = 1;

  const knockback = hit.knockback ?? ENEMY_KNOCKBACK_SPEED;
  enemy.knockbackX = hit.dirX * knockback;
  enemy.knockbackY = hit.dirY * knockback;

  damageTexts.push({
    x: enemy.x + (Math.random() - 0.5) * 16, y: enemy.y - 24,
    driftX: (Math.random() - 0.5) * 40,
    text: isCritical ? `${damage}!` : String(damage), isCritical, age: 0,
  });
  effects.push({ type: 'slash', x: hit.x, y: hit.y, angle: Math.random() * Math.PI, age: 0, life: 0.2, isBig: isCritical });
  effects.push({ type: 'ring', x: hit.x, y: hit.y, age: 0, life: 0.22, color: isCritical ? '#ffb347' : '#ffffff', maxRadius: isCritical ? 38 : 26 });
  spawnParticles(hit.x, hit.y, isCritical ? 20 : 11, ['#ffb627', '#fff6c8', '#e8531f', '#ffffff'], 140, 420, 0.42, 2);
  playHitSound(isCritical);

  if (enemy.hp <= 0) {
    enemy.dead = true;
    killCount++;
    comboCount++;
    comboTimer = COMBO_WINDOW;
    comboPop = 1;
    gems.push({ x: enemy.x, y: enemy.y, isMagnetized: false, bobPhase: Math.random() * Math.PI * 2 });
    spawnParticles(enemy.x, enemy.y, 24, ['#4ccf6a', '#a8f0b4', '#1b4d2b', '#ffffff'], 120, 400, 0.6, 2);
    spawnSlimePuddle(enemy.x, enemy.y);
    effects.push({ type: 'ring', x: enemy.x, y: enemy.y, age: 0, life: 0.3, color: '#a8f0b4', maxRadius: 50 });
    playKillSound();
    addShake(SHAKE_ON_KILL);
    zoomPunch = Math.max(zoomPunch, ZOOM_ON_KILL);
    screenFlash = Math.max(screenFlash, 0.12);
    if (!hit.noHitStop) requestHitStop(HIT_STOP_KILL);
  } else {
    addShake(SHAKE_ON_HIT + (isCritical ? 4 : 0));
    if (isCritical) screenFlash = Math.max(screenFlash, 0.1);
    if (!hit.noHitStop) requestHitStop(isCritical ? HIT_STOP_CRIT : HIT_STOP_NORMAL);
  }
}

// 반경 안의 모든 적에게 피해 (폭발, 번개, 충격파 공용)
function damageArea(centerX, centerY, radius, damage, knockback, noHitStop) {
  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const dx = enemy.x - centerX, dy = enemy.y - centerY;
    const distance = Math.hypot(dx, dy);
    if (distance > radius + ENEMY_HIT_RADIUS) continue;
    const safeDistance = distance || 1;
    damageEnemy(enemy, damage, { x: enemy.x, y: enemy.y, dirX: dx / safeDistance, dirY: dy / safeDistance, knockback, noHitStop });
  }
}

function spawnSlimePuddle(x, y) {
  if (decals.length > 60) decals.shift();
  const blobs = [];
  for (let i = 0; i < 7; i++) {
    blobs.push({ dx: Math.round((Math.random() - 0.5) * 26), dy: Math.round((Math.random() - 0.5) * 16), size: 4 + Math.floor(Math.random() * 3) * 2 });
  }
  decals.push({ x, y, age: 0, life: 4, blobs });
}

function getPowerMultiplier() {
  return playerStats.fireballDamage / FIREBALL_BASE_DAMAGE;
}

// ===== 스킬 시전 함수 =====
function castLightning(stats) {
  const candidates = enemies.filter((enemy) => !enemy.dead && Math.hypot(enemy.x - player.x, enemy.y - player.y) < 520);
  if (candidates.length === 0) return false;
  shuffleArray(candidates);
  const targets = candidates.slice(0, stats.count);
  for (const target of targets) {
    const strikeX = target.x, strikeY = target.y;
    const points = [];
    for (let y = strikeY - 460; y < strikeY; y += 28) points.push([strikeX + (Math.random() - 0.5) * 36, y]);
    points.push([strikeX, strikeY]);
    effects.push({ type: 'bolt', x: strikeX, y: strikeY, points, age: 0, life: 0.35 });
    effects.push({ type: 'ring', x: strikeX, y: strikeY, age: 0, life: 0.3, color: '#ffe14d', maxRadius: stats.radius });
    spawnParticles(strikeX, strikeY, 22, ['#ffe14d', '#ffffff', '#fff6c8'], 140, 420, 0.5, 2);
    damageArea(strikeX, strikeY, stats.radius, stats.damage * getPowerMultiplier(), 300);
  }
  playLightningSound();
  addShake(8);
  screenFlash = Math.max(screenFlash, 0.2);
  return true;
}

function castShockwave(stats) {
  if (!enemies.some((enemy) => Math.hypot(enemy.x - player.x, enemy.y - player.y) < stats.radius + 60)) return false;
  effects.push({ type: 'shockwave', x: player.x, y: player.y, age: 0, life: 0.4, maxRadius: stats.radius, damage: stats.damage * getPowerMultiplier(), hitSet: new Set() });
  playShockwaveSound();
  addShake(10);
  zoomPunch = Math.max(zoomPunch, 0.04);
  return true;
}

function castArrows(stats) {
  const target = findNearestEnemy(520);
  if (!target) return false;
  const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
  const spread = 0.22;
  for (let i = 0; i < stats.count; i++) {
    const angle = baseAngle + (i - (stats.count - 1) / 2) * spread;
    projectiles.push({
      kind: 'arrow', x: player.x, y: player.y, angle,
      velocityX: Math.cos(angle) * 520, velocityY: Math.sin(angle) * 520,
      damage: stats.damage * getPowerMultiplier(),
      traveled: 0, pierceLeft: stats.pierce, hitEnemies: new Set(),
    });
  }
  playArrowSound();
  addShake(3);
  return true;
}

function castBomb(stats) {
  const candidates = enemies.filter((enemy) => !enemy.dead && Math.hypot(enemy.x - player.x, enemy.y - player.y) < 460);
  if (candidates.length === 0) return false;
  const target = candidates[Math.floor(Math.random() * candidates.length)];
  bombs.push({
    startX: player.x, startY: player.y, targetX: target.x, targetY: target.y,
    age: 0, flightTime: 0.6, damage: stats.damage * getPowerMultiplier(), radius: stats.radius,
  });
  playBombThrowSound();
  return true;
}

function explodeBomb(bomb) {
  effects.push({ type: 'explosion', x: bomb.targetX, y: bomb.targetY, age: 0, life: 0.5, maxRadius: bomb.radius });
  effects.push({ type: 'ring', x: bomb.targetX, y: bomb.targetY, age: 0, life: 0.45, color: '#ffb347', maxRadius: bomb.radius * 1.2 });
  spawnParticles(bomb.targetX, bomb.targetY, 50, ['#ff8a3d', '#ffe14d', '#ffffff', '#6b3a2a'], 160, 560, 0.8, 2);
  damageArea(bomb.targetX, bomb.targetY, bomb.radius, bomb.damage, 520);
  playExplosionSound();
  addShake(18);
  zoomPunch = Math.max(zoomPunch, 0.06);
  screenFlash = Math.max(screenFlash, 0.4);
}

// ===== 스킬 업데이트 =====
function updateSkills(deltaTime) {
  bladeAngle += deltaTime;
  activeBlades = [];
  for (const slot of player.skills) {
    if (!slot) continue;
    const skill = getSkillById(slot.id);
    const stats = skill.stats(slot.level);

    if (skill.isContinuous) { // 회전 칼날: 항상 돌면서 닿는 적에게 피해
      for (let i = 0; i < stats.count; i++) {
        const angle = bladeAngle * stats.spin + (i / stats.count) * Math.PI * 2;
        const bladeX = player.x + Math.cos(angle) * stats.radius;
        const bladeY = player.y + Math.sin(angle) * stats.radius;
        activeBlades.push({ x: bladeX, y: bladeY, angle: angle * 3 });
        for (const enemy of enemies) {
          if (enemy.dead || enemy.bladeCooldown > 0) continue;
          const dx = enemy.x - bladeX, dy = enemy.y - bladeY;
          const distance = Math.hypot(dx, dy);
          if (distance > ENEMY_HIT_RADIUS + 12) continue;
          enemy.bladeCooldown = 0.35;
          playBladeSound();
          damageEnemy(enemy, stats.damage * getPowerMultiplier(),
            { x: enemy.x, y: enemy.y, dirX: dx / (distance || 1), dirY: dy / (distance || 1), knockback: 240, noHitStop: true });
        }
      }
      continue;
    }

    // 나머지 스킬: 쿨타임이 차면 자동 발동 (적이 없으면 다음 프레임에 다시 시도)
    slot.cooldownTimer -= deltaTime;
    if (slot.cooldownTimer > 0) continue;
    if (skill.cast(stats)) {
      slot.cooldownDuration = stats.cooldown * (playerStats.fireInterval / FIRE_INTERVAL);
      slot.cooldownTimer = slot.cooldownDuration;
    }
  }
}

function updateBombs(deltaTime) {
  for (const bomb of bombs) {
    bomb.age += deltaTime;
    if (bomb.age >= bomb.flightTime) {
      bomb.done = true;
      explodeBomb(bomb);
    }
  }
  bombs = bombs.filter((bomb) => !bomb.done);
}

function updateEffects(deltaTime) {
  for (const effect of effects) {
    effect.age += deltaTime;
    if (effect.type === 'shockwave') { // 퍼지는 고리에 닿은 적을 한 번씩 타격
      const currentRadius = effect.maxRadius * Math.min(1, effect.age / (effect.life * 0.8));
      for (const enemy of enemies) {
        if (enemy.dead || effect.hitSet.has(enemy)) continue;
        const dx = enemy.x - effect.x, dy = enemy.y - effect.y;
        const distance = Math.hypot(dx, dy);
        if (distance > currentRadius + ENEMY_HIT_RADIUS) continue;
        effect.hitSet.add(enemy);
        damageEnemy(enemy, effect.damage, { x: enemy.x, y: enemy.y, dirX: dx / (distance || 1), dirY: dy / (distance || 1), knockback: 640 });
      }
    }
  }
  effects = effects.filter((effect) => effect.age < effect.life);
  for (const decal of decals) decal.age += deltaTime;
  decals = decals.filter((decal) => decal.age < decal.life);
}

// 파이어볼/화살 이동 및 충돌 (관통 지원)
function updateProjectiles(deltaTime) {
  for (const projectile of projectiles) {
    const stepX = projectile.velocityX * deltaTime;
    const stepY = projectile.velocityY * deltaTime;
    projectile.x += stepX;
    projectile.y += stepY;
    projectile.traveled += Math.hypot(stepX, stepY);

    const speed = Math.hypot(projectile.velocityX, projectile.velocityY) || 1;
    for (const enemy of enemies) {
      if (enemy.dead || projectile.hitEnemies.has(enemy)) continue;
      if (Math.hypot(enemy.x - projectile.x, enemy.y - projectile.y) < ENEMY_HIT_RADIUS + FIREBALL_HIT_RADIUS) {
        projectile.hitEnemies.add(enemy);
        damageEnemy(enemy, projectile.damage, {
          x: projectile.x, y: projectile.y,
          dirX: projectile.velocityX / speed, dirY: projectile.velocityY / speed,
        });
        if (projectile.pierceLeft > 0) projectile.pierceLeft--;
        else { projectile.dead = true; break; }
      }
    }
    if (projectile.traveled > FIREBALL_MAX_DISTANCE) projectile.dead = true;
  }
  projectiles = projectiles.filter((projectile) => !projectile.dead);
}

function updateGems(deltaTime) {
  for (const gem of gems) {
    const dx = player.x - gem.x;
    const dy = player.y - gem.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < GEM_MAGNET_RADIUS) gem.isMagnetized = true;
    gem.bobPhase += deltaTime * 5;

    if (gem.isMagnetized) {
      gem.x += (dx / distance) * GEM_MAGNET_SPEED * deltaTime;
      gem.y += (dy / distance) * GEM_MAGNET_SPEED * deltaTime;
    }
    if (distance < GEM_PICKUP_RADIUS) {
      gem.collected = true;
      currentExp += GEM_EXP_VALUE;
      playGemSound();
      spawnParticles(player.x, player.y, 4, ['#46c8ff', '#e8fbff'], 40, 140, 0.3, 2);
    }
  }
  gems = gems.filter((gem) => !gem.collected);
  checkLevelUp();
}

function updateDamageTexts(deltaTime) {
  for (const damageText of damageTexts) {
    damageText.age += deltaTime;
    damageText.y -= DAMAGE_TEXT_RISE_SPEED * deltaTime;
    damageText.x += damageText.driftX * deltaTime;
  }
  damageTexts = damageTexts.filter((damageText) => damageText.age < DAMAGE_TEXT_LIFETIME);
}

function updateParticles(deltaTime) {
  const drag = Math.exp(-deltaTime * 4);
  for (const particle of particles) {
    particle.x += particle.velocityX * deltaTime;
    particle.y += particle.velocityY * deltaTime;
    particle.velocityX *= drag;
    particle.velocityY *= drag;
    particle.life -= deltaTime;
  }
  particles = particles.filter((particle) => particle.life > 0);
}

function update(deltaTime) {
  if (scene === 'story') {
    storyCharCount = Math.min(getStoryTotalLength(), storyCharCount + deltaTime * 26);
    return;
  }
  if (scene !== 'play') return;

  // 화면 흔들림/붉은 화면/줌 펀치는 히트스톱 중에도 계속 줄어든다
  shakePower = Math.max(0, shakePower - deltaTime * 55);
  zoomPunch = Math.max(0, zoomPunch - deltaTime * 0.35);
  screenFlash = Math.max(0, screenFlash - deltaTime * 2.2);
  comboPop = Math.max(0, comboPop - deltaTime * 5);
  if (hurtFlashTimer > 0) hurtFlashTimer -= deltaTime;
  if (isLevelUpPending) return; // 레벨업 선택 중에는 일시정지

  if (isGameOver) {
    updateParticles(deltaTime);
    updateDamageTexts(deltaTime);
    updateEffects(deltaTime);
    return;
  }
  if (hitStopTimer > 0) { // 히트스톱: 타격 순간 아주 잠깐 시간이 멈춰 묵직해진다
    hitStopTimer -= deltaTime;
    if (hitStopTimer <= 0) hitStopCooldown = HIT_STOP_COOLDOWN;
    return;
  }
  if (hitStopCooldown > 0) hitStopCooldown -= deltaTime;

  survivalTime += deltaTime;
  if (comboTimer > 0) {
    comboTimer -= deltaTime;
    if (comboTimer <= 0) comboCount = 0;
  }
  updatePlayer(deltaTime);
  updateCamera(deltaTime);
  updateEnemies(deltaTime);
  updateWeapon(deltaTime);
  updateSkills(deltaTime);
  updateProjectiles(deltaTime);
  updateBombs(deltaTime);
  updateEffects(deltaTime);
  enemies = enemies.filter((enemy) => !enemy.dead); // 이번 프레임에 죽은 적 정리
  updateGems(deltaTime);
  updateDamageTexts(deltaTime);
  updateParticles(deltaTime);
}

// ===================================================================
//  렌더링
// ===================================================================
function tileHash(tileX, tileY, salt) {
  let hash = Math.imul(tileX + 1, 73856093) ^ Math.imul(tileY + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function isRoadTile(tileX, tileY) {
  return (tileX >= ROAD_TILE_X[0] && tileX <= ROAD_TILE_X[1]) ||
         (tileY >= ROAD_TILE_Y[0] && tileY <= ROAD_TILE_Y[1]);
}

function drawGround(cameraX, cameraY) {
  const firstTileX = Math.max(0, Math.floor(cameraX / TILE_SIZE));
  const firstTileY = Math.max(0, Math.floor(cameraY / TILE_SIZE));
  const lastTileX = Math.min(WORLD_TILES_X - 1, Math.floor((cameraX + CANVAS_WIDTH) / TILE_SIZE));
  const lastTileY = Math.min(WORLD_TILES_Y - 1, Math.floor((cameraY + CANVAS_HEIGHT) / TILE_SIZE));

  for (let tileY = firstTileY; tileY <= lastTileY; tileY++) {
    for (let tileX = firstTileX; tileX <= lastTileX; tileX++) {
      const drawX = tileX * TILE_SIZE;
      const drawY = tileY * TILE_SIZE;
      const isWall = tileX < WALL_THICKNESS_TILES || tileY < WALL_THICKNESS_TILES ||
                     tileX >= WORLD_TILES_X - WALL_THICKNESS_TILES || tileY >= WORLD_TILES_Y - WALL_THICKNESS_TILES;
      if (isWall) { ctx.drawImage(wallTile, drawX, drawY); continue; }
      if (isRoadTile(tileX, tileY)) { ctx.drawImage(roadTile, drawX, drawY); continue; }

      ctx.drawImage(grassTiles[Math.floor(tileHash(tileX, tileY, 1) * grassTiles.length)], drawX, drawY);
      const decorRoll = tileHash(tileX, tileY, 2);
      const offsetX = Math.floor(tileHash(tileX, tileY, 3) * 16);
      const offsetY = Math.floor(tileHash(tileX, tileY, 4) * 16);
      if (decorRoll < 0.05) ctx.drawImage(redFlowerSprite, drawX + offsetX, drawY + offsetY);
      else if (decorRoll < 0.09) ctx.drawImage(whiteFlowerSprite, drawX + offsetX, drawY + offsetY);
      else if (decorRoll < 0.15) ctx.drawImage(tuftSprite, drawX + offsetX, drawY + offsetY);
      else if (decorRoll < 0.165) ctx.drawImage(rockSprite, drawX + offsetX, drawY + offsetY);
    }
  }
}

function drawSprite(sprite, x, y, flipHorizontally = false) {
  const drawX = Math.round(x - sprite.width / 2);
  const drawY = Math.round(y - sprite.height / 2);
  if (!flipHorizontally) {
    ctx.drawImage(sprite, drawX, drawY);
    return;
  }
  ctx.save();
  ctx.translate(drawX + sprite.width, drawY);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite, 0, 0);
  ctx.restore();
}

// 발 위치를 고정한 채 가로세로를 늘리고 줄이는 찌그러짐 효과
function drawSpriteSquashed(sprite, x, y, scaleX, scaleY) {
  const width = Math.round(sprite.width * scaleX);
  const height = Math.round(sprite.height * scaleY);
  const bottom = y + sprite.height / 2;
  ctx.drawImage(sprite, Math.round(x - width / 2), Math.round(bottom - height), width, height);
}

function drawRotatedSprite(sprite, x, y, angle) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
  ctx.restore();
}

// 걷기 애니메이션: 2프레임 단위로 스프라이트를 위아래로 한 칸(2px) 흔든다
function getWalkOffset(animationClock) {
  return Math.floor(animationClock) % 2 === 0 ? 0 : -SPRITE_SCALE;
}

function drawDamageTexts() {
  for (const damageText of damageTexts) {
    const progress = damageText.age / DAMAGE_TEXT_LIFETIME;
    ctx.globalAlpha = 1 - progress * progress;
    // 크리티컬은 처음에 크게 튀어나왔다가 줄어드는 팝 효과
    const popScale = damageText.isCritical ? 1 + Math.max(0, 0.7 - damageText.age * 4) : 1;
    const size = Math.round((damageText.isCritical ? 30 : 20) * popScale / 7) * 7;
    drawText(damageText.text, damageText.x, damageText.y, size,
      damageText.isCritical ? '#ff8a3d' : '#ffe14d', 'center', 'middle', damageText.isCritical ? '#4a1200' : '#3a2a00');
  }
  ctx.globalAlpha = 1;
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, (particle.life / particle.maxLife) * 1.5);
    ctx.fillStyle = particle.color;
    ctx.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawEffects() {
  for (const effect of effects) {
    const progress = effect.age / effect.life;
    if (effect.type === 'slash') { // 타격 지점에 번쩍이는 X자 베기 자국
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = effect.isBig ? 5 : 3;
      const length = (effect.isBig ? 34 : 22) * (0.6 + progress * 0.8);
      for (const offsetAngle of [0, Math.PI / 2.4]) {
        const angle = effect.angle + offsetAngle;
        ctx.beginPath();
        ctx.moveTo(effect.x - Math.cos(angle) * length, effect.y - Math.sin(angle) * length);
        ctx.lineTo(effect.x + Math.cos(angle) * length, effect.y + Math.sin(angle) * length);
        ctx.stroke();
      }
    } else if (effect.type === 'ring') {
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = 4 * (1 - progress) + 1;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 6 + (effect.maxRadius - 6) * Math.sqrt(progress), 0, Math.PI * 2);
      ctx.stroke();
    } else if (effect.type === 'bolt') { // 하늘에서 내리꽂는 번개
      ctx.globalAlpha = Math.min(1, (1 - progress) * 2);
      ctx.lineJoin = 'miter';
      for (const [width, color] of [[9, '#ffe14d'], [3, '#ffffff']]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        effect.points.forEach(([px, py], index) => (index === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
        ctx.stroke();
      }
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 26 * (1 - progress) + 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (effect.type === 'shockwave') {
      const radius = effect.maxRadius * Math.min(1, effect.age / (effect.life * 0.8));
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = '#7fdcff';
      ctx.lineWidth = 12 * (1 - progress) + 3;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, Math.max(0, radius - 8), 0, Math.PI * 2);
      ctx.stroke();
    } else if (effect.type === 'explosion') {
      const radius = effect.maxRadius * Math.min(1, progress * 3);
      ctx.globalAlpha = (1 - progress) * 0.8;
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, radius * 0.3 * (1 - progress), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSlimePuddles() {
  for (const decal of decals) {
    const fade = decal.life - decal.age;
    ctx.globalAlpha = Math.min(1, fade / 1.5) * 0.7;
    ctx.fillStyle = '#2f9a4e';
    for (const blob of decal.blobs) ctx.fillRect(Math.round(decal.x + blob.dx), Math.round(decal.y + blob.dy + 8), blob.size, blob.size / 2 + 1);
  }
  ctx.globalAlpha = 1;
}

// 월드 안의 모든 것: 지형 -> 얼룩 -> 보석 -> 적 -> 플레이어 -> 투사체 -> 이펙트
function drawWorld() {
  const shakeX = shakePower > 0 ? (Math.random() - 0.5) * 2 * shakePower : 0;
  const shakeY = shakePower > 0 ? (Math.random() - 0.5) * 2 * shakePower : 0;
  const viewX = Math.round(camera.x + shakeX);
  const viewY = Math.round(camera.y + shakeY);

  ctx.save();
  if (zoomPunch > 0) { // 줌 펀치: 타격 순간 화면이 살짝 확대됐다 돌아온다
    ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.scale(1 + zoomPunch, 1 + zoomPunch);
    ctx.translate(-CANVAS_WIDTH / 2, -CANVAS_HEIGHT / 2);
  }
  ctx.translate(-viewX, -viewY);
  drawGround(viewX, viewY);
  drawSlimePuddles();

  const isOnScreen = (x, y) => x > viewX - 60 && x < viewX + CANVAS_WIDTH + 60 &&
                               y > viewY - 60 && y < viewY + CANVAS_HEIGHT + 60;

  for (const gem of gems) {
    if (isOnScreen(gem.x, gem.y)) drawSprite(gemSprite, gem.x, gem.y + Math.sin(gem.bobPhase) * 2);
  }
  const visibleEnemies = enemies.filter((enemy) => isOnScreen(enemy.x, enemy.y)).sort((a, b) => a.y - b.y);
  for (const enemy of visibleEnemies) {
    const sprite = enemy.flashTimer > 0 ? slimeFlashSprite : slimeSprite;
    drawSpriteSquashed(sprite, enemy.x, enemy.y + getWalkOffset(enemy.bobPhase),
      1 + 0.4 * enemy.squash, 1 - 0.3 * enemy.squash);
  }

  const isBlinkHidden = player.invincibleTimer > 0 && Math.floor(player.invincibleTimer * 20) % 2 === 0;
  if (!isBlinkHidden) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'; // 발밑 그림자
    ctx.fillRect(Math.round(player.x - 10), Math.round(player.y + 22), 20, 5);
    const sprite = player.invincibleTimer > HIT_INVINCIBLE_TIME - 0.1 ? playerFlashSprite : playerSprite;
    drawSprite(sprite, player.x, player.y + getWalkOffset(player.walkTimer * 10), player.facingLeft);
  }

  for (const blade of activeBlades) drawRotatedSprite(bladeOrbitSprite, blade.x, blade.y, blade.angle);
  for (const projectile of projectiles) {
    if (projectile.kind === 'arrow') drawRotatedSprite(arrowSprite, projectile.x, projectile.y, projectile.angle);
    else drawSprite(fireballSprite, projectile.x, projectile.y);
  }
  for (const bomb of bombs) { // 포물선으로 날아가는 폭탄 + 착탄 예고 표시
    const t = bomb.age / bomb.flightTime;
    const bombX = bomb.startX + (bomb.targetX - bomb.startX) * t;
    const bombY = bomb.startY + (bomb.targetY - bomb.startY) * t - Math.sin(Math.PI * t) * 90;
    ctx.strokeStyle = 'rgba(255, 90, 60, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bomb.targetX, bomb.targetY, bomb.radius * t, 0, Math.PI * 2);
    ctx.stroke();
    drawRotatedSprite(bombSprite, bombX, bombY, t * 8);
  }
  drawEffects();
  drawParticles();
  drawDamageTexts();
  ctx.restore();
}

function drawMinimap() {
  const mapWidth = 144, mapHeight = 108;
  const mapX = CANVAS_WIDTH - mapWidth - 12, mapY = CANVAS_HEIGHT - mapHeight - 12;
  const scaleX = mapWidth / WORLD_WIDTH, scaleY = mapHeight / WORLD_HEIGHT;

  ctx.fillStyle = '#0c0814';
  ctx.fillRect(mapX - 4, mapY - 4, mapWidth + 8, mapHeight + 8);
  ctx.fillStyle = '#6b5b95';
  ctx.fillRect(mapX - 2, mapY - 2, mapWidth + 4, mapHeight + 4);
  ctx.fillStyle = '#2f5a35';
  ctx.fillRect(mapX, mapY, mapWidth, mapHeight);
  ctx.fillStyle = '#7d735f';
  ctx.fillRect(mapX + ROAD_TILE_X[0] * TILE_SIZE * scaleX, mapY, (ROAD_TILE_X[1] - ROAD_TILE_X[0] + 1) * TILE_SIZE * scaleX, mapHeight);
  ctx.fillRect(mapX, mapY + ROAD_TILE_Y[0] * TILE_SIZE * scaleY, mapWidth, (ROAD_TILE_Y[1] - ROAD_TILE_Y[0] + 1) * TILE_SIZE * scaleY);
  ctx.fillStyle = '#ff5a5a';
  for (const enemy of enemies) ctx.fillRect(Math.round(mapX + enemy.x * scaleX), Math.round(mapY + enemy.y * scaleY), 2, 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(mapX + camera.x * scaleX) + 0.5, Math.round(mapY + camera.y * scaleY) + 0.5,
                 CANVAS_WIDTH * scaleX, CANVAS_HEIGHT * scaleY);
  ctx.fillStyle = '#ffe14d';
  ctx.fillRect(Math.round(mapX + player.x * scaleX) - 1, Math.round(mapY + player.y * scaleY) - 1, 4, 4);
}

function drawSkillSlots() {
  const slotSize = 56, gap = 10;
  const totalWidth = SKILL_SLOT_COUNT * slotSize + (SKILL_SLOT_COUNT - 1) * gap;
  const startX = (CANVAS_WIDTH - totalWidth) / 2;
  const slotY = CANVAS_HEIGHT - slotSize - 16;

  player.skills.forEach((slot, index) => {
    const slotX = startX + index * (slotSize + gap);
    drawPanel(slotX, slotY, slotSize, slotSize, '#1d1830', slot ? '#c9a24a' : '#3b3358');
    if (!slot) {
      drawText('빈 슬롯', slotX + slotSize / 2, slotY + slotSize / 2, 14, '#5d5580', 'center');
      return;
    }
    const skill = getSkillById(slot.id);
    ctx.drawImage(skill.iconSmall, slotX + (slotSize - skill.iconSmall.width) / 2, slotY + (slotSize - skill.iconSmall.height) / 2 - 2);
    // 쿨타임이 남은 만큼 위에서부터 어둡게 덮는다
    if (!skill.isContinuous && slot.cooldownTimer > 0 && slot.cooldownDuration > 0) {
      const remainingRatio = clamp(slot.cooldownTimer / slot.cooldownDuration, 0, 1);
      ctx.fillStyle = 'rgba(8, 4, 20, 0.7)';
      ctx.fillRect(slotX + 2, slotY + 5, slotSize - 4, Math.round((slotSize - 7) * remainingRatio));
    }
    // 레벨 칸
    for (let i = 0; i < MAX_SKILL_LEVEL; i++) {
      ctx.fillStyle = i < slot.level ? '#ffe14d' : '#3b3358';
      ctx.fillRect(slotX + 6 + i * 9, slotY + slotSize - 8, 6, 4);
    }
  });
}

function drawHud() {
  // 화면 최상단 경험치 바 (눈금 포함)
  const expBarHeight = 14;
  ctx.fillStyle = '#0c0814';
  ctx.fillRect(0, 0, CANVAS_WIDTH, expBarHeight + 2);
  ctx.fillStyle = '#1d1a3a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, expBarHeight);
  ctx.fillStyle = '#46c8ff';
  ctx.fillRect(0, 0, Math.round(CANVAS_WIDTH * (currentExp / expToNextLevel)), expBarHeight);
  ctx.fillStyle = '#9be6ff';
  ctx.fillRect(0, 0, Math.round(CANVAS_WIDTH * (currentExp / expToNextLevel)), 3);
  ctx.fillStyle = 'rgba(12, 8, 20, 0.55)';
  for (let x = 40; x < CANVAS_WIDTH; x += 40) ctx.fillRect(x, 0, 2, expBarHeight);
  drawText(`LV ${level}`, CANVAS_WIDTH / 2, 8, 13, '#ffffff', 'center');

  // 체력: 하트 + 도트 체력바
  const barX = 44, barY = 28, barWidth = 190, barHeight = 18;
  ctx.drawImage(heartSprite, 18, barY + 1);
  ctx.fillStyle = '#0c0814';
  ctx.fillRect(barX - 3, barY - 3, barWidth + 6, barHeight + 6);
  ctx.fillStyle = '#3d1424';
  ctx.fillRect(barX, barY, barWidth, barHeight);
  const hpWidth = Math.round(barWidth * (player.hp / PLAYER_MAX_HP));
  ctx.fillStyle = '#e8384f';
  ctx.fillRect(barX, barY, hpWidth, barHeight);
  ctx.fillStyle = '#ff8294';
  ctx.fillRect(barX, barY, hpWidth, 4);
  ctx.fillStyle = 'rgba(12, 8, 20, 0.5)';
  for (let x = barX + 19; x < barX + barWidth; x += 19) ctx.fillRect(x, barY, 2, barHeight);
  drawText(`${player.hp} / ${PLAYER_MAX_HP}`, barX + barWidth / 2, barY + barHeight / 2, 14, '#ffffff', 'center');

  drawText(`${currentEra.name} · ${currentEra.id}시대`, 18, 66, 14, '#ffe9a8');
  drawText(`처치 ${killCount}`, 18, 86, 14, '#c8cbe0');

  // 생존 시간
  drawText(`${Math.floor(survivalTime)}초`, CANVAS_WIDTH - 18, 36, 28, '#ffffff', 'right');

  // 콤보: 연속 처치 시 커지는 숫자
  if (comboCount >= 2) {
    const comboSize = 21 + Math.round(comboPop * 14 / 7) * 7;
    drawText(`${comboCount}콤보`, CANVAS_WIDTH - 18, 76, comboSize, comboCount >= 10 ? '#ff8a3d' : '#ffe14d', 'right', 'middle', '#3a1400');
  }

  drawText(isMuted ? 'M  소리 꺼짐' : 'M  소리 켜짐', 18, CANVAS_HEIGHT - 22, 13, '#8a8fa8');
  drawSkillSlots();
  drawMinimap();
}

// 피격 시 화면 테두리가 붉게 번쩍이는 효과 + 처치/폭발 시 흰색 번쩍임
function drawScreenFlashes() {
  if (hurtFlashTimer > 0) {
    const alpha = Math.min(0.5, hurtFlashTimer * 1.8);
    const gradient = ctx.createRadialGradient(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 180, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 480);
    gradient.addColorStop(0, 'rgba(255, 0, 0, 0)');
    gradient.addColorStop(1, `rgba(255, 30, 30, ${alpha})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
  if (screenFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.4, screenFlash)})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

function getUpgradeCardInfo(card) {
  if (card.kind === 'stat') {
    return { label: '능력치', labelColor: '#9fe0a8', title: card.upgrade.name, icon: card.upgrade.iconLarge, lines: card.upgrade.lines, levelText: '' };
  }
  const slot = player.skills.find((owned) => owned && owned.id === card.skill.id);
  const nextLevel = card.kind === 'newSkill' ? 1 : card.nextLevel;
  return {
    label: card.kind === 'newSkill' ? '새 스킬' : '스킬 강화',
    labelColor: card.kind === 'newSkill' ? '#ffb347' : '#7fdcff',
    title: card.skill.name,
    icon: card.skill.iconLarge,
    lines: card.skill.describe(card.skill.stats(nextLevel)),
    levelText: card.kind === 'newSkill' ? 'Lv 1' : `Lv ${slot.level} → Lv ${nextLevel}`,
  };
}

function drawLevelUpMenu() {
  ctx.fillStyle = 'rgba(6, 3, 16, 0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawText('LEVEL UP', CANVAS_WIDTH / 2, 82, 56, '#ffe14d', 'center', 'middle', '#5a2a00');
  drawText(`Lv ${level} · 하나 골라라 (클릭 / 1 2 3)`, CANVAS_WIDTH / 2, 132, 15, '#c8cbe0', 'center');

  upgradeChoices.forEach((card, index) => {
    const info = getUpgradeCardInfo(card);
    const cardX = getCardX(index);
    const isHovered = index === hoveredCardIndex;
    const lift = isHovered ? -6 : 0;
    drawPanel(cardX, CARD_TOP + lift, CARD_WIDTH, CARD_HEIGHT,
      isHovered ? '#2c2552' : '#1d1830', isHovered ? '#ffe14d' : '#6b5b95', isHovered ? '#3b3170' : '#2c2547');

    const centerX = cardX + CARD_WIDTH / 2;
    drawText(String(index + 1), cardX + 20, CARD_TOP + lift + 24, 22, '#ffe14d', 'center');
    drawText(info.label, cardX + CARD_WIDTH - 14, CARD_TOP + lift + 24, 14, info.labelColor, 'right');
    ctx.drawImage(info.icon, Math.round(centerX - info.icon.width / 2), CARD_TOP + lift + 52);
    drawText(info.title, centerX, CARD_TOP + lift + 134, 21, '#ffffff', 'center');
    if (info.levelText) drawText(info.levelText, centerX, CARD_TOP + lift + 164, 14, '#ffe14d', 'center');
    info.lines.forEach((line, lineIndex) => {
      drawText(line, centerX, CARD_TOP + lift + 200 + lineIndex * 24, 14, '#a9e8b4', 'center');
    });
  });
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(6, 3, 16, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 70, 70, '#e8384f', 'center', 'middle', '#2a0610');
  drawText('결국 퇴근 못 했다...', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10, 18, '#c8cbe0', 'center');
  drawText(`${Math.floor(survivalTime)}초 버팀 · ${killCount}마리 처치 · Lv ${level}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 30, 20, '#ffffff', 'center');
  if (Math.floor(performance.now() / 500) % 2 === 0) {
    drawText('R 눌러서 다시 도전', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 80, 22, '#ffe14d', 'center');
  }
}

function drawMenuBackground() {
  const centerX = WORLD_WIDTH / 2 - CANVAS_WIDTH / 2;
  const centerY = WORLD_HEIGHT / 2 - CANVAS_HEIGHT / 2;
  ctx.save();
  ctx.translate(-centerX, -centerY);
  drawGround(centerX, centerY);
  ctx.restore();
  ctx.fillStyle = 'rgba(5, 6, 16, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawTitleScreen() {
  drawMenuBackground();
  // 로고: 굵은 도트 글씨 + 아래로 밀린 그림자
  drawText('PIXEL', CANVAS_WIDTH / 2 + 4, 104, 70, '#7a1f1f', 'center', 'middle', '#7a1f1f');
  drawText('PIXEL', CANVAS_WIDTH / 2, 100, 70, '#ffb627', 'center', 'middle', '#5a1a08');
  drawText('SURVIVAL', CANVAS_WIDTH / 2 + 4, 184, 70, '#7a1f1f', 'center', 'middle', '#7a1f1f');
  drawText('SURVIVAL', CANVAS_WIDTH / 2, 180, 70, '#e8531f', 'center', 'middle', '#3a0f08');
  drawText(`시대 ${currentEra.id} · ${currentEra.name}편 (${currentEra.englishName})`, CANVAS_WIDTH / 2, 240, 16, '#ffe9a8', 'center');

  // 아바타 미리보기 (3배 확대) + 슬라임
  const clock = performance.now() / 1000;
  const previewWidth = playerSprite.width * 2.5, previewHeight = playerSprite.height * 2.5;
  ctx.drawImage(playerSprite, Math.round(CANVAS_WIDTH / 2 - 90 - previewWidth / 2),
                Math.round(332 - previewHeight / 2 + getWalkOffset(clock * 6) * 3), previewWidth, previewHeight);
  drawSprite(slimeSprite, CANVAS_WIDTH / 2 + 90, 360 + getWalkOffset(clock * 6 + 1));
  drawSprite(fireballSprite, CANVAS_WIDTH / 2 + 10, 340);

  drawText(`C 눌러서 옷 갈아입기  [${AVATAR_PRESETS[avatarIndex].name}]`, CANVAS_WIDTH / 2, 418, 15, '#c8cbe0', 'center');

  if (Math.floor(clock * 2) % 2 === 0) {
    drawText('PRESS SPACE TO START', CANVAS_WIDTH / 2, 476, 28, '#ffffff', 'center');
  }
  drawText('WASD / 방향키 이동 · 공격은 알아서 나간다 · M 소리', CANVAS_WIDTH / 2, 540, 14, '#8a8fa8', 'center');
}

function drawStoryScreen() {
  drawMenuBackground();
  drawText(`시대 ${currentEra.id} · ${currentEra.name}`, CANVAS_WIDTH / 2, 110, 28, '#ffe9a8', 'center');

  let remainingChars = Math.floor(storyCharCount);
  currentEra.storyLines.forEach((line, index) => {
    const visibleText = line.slice(0, Math.max(0, remainingChars));
    remainingChars -= line.length + 1;
    if (visibleText.length > 0) drawText(visibleText, CANVAS_WIDTH / 2, 220 + index * 56, 18, '#ffffff', 'center');
  });

  if (storyCharCount >= getStoryTotalLength()) {
    if (Math.floor(performance.now() / 500) % 2 === 0) drawText('SPACE 눌러서 출발', CANVAS_WIDTH / 2, 500, 22, '#ffb627', 'center');
  } else {
    drawText('SPACE 건너뛰기', CANVAS_WIDTH / 2, 560, 13, '#8a8fa8', 'center');
  }
}

function render() {
  if (scene === 'title') { drawTitleScreen(); return; }
  if (scene === 'story') { drawStoryScreen(); return; }
  drawWorld();
  drawScreenFlashes();
  drawHud();
  if (isLevelUpPending) drawLevelUpMenu();
  if (isGameOver) drawGameOver();
}

// ===== 메인 루프 =====
let lastTimestamp = performance.now();
function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;
  update(deltaTime);
  render();
  requestAnimationFrame(gameLoop);
}

resetGame();
requestAnimationFrame(gameLoop);
