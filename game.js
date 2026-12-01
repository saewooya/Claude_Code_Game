// =====================================================================
//  PIXEL SURVIVAL  -  중세로 떨어진 현대인의 생존기 (ERA I: 중세)
//  순수 Canvas + Web Audio. 모든 그래픽은 코드 안의 픽셀 매트릭스,
//  모든 소리(효과음/BGM)는 오실레이터로 직접 합성한 오리지널입니다.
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
const WALL_THICKNESS_TILES = 1;                  // 맵 가장자리 성벽 두께
const ROAD_TILE_X = [48, 51];                    // 세로 도로가 지나는 타일 범위
const ROAD_TILE_Y = [36, 39];                    // 가로 도로가 지나는 타일 범위

// ===== 시대(ERA) 데이터 =====
// 이후 업데이트에서 이 배열에 새 시대(고대, 근대, 미래 ...)를 추가해 확장한다.
const ERAS = [
  {
    id: 1,
    name: '중세',
    englishName: 'MEDIEVAL AGE',
    storyLines: [
      '2026년, 야근을 마치고 귀가하던 어느 밤.',
      '눈을 떠 보니 낯선 들판 한가운데였다.',
      '멀리 보이는 성벽, 말발굽 소리... 그리고 슬라임?',
      '여기는 중세. 살아남아야 집으로 돌아갈 수 있다.',
    ],
  },
];
const currentEra = ERAS[0];

// ===== 픽셀 매트릭스 (각 글자 = 색상 코드, '.' = 투명) =====
// 플레이어: 머리가 큰 2등신 치비 스타일. 색상 코드를 팔레트로 분리해 두어
// 나중에 아바타(헤어/의상 색상) 교체를 팔레트 교체만으로 구현할 수 있다.
const PLAYER_MATRIX = [
  "....OOOOOOOO....",
  "...OHHHHHHHHO...",
  "..OHHhhHHHHHHO..",
  ".OHHHHHHHHHHHHO.",
  ".OHHSSSSSSSSHHO.",
  ".OSSSSSSSSSSSSO.",
  ".OSSESSSSSSESSO.",
  ".OSSESSSSSSESSO.",
  ".OSBBSSSSSSBBSO.",
  "..OSSSSSSSSSSO..",
  "...OOOOOOOOOO...",
  "....OCCAACCO....",
  "...OCCCAACCCO...",
  "..SOCCCCCCCCOS..",
  "...OCCCCCCCCO...",
  "....OPPPPPPO....",
  "....OPPOOPPO....",
  "....OFFO.OFFO...",
  "....OOO..OOO....",
];

// 아바타 프리셋 (추후 유료 아바타 상점 아이템으로 확장 예정)
const AVATAR_PRESETS = [
  { name: '야근러 (기본)', palette: { O: '#2a1f2d', S: '#ffd9b8', H: '#3a2d4a', h: '#5b4a73', E: '#2a2233', B: '#ff9aa8', C: '#4f7cff', A: '#ffffff', P: '#38466b', F: '#f0f0f0' } },
  { name: '핑크 후드',   palette: { O: '#2a1f2d', S: '#ffd9b8', H: '#f5a0c5', h: '#ffc7de', E: '#2a2233', B: '#ff8aa0', C: '#ff6fa5', A: '#fff1f6', P: '#4a4a6a', F: '#ffffff' } },
  { name: '민트 헤어',   palette: { O: '#2a1f2d', S: '#f6cfa8', H: '#35c4a4', h: '#8ef0d6', E: '#2a2233', B: '#ff9aa8', C: '#2f2f3f', A: '#ffd84a', P: '#2a3350', F: '#ffd84a' } },
  { name: '금발 전사',   palette: { O: '#2a1f2d', S: '#ffd9b8', H: '#e9b93a', h: '#fff0a0', E: '#2a2233', B: '#ff9aa8', C: '#d94b4b', A: '#ffe9a8', P: '#2f3a4f', F: '#5a3d2b' } },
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

// --- 지형 타일 / 장식 매트릭스 ---
// 잔디: 기본 색('g') 위에 점 몇 개를 찍어 변형 3종을 만든다.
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
      if (y % 4 === 3) code = 'm';                         // 가로 줄눈
      else if ((x - jointOffset + 16) % 8 === 0) code = 'm'; // 세로 줄눈
      else if (y % 4 === 0) code = 'n';                    // 윗면 하이라이트
      row += code;
    }
    rows.push(row);
  }
  return rows;
}
const BRICK_MATRIX = buildBrickMatrix();
const ROAD_PALETTE = { k: '#a89b82', m: '#7d735f', n: '#bdb29a' };   // 돌길
const WALL_PALETTE = { k: '#5a5566', m: '#34303d', n: '#716b80' };   // 맵 가장자리 성벽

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

// 아바타가 바뀔 때마다 플레이어 스프라이트를 새 팔레트로 다시 만든다
let playerSprite;
function rebuildPlayerSprite() {
  playerSprite = createSpriteCanvas(PLAYER_MATRIX, AVATAR_PRESETS[avatarIndex].palette, SPRITE_SCALE);
}
rebuildPlayerSprite();

const slimeSprite = createSpriteCanvas(SLIME_MATRIX, SLIME_PALETTE, SPRITE_SCALE);
const slimeFlashSprite = createWhiteSilhouette(slimeSprite);
const fireballSprite = createSpriteCanvas(FIREBALL_MATRIX, FIREBALL_PALETTE, SPRITE_SCALE);
const gemSprite = createSpriteCanvas(GEM_MATRIX, GEM_PALETTE, SPRITE_SCALE);

