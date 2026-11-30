// ===== 기본 설정 =====
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const CANVAS_WIDTH = canvas.width;
const CANVAS_HEIGHT = canvas.height;
const GRID_SIZE = 32;
const SPRITE_SCALE = 2; // 16x16 도트를 32x32 픽셀로 확대

// ===== 픽셀 매트릭스 (각 글자 = 색상 코드, '.' = 투명) =====
const KNIGHT_MATRIX = [
  "......RRR.......",
  ".....KSSSK......",
  "....KSLLLSK.....",
  "....KSBBBSK.....",
  "....KSSSSSK.....",
  ".....KKKKK......",
  "...KKSSSSSKK....",
  "..KSKSLLLSKSK...",
  "..KSKSSGSSKSK...",
  "..KSKSSSSSKSK...",
  "...KKSSSSSKK....",
  "....KGGGGGK.....",
  "....KSSKSSK.....",
  "....KSSKSSK.....",
  "...KKSKKKSKK....",
  "...KKKK.KKKK....",
];
const KNIGHT_PALETTE = {
  K: '#1a1a2e', S: '#9aa7c0', L: '#e6ecf5',
  B: '#2b2b3d', R: '#d63a3a', G: '#f2c14e',
};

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
const SLIME_PALETTE = {
  D: '#1b4d2b', G: '#4ccf6a', H: '#a8f0b4', E: '#111111', W: '#ffffff',
};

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

const knightSprite = createSpriteCanvas(KNIGHT_MATRIX, KNIGHT_PALETTE, SPRITE_SCALE);
const slimeSprite = createSpriteCanvas(SLIME_MATRIX, SLIME_PALETTE, SPRITE_SCALE);
const fireballSprite = createSpriteCanvas(FIREBALL_MATRIX, FIREBALL_PALETTE, SPRITE_SCALE);
const gemSprite = createSpriteCanvas(GEM_MATRIX, GEM_PALETTE, SPRITE_SCALE);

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
const slimeFlashSprite = createWhiteSilhouette(slimeSprite);

// 어두운 격자 배경도 한 번만 그려 둔다
const backgroundCanvas = document.createElement('canvas');
backgroundCanvas.width = CANVAS_WIDTH;
backgroundCanvas.height = CANVAS_HEIGHT;
(function drawBackground() {
  const bgCtx = backgroundCanvas.getContext('2d');
  bgCtx.fillStyle = '#14141f';
  bgCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  bgCtx.fillStyle = '#1e1e2e';
  for (let x = 0; x < CANVAS_WIDTH; x += GRID_SIZE) bgCtx.fillRect(x, 0, 1, CANVAS_HEIGHT);
  for (let y = 0; y < CANVAS_HEIGHT; y += GRID_SIZE) bgCtx.fillRect(0, y, CANVAS_WIDTH, 1);
})();

// ===== 게임 상수 =====
const PLAYER_SPEED = 160;          // px/초
const PLAYER_MAX_HP = 100;
const PLAYER_HIT_RADIUS = 10;
const HIT_INVINCIBLE_TIME = 0.6;   // 피격 후 무적 시간(초)

const ENEMY_BASE_SPEED = 50;
const ENEMY_HIT_RADIUS = 12;
const ENEMY_CONTACT_DAMAGE = 10;
const SPAWN_INTERVAL_START = 1.5;  // 초기 생성 주기(초)
const SPAWN_INTERVAL_MIN = 0.25;
const SPAWN_INTERVAL_DECAY = 0.985; // 생성할 때마다 주기가 이 비율로 줄어듦

const FIRE_INTERVAL = 1.0;         // 자동 공격 주기(초)
const FIREBALL_SPEED = 320;
const FIREBALL_HIT_RADIUS = 8;
const FIREBALL_BASE_DAMAGE = 10;

const ENEMY_BASE_HP = 20;          // 시간이 지나면 체력도 증가
const HIT_FLASH_TIME = 0.1;        // 피격 시 하얗게 깜빡이는 시간(초)
const DAMAGE_TEXT_LIFETIME = 0.7;
const DAMAGE_TEXT_RISE_SPEED = 45; // px/초

const GEM_EXP_VALUE = 1;
const GEM_MAGNET_RADIUS = 90;      // 이 거리 안에 들어오면 끌려옴
const GEM_PICKUP_RADIUS = 14;
const GEM_MAGNET_SPEED = 380;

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