const grassTiles = GRASS_MATRICES.map((matrix) => createSpriteCanvas(matrix, GRASS_PALETTE, SPRITE_SCALE));
const roadTile = createSpriteCanvas(BRICK_MATRIX, ROAD_PALETTE, SPRITE_SCALE);
const wallTile = createSpriteCanvas(BRICK_MATRIX, WALL_PALETTE, SPRITE_SCALE);
const redFlowerSprite = createSpriteCanvas(FLOWER_MATRIX, { P: '#ff6f91', Y: '#ffd84a', G: '#2f7a3a' }, SPRITE_SCALE);
const whiteFlowerSprite = createSpriteCanvas(FLOWER_MATRIX, { P: '#ffffff', Y: '#ffd84a', G: '#2f7a3a' }, SPRITE_SCALE);
const tuftSprite = createSpriteCanvas(TUFT_MATRIX, { G: '#357a3a' }, SPRITE_SCALE);
const rockSprite = createSpriteCanvas(ROCK_MATRIX, { K: '#8a8f99', L: '#b8bcc6', M: '#5f6370' }, SPRITE_SCALE);

// ===== 게임 상수 =====
const PLAYER_SPEED = 170;          // px/초
const PLAYER_MAX_HP = 100;
const PLAYER_HIT_RADIUS = 10;
const PLAYER_HALF_SIZE = 14;
const HIT_INVINCIBLE_TIME = 0.6;   // 피격 후 무적 시간(초)

const ENEMY_BASE_SPEED = 55;
const ENEMY_HIT_RADIUS = 12;
const ENEMY_CONTACT_DAMAGE = 10;
const ENEMY_BASE_HP = 20;          // 시간이 지나면 체력도 증가
const ENEMY_SEPARATION_DISTANCE = 22;
const MAX_ENEMIES = 220;
const SPAWN_INTERVAL_START = 1.2;  // 초기 생성 주기(초)
const SPAWN_INTERVAL_MIN = 0.18;
const SPAWN_INTERVAL_DECAY = 0.985;
const SPAWN_MARGIN = 60;           // 화면 밖 몇 픽셀 바깥에서 생성할지

const FIRE_INTERVAL = 1.0;         // 자동 공격 주기(초)
const AUTO_TARGET_RANGE = 460;
const FIREBALL_SPEED = 340;
const FIREBALL_HIT_RADIUS = 8;
const FIREBALL_MAX_DISTANCE = 600;
const FIREBALL_BASE_DAMAGE = 10;
const CRIT_CHANCE = 0.2;
const CRIT_MULTIPLIER = 2;

// ----- 타격감 연출 수치 -----
const HIT_FLASH_TIME = 0.1;
const HIT_STOP_NORMAL = 0.035;     // 일반 타격 시 화면이 멈추는 시간(초)
const HIT_STOP_KILL = 0.07;
const ENEMY_KNOCKBACK_SPEED = 260;
const SHAKE_ON_HIT = 2;
const SHAKE_ON_KILL = 5;
const SHAKE_ON_HURT = 9;
const DAMAGE_TEXT_LIFETIME = 0.75;
const DAMAGE_TEXT_RISE_SPEED = 50;

const GEM_EXP_VALUE = 1;
const GEM_MAGNET_RADIUS = 90;
const GEM_PICKUP_RADIUS = 14;
const GEM_MAGNET_SPEED = 400;

// 레벨업 업그레이드 목록
const UPGRADES = [
  { name: '공격 속도 증가', description: '쿨타임 15% 감소',
    apply: () => { playerStats.fireInterval *= 0.85; } },
  { name: '공격력 증가', description: '투사체 데미지 +10',
    apply: () => { playerStats.fireballDamage += 10; } },
  { name: '이동 속도 증가', description: '이동 속도 15% 증가',
    apply: () => { playerStats.moveSpeed *= 1.15; } },
];
const CARD_WIDTH = 220, CARD_HEIGHT = 240, CARD_GAP = 30, CARD_TOP = 190;

// ===================================================================
//  오디오: Web Audio 신디사이저 (효과음 + 밴드 BGM)
// ===================================================================
let audioContext = null;
let masterGain, sfxGain, bgmGain, noiseBuffer, distortionCurve;
let isMuted = false;
const MASTER_VOLUME = 0.85;
const lastPlayedTime = {}; // 효과음별 마지막 재생 시각 (너무 자주 울리는 것 방지)

// 첫 키 입력/클릭 시 호출: 브라우저 자동재생 정책 때문에 사용자 입력 후에 생성
function activateAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();

    // 모든 소리가 컴프레서를 지나게 해서 베이스가 커도 찢어지지 않고 묵직하게 만든다
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.value = -16;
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

    // 타악기/바람 소리용 화이트 노이즈 버퍼
    noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

    distortionCurve = createDistortionCurve(60);
  }
  if (audioContext.state === 'suspended') audioContext.resume();
}

function toggleMute() {
  isMuted = !isMuted;
  if (masterGain) masterGain.gain.value = isMuted ? 0 : MASTER_VOLUME;
}

// 일렉기타 느낌의 찌그러진 소리를 만드는 웨이브쉐이퍼 곡선
function createDistortionCurve(amount) {
  const sampleCount = 1024;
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

// 오실레이터 하나로 음 하나를 재생. 주파수는 startFreq -> endFreq로 부드럽게 변함
function playTone({ startFreq, endFreq = startFreq, duration, type = 'square', volume = 0.06,
                    delay = 0, startTime, filterFreq, detune = 0, bus }) {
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
  outputNode.connect(gainNode).connect(bus || sfxGain);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.02);
}

// 필터를 건 노이즈 한 번 (타격의 "퍽", 스네어, 하이햇, 휘두르는 소리)
function playNoise({ duration, volume = 0.2, filterType = 'lowpass', filterStart = 2000,
                     filterEnd = filterStart, delay = 0, startTime, bus }) {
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
  source.connect(filter).connect(gainNode).connect(bus || sfxGain);
  source.start(time, Math.random() * 0.5);
  source.stop(time + duration + 0.02);
}

// 같은 효과음이 minGapSeconds 안에 중복 재생되지 않도록 제한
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
  playTone({ startFreq: 110, endFreq: 60, duration: 0.12, type: 'sine', volume: 0.25 });
}

// 타격음: 묵직한 서브베이스 "쿵" + 노이즈 "퍽" + 사각파 "딱"
function playHitSound(isCritical) {
  if (!canPlay('hit', 0.03)) return;
  playTone({ startFreq: 170, endFreq: 42, duration: 0.2, type: 'sine', volume: isCritical ? 0.75 : 0.55 });
  playNoise({ duration: 0.09, volume: 0.28, filterType: 'lowpass', filterStart: 3200, filterEnd: 300 });
  playTone({ startFreq: 260, endFreq: 80, duration: 0.07, type: 'square', volume: 0.08 });
  if (isCritical) {
    playTone({ startFreq: 1300, endFreq: 650, duration: 0.09, type: 'square', volume: 0.07 });
    playTone({ startFreq: 80, endFreq: 30, duration: 0.3, type: 'sine', volume: 0.5 });
  }
}

// 적 처치음: 더 깊고 긴 베이스 폭발
function playKillSound() {
  if (!canPlay('kill', 0.04)) return;
  playTone({ startFreq: 120, endFreq: 28, duration: 0.38, type: 'sine', volume: 0.8 });
  playNoise({ duration: 0.26, volume: 0.32, filterType: 'lowpass', filterStart: 2200, filterEnd: 120 });
  playTone({ startFreq: 460, endFreq: 100, duration: 0.14, type: 'square', volume: 0.08 });
}

function playHurtSound() {
  if (!canPlay('hurt', 0.1)) return;
  playTone({ startFreq: 90, endFreq: 34, duration: 0.34, type: 'sine', volume: 0.9 });
  playTone({ startFreq: 150, endFreq: 50, duration: 0.25, type: 'sawtooth', volume: 0.12, filterFreq: 900 });
  playNoise({ duration: 0.18, volume: 0.3, filterType: 'lowpass', filterStart: 1800, filterEnd: 150 });
}

function playGemSound() {
  if (!canPlay('gem', 0.05)) return;
  playTone({ startFreq: 988, duration: 0.05, type: 'square', volume: 0.04 });
  playTone({ startFreq: 1319, duration: 0.09, type: 'square', volume: 0.04, delay: 0.05 });
}

function playLevelUpSound() {
  // 상승 아르페지오 + 깊은 베이스 + 마무리 긴 음
  playTone({ startFreq: 65, endFreq: 65, duration: 0.6, type: 'sine', volume: 0.6 });
  [523, 659, 784, 1047].forEach((freq, index) => {
    playTone({ startFreq: freq, duration: 0.13, type: 'square', volume: 0.06, delay: index * 0.1 });
  });
  playTone({ startFreq: 1047, duration: 0.35, type: 'triangle', volume: 0.1, delay: 0.4 });
}

function playGameOverSound() {
  [392, 330, 262, 196].forEach((freq, index) => {
    playTone({ startFreq: freq, endFreq: freq * 0.95, duration: 0.3, type: 'triangle', volume: 0.12, delay: index * 0.25 });
  });
  playTone({ startFreq: 80, endFreq: 30, duration: 1.2, type: 'sine', volume: 0.7 });
}

function playStartSound() {
  [392, 523, 659].forEach((freq, index) => {
    playTone({ startFreq: freq, duration: 0.09, type: 'square', volume: 0.05, delay: index * 0.07 });
  });
  playTone({ startFreq: 90, endFreq: 40, duration: 0.3, type: 'sine', volume: 0.6 });
}

// ----- BGM: 오리지널 하드록 밴드 루프 (드럼 + 베이스 + 일렉기타 + 리드) -----
// E 마이너 키, 150 BPM, 8마디 루프. 마디별 코드 루트(MIDI 번호):
//   Em  Em  C  D  |  Em  G  A  B
const BGM_TEMPO = 150;
const BGM_STEPS_PER_BAR = 16;       // 16분음표 단위
const BGM_BAR_ROOTS = [40, 40, 36, 38, 40, 43, 45, 47];
const BGM_BAR_COUNT = BGM_BAR_ROOTS.length;
const BGM_STEP_SECONDS = 60 / BGM_TEMPO / 4;
// 기타 리프 패턴 (0 = 쉼, 1 = 짧은 뮤트 리프, 2 = 길게 울리는 파워코드)
const GUITAR_PATTERN = [2, 0, 1, 1, 0, 1, 0, 1, 2, 0, 1, 1, 0, 1, 1, 0];
const KICK_STEPS = [0, 6, 8, 10];
const SNARE_STEPS = [4, 12];
// 리드 멜로디: [시작 스텝, MIDI 음, 길이(스텝)]  마디별
const BGM_LEAD_MELODY = [
  [[0, 76, 3], [4, 79, 2], [6, 83, 2], [8, 81, 3], [12, 79, 2], [14, 76, 2]],
  [[0, 74, 3], [4, 76, 4], [10, 79, 2], [12, 83, 4]],
  [[0, 84, 3], [4, 83, 2], [6, 79, 2], [8, 76, 4], [12, 79, 4]],
  [[0, 78, 3], [4, 81, 3], [8, 86, 4], [12, 81, 2], [14, 78, 2]],
  [[0, 76, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 83, 6], [14, 81, 2]],
  [[0, 83, 3], [4, 86, 4], [8, 83, 2], [10, 81, 2], [12, 79, 4]],
  [[0, 81, 3], [4, 84, 3], [8, 88, 4], [12, 84, 2], [14, 83, 2]],
  [[0, 83, 4], [4, 81, 2], [6, 79, 2], [8, 78, 4], [12, 71, 4]],
];
let bgmCurrentStep = 0;
let bgmNextStepTime = 0;
let bgmTimerId = null;