// ===== 8비트 사운드 (Web Audio API 신디사이저, 외부 오디오 파일 없음) =====
let audioContext = null;
const lastPlayedTime = {}; // 효과음별 마지막 재생 시각 (너무 자주 울리는 것 방지)

// 첫 키 입력/클릭 시 호출: 브라우저 자동재생 정책 때문에 사용자 입력 후에 생성
function activateAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
}

// 오실레이터 하나로 음 하나를 재생. 주파수는 startFreq -> endFreq로 부드럽게 변함
function playTone({ startFreq, endFreq = startFreq, duration, type = 'square', volume = 0.06, delay = 0 }) {
  if (!audioContext) return;
  const startTime = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(startFreq, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
  gainNode.gain.setValueAtTime(volume, startTime);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(gainNode).connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}

// 같은 효과음이 minGapSeconds 안에 중복 재생되지 않도록 제한
function canPlay(soundName, minGapSeconds) {
  if (!audioContext) return false;
  if (audioContext.currentTime - (lastPlayedTime[soundName] ?? -1) < minGapSeconds) return false;
  lastPlayedTime[soundName] = audioContext.currentTime;
  return true;
}

function playShootSound() {
  if (canPlay('shoot', 0.05)) playTone({ startFreq: 900, endFreq: 300, duration: 0.12, type: 'square', volume: 0.05 });
}
function playHitSound() {
  if (canPlay('hit', 0.04)) playTone({ startFreq: 220, endFreq: 70, duration: 0.09, type: 'square', volume: 0.07 });
}
function playGemSound() {
  if (!canPlay('gem', 0.05)) return;
  playTone({ startFreq: 988, duration: 0.05, type: 'square', volume: 0.04 });
  playTone({ startFreq: 1319, duration: 0.09, type: 'square', volume: 0.04, delay: 0.05 });
}
function playLevelUpSound() {
  // 도-미-솔-높은 도 상승 아르페지오 후 긴 마무리 음
  [523, 659, 784, 1047].forEach((freq, index) => {
    playTone({ startFreq: freq, duration: 0.13, type: 'square', volume: 0.06, delay: index * 0.1 });
  });
  playTone({ startFreq: 1047, duration: 0.35, type: 'triangle', volume: 0.1, delay: 0.4 });
}
function playGameOverSound() {
  // 낮아지는 삼각파 음계
  [392, 330, 262, 196].forEach((freq, index) => {
    playTone({ startFreq: freq, endFreq: freq * 0.95, duration: 0.3, type: 'triangle', volume: 0.12, delay: index * 0.25 });
  });
}
function playStartSound() {
  [392, 523, 659].forEach((freq, index) => {
    playTone({ startFreq: freq, duration: 0.09, type: 'square', volume: 0.05, delay: index * 0.07 });
  });
}

// ===== 게임 상태 =====
let player, enemies, fireballs, gems, damageTexts;
let playerStats;                   // 업그레이드로 변하는 능력치
let level, currentExp, expToNextLevel;
let isLevelUpPending, hoveredCardIndex;
let survivalTime, spawnTimer, spawnInterval, fireTimer;
let isGameOver;
let isTitleScreen = true;
const pressedKeys = new Set();

function resetGame() {
  player = {
    x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2,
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
  level = 1;
  currentExp = 0;
  expToNextLevel = 5;
  isLevelUpPending = false;
  hoveredCardIndex = -1;
  survivalTime = 0;
  spawnTimer = 0;
  spawnInterval = SPAWN_INTERVAL_START;
  fireTimer = 0;
  isGameOver = false;
}

// ===== 입력 =====
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key.startsWith('arrow') || key === ' ') event.preventDefault();
  pressedKeys.add(key);
  activateAudio();
  if (isTitleScreen) {
    if (key === ' ') {
      isTitleScreen = false;
      resetGame();
      playStartSound();
    }
    return;
  }
  if (key === 'r' && isGameOver) resetGame();
  if (isLevelUpPending && ['1', '2', '3'].includes(key)) chooseUpgrade(Number(key) - 1);
});
canvas.addEventListener('mousemove', (event) => {
  hoveredCardIndex = isLevelUpPending ? getCardIndexAt(event) : -1;
});
canvas.addEventListener('click', (event) => {
  activateAudio();
  if (!isLevelUpPending) return;
  const cardIndex = getCardIndexAt(event);
  if (cardIndex >= 0) chooseUpgrade(cardIndex);
});
window.addEventListener('keyup', (event) => pressedKeys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => pressedKeys.clear());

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
}