function playKick(time) {
  playTone({ startFreq: 150, endFreq: 42, duration: 0.2, type: 'sine', volume: 0.95, startTime: time, bus: bgmGain });
  playNoise({ duration: 0.02, volume: 0.25, filterType: 'highpass', filterStart: 2500, startTime: time, bus: bgmGain });
}
function playSnare(time, volume = 0.5) {
  playNoise({ duration: 0.16, volume, filterType: 'highpass', filterStart: 1800, startTime: time, bus: bgmGain });
  playTone({ startFreq: 200, endFreq: 120, duration: 0.1, type: 'triangle', volume: volume * 0.6, startTime: time, bus: bgmGain });
}
function playHiHat(time, isOpen) {
  playNoise({ duration: isOpen ? 0.12 : 0.04, volume: isOpen ? 0.16 : 0.12, filterType: 'highpass', filterStart: 7000, startTime: time, bus: bgmGain });
}
function playBass(midiNote, duration, time) {
  const freq = midiToFreq(midiNote);
  playTone({ startFreq: freq, duration, type: 'sawtooth', volume: 0.3, filterFreq: 520, startTime: time, bus: bgmGain });
  playTone({ startFreq: freq, duration, type: 'sine', volume: 0.45, startTime: time, bus: bgmGain });
}
// 파워코드(루트 + 5도 + 옥타브)를 디스토션에 통과시켜 일렉기타 소리를 만든다
function playGuitar(midiNote, duration, volume, time) {
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(volume, time);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  const distortion = audioContext.createWaveShaper();
  distortion.curve = distortionCurve;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2600;
  [0, 7, 12].forEach((interval, index) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = midiToFreq(midiNote + interval);
    oscillator.detune.value = (index - 1) * 7;
    oscillator.connect(gainNode);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  });
  gainNode.connect(distortion).connect(filter).connect(bgmGain);
}
function playLead(midiNote, duration, time) {
  const freq = midiToFreq(midiNote);
  [-8, 8].forEach((detune) => {
    playTone({ startFreq: freq, duration, type: 'sawtooth', volume: 0.05, filterFreq: 3500, detune, startTime: time, bus: bgmGain });
  });
}

function playBgmStep(stepIndex, time) {
  const bar = Math.floor(stepIndex / BGM_STEPS_PER_BAR);
  const step = stepIndex % BGM_STEPS_PER_BAR;
  const rootNote = BGM_BAR_ROOTS[bar];
  const isFillBar = bar === 3 || bar === 7;

  // 드럼
  if (KICK_STEPS.includes(step)) playKick(time);
  if (SNARE_STEPS.includes(step)) playSnare(time);
  if (isFillBar && step >= 13) playSnare(time, 0.35); // 마디 끝 필인
  if (step % 2 === 0) playHiHat(time, step === 14);

  // 베이스: 8분음표 진행
  if (step % 2 === 0) playBass(rootNote, BGM_STEP_SECONDS * 1.8, time);

  // 일렉기타 리프
  const guitarHit = GUITAR_PATTERN[step];
  if (guitarHit === 2) playGuitar(rootNote + 12, BGM_STEP_SECONDS * 3.5, 0.1, time);
  else if (guitarHit === 1) playGuitar(rootNote + 12, BGM_STEP_SECONDS * 0.8, 0.09, time);

  // 리드 멜로디
  BGM_LEAD_MELODY[bar].forEach(([startStep, midiNote, lengthSteps]) => {
    if (startStep === step) playLead(midiNote, BGM_STEP_SECONDS * lengthSteps * 0.95, time);
  });
}

// 짧은 시간 앞서서 미리 예약하는 방식의 정확한 박자 스케줄러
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
let player, enemies, fireballs, gems, damageTexts, particles;
let playerStats;                   // 업그레이드로 변하는 능력치
let level, currentExp, expToNextLevel, killCount;
let isLevelUpPending, hoveredCardIndex;
let survivalTime, spawnTimer, spawnInterval, fireTimer;
let isGameOver;
let hitStopTimer = 0, shakePower = 0, hurtFlashTimer = 0;
let storyCharCount = 0;
const camera = { x: 0, y: 0 };
const pressedKeys = new Set();