function chooseUpgrade(upgradeIndex) {
  UPGRADES[upgradeIndex].apply();
  isLevelUpPending = false;
  hoveredCardIndex = -1;
  checkLevelUp(); // 경험치가 남아 연속 레벨업이 가능한 경우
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
  // 화면 밖으로 나가지 않도록 제한
  const half = (16 * SPRITE_SCALE) / 2;
  player.x = Math.max(half, Math.min(CANVAS_WIDTH - half, player.x));
  player.y = Math.max(half, Math.min(CANVAS_HEIGHT - half, player.y));

  if (player.invincibleTimer > 0) player.invincibleTimer -= deltaTime;
}

// 화면 밖 사방(위/아래/왼쪽/오른쪽) 중 한 곳에서 슬라임 생성
function spawnEnemy() {
  const margin = 24;
  const side = Math.floor(Math.random() * 4);
  let x, y;
  if (side === 0) { x = Math.random() * CANVAS_WIDTH; y = -margin; }
  else if (side === 1) { x = Math.random() * CANVAS_WIDTH; y = CANVAS_HEIGHT + margin; }
  else if (side === 2) { x = -margin; y = Math.random() * CANVAS_HEIGHT; }
  else { x = CANVAS_WIDTH + margin; y = Math.random() * CANVAS_HEIGHT; }
  // 시간이 지날수록 약간씩 빨라지는 속도
  const speed = ENEMY_BASE_SPEED + survivalTime * 0.5 + Math.random() * 15;
  const hp = ENEMY_BASE_HP + Math.floor(survivalTime / 20) * 5;
  enemies.push({ x, y, speed, hp, flashTimer: 0, bobPhase: Math.random() * Math.PI * 2 });
}

function updateEnemies(deltaTime) {
  // 시간이 지날수록 생성 주기가 짧아진다
  spawnTimer -= deltaTime;
  while (spawnTimer <= 0) {
    spawnEnemy();
    spawnInterval = Math.max(SPAWN_INTERVAL_MIN, spawnInterval * SPAWN_INTERVAL_DECAY);
    spawnTimer += spawnInterval;
  }

  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.x += (dx / distance) * enemy.speed * deltaTime;
    enemy.y += (dy / distance) * enemy.speed * deltaTime;
    enemy.bobPhase += deltaTime * 6;
    if (enemy.flashTimer > 0) enemy.flashTimer -= deltaTime;

    // 플레이어와 접촉 시 피해
    if (distance < PLAYER_HIT_RADIUS + ENEMY_HIT_RADIUS && player.invincibleTimer <= 0) {
      player.hp = Math.max(0, player.hp - ENEMY_CONTACT_DAMAGE);
      player.invincibleTimer = HIT_INVINCIBLE_TIME;
      if (player.hp === 0) {
        isGameOver = true;
        playGameOverSound();
      }
    }
  }
}

function findNearestEnemy() {
  let nearest = null;
  let nearestDistance = Infinity;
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
  if (!target) return; // 적이 없으면 쿨타임을 소모하지 않고 대기

  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy) || 1;
  fireballs.push({
    x: player.x, y: player.y,
    velocityX: (dx / distance) * FIREBALL_SPEED,
    velocityY: (dy / distance) * FIREBALL_SPEED,
    damage: playerStats.fireballDamage,
  });
  playShootSound();
  fireTimer = playerStats.fireInterval;
}

// 적에게 피해를 주고 깜빡임/데미지 숫자 연출, 사망 시 보석 드롭
function damageEnemy(enemy, damage) {
  enemy.hp -= damage;
  enemy.flashTimer = HIT_FLASH_TIME;
  playHitSound();
  damageTexts.push({ x: enemy.x, y: enemy.y - 20, text: String(damage), age: 0 });
  if (enemy.hp <= 0) {
    enemy.dead = true;
    gems.push({ x: enemy.x, y: enemy.y, isMagnetized: false, bobPhase: Math.random() * Math.PI * 2 });
  }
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

function updateFireballs(deltaTime) {
  for (const fireball of fireballs) {
    fireball.x += fireball.velocityX * deltaTime;
    fireball.y += fireball.velocityY * deltaTime;

    // 적과 충돌하면 둘 다 제거
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      if (Math.hypot(enemy.x - fireball.x, enemy.y - fireball.y) < ENEMY_HIT_RADIUS + FIREBALL_HIT_RADIUS) {
        damageEnemy(enemy, fireball.damage);
        fireball.dead = true;
        break;
      }
    }
    // 화면 밖으로 멀리 나가면 제거
    if (fireball.x < -50 || fireball.x > CANVAS_WIDTH + 50 ||
        fireball.y < -50 || fireball.y > CANVAS_HEIGHT + 50) {
      fireball.dead = true;
    }
  }
  enemies = enemies.filter((enemy) => !enemy.dead);
  fireballs = fireballs.filter((fireball) => !fireball.dead);
}