function resetGame() {
  player = {
    x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2,
    hp: PLAYER_MAX_HP, invincibleTimer: 0, facingLeft: false, walkTimer: 0,
  };
  playerStats = {
    moveSpeed: PLAYER_SPEED,
    fireInterval: FIRE_INTERVAL,
    fireballDamage: FIREBALL_BASE_DAMAGE,
  };
  enemies = [];
  fireballs = [];
  gems = [];
  damageTexts = [];
  particles = [];
  level = 1;
  currentExp = 0;
  expToNextLevel = 5;
  killCount = 0;
  isLevelUpPending = false;
  hoveredCardIndex = -1;
  survivalTime = 0;
  spawnTimer = 0;
  spawnInterval = SPAWN_INTERVAL_START;
  fireTimer = 0;
  hitStopTimer = 0;
  shakePower = 0;
  hurtFlashTimer = 0;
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
// 마우스 좌표를 캔버스 좌표로 변환한 뒤, 어느 카드 위인지 반환 (없으면 -1)
function getCardIndexAt(mouseEvent) {
  const rect = canvas.getBoundingClientRect();
  const mouseX = (mouseEvent.clientX - rect.left) * (CANVAS_WIDTH / rect.width);
  const mouseY = (mouseEvent.clientY - rect.top) * (CANVAS_HEIGHT / rect.height);
  for (let index = 0; index < UPGRADES.length; index++) {
    const cardX = getCardX(index);
    if (mouseX >= cardX && mouseX <= cardX + CARD_WIDTH &&
        mouseY >= CARD_TOP && mouseY <= CARD_TOP + CARD_HEIGHT) return index;
  }
  return -1;
}

function getCardX(index) {
  const totalWidth = UPGRADES.length * CARD_WIDTH + (UPGRADES.length - 1) * CARD_GAP;
  return (CANVAS_WIDTH - totalWidth) / 2 + index * (CARD_WIDTH + CARD_GAP);
}

// 경험치가 가득 찼는지 확인하고, 찼다면 게임을 멈추고 카드 선택 화면으로 전환
function checkLevelUp() {
  if (isLevelUpPending || currentExp < expToNextLevel) return;
  currentExp -= expToNextLevel;
  level++;
  expToNextLevel = Math.round(expToNextLevel * 1.4) + 2;
  isLevelUpPending = true;
  playLevelUpSound();
  spawnParticles(player.x, player.y, 24, ['#ffe14d', '#ffffff', '#46c8ff'], 60, 220, 0.7, 3);
}

function chooseUpgrade(upgradeIndex) {
  UPGRADES[upgradeIndex].apply();
  isLevelUpPending = false;
  hoveredCardIndex = -1;
  checkLevelUp(); // 경험치가 남아 연속 레벨업이 가능한 경우
}

// ===== 연출 도우미 =====
function spawnParticles(x, y, count, colors, minSpeed, maxSpeed, life, size) {
  for (let i = 0; i < count; i++) {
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
  // 성벽(맵 가장자리) 안쪽으로 이동 제한
  const wallEdge = WALL_THICKNESS_TILES * TILE_SIZE + PLAYER_HALF_SIZE;
  player.x = clamp(player.x, wallEdge, WORLD_WIDTH - wallEdge);
  player.y = clamp(player.y, wallEdge, WORLD_HEIGHT - wallEdge);

  if (player.invincibleTimer > 0) player.invincibleTimer -= deltaTime;
}

// 카메라가 플레이어를 부드럽게 따라가며, 맵 밖은 보이지 않도록 제한
function updateCamera(deltaTime) {
  const targetX = clamp(player.x - CANVAS_WIDTH / 2, 0, WORLD_WIDTH - CANVAS_WIDTH);
  const targetY = clamp(player.y - CANVAS_HEIGHT / 2, 0, WORLD_HEIGHT - CANVAS_HEIGHT);
  const followRate = Math.min(1, deltaTime * 9);
  camera.x += (targetX - camera.x) * followRate;
  camera.y += (targetY - camera.y) * followRate;
}

// 화면 바로 바깥 사방 중 한 곳에서 슬라임 생성 (맵 안쪽일 때만)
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
      x, y, speed, hp, flashTimer: 0,
      knockbackX: 0, knockbackY: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
    return;
  }
}

function updateEnemies(deltaTime) {
  // 시간이 지날수록 생성 주기가 짧아진다
  spawnTimer -= deltaTime;
  while (spawnTimer <= 0) {
    if (enemies.length < MAX_ENEMIES) spawnEnemy();
    spawnInterval = Math.max(SPAWN_INTERVAL_MIN, spawnInterval * SPAWN_INTERVAL_DECAY);
    spawnTimer += spawnInterval;
  }

  const knockbackDecay = Math.exp(-deltaTime * 10);
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.x += ((dx / distance) * enemy.speed + enemy.knockbackX) * deltaTime;
    enemy.y += ((dy / distance) * enemy.speed + enemy.knockbackY) * deltaTime;
    enemy.knockbackX *= knockbackDecay;
    enemy.knockbackY *= knockbackDecay;
    enemy.bobPhase += deltaTime * 6;
    if (enemy.flashTimer > 0) enemy.flashTimer -= deltaTime;

    // 플레이어와 접촉 시 피해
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
  hurtFlashTimer = 0.3;
  addShake(SHAKE_ON_HURT);
  hitStopTimer = Math.max(hitStopTimer, 0.06);
  playHurtSound();
  spawnParticles(player.x, player.y, 10, ['#ff5a5a', '#ffffff'], 60, 200, 0.4, 2);
  if (player.hp === 0) {
    isGameOver = true;
    stopBgm();
    playGameOverSound();
  }
}

function findNearestEnemy() {
  let nearest = null;
  let nearestDistance = AUTO_TARGET_RANGE;
  for (const enemy of enemies) {
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance < nearestDistance) { nearest = enemy; nearestDistance = distance; }
  }
  return nearest;
}

function updateWeapon(deltaTime) {
  fireTimer -= deltaTime;
  if (fireTimer > 0) return;
  const target = findNearestEnemy();
  if (!target) return; // 사거리 안에 적이 없으면 쿨타임을 소모하지 않고 대기

  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy) || 1;
  fireballs.push({
    x: player.x, y: player.y,
    velocityX: (dx / distance) * FIREBALL_SPEED,
    velocityY: (dy / distance) * FIREBALL_SPEED,
    damage: playerStats.fireballDamage,
    traveled: 0,
  });
  fireTimer = playerStats.fireInterval;
  playShootSound();
  spawnParticles(player.x + (dx / distance) * 14, player.y + (dy / distance) * 14, 5, ['#ffb627', '#fff6c8'], 40, 130, 0.25, 2);
}

// 적에게 피해를 주고 타격 연출(깜빡임, 넉백, 파티클, 화면 흔들림, 히트스톱)을 일으킨다
function damageEnemy(enemy, baseDamage, fireball) {
  const isCritical = Math.random() < CRIT_CHANCE;
  const damage = isCritical ? baseDamage * CRIT_MULTIPLIER : baseDamage;
  enemy.hp -= damage;
  enemy.flashTimer = HIT_FLASH_TIME;

  const speed = Math.hypot(fireball.velocityX, fireball.velocityY) || 1;
  enemy.knockbackX = (fireball.velocityX / speed) * ENEMY_KNOCKBACK_SPEED;
  enemy.knockbackY = (fireball.velocityY / speed) * ENEMY_KNOCKBACK_SPEED;

  damageTexts.push({ x: enemy.x, y: enemy.y - 20, text: isCritical ? `${damage}!` : String(damage), isCritical, age: 0 });
  spawnParticles(fireball.x, fireball.y, isCritical ? 12 : 7, ['#ffb627', '#fff6c8', '#e8531f'], 80, 260, 0.35, 2);
  playHitSound(isCritical);

  if (enemy.hp <= 0) {
    enemy.dead = true;
    killCount++;
    gems.push({ x: enemy.x, y: enemy.y, isMagnetized: false, bobPhase: Math.random() * Math.PI * 2 });
    spawnParticles(enemy.x, enemy.y, 16, ['#4ccf6a', '#a8f0b4', '#1b4d2b'], 80, 280, 0.5, 2);
    playKillSound();
    addShake(SHAKE_ON_KILL);
    hitStopTimer = Math.max(hitStopTimer, HIT_STOP_KILL);
  } else {
    addShake(SHAKE_ON_HIT + (isCritical ? 2 : 0));
    hitStopTimer = Math.max(hitStopTimer, HIT_STOP_NORMAL);
  }
}

function updateFireballs(deltaTime) {
  for (const fireball of fireballs) {
    const stepX = fireball.velocityX * deltaTime;
    const stepY = fireball.velocityY * deltaTime;
    fireball.x += stepX;
    fireball.y += stepY;
    fireball.traveled += Math.hypot(stepX, stepY);

    for (const enemy of enemies) {
      if (enemy.dead) continue;
      if (Math.hypot(enemy.x - fireball.x, enemy.y - fireball.y) < ENEMY_HIT_RADIUS + FIREBALL_HIT_RADIUS) {
        damageEnemy(enemy, fireball.damage, fireball);
        fireball.dead = true;
        break;
      }
    }
    if (fireball.traveled > FIREBALL_MAX_DISTANCE) fireball.dead = true;
  }
  enemies = enemies.filter((enemy) => !enemy.dead);
  fireballs = fireballs.filter((fireball) => !fireball.dead);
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
    }
  }
  gems = gems.filter((gem) => !gem.collected);
  checkLevelUp();
}

function updateDamageTexts(deltaTime) {
  for (const damageText of damageTexts) {
    damageText.age += deltaTime;
    damageText.y -= DAMAGE_TEXT_RISE_SPEED * deltaTime;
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
    storyCharCount = Math.min(getStoryTotalLength(), storyCharCount + deltaTime * 28);
    return;
  }
  if (scene !== 'play') return;

  // 화면 흔들림/피격 붉은 화면은 히트스톱 중에도 계속 줄어든다
  shakePower = Math.max(0, shakePower - deltaTime * 40);
  if (hurtFlashTimer > 0) hurtFlashTimer -= deltaTime;
  if (isLevelUpPending) return; // 레벨업 선택 중에는 일시정지

  if (isGameOver) {
    updateParticles(deltaTime);
    updateDamageTexts(deltaTime);
    return;
  }
  if (hitStopTimer > 0) { // 히트스톱: 타격 순간 아주 잠깐 시간이 멈춰 묵직해진다
    hitStopTimer -= deltaTime;
    return;
  }

  survivalTime += deltaTime;
  updatePlayer(deltaTime);
  updateCamera(deltaTime);
  updateEnemies(deltaTime);
  updateWeapon(deltaTime);
  updateFireballs(deltaTime);
  updateGems(deltaTime);
  updateDamageTexts(deltaTime);
  updateParticles(deltaTime);
}

// ===================================================================
//  렌더링
// ===================================================================
// 타일 위치마다 항상 같은 값이 나오는 해시 (장식 배치를 랜덤처럼 보이게 고정)
function tileHash(tileX, tileY, salt) {
  let hash = Math.imul(tileX + 1, 73856093) ^ Math.imul(tileY + 1, 19349663) ^ Math.imul(salt + 1, 83492791);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296; // 0 ~ 1
}

function isRoadTile(tileX, tileY) {
  return (tileX >= ROAD_TILE_X[0] && tileX <= ROAD_TILE_X[1]) ||
         (tileY >= ROAD_TILE_Y[0] && tileY <= ROAD_TILE_Y[1]);
}

// 월드 좌표계에서 화면에 보이는 타일만 그린다 (cameraX/Y = 화면 좌상단의 월드 좌표)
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
      // 풀 위의 장식물 (꽃, 풀, 바위)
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

// 걷기 애니메이션: 2프레임 단위로 스프라이트를 위아래로 한 칸(2px) 흔든다
function getWalkOffset(animationClock) {
  return Math.floor(animationClock) % 2 === 0 ? 0 : -SPRITE_SCALE;
}