function update(deltaTime) {
  if (isTitleScreen || isGameOver || isLevelUpPending) return; // 레벨업 선택 중에는 일시정지
  survivalTime += deltaTime;
  updatePlayer(deltaTime);
  updateEnemies(deltaTime);
  updateWeapon(deltaTime);
  updateFireballs(deltaTime);
  updateGems(deltaTime);
  updateDamageTexts(deltaTime);
}

// ===== 렌더링 =====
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
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HP ${player.hp}/${PLAYER_MAX_HP}`, barX + 6, barY + 2);

  // 생존 시간
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`TIME ${Math.floor(survivalTime)}s`, CANVAS_WIDTH - 16, 28);
}

function drawDamageTexts() {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px monospace';
  for (const damageText of damageTexts) {
    ctx.globalAlpha = 1 - damageText.age / DAMAGE_TEXT_LIFETIME;
    ctx.fillStyle = '#000000'; // 가독성을 위한 그림자
    ctx.fillText(damageText.text, Math.round(damageText.x) + 1, Math.round(damageText.y) + 1);
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(damageText.text, Math.round(damageText.x), Math.round(damageText.y));
  }
  ctx.globalAlpha = 1;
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

function drawTitleScreen() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 로고: 두꺼운 그림자를 겹쳐 도트 느낌을 낸다
  ctx.font = 'bold 72px monospace';
  ctx.fillStyle = '#7a1f1f';
  ctx.fillText('PIXEL', CANVAS_WIDTH / 2 + 5, 145);
  ctx.fillText('SURVIVAL', CANVAS_WIDTH / 2 + 5, 225);
  ctx.fillStyle = '#ffb627';
  ctx.fillText('PIXEL', CANVAS_WIDTH / 2, 140);
  ctx.fillStyle = '#e8531f';
  ctx.fillText('SURVIVAL', CANVAS_WIDTH / 2, 220);

  // 기사와 슬라임이 걷는 모습 (걷기 애니메이션 미리보기)
  const clock = performance.now() / 1000;
  drawSprite(knightSprite, CANVAS_WIDTH / 2 - 60, 320 + getWalkOffset(clock * 6));
  drawSprite(fireballSprite, CANVAS_WIDTH / 2, 320);
  drawSprite(slimeSprite, CANVAS_WIDTH / 2 + 60, 320 + getWalkOffset(clock * 6 + 1), false);

  // 깜빡이는 시작 안내
  if (Math.floor(clock * 2) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('PRESS SPACE TO START', CANVAS_WIDTH / 2, 430);
  }
  ctx.fillStyle = '#8a8fa8';
  ctx.font = '16px monospace';
  ctx.fillText('WASD / 방향키로 이동 · 공격은 자동', CANVAS_WIDTH / 2, 490);
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e04040';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`생존 시간: ${Math.floor(survivalTime)}초`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
  ctx.fillText('R 키를 눌러 재시작', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 56);
}

function render() {
  ctx.drawImage(backgroundCanvas, 0, 0);
  if (isTitleScreen) {
    drawTitleScreen();
    return;
  }

  for (const gem of gems) drawSprite(gemSprite, gem.x, gem.y + Math.sin(gem.bobPhase) * 2);
  for (const enemy of enemies) {
    // 걷기 흔들림 적용, 피격 직후에는 흰색 실루엣으로 표시
    const sprite = enemy.flashTimer > 0 ? slimeFlashSprite : slimeSprite;
    drawSprite(sprite, enemy.x, enemy.y + getWalkOffset(enemy.bobPhase));
  }
  for (const fireball of fireballs) drawSprite(fireballSprite, fireball.x, fireball.y);

  // 무적 시간에는 플레이어를 깜빡이게 표시
  const isBlinkHidden = player.invincibleTimer > 0 && Math.floor(player.invincibleTimer * 20) % 2 === 0;
  if (!isBlinkHidden) {
    drawSprite(knightSprite, player.x, player.y + getWalkOffset(player.walkTimer * 10), player.facingLeft);
  }

  drawDamageTexts();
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