function drawDamageTexts() {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const damageText of damageTexts) {
    const progress = damageText.age / DAMAGE_TEXT_LIFETIME;
    ctx.globalAlpha = 1 - progress * progress;
    // 크리티컬은 처음에 커졌다가 줄어드는 팝 효과
    const popScale = damageText.isCritical ? 1 + Math.max(0, 0.6 - damageText.age * 4) : 1;
    ctx.font = `bold ${Math.round((damageText.isCritical ? 24 : 16) * popScale)}px monospace`;
    ctx.fillStyle = '#000000'; // 가독성을 위한 그림자
    ctx.fillText(damageText.text, Math.round(damageText.x) + 1, Math.round(damageText.y) + 1);
    ctx.fillStyle = damageText.isCritical ? '#ff8a3d' : '#ffe14d';
    ctx.fillText(damageText.text, Math.round(damageText.x), Math.round(damageText.y));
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

// 월드(맵) 안의 모든 것: 지형 -> 보석 -> 적 -> 플레이어 -> 투사체 -> 이펙트
function drawWorld() {
  const shakeX = shakePower > 0 ? (Math.random() - 0.5) * shakePower : 0;
  const shakeY = shakePower > 0 ? (Math.random() - 0.5) * shakePower : 0;
  const viewX = Math.round(camera.x + shakeX);
  const viewY = Math.round(camera.y + shakeY);

  ctx.save();
  ctx.translate(-viewX, -viewY);
  drawGround(viewX, viewY);

  const isOnScreen = (x, y) => x > viewX - 40 && x < viewX + CANVAS_WIDTH + 40 &&
                               y > viewY - 40 && y < viewY + CANVAS_HEIGHT + 40;

  for (const gem of gems) {
    if (isOnScreen(gem.x, gem.y)) drawSprite(gemSprite, gem.x, gem.y + Math.sin(gem.bobPhase) * 2);
  }
  // 아래쪽에 있는 적이 위쪽 적을 가리도록 y 좌표 순서로 그린다
  const visibleEnemies = enemies.filter((enemy) => isOnScreen(enemy.x, enemy.y)).sort((a, b) => a.y - b.y);
  for (const enemy of visibleEnemies) {
    const sprite = enemy.flashTimer > 0 ? slimeFlashSprite : slimeSprite;
    drawSprite(sprite, enemy.x, enemy.y + getWalkOffset(enemy.bobPhase));
  }
  // 플레이어 (무적 시간에는 깜빡임)
  const isBlinkHidden = player.invincibleTimer > 0 && Math.floor(player.invincibleTimer * 20) % 2 === 0;
  if (!isBlinkHidden) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'; // 발밑 그림자
    ctx.fillRect(Math.round(player.x - 9), Math.round(player.y + 16), 18, 4);
    drawSprite(playerSprite, player.x, player.y + getWalkOffset(player.walkTimer * 10), player.facingLeft);
  }
  for (const fireball of fireballs) drawSprite(fireballSprite, fireball.x, fireball.y);
  drawParticles();
  drawDamageTexts();
  ctx.restore();
}

function drawMinimap() {
  const mapWidth = 144, mapHeight = 108;
  const mapX = CANVAS_WIDTH - mapWidth - 12, mapY = CANVAS_HEIGHT - mapHeight - 12;
  const scaleX = mapWidth / WORLD_WIDTH, scaleY = mapHeight / WORLD_HEIGHT;

  ctx.fillStyle = 'rgba(10, 12, 20, 0.7)';
  ctx.fillRect(mapX - 2, mapY - 2, mapWidth + 4, mapHeight + 4);
  ctx.fillStyle = '#2f5a35';
  ctx.fillRect(mapX, mapY, mapWidth, mapHeight);
  ctx.fillStyle = '#7d735f'; // 도로
  ctx.fillRect(mapX + ROAD_TILE_X[0] * TILE_SIZE * scaleX, mapY, (ROAD_TILE_X[1] - ROAD_TILE_X[0] + 1) * TILE_SIZE * scaleX, mapHeight);
  ctx.fillRect(mapX, mapY + ROAD_TILE_Y[0] * TILE_SIZE * scaleY, mapWidth, (ROAD_TILE_Y[1] - ROAD_TILE_Y[0] + 1) * TILE_SIZE * scaleY);
  ctx.fillStyle = '#ff5a5a';
  for (const enemy of enemies) ctx.fillRect(Math.round(mapX + enemy.x * scaleX), Math.round(mapY + enemy.y * scaleY), 2, 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'; // 현재 화면 영역
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(mapX + camera.x * scaleX) + 0.5, Math.round(mapY + camera.y * scaleY) + 0.5,
                 CANVAS_WIDTH * scaleX, CANVAS_HEIGHT * scaleY);
  ctx.fillStyle = '#ffe14d';
  ctx.fillRect(Math.round(mapX + player.x * scaleX) - 1, Math.round(mapY + player.y * scaleY) - 1, 4, 4);
}

function drawHud() {
  // 화면 최상단 경험치(EXP) 바
  const expBarHeight = 14;
  ctx.fillStyle = '#0a0a14';
  ctx.fillRect(0, 0, CANVAS_WIDTH, expBarHeight);
  ctx.fillStyle = '#46c8ff';
  ctx.fillRect(0, 0, Math.round(CANVAS_WIDTH * (currentExp / expToNextLevel)), expBarHeight);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText(`LV ${level}  EXP ${currentExp}/${expToNextLevel}`, CANVAS_WIDTH / 2, 2);

  // 체력바
  const barX = 16, barY = 30, barWidth = 200, barHeight = 16;
  ctx.fillStyle = '#000000';
  ctx.fillRect(barX - 3, barY - 3, barWidth + 6, barHeight + 6);
  ctx.fillStyle = '#4a1a1a';
  ctx.fillRect(barX, barY, barWidth, barHeight);
  ctx.fillStyle = '#e04040';
  ctx.fillRect(barX, barY, Math.round(barWidth * (player.hp / PLAYER_MAX_HP)), barHeight);
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HP ${player.hp}/${PLAYER_MAX_HP}`, barX + 6, barY + 2);

  // 시대 / 처치 수
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`ERA ${currentEra.id} · ${currentEra.name}`, barX, barY + 28);
  ctx.fillStyle = '#c8cbe0';
  ctx.fillText(`처치 ${killCount}`, barX, barY + 46);

  // 생존 시간
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`TIME ${Math.floor(survivalTime)}s`, CANVAS_WIDTH - 16, 24);

  // 사운드 안내
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(200, 203, 224, 0.7)';
  ctx.font = '12px monospace';
  ctx.fillText(isMuted ? 'M: 소리 OFF' : 'M: 소리 ON', 12, CANVAS_HEIGHT - 20);

  drawMinimap();
}

// 피격 시 화면 테두리가 붉게 번쩍이는 효과
function drawHurtFlash() {
  if (hurtFlashTimer <= 0) return;
  const alpha = Math.min(0.45, hurtFlashTimer * 1.6);
  const gradient = ctx.createRadialGradient(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 200, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 480);
  gradient.addColorStop(0, 'rgba(255, 0, 0, 0)');
  gradient.addColorStop(1, `rgba(255, 30, 30, ${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawLevelUpMenu() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(`LEVEL UP!  (LV ${level})`, CANVAS_WIDTH / 2, 120);
  ctx.fillStyle = '#c8cbe0';
  ctx.font = '16px monospace';
  ctx.fillText('업그레이드를 클릭하거나 1 / 2 / 3 키로 선택', CANVAS_WIDTH / 2, 155);

  UPGRADES.forEach((upgrade, index) => {
    const cardX = getCardX(index);
    const isHovered = index === hoveredCardIndex;
    ctx.fillStyle = isHovered ? '#2e2e4d' : '#1c1c30';
    ctx.fillRect(cardX, CARD_TOP, CARD_WIDTH, CARD_HEIGHT);
    ctx.strokeStyle = isHovered ? '#ffe14d' : '#5a5a85';
    ctx.lineWidth = 4;
    ctx.strokeRect(cardX + 2, CARD_TOP + 2, CARD_WIDTH - 4, CARD_HEIGHT - 4);

    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 32px monospace';
    ctx.fillText(String(index + 1), cardX + CARD_WIDTH / 2, CARD_TOP + 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(upgrade.name, cardX + CARD_WIDTH / 2, CARD_TOP + 110);
    ctx.fillStyle = '#9fe0a8';
    ctx.font = '16px monospace';
    ctx.fillText(upgrade.description, cardX + CARD_WIDTH / 2, CARD_TOP + 160);
  });
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e04040';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`생존 시간: ${Math.floor(survivalTime)}초  ·  처치: ${killCount}  ·  LV ${level}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
  ctx.fillText('R 키를 눌러 재시작', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
}

// 타이틀/스토리 화면 공통 배경: 맵 중앙의 십자 도로를 어둡게 깐다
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
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 로고: 두꺼운 그림자를 겹쳐 도트 느낌을 낸다
  ctx.font = 'bold 72px monospace';
  ctx.fillStyle = '#7a1f1f';
  ctx.fillText('PIXEL', CANVAS_WIDTH / 2 + 5, 105);
  ctx.fillText('SURVIVAL', CANVAS_WIDTH / 2 + 5, 185);
  ctx.fillStyle = '#ffb627';
  ctx.fillText('PIXEL', CANVAS_WIDTH / 2, 100);
  ctx.fillStyle = '#e8531f';
  ctx.fillText('SURVIVAL', CANVAS_WIDTH / 2, 180);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`~ ERA ${currentEra.id}: ${currentEra.englishName} ~`, CANVAS_WIDTH / 2, 235);

  // 아바타 미리보기 (3배 확대) + 슬라임
  const clock = performance.now() / 1000;
  const previewWidth = playerSprite.width * 3, previewHeight = playerSprite.height * 3;
  ctx.drawImage(playerSprite, Math.round(CANVAS_WIDTH / 2 - 70 - previewWidth / 2),
                Math.round(320 - previewHeight / 2 + getWalkOffset(clock * 6) * 3), previewWidth, previewHeight);
  drawSprite(slimeSprite, CANVAS_WIDTH / 2 + 80, 330 + getWalkOffset(clock * 6 + 1));
  drawSprite(fireballSprite, CANVAS_WIDTH / 2 + 10, 322);

  ctx.fillStyle = '#c8cbe0';
  ctx.font = '16px monospace';
  ctx.fillText(`C: 아바타 변경  <${AVATAR_PRESETS[avatarIndex].name}>`, CANVAS_WIDTH / 2, 392);

  // 깜빡이는 시작 안내
  if (Math.floor(clock * 2) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('PRESS SPACE TO START', CANVAS_WIDTH / 2, 460);
  }
  ctx.fillStyle = '#8a8fa8';
  ctx.font = '15px monospace';
  ctx.fillText('WASD / 방향키로 이동 · 공격은 자동 · M: 소리 끄기', CANVAS_WIDTH / 2, 520);
}

// 스토리 화면: 글자가 한 글자씩 타이핑되듯 나타난다
function drawStoryScreen() {
  drawMenuBackground();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`ERA ${currentEra.id}  ·  ${currentEra.name}`, CANVAS_WIDTH / 2, 120);

  let remainingChars = Math.floor(storyCharCount);
  ctx.font = '20px monospace';
  ctx.fillStyle = '#ffffff';
  currentEra.storyLines.forEach((line, index) => {
    const visibleText = line.slice(0, Math.max(0, remainingChars));
    remainingChars -= line.length + 1;
    ctx.fillText(visibleText, CANVAS_WIDTH / 2, 230 + index * 52);
  });

  if (storyCharCount >= getStoryTotalLength() && Math.floor(performance.now() / 500) % 2 === 0) {
    ctx.fillStyle = '#ffb627';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('SPACE 를 눌러 모험 시작', CANVAS_WIDTH / 2, 500);
  } else if (storyCharCount < getStoryTotalLength()) {
    ctx.fillStyle = '#8a8fa8';
    ctx.font = '14px monospace';
    ctx.fillText('SPACE: 건너뛰기', CANVAS_WIDTH / 2, 560);
  }
}

function render() {
  if (scene === 'title') { drawTitleScreen(); return; }
  if (scene === 'story') { drawStoryScreen(); return; }
  drawWorld();
  drawHurtFlash();
  drawHud();
  if (isLevelUpPending) drawLevelUpMenu();
  if (isGameOver) drawGameOver();
}

// ===== 메인 루프 =====
let lastTimestamp = performance.now();
function gameLoop(timestamp) {
  // 탭 전환 등으로 큰 간격이 생겨도 튀지 않도록 상한 적용
  const deltaTime = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;
  update(deltaTime);
  render();
  requestAnimationFrame(gameLoop);
}

resetGame();
requestAnimationFrame(gameLoop);
