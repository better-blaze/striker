/* ==========================================================================
   문제 은행 — 여기만 고치면 우리 반 문제가 됩니다.
   q: 질문 / a: 보기 4개 / c: 정답 번호(0부터) / why: 해설 한 줄
   ========================================================================== */
const QUIZ_DATA = [
  { q:"7 × 8 은 얼마일까요?", a:["49","54","56","63"], c:2, why:"7씩 8번 더하면 56입니다. 8단으로 세면 8, 16, 24… 56." },
  { q:"물이 얼음으로 변하는 것을 무엇이라고 하나요?", a:["증발","응결","융해","응고"], c:3, why:"액체가 고체로 바뀌는 것은 응고입니다. 반대는 융해(녹음)." },
  { q:"우리나라에서 가장 긴 강은?", a:["한강","낙동강","금강","대동강"], c:1, why:"낙동강이 약 510km로 남한에서 가장 깁니다." },
  { q:"직사각형의 넓이를 구하는 식은?", a:["가로 + 세로","가로 × 세로","(가로+세로) × 2","가로 ÷ 세로"], c:1, why:"넓이는 가로와 세로를 곱합니다. 둘레가 (가로+세로)×2예요." },
  { q:"식물이 스스로 양분을 만드는 일을 무엇이라고 하나요?", a:["광합성","호흡","증산","발아"], c:0, why:"잎에서 햇빛·물·이산화 탄소로 양분을 만드는 것이 광합성입니다." },
  { q:"'세종대왕'이 만든 것은 무엇인가요?", a:["거북선","훈민정음","측우기 최초 사용","팔만대장경"], c:1, why:"1443년에 훈민정음을 창제해 1446년에 반포했습니다." },
  { q:"1시간은 몇 초일까요?", a:["360초","600초","3600초","6000초"], c:2, why:"60초 × 60분 = 3600초입니다." },
  { q:"태양계에서 가장 큰 행성은?", a:["지구","토성","목성","해왕성"], c:2, why:"목성은 지구 지름의 약 11배로 가장 큽니다." },
  { q:"0.5 와 크기가 같은 분수는?", a:["1/5","2/5","1/2","5/1"], c:2, why:"0.5는 1을 둘로 나눈 것, 곧 1/2입니다." },
  { q:"소리가 가장 빠르게 전달되는 곳은?", a:["공기 속","물 속","쇠 속","진공"], c:2, why:"입자가 촘촘할수록 빨라서 고체인 쇠에서 가장 빠릅니다." }
];

/* ==========================================================================
   가격을 고치고 싶을 때 — 어디를 보면 되는지

     아이템 값      → CONFIG.priceRate       (2026-12-07 부터 고정 값이 아니라 비율이다)
                      값 = 올림( 격파한 최고 웨이브의 MaxP × 비율 )
                      수리 0.03 · 유도탄 0.02 · 폭탄 0.08 · 원자폭탄 0.2 · 보호막 0.02 · 특수기능 0.08
     MaxP(웨이브에서 격추로 벌 수 있는 최대 포인트) → CONFIG.maxPRefWave · maxPRefPts · maxPMin
     업그레이드 값  → UPGRADES 표의 cost 와 mul
                      (cost = 1레벨 값, mul = 레벨이 오를 때마다 곱하는 배수)
     발사각 조절    → CONFIG.spreadCost      (레벨 없이 항상 같은 값)
     기체 값        → SHIPS 표의 cost        (미그21 포함)
     스트라이커 할인 → SHIPS.striker.discount (지금은 0 = 할인 없음, 0.10 이면 10% 싸게)

   버는 쪽을 바꾸려면 퀴즈 정답(CONFIG.quizMaxPMul · pointsCorrect)과 MaxP 세 값을 봅니다.
   퀴즈 정답 = 그 웨이브 MaxP × quizMaxPMul(올림), 최소 pointsCorrect (2026-12-07).
   (2026-12-07 부터 ENEMY 표의 pts 는 동전 값에 쓰이지 않는다 — 한 웨이브의 동전을 다 합치면 MaxP 다.)
   ========================================================================== */

/* ==========================================================================
   CONFIG — 밸런스 수치는 전부 여기에 모읍니다. 코드를 뒤질 필요 없이 여기만 고치세요.
   ========================================================================== */
const CONFIG = {
  // --- 데미지 단위 d (기본 총알 1발의 공격력). 아이템 위력은 d의 배수로 적습니다 ---
  baseDamage: 6,

  // --- 플레이어 ---
  playerHp: 100,          // 시작이자 최대 HP
  defense: 0,             // 피해 경감 (실제 피해 = max(1, 들어온 피해 - 방어력))
  fireBpm: 180,           // 분당 발사 수. 발사 간격(ms) = 60000 / bpm
  invulnMs: 650,          // 피격 후 무적 시간
  moveSpeed: 330,         // 키보드로 움직이는 속도 (초당 몇 px). 화면 가로가 480px 입니다.
  // --- 가상 조이스틱 (2026-12-17, 손가락 터치일 때만) ---
  joyRadius: 62,          // 손가락을 이만큼(px) 밀면 최고 속도(moveSpeed). 작을수록 조금만 밀어도 빨라진다
  joyDead: 7,             // 처음 누른 자리에서 이만큼(px)까지는 안 움직인다 (손 떨림). 넘으면 천천히부터
  dragEase: 0.22,         // 손가락으로 끌 때 따라오는 정도 (1에 가까울수록 즉각 반응)

  // --- 충돌 ---
  collisionMul: 3,        // 적 기체에 부딪히면 그 적의 탄 피해 × 이 값

  // --- 맷집 ---
  // 적에게 받는 피해 전체에 곱하는 값. 올릴수록 쉽게 죽습니다.
  // ENEMY 표의 dmg 는 "기준값"이고, 실제로 깎이는 HP 는 dmg × 이 값 입니다.
  // 1 이면 100 HP 로 위버 탄을 20발 버팁니다 (너무 질김).
  // 8 이면 위버 탄 3발, 위버와 충돌하면 한 방에 가깝습니다.
  enemyDamageMul: 6,

  // --- 포인트 ---
  pointsCorrect: 100,     // 퀴즈 정답의 최솟값 (2026-12-07 부터 아래 quizMaxPMul 과 함께 쓴다)
  quizMaxPMul: 0.5,       // 퀴즈 정답 = 그 웨이브 MaxP × 이 값 (올림). 40웨이브부터 100 을 넘는다
  pointsWrong: 0,         // 퀴즈 오답
  spreadCost: 50,         // 발사각을 한 번 바꾸는 값 (레벨과 무관하게 항상 같다) — 2026-12-07 100 → 50
  saveEveryMs: 8000,

  // --- 격추 포인트 상한 MaxP (2026-12-07 선생님 요청) ---
  // 한 웨이브에서 격추(동전)로 벌 수 있는 최대 포인트 = maxPRefPts × 웨이브 ÷ maxPRefWave, 최소 maxPMin.
  // 50웨이브 250P 에서 선형으로 → 1~4웨이브 20P · 10웨이브 50P · 50웨이브 250P · 100웨이브 500P.
  // 그 웨이브의 동전을 **모두** 주우면 정확히 MaxP 가 된다(보스 웨이브는 보스 동전 하나가 MaxP).
  maxPRefWave: 50,
  maxPRefPts: 325,        // 2026-12-07 선생님 요청으로 1.3배 (250 → 325) — 아이템 값·퀴즈 포인트도 같이 1.3배
  maxPMin: 26,            // 〃 (20 → 26)
  // --- 아이템 값 (2026-12-07) — 격파한 최고 웨이브의 MaxP × 비율을 올림한 값 ---
  priceRate: { refuel:0.03, missile3:0.02, bomb:0.08, nuke:0.2, shield:0.02, special:0.08 },   // 2026-12-07 선생님 조정 (가격 인하)
  lockPollMs: 5000,       // 선생님이 teacher.html 에서 '접속 차단' 을 눌렀는지 이 간격으로 묻는다 (2026-12-17)
  giftPollMs: 10000,      // 선생님이 teacher.html 에서 준 포인트를 이 간격으로 받아 온다      // 전투 중에도 이 간격으로 저장한다 (웨이브를 못 깨도 포인트가 남게)

  /* ----- PvP 대전 ----- */
  pvpBulletMul: 0.6,      // PvP 에서 모든 기체(지원 폭격기 포함)의 탄이 **날아가는** 속도(쏘는 간격은 그대로) = 혼자 하기의 이 배 (2026-12-17 선생님 요청 — 못 피한다)
  pvpMissileSpeed: 300,   // PvP 유도탄의 최고 속도(px/s). 혼자 하기(440)보다 느리다 — 피할 수 있게
  pvpMissileTurn: 0.0016, // PvP 유도탄이 방향을 트는 정도(라디안/ms). 크면 못 피한다 (혼자 하기는 0.0052)
  pvpRepairMin: 10,       // 시그너스의 수리 — PvP 에서 우리 팀 모두가 최대 HP 의 이 %부터
  pvpRepairMax: 20,       //   이 %까지 중 무작위로 회복한다
  pvpBombMul: 4,          // PvP 에서 B52 폭탄이 상대 팀 모두에게 주는 피해 = d × 이 값 (방어력은 따로 뺀다)
  pvpHpMul: 2,            // 대전에서는 HP 를 이 배수로 늘린다.
                          //   봇 둘을 한 줄에 세워 재 보니 업그레이드 0단계끼리는 초당 15 피해였다.
                          //   2배(HP 200)면 '한 번도 안 피했을 때' 13초, 실제로는 30~40초쯤 걸린다.
                          //   목숨 3개씩이면 1:1 한 판이 1분 반~2분 반이 된다.
  pvpLivesPer: 2,         // 팀이 나눠 쓰는 목숨 = 이 수 × 팀 인원
                          //   (1:1 이면 팀당 2개. 제한 시간 안에 승부가 나도록 잡은 값이다)
  pvpRespawnMs: 4000,     // 격추된 뒤 다시 살아나기까지(ms)
  // ★ 아래 세 간격(pos·fire·ally)은 실제로 보낼 때 **팀 인원수(mode)를 곱해서** 쓴다.
  //   사람이 늘면 인원수만큼 느리게 보내야 모두 합친 통신량이 방 크기와 무관하게 일정해진다 —
  //   안 그러면 1:1 때는 멀쩡하다가 3:3(여섯 명)에서만 무료 Supabase 한도(초당 100개)를
  //   넘겨 EMP·지원 폭격기·죽음 소식이 조용히 버려졌다(2026-12-05, 아래 PvP 항목 참고).
  pvpPosMs: 150,          // 내 위치를 몇 ms 마다 알릴지 (작을수록 부드럽지만 통신량이 는다)
  pvpFireMs: 130,         // 쏜 자리를 몇 ms 마다 모아 보낼지 — 쏘는 **속도**(fireInterval)와는 다른 값이다
  pvpHpMs: 150,           // 깎인 HP 를 몇 ms 마다 알릴지 (맞을 때마다 보내면 금방 한도를 넘는다)
  pvpAllyFireMs: 600,     // 경기에서 지원 폭격기가 쏘는 간격(ms) — 통신량을 아끼려고 느리게 둔다
  pvpLerp: 0.28,          // 남의 기체를 따라 그릴 때 부드럽게 하는 정도
  pvpLateMs: 700,         // 관전 화면 — 이보다 늦게 도착한 탄 소식은 그리지 않는다 (밀린 탄이 한꺼번에 쏟아지지 않게)
  pvpVerdictMs: 2500,     // 시간이 다 된 학생이 선생님 화면의 승패를 기다리는 시간. 지나면 스스로 가린다
  pvpGoneMs: 5000,        // 이 시간 동안 소식 없으면 접속이 끊긴 것으로 본다
  pvpMargin: 96,          // 자기 반쪽 안에서 움직일 수 있는 여유 (위아래 숫자판을 피할 만큼)
  pvpCountdown: 3,        // 경기 시작 전 세어 주는 시간(초)
  pvpTimeDefault: 120,    // 타임어택 기본 제한 시간(초) — 선생님이 방을 열 때 고칠 수 있다
  pvpTimeMin: 30, pvpTimeMax: 600,
  // 보상 — 진 팀 = pvpRewardBase × (1 − 격차율)², 이긴 팀 = 진 팀 + pvpWinBonus
  pvpRewardBase: 500,     // 2026-12-17 선생님 요청 400 → 500
  pvpWinBonus: 100,
  dropRate: 0.40,         // 적을 잡았을 때 동전이 떨어질 확률
  // --- 아이템 드롭 (2026-12-06 선생님 요청) ---
  // 2026-12-07 선생님 요청 — 웨이브마다 **반드시 1개**, itemDropTwoChance(20%) 확률로 2개가 떨어진다.
  // 어느 동전과 같이 떨어질지는 웨이브 앞쪽 itemDropSpan 비율 안에서 무작위로 정한다(보스 웨이브는 보스가 터질 때).
  // 종류는 itemDropWeights 의 비율로 고른다 — 원자폭탄 1 : 나머지 2 → 원자폭탄 약 11%, 나머지 약 22%씩.
  // 이미 꽉 찬 아이템은 빼고 고르고, 전부 꽉 찼으면 아이템 없이 동전만 떨어진다.
  itemDropTwoChance: 0.20,
  itemDropWeights: { refuel:2, missile3:2, bomb:2, shield:2, nuke:1 },
  itemDropSpan: 0.7,
  coinSpeed: 95,          // 동전이 떨어지는 속도(px/s)

  // --- 자석 (미그21 전용) ---
  // 가까울수록 세게 끌려온다. 가장자리에서는 magnetMin, 기체 바로 옆에서는 magnetMax 속도.
  magnetRange: 200,       // 이 거리(px) 안에 든 동전을 끌어온다
  magnetMin: 70,          // 가장자리에서의 끌림 속도(px/s) — 떨어지는 속도보다 조금 빠른 정도
  magnetMax: 560,         // 바로 옆에서의 끌림 속도(px/s)

  // --- 앞 웨이브 다시 하기 ---
  // 이미 넘어선 보스 웨이브를 골라서 다시 하면 보스 동전을 이 비율만 준다.
  // (보스만 되풀이해 잡아 포인트를 긁어모으는 것을 막는다. 1 로 두면 제한이 없어진다.)
  replayBossPts: 0.1,

  // --- 웨이브 구성 ---
  // 한 웨이브에 나오는 적 수 = waveBase × wavePct × 레벨  (10 자리에서 반올림하지 않고 그대로)
  // 레벨1 25% · 레벨2 50% · 레벨3 75% · 레벨4 100% · 레벨5 125% … 로 늘어난다.
  waveBase: 17,           // 100%(= 레벨4) 에 해당하는 적 수
  wavePct: 0.15,          // 레벨 하나당 늘어나는 비율
  // 보스 웨이브가 아닌 웨이브의 길이(시간)만 늘릴 때 쓴다 — 적 수에만 곱하고
  // 적 한 마리 한 마리의 세기(HP·공격력)나 나오는 빠르기(spawnTimer 간격)는 그대로 두므로
  // 1초당 위협도는 같고, 한 웨이브를 깨는 데 걸리는 시간만 이 배수만큼 늘어난다.
  waveLenMul: 3,          // 2026-12-05 — 선생님 요청으로 3배
  // --- 웨이브 길이 멈추기 (2026-12-07 선생님 결정 — A안) ---
  // 11웨이브부터는 나오는 간격이 이미 가장 짧아(spawnGapMin) 웨이브 길이가 적 수로만 정해진다.
  // 그대로 두면 적 수가 웨이브마다 7.65기씩 늘어 99웨이브가 4분 가까이 됐다.
  // waveSlowFrom 웨이브부터는 적 수가 웨이브마다 waveSlowAdd 기씩만 는다 → 99웨이브 약 2분.
  //   적 수 = (waveSlowFrom − 1 웨이브의 적 수) + (웨이브 − (waveSlowFrom − 1)) × waveSlowAdd
  //   예) 11웨이브 80기 · 19웨이브 108기 · 49웨이브 213기 · 99웨이브 388기
  // 간격은 그대로라 1초당 쏟아지는 적의 양(난이도)은 같고, 버티는 시간만 짧아진다.
  // 동전 합계(MaxP)는 적 수와 상관없으므로 버는 포인트도 같다.
  waveSlowFrom: 11,
  waveSlowAdd: 3.5,
  // --- 적이 나오는 간격(ms) = max(spawnGapMin, spawnGapStart − 웨이브 × spawnGapPerWave) ---
  //   1웨이브 825 → 웨이브마다 55 씩 짧아져 11웨이브부터 300 (전에 코드 안에 박혀 있던 값을 옮겼다)
  spawnGapStart: 880,
  spawnGapPerWave: 55,
  spawnGapMin: 300,
  bossEvery: 10,           // 보스는 이 배수 웨이브마다 나온다
  bossWaveMobPct: 0,      // 보스 웨이브는 잡졸 없이 보스만 (소환은 BOSS 표에서 따로)
  enemyHpPerWave: 0.04,   // 웨이브마다 적 HP +4%
  // --- 새 적기는 조금씩 (2026-12-07 선생님 요청) ---
  // 새 기종은 처음 나오는 웨이브(ENEMY.from)에 최종 비율(ENEMY.share) × newEnemyStart 만큼만 나오고,
  // newEnemyRampWaves 번째 웨이브에 최종 비율에 닿을 때까지 고르게 늘어난다. 남는 몫은 잡졸.
  //   예) 위버: 11웨이브 5% → 13웨이브 9% → 15웨이브 14% → 18웨이브부터 20%
  newEnemyStart: 0.25,
  newEnemyRampWaves: 8,
  // --- 가장자리로도 내려오는 적 (2026-12-17 선생님 요청) ---
  // 예전에는 적이 벽에서 46px 안쪽부터만 나와서, 양쪽 끝에 붙어 가만히 있으면 거의 안 맞았다.
  // 이 비율만큼은 왼쪽 끝이나 오른쪽 끝 줄(벽에서 edgeLaneMin~edgeLaneMax px)로 내려온다 (양쪽 반반).
  edgeSpawnPct: 0.2,
  edgeLaneMin: 20,
  edgeLaneMax: 34,

  // --- 특수기능 ---
  laserSec: 10,           // 레이저포 지속 시간(초)
  laserMul: 8,            // 레이저 피해 = d × 이 값 (1초 동안 들어가는 양) — 2026-12-17 선생님 요청 7 → 8
  stealthSec: 10,         // 스텔스 무적 시간(초)
  stealthWarnSec: 2,      // 스텔스가 끝나기 몇 초 전부터 깜빡여 알려 줄지
  empSec: 10,             // EMP 로 적이 못 쏘는 시간(초)
  empSlowDiv: 2.5,        // EMP 동안 적기가 내려오는 속도를 이 수로 나눈다 = 2.5배 느리게 (2026-12-17, PvP 는 그대로)
  // --- 기체 고유 능력 (2026-12-17) — 버튼 없이 저절로 일어난다. 혼자 하기·PvP 둘 다 ---
  autoMissileSec: 3,      // 타이푼: 이 간격(초)마다 유도탄 1발
  autoMissilePerPower: 0.2, //       공격력 업그레이드 1단계마다 간격이 이만큼(초) 짧아진다 → 6단계면 1.8초
  autoMissileMul: 4,      //         저절로 나가는 유도탄의 위력 = d × 이 값 (아이템 유도탄과 같다)
  autoShieldSec: 15,      // 시그너스: 보호막이 하나도 없으면 이 시간(초) 뒤 1겹 생긴다 (2겹으로 쌓이지는 않는다)
  supportCount: 3,        // 지원 요청으로 뜨는 폭격기 수
  supportHp: 2,           // 폭격기 한 대가 버티는 피격 횟수
  supportMul: 1,          // 폭격기 탄 피해 = d × 이 값
  supportInvulnSec: 3,    // 등장 후 무적 시간(초)

  // --- 아이템 위력 (d 의 배수) ---
  bombMul: 4,             // 폭탄  : 화면의 모든 적에게 d × 4 (2026-12-07 9 → 4, B52 특수 폭탄도 같다)
  missile3Mul: 4,         // 유도탄: 세 발, 각각 d × 4
  missile3GapMs: 400,     // 유도탄 발사 간격(ms) — 한꺼번에가 아니라 차례로 나간다
  refuelHeal: 50,         // 수리 한 번에 회복하는 HP
  // --- 원자폭탄 (2026-12-07) ---
  nukeMul: 12,            // 화면의 모든 적에게 d × 12
  nukeBossPct: 0.3,       // 보스만은 d 배수가 아니라 보스 전체 HP 의 이 비율만큼 깎는다 (2026-12-07)
  nukeFallMs: 1000,       // 투하 후 터질 때까지(ms) — 화면 가운데로 떨어진다
  nukeCalmMs: 4000        // 터진 뒤 이 시간 동안 새 적이 안 나오고 살아남은 적도 못 쏜다
};

/* ========================== 기본 설정값 ========================== */
const W = 480, H = 720;
const COL = { cyan:0x35e0ff, white:0xe8f0ff, magenta:0xff3d7f, violet:0xa45cff,
              orange:0xff7a3d, amber:0xffc247, crimson:0xe02a52, deep:0x1c6f8c,
              steel:0xb9c6e0, red:0xff5d5d, good:0x3ddc97 };
const MAX_MISSILE = 2, MAX_BOMBS = 3;

// 웨이브 n 에서 격추로 벌 수 있는 최대 포인트 (MaxP) — 위 CONFIG.maxPRef… 참고
function maxPOf(n){
  return Math.max(CONFIG.maxPMin, Math.round(CONFIG.maxPRefPts * (n | 0) / CONFIG.maxPRefWave));
}
// 아이템 값 — 격파한 최고 웨이브(cleared)의 MaxP × 비율을 올림한 자연수 (최소 1)
// 보스가 아닌 웨이브 n 의 적 수 — waveSlowFrom 웨이브부터는 waveSlowAdd 기씩만 는다 (CONFIG 설명 참고)
function waveMobCount(n){
  const perWave = CONFIG.waveBase * CONFIG.wavePct * CONFIG.waveLenMul;   // 웨이브 하나당 7.65기
  const knee = CONFIG.waveSlowFrom - 1;                                   // 여기까지는 예전 식 그대로
  const count = n <= knee ? perWave * n : perWave * knee + (n - knee) * CONFIG.waveSlowAdd;
  return Math.max(1, Math.round(count));
}
// 웨이브 n 에서 적이 나오는 간격(ms)
function spawnGapOf(n){
  return Math.max(CONFIG.spawnGapMin, CONFIG.spawnGapStart - n * CONFIG.spawnGapPerWave);
}
// 웨이브 n 에서 기종마다 나오는 비율 { grunt:…, weaver:… } (합 = 1)
//   새 기종은 처음 나오는 웨이브(from)에 share × newEnemyStart, 그 뒤 고르게 늘어
//   from + newEnemyRampWaves − 1 웨이브에 share 에 닿는다. 남는 몫이 잡졸이다.
function enemyMix(n){
  const mix = {};
  let rest = 1;
  const steps = Math.max(1, CONFIG.newEnemyRampWaves - 1);
  Object.keys(ENEMY).forEach(k => {
    const e = ENEMY[k];
    if(!e.share) return;                            // share 가 없는 잡졸은 남는 몫
    if(n < e.from){ mix[k] = 0; return; }
    const grow = Math.min(1, CONFIG.newEnemyStart + (1 - CONFIG.newEnemyStart) * (n - e.from) / steps);
    mix[k] = e.share * grow;
    rest -= mix[k];
  });
  mix.grunt = Math.max(0, rest);
  return mix;
}
// 웨이브 n 의 퀴즈를 맞혔을 때 받는 포인트 — MaxP × quizMaxPMul 을 올림, 최소 pointsCorrect
function quizPoints(n){
  return Math.max(CONFIG.pointsCorrect, Math.ceil(maxPOf(n) * CONFIG.quizMaxPMul - 1e-9));
}
function itemPrice(kind, cleared){
  return Math.max(1, Math.ceil(maxPOf(cleared) * CONFIG.priceRate[kind] - 1e-9));
}

/* ==========================================================================
   업그레이드 표 — 상점에서 포인트로 사는 기체 성능.
   step  : 레벨 하나당 올라가는 양        max  : 최대 레벨
   cost  : 레벨 1의 가격                 mul  : 레벨이 오를 때마다 가격 × 이 값
   show  : 현재 레벨에서의 실제 수치를 글자로 보여 주는 함수
   ========================================================================== */
const UPGRADES = {
  power:   { name:'공격력',    icon:'P',  step:2,  max:6, cost:110, mul:1.7,
             desc:'총알 한 발의 피해',
             show:lv => `피해 ${CONFIG.baseDamage + lv*2}` },
  rate:    { name:'발사 속도', icon:'≡',  step:30, max:6, cost:110, mul:1.7,
             desc:'1분에 쏘는 횟수',
             show:lv => `${CONFIG.fireBpm + lv*30} bpm` },
  count:   { name:'총알 개수', icon:'⋯',  step:1,  max:6, cost:180, mul:1.8,
             desc:'한 번에 나가는 탄 수',
             show:lv => `${1 + lv}발` },
  // 방어력 — 2026-12-07 step 8 → 3. 전부 올려도(−18) 적 탄 한 방이 대략 10 남짓 깎이게 맞췄다.
  //   (적 탄 피해 = ENEMY.dmg × enemyDamageMul: 잡졸 24 · 위버/폭격기 30 · 중장갑 36 · 보스 48)
  defense: { name:'방어력',    icon:'◇',  step:3,  max:6, cost:100, mul:1.62,
             desc:'맞을 때 깎이는 피해를 줄임',
             show:lv => lv === 0 ? '없음' : `피해 −${lv*3}` },
  hp:      { name:'총 HP',     icon:'♥',  step:25, max:6, cost:120, mul:1.7,
             desc:'버틸 수 있는 최대 HP',
             show:lv => `${CONFIG.playerHp + lv*25}` }
};
const SPREAD_MAX = 120;  // 발사각 최대 (좌우 60°씩) — 2026-12-07 선생님 조정 (90 → 120)

/* ==========================================================================
   개발자 모드 — 선생님이 아이템·기능을 바로 확인해 보려고 쓰는 테스트 화면.
   여는 법: 게임 제목 'STRIKER' 를 빠르게 3번 클릭하거나, 키보드 ` 또는 F9.
   그 다음 비밀번호를 넣으면 열립니다. 학생이 우연히 들어가지 못하게 한 단계 둔 것뿐이고,
   무언가를 지키는 장치는 아닙니다. 번호를 바꾸려면 아래 숫자만 고치세요.
   ========================================================================== */
const DEV_PASSWORD = '0257';

/* ==========================================================================
   이어하기 — 학생별 진행 상황 저장

   아래 두 줄(url, key)에 서버 주소와 키를 붙여넣으면 학급 전체 기록이 서버에 모이고,
   학생이 다른 컴퓨터에 앉아도 이어집니다. 붙여넣는 방법은 SETUP.md 를 보세요.

   비워 두어도 게임은 그대로 잘 됩니다 — 그 기기의 브라우저에만 저장됩니다.
   서버를 넣어 둔 뒤에 학교 인터넷이 막히거나 서버가 느리면, 자동으로 브라우저 저장으로
   내려가서 게임이 멈추지 않습니다.
   ========================================================================== */
/* 주소와 키는 **config.js** 에 적습니다 (합본 striker.html 은 파일 맨 위에 같은 칸이 있습니다).
   이 파일(game.js)에는 적지 마세요 — 새 버전을 받으면 덮어써져 설정이 날아갑니다. */
const SERVER = Object.assign({ url: '', key: '' }, window.STRIKER_SERVER || {});
// 표 이름은 SETUP.md 의 SQL 안에 들어 있습니다. 게임은 표를 직접 건드리지 않고
// 그 SQL 이 만들어 준 함수(striker_check / striker_login / striker_save / striker_setpw)만 부릅니다.
const SAVE_V       = 1;              // 저장 형식 번호 (형식을 바꾸면 올린다)
const PVP = {
  pollMs: 1500,        // 대기실에서 몇 ms 마다 서버에 물어볼지
  names: { 1: '1:1', 2: '2:2', 3: '3:3' }
};

/* 팀 — 번호는 서버에 1, 2 로 저장된다. 1 = 블루, 2 = 레드.
   화면에서는 **언제나 내 팀이 아래**, 상대 팀이 위에 오도록 뒤집어 그린다. */
const TEAM = {
  0: { key:'wait', name:'대기',   col:0x8fa3c9, css:'wait' },
  1: { key:'blue', name:'블루팀', col:0x35e0ff, css:'blue' },
  2: { key:'red',  name:'레드팀', col:0xff3d7f, css:'red'  }
};
const FOE = t => (t === 1 ? 2 : 1);

/* 이 파일의 판 번호. 경기에 들어갈 때 서로 알려 주고, 다르면 화면에 알린다.
   학교 컴퓨터는 옛 game.js 를 캐시에 들고 있는 일이 잦아서 — 그러면 새 기능이 통째로 안 보인다. */
const GAME_VER = '2026-12-17d';

/* 경기 방식 — 방을 열 때 선생님이 고른다.
   life : 시간 제한 없이, 팀이 나눠 쓰는 목숨(인원 × CONFIG.pvpLivesPer)을 먼저 0으로 만든 쪽이 이긴다.
   time : 정해진 시간 동안 더 많이 격추한 팀이 이긴다. 목숨은 세지 않고 계속 다시 출격한다. */
const KINDS = {
  life: { name:'팀라이프', desc:'시간 제한 없이, 상대 팀 목숨을 먼저 0으로 만들면 이깁니다.' },
  time: { name:'타임어택', desc:'정해진 시간 동안 더 많이 격추한 팀이 이깁니다. 계속 다시 출격합니다.' }
};

/* 보너스 카드 — 경기가 끝난 뒤 매너 있게 인사한 학생에게 선생님이 선택권을 준다.
   다섯 장 모두 같은 뒷면으로 보이고, 고른 사람이 전부 고른 뒤에야 내용이 열린다.
   숫자는 '얻은 포인트에 더해 주는 비율(%)' 이다. */
const BONUS = [5, 10, 20, 30, 40];

/* ==========================================================================
   NET — 경기 중 서로의 위치와 사격을 주고받는 통로.
   쓰는 쪽에서는 join / send / leave 셋뿐이고, 실제 전달 방식은 두 가지다.

     · 평소      : Supabase Realtime (브라우저끼리 바로 주고받는다)
     · 시험할 때 : window.STRIKER_TEST_WS 가 있으면 그 주소의 WebSocket

   둘을 가른 이유 — Supabase Realtime 은 선생님 계정이 있어야 돌아가서
   이 자리에서는 끝까지 확인할 수가 없다. 그래서 경기 규칙은 전부 시험용 통로로
   실제로 돌려 보고, Supabase 쪽은 아래 어댑터 한 조각만 남겨 두었다.
   ========================================================================== */
const NET_RATE = 50;        // 1초에 보낼 수 있는 소식 수 (supabase-js 가 스스로 거는 제한)
const NET = {
  mode: null, ch: null, ws: null, onMsg: null, me: '', queue: [], seq: 0,

  async join(room, me, onMsg){
    this.leave();
    this.me = me; this.onMsg = onMsg;
    if(window.STRIKER_TEST_WS) return this.joinWs(room);
    return this.joinSupabase(room);
  },

  /* ----- 시험용 WebSocket ----- */
  joinWs(room){
    return new Promise((ok, bad) => {
      this.mode = 'ws';
      const w = new WebSocket(window.STRIKER_TEST_WS + '?room=' + encodeURIComponent(room));
      this.ws = w;
      w.onopen = () => ok();
      w.onerror = () => bad(new Error('시험용 통로에 닿지 못했습니다'));
      w.onmessage = e => { try { this.onMsg(JSON.parse(e.data)); } catch(x){} };
    });
  },

  /* ----- Supabase Realtime -----
     supabase-js 를 그때그때 불러온다. PvP 를 쓰지 않으면 받아오지도 않는다. */
  async joinSupabase(room){
    this.mode = 'sb';
    const lib = await this.loadLib();
    // ★ eventsPerSecond 는 supabase-js 가 **스스로 거는 제한**이다. 20 으로 두었더니
    //   2:2 에서 한 사람당 초당 20개를 넘겨 EMP·레이저 끔·경기 종료 같은 소식이 조용히 버려졌다.
    if(!this.client) this.client = lib.createClient(SERVER.url, SERVER.key,
      { realtime: { params: { eventsPerSecond: NET_RATE } } });
    const ch = this.client.channel('striker-' + room, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'm' }, e => { try { this.onMsg(e.payload); } catch(x){} });
    this.ch = ch;
    await new Promise((ok, bad) => {
      const t = setTimeout(() => bad(new Error('실시간 연결이 제때 되지 않았습니다')), 10000);
      ch.subscribe(st => {
        if(st === 'SUBSCRIBED'){ clearTimeout(t); ok(); }
        if(st === 'CHANNEL_ERROR' || st === 'TIMED_OUT'){ clearTimeout(t); bad(new Error('실시간 연결에 실패했습니다 (' + st + ')')); }
      });
    });
  },

  loadLib(){
    if(window.supabase) return Promise.resolve(window.supabase);
    if(this._loading) return this._loading;
    this._loading = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = NET_LIB;
      s.onload = () => window.supabase ? ok(window.supabase)
                                       : bad(new Error('실시간 라이브러리를 읽지 못했습니다'));
      s.onerror = () => bad(new Error('실시간 라이브러리를 내려받지 못했습니다 (학교 네트워크가 막았을 수 있습니다)'));
      document.head.appendChild(s);
    });
    return this._loading;
  },

  /* 꼭 닿아야 하는 소식(특수기능·죽음·경기 끝·카드)은 **두 번** 보낸다.
     받는 쪽이 번호(q)로 같은 것을 두 번 세지 않게 막는다 — 한 번 놓쳐도 경기가 어긋나지 않는다. */
  sure(obj){
    obj.q = ++this.seq;
    this.send(obj);
    setTimeout(() => { if(this.mode) this.send(Object.assign({}, obj)); }, 450);
  },

  send(obj){
    obj.n = obj.n || this.me;
    if(this.mode === 'ws'){
      if(this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
    } else if(this.ch){
      this.ch.send({ type: 'broadcast', event: 'm', payload: obj });
    }
  },

  leave(){
    if(this.ws){ try { this.ws.close(); } catch(e){} this.ws = null; }
    if(this.ch){ try { this.ch.unsubscribe(); } catch(e){} this.ch = null; }
    this.mode = null; this.onMsg = null;
  }
};
const NET_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.47.10/dist/umd/supabase.js';
const PW_MIN       = 4;              // 비밀번호 최소 자리 (숫자만)
const PW_MAX       = 8;              // 비밀번호 최대 자리
const SAVE_PREFIX  = 'striker.save.';
const SAVE_TIMEOUT = 5000;           // 서버가 이 시간(ms) 안에 답하지 않으면 포기한다

/* ==========================================================================
   저장 담당 — 서버와 브라우저 저장을 한 군데서 다룬다.
   규칙 하나: 저장은 언제나 브라우저에 먼저 남기고, 그 다음 서버에 보낸다.
   그래야 인터넷이 끊겨도 기록이 사라지지 않는다.
   ========================================================================== */
const SAVE = {
  mode: 'local',      // 마지막으로 실제 쓴 곳: 'server' | 'local' | 'none'
  serverOk: null,     // 서버와 통신해 본 결과 (null = 아직 안 해 봄)

  on(){ return !!(SERVER.url && SERVER.key); },
  // 이름 다듬기 — 앞뒤 공백을 떼고, 가운데 공백은 한 칸으로, 12자까지
  norm(name){ return String(name == null ? '' : name).trim().replace(/\s+/g, ' ').slice(0, 12); },
  // 비밀번호 다듬기 — 숫자만 남기고 8자리까지
  normPw(v){ return String(v == null ? '' : v).replace(/[^0-9]/g, '').slice(0, PW_MAX); },
  okPw(v){ const t = this.normPw(v); return t.length >= PW_MIN && t.length <= PW_MAX ? t : ''; },

  /* ----- 브라우저 저장 (localStorage) -----
     비밀 모드나 저장이 막힌 브라우저에서는 읽기·쓰기가 실패할 수 있으므로 전부 감싼다 */
  lsGet(name){
    try { const raw = localStorage.getItem(SAVE_PREFIX + name); return raw ? JSON.parse(raw) : null; }
    catch(e){ return null; }
  },
  lsSet(name, data){
    try {
      localStorage.setItem(SAVE_PREFIX + name, JSON.stringify(data));
      localStorage.setItem('striker.lastName', name);
      return true;
    } catch(e){ return false; }
  },
  lsDel(name){ try { localStorage.removeItem(SAVE_PREFIX + name); } catch(e){} },
  lsNames(){
    const out = [];
    try {
      for(let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if(k && k.indexOf(SAVE_PREFIX) === 0) out.push(k.slice(SAVE_PREFIX.length));
      }
    } catch(e){}
    return out.sort();
  },
  // 터치 조작 방법 — 'joy'(조이스틱, 기본) | 'follow'(손가락 따라오기). 사람이 아니라 이 기기에 기억한다.
  ctl: null,
  getCtl(){
    if(!this.ctl){
      try { this.ctl = localStorage.getItem('striker.ctl') === 'follow' ? 'follow' : 'joy'; }
      catch(e){ this.ctl = 'joy'; }
    }
    return this.ctl;
  },
  setCtl(v){
    this.ctl = v === 'follow' ? 'follow' : 'joy';
    try { localStorage.setItem('striker.ctl', this.ctl); } catch(e){}
  },
  lastName(){ try { return localStorage.getItem('striker.lastName') || ''; } catch(e){ return ''; } },

  /* ----- 서버 저장 (Supabase REST) ----- */
  async ask(path, opt){
    opt = opt || {};
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), SAVE_TIMEOUT);
    const headers = { apikey: SERVER.key, 'Content-Type': 'application/json' };
    // 옛날 키(eyJ… 로 시작하는 anon key)는 Authorization 도 함께 보내야 한다.
    // 새 키(sb_publishable_…)는 apikey 한 줄이면 된다.
    if(/^eyJ/.test(SERVER.key)) headers.Authorization = 'Bearer ' + SERVER.key;
    if(opt.prefer) headers.Prefer = opt.prefer;
    try {
      const res = await fetch(SERVER.url.replace(/\/+$/, '') + '/rest/v1/' + path, {
        method: opt.method || 'GET', headers, body: opt.body, signal: ctl.signal
      });
      if(!res.ok) throw new Error('HTTP ' + res.status + ' ' + (await res.text()).slice(0, 200));
      const text = await res.text();
      this.serverOk = true;
      return text ? JSON.parse(text) : null;
    } finally { clearTimeout(timer); }
  },
  // 서버와는 '함수' 로만 이야기한다. 표를 직접 읽고 쓰지 않는다 —
  // 그래야 게임 파일에 든 키가 남에게 보여도 남의 비밀번호와 기록이 안전하다.
  rpc(fn, args){
    return this.ask('rpc/' + fn, { method: 'POST', body: JSON.stringify(args) });
  },

  /* ----- 한 이름은 한 기기에서만 (2026-12-17 선생님 요청) -----
     SESS 는 게임을 켤 때마다 새로 만드는 이 기기의 표시다. 로그인할 때 서버의 이름 줄에 적고(claim),
     그 뒤 다른 기기가 적으면 이 기기는 저장이 거절되고 5초 안에 로그아웃된다(locked() 가 'other').
     claimName = 이 기기가 차지한 이름. 비어 있으면(서버 없이 들어옴·아직 기록 없음) 남을 내보내지도, 쫓겨나지도 않는다. */
  SESS: Date.now().toString(36) + Math.random().toString(36).slice(2, 12),
  claimName: '', claimNo: 0, sessOff: false,
  release(){ this.claimName = ''; this.claimNo++; },
  async claim(name, pw){
    if(this.sessOff) return;
    try {
      if(await this.rpc('striker_sess_claim', { p_name: name, p_pw: pw, p_sess: this.SESS })){ this.claimName = name; this.claimNo++; }
    } catch(e){
      if(/HTTP 404|PGRST202/.test(e.message)){          // 옛 SQL — 예전처럼 여러 기기에서 쓸 수 있다
        this.sessOff = true;
        console.warn('[중복 로그인] 서버에 striker_sess_claim 이 없습니다 — sql/setup.sql 을 다시 실행해 주세요.');
      } else throw e;
    }
  },
  withSess(args){ return this.sessOff ? args : Object.assign({ p_sess: this.SESS }, args); },

  /* ================= 바깥에서 쓰는 것은 아래 네 가지뿐 ================= */

  // 1) 이 이름이 이미 있는지, 비밀번호가 걸려 있는지
  async has(name){
    if(this.on()){
      try {
        const r = await this.rpc('striker_check', { p_name: name });
        this.mode = 'server';
        if(r && r.found) return { found: true, haspw: !!r.haspw, where: 'server' };
        const d = this.lsGet(name);                       // 서버엔 없고 기기엔 있을 수 있다
        return { found: !!d, haspw: !!(d && d.pw), where: d ? 'local' : 'server' };
      } catch(e){
        this.serverOk = false;
        console.warn('[저장] 서버에 묻지 못했습니다 — 브라우저 저장을 씁니다.', e.message);
      }
    }
    this.mode = 'local';
    const d = this.lsGet(name);
    return { found: !!d, haspw: !!(d && d.pw), where: 'local' };
  },

  // 2) 비밀번호로 열기 — 틀리면 null
  async open(name, pw){
    if(this.on() && this.serverOk !== false){
      try {
        await this.claim(name, pw);       // 먼저 차지해야 옛 기기의 마지막 저장까지 담긴 기록을 받는다
        const d = await this.rpc('striker_login', { p_name: name, p_pw: pw });
        this.mode = 'server';
        if(d){ d.pw = pw; this.lsSet(name, d); return d; }   // 기기에도 한 벌 남겨 둔다
      } catch(e){
        // 선생님이 접속을 막아 두었다 — 브라우저 저장으로 몰래 들어가지 못하게 그대로 올려 보낸다
        if(/STRIKER_LOCKED/.test(e.message)) throw e;
        this.serverOk = false;
        console.warn('[저장] 서버에서 불러오지 못했습니다 — 브라우저 저장을 씁니다.', e.message);
      }
    }
    // 서버가 없거나 막혔을 때 — 기기에 있는 것으로 확인한다
    const loc = this.lsGet(name);
    if(!loc) return null;
    return String(loc.pw || '') === String(pw) ? loc : null;
  },

  // 3) 저장 — 브라우저에 먼저, 그 다음 서버에. 쓴 곳을 문자로 돌려준다
  //    'denied' = 이 이름은 이미 다른 비밀번호로 쓰이고 있다 · 'other' = 다른 기기에서 로그인했다
  async save(name, pw, data){
    const okLocal = this.lsSet(name, data);
    if(this.on()){
      try {
        // 로그인 때 서버가 안 닿았던 기기는 여기서 차지한다 (새 이름이면 아래 저장이 줄을 만들며 차지한다)
        const no = this.claimNo;
        if(this.claimName !== name) await this.claim(name, pw);
        const ok = await this.rpc('striker_save', this.withSess({ p_name: name, p_pw: pw, p_data: data }));
        if(ok){
          if(!this.sessOff && !this.claimName && no === this.claimNo) this.claimName = name;
          this.mode = 'server'; return 'server';
        }
        console.warn('[저장] 서버가 거절했습니다 — 이 이름은 다른 비밀번호로 쓰이고 있습니다.');
        this.mode = 'denied';
        return 'denied';
      } catch(e){
        if(/STRIKER_OTHER/.test(e.message)){ this.mode = 'other'; return 'other'; }
        this.serverOk = false;
        console.warn('[저장] 서버에 저장하지 못했습니다 — 브라우저에만 저장했습니다.', e.message);
      }
    }
    this.mode = okLocal ? 'local' : 'none';
    return this.mode;
  },

  // 5) 선생님이 준 포인트 받아 오기 — 쌓인 만큼(음수일 수도 있다)을 돌려주고 서버는 비운다.
  //    서버가 없거나·실패하거나·SQL 이 옛 판(함수 없음)이면 조용히 0.
  //    함수가 없다는 답(404)이 오면 그 뒤로는 묻지 않는다 — 10초마다 오류를 쌓지 않으려는 것.
  giftOff: false,
  async takeGift(name, pw){
    if(!this.on() || this.giftOff || !name) return 0;
    try {
      const g = await this.rpc('striker_gift_take', this.withSess({ p_name: name, p_pw: pw }));
      return Number.isInteger(g) ? g : 0;
    } catch(e){
      if(/HTTP 404|PGRST202/.test(e.message)){
        this.giftOff = true;
        console.warn('[포인트 지급] 서버에 striker_gift_take 가 없습니다 — sql/setup.sql 을 다시 실행해 주세요.');
      }
      return 0;
    }
  },

  // 6) 접속 차단 확인 (2026-12-17) — 선생님이 teacher.html 에서 '접속 차단' 을 켜 두었으면 true.
  //    서버가 없거나·답이 없으면 false(막지 않는다 — 인터넷이 잠깐 끊겼다고 쫓아내지 않는다).
  //    서버에 함수가 없으면(옛 SQL) 404 를 한 번 보고 그 뒤로는 묻지 않는다.
  //    돌려주는 값:  '' = 막히지 않음 · 'all' = 모두 막힘 · 'one' = 이 이름의 학생만 막힘
  //                    'other' = 막히지는 않았지만 다른 기기에서 이 이름으로 로그인했다 (2026-12-17)
  lockOff: false, blockOff: false,
  async locked(name){
    if(!this.on() || this.lockOff) return '';
    try {
      if(name && !this.blockOff){                       // 이름을 알면 '이 학생만 막혔는지' 까지 한 번에 묻는다
        try {
          const no = this.claimNo, mine = this.claimName === name;
          const b = await this.rpc('striker_block_get', mine ? this.withSess({ p_name: name }) : { p_name: name });
          return b && b.blocked ? 'one' : b && b.locked ? 'all'
               : b && b.other && mine && no === this.claimNo ? 'other' : '';
        } catch(e){
          if(!/HTTP 404|PGRST202/.test(e.message)) throw e;
          this.blockOff = true;                         // 옛 SQL — 아래의 '모두 막힘' 만 묻는다
          console.warn('[접속 막기] 서버에 striker_block_get 이 없습니다 — sql/setup.sql 을 다시 실행해 주세요.');
        }
      }
      const r = await this.rpc('striker_lock_get', {});
      return r && r.locked ? 'all' : '';
    } catch(e){
      if(/HTTP 404|PGRST202/.test(e.message)){
        this.lockOff = true;
        console.warn('[접속 차단] 서버에 striker_lock_get 이 없습니다 — sql/setup.sql 을 다시 실행해 주세요.');
      }
      return '';
    }
  },

  // 4) 비밀번호 바꾸기 — 지금 번호를 알아야 바뀐다
  async setPw(name, oldPw, newPw){
    const d = this.lsGet(name);
    if(d && String(d.pw || '') === String(oldPw || '')){ d.pw = newPw; this.lsSet(name, d); }
    if(this.on()){
      try {
        const ok = await this.rpc('striker_setpw', { p_name: name, p_old: oldPw, p_new: newPw });
        this.mode = 'server';
        // 아직 서버에 기록이 없는 학생이면 false 가 온다 — 다음 저장 때 새 번호로 만들어진다
        return ok !== false;
      } catch(e){
        this.serverOk = false;
        console.warn('[저장] 서버에서 비밀번호를 바꾸지 못했습니다.', e.message);
      }
    }
    return true;
  }
};

/* ==========================================================================
   문제 은행 — 선생님이 teacher.html 에서 엑셀로 올린 것이 있으면 그것을,
   없으면(또는 서버가 없으면·실패하면) 위의 QUIZ_DATA(하드코딩 예시)를 그대로 쓴다.
   게임 코드는 어디서도 QUIZ_DATA 를 직접 읽지 않는다 — 전부 QUIZ_BANK 를 거친다.
   ========================================================================== */
let QUIZ_BANK = QUIZ_DATA;

/* --------------------------------------------------------------------------
   문제 유형 — quiz battle royale 엑셀의 다섯 가지 유형을 모두 푼다 (2026-12-05).
   t 칸이 없거나 'mc' 면 예전 그대로의 객관식이다 (QUIZ_DATA 도 이 모양).
     mc    객관식    { q, a:[보기…], c:정답 번호 }
     short 단답형    { t:'short', q, ans:['정답1','정답2'…] }       — 공백·대소문자 무시
     multi 복수정답  { t:'multi', q, a:[보기…], cs:[정답 번호…] }   — 정답을 모두 골라야 한다
     order 순서      { t:'order', q, a:[보기…], ord:[번호 순서…] }  — 이 순서대로 눌러야 한다
     match 선잇기    { t:'match', q, pairs:[[왼쪽,오른쪽]…] }       — 짝을 모두 맞혀야 한다
   공통으로 why(해설)·img(그림 주소)가 있을 수 있다.
   ※ 옛 판 게임은 c 가 없는 문제를 걸러 버리므로, 판이 섞여도 옛 판은 객관식만 푼다(깨지지 않는다).
   -------------------------------------------------------------------------- */
const QUIZ_TYPES = { mc:'객관식', short:'단답형', multi:'복수정답', order:'순서', match:'선잇기' };
function quizType(q){ return (q && QUIZ_TYPES[q.t]) ? q.t : 'mc'; }

// 개발자 패널의 '유형별로 풀어 보기' 에서만 쓰는 보기 문제 — 실제 퀴즈 게이트에는 안 나온다
const QUIZ_SAMPLES = {
  mc:    QUIZ_DATA[0],
  short: { t:'short', q:'우리나라의 수도는 어디일까요?', ans:['서울','서울특별시'], why:'서울(서울특별시)이 우리나라의 수도입니다.' },
  multi: { t:'multi', q:'다음 중 짝수를 모두 고르세요.', a:['2','3','4','7','8'], cs:[0,2,4], why:'2로 나누어떨어지는 수가 짝수입니다.' },
  order: { t:'order', q:'작은 수부터 차례대로 누르세요.', a:['12','3','25','8'], ord:[1,3,0,2], why:'3 → 8 → 12 → 25 순서입니다.' },
  match: { t:'match', q:'나라와 수도를 이어 보세요.', pairs:[['한국','서울'],['일본','도쿄'],['프랑스','파리']], why:'서울·도쿄·파리입니다.' }
};

// 번호 배열이 0 ~ n-1 안에 있고 겹치지 않는지
function okIdxList(list, n){
  return Array.isArray(list) && list.length >= 1
      && list.every(i => Number.isInteger(i) && i >= 0 && i < n)
      && new Set(list).size === list.length;
}

// 한 문제가 제대로 된 모양인지 가볍게 확인한다 — 엑셀에서 망가진 줄이 섞여 와도 게임이 죽지 않게.
function validQuizItem(q){
  if(!q || typeof q.q !== 'string' || !q.q.trim()) return false;
  const strs = v => Array.isArray(v) && v.every(s => typeof s === 'string' && s.trim());
  switch(quizType(q)){
    case 'short': return strs(q.ans) && q.ans.length >= 1;
    case 'multi': return strs(q.a) && q.a.length >= 2 && okIdxList(q.cs, q.a.length);
    case 'order': return strs(q.a) && q.a.length >= 2 && okIdxList(q.ord, q.a.length) && q.ord.length >= 2;
    case 'match': return Array.isArray(q.pairs) && q.pairs.length >= 2
                      && q.pairs.every(p => strs(p) && p.length === 2);
    default:      return strs(q.a) && q.a.length >= 2
                      && Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length;
  }
}

// 단답형 비교용 — 공백을 모두 지우고, 전각 글자(Ａ·１)를 반각으로, 영어는 소문자로.
// (royale 과 같은 규칙에 전각 정리만 더했다 — 태블릿 입력기가 전각을 넣는 일이 있다)
function normAnswer(s){
  return String(s == null ? '' : s).normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

// 학생이 낸 답(유형마다 모양이 다르다)이 맞았는지 — 판정은 여기 한 군데에서만 한다.
//   mc: 번호 / short: 글자 / multi: 번호 배열 / order: 번호 배열(누른 순서) / match: {왼쪽 번호: 오른쪽 번호}
function checkQuizAnswer(q, given){
  switch(quizType(q)){
    case 'short': return q.ans.some(a => normAnswer(a) && normAnswer(a) === normAnswer(given));
    case 'multi': {
      const g = [...new Set(given || [])].sort((x, y) => x - y);
      const c = q.cs.slice().sort((x, y) => x - y);
      return g.length === c.length && g.every((v, i) => v === c[i]);
    }
    case 'order': return Array.isArray(given) && given.length === q.ord.length
                      && given.every((v, i) => v === q.ord[i]);
    case 'match': // 오른쪽 글자가 같은 짝이 둘 있어도 맞게 — 번호가 아니라 글자로 비교한다
      return q.pairs.every((p, li) => given && given[li] != null
                                   && q.pairs[given[li]] && q.pairs[given[li]][1] === p[1]);
    default:      return given === q.c;
  }
}

// 정답을 사람이 읽는 글로 — 개발자 패널만 쓴다 (학생 화면에는 정답을 보여 주지 않는다)
function quizAnswerText(q){
  switch(quizType(q)){
    case 'short': return q.ans.join(' 또는 ');
    case 'multi': return q.cs.map(i => q.a[i]).join(', ');
    case 'order': return q.ord.map(i => q.a[i]).join(' → ');
    case 'match': return q.pairs.map(p => p[0] + ' – ' + p[1]).join(' · ');
    default:      return q.a[q.c];
  }
}

// 서버에서 문제 은행을 받아 온다. 실패하거나 비어 있으면 **조용히** 지금 쓰던 것을 그대로 둔다 —
// 퀴즈 게이트는 게임의 핵심 흐름이라 절대 멈추면 안 된다.
async function refreshQuizBank(){
  if(!SAVE.on()) return;
  try{
    // sql/setup.sql 의 striker_quiz_get() 은 { quiz:[...], updated_at } 모양으로 돌려준다
    // (teacher.html 이 올린 시각도 같이 보여 줘야 해서 — 문제 배열만 돌려주지 않는다).
    const r = await SAVE.rpc('striker_quiz_get', {});
    const rows = r && r.quiz;
    if(Array.isArray(rows) && rows.length){
      const clean = rows.filter(validQuizItem);
      if(clean.length) QUIZ_BANK = clean;
    }
  }catch(e){ console.warn('[문제 은행] 서버에서 받아오지 못했습니다 — 기본 문제를 씁니다.', e.message); }
}
refreshQuizBank();   // 파일을 읽자마자 한 번 시도한다 (끝날 때까지 기다리지 않는다 — 안 끝나도 기본 문제로 플레이할 수 있다)

// 이름처럼 사람이 넣은 글자를 화면에 넣을 때는 반드시 거쳐 간다 (< > & 같은 글자 사고 방지)
function esc(t){
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ==========================================================================
   아이템 표 — 상점에서 사고, 화면 맨 위 버튼으로 쓴다.
   slot : 버튼 자리      max : 한 웨이브에 쓸 수 있는 최대 개수
   값은 표에 없다 — itemPrice(키, 격파한 최고 웨이브) 로 계산한다 (CONFIG.priceRate).
   2026-12-07: 수리(소·중·대)를 없애고 '공중급유' 를 '수리' 로, 유도탄1 을 없애고 유도탄3 을 '유도탄' 으로.
               키 이름(refuel·missile3)은 옛 저장과 맞추려고 그대로 두었다.
   ========================================================================== */
const ITEMS = {
  refuel:   { name:'수리',      slot:'refuel',   max:5, desc:'누르면 그 자리에서 HP 50 회복' },
  missile3: { name:'유도탄',    slot:'missile3', max:3, desc:'유도탄 3발을 0.4초 간격으로 · 각 4d' },
  bomb:     { name:'폭탄',      slot:'bomb',     max:3, desc:'화면의 모든 적에게 4d · 적 탄도 전부 지움' },
  nuke:     { name:'원자폭탄',  slot:'nuke',     max:1,
              desc:'화면 한가운데에 투하 — 1초 뒤 모든 적에게 12d(보스는 전체 HP 의 30%) · 적 탄 전부 지움 · 2초 동안 새 적 없음, 남은 적도 못 쏨' }
};

// 버튼 자리 순서 — 화면 맨 위 줄에 이 순서로 놓인다 (1 수리 · 2 유도탄 · 3 폭탄 · 4 원자폭탄 · 5 특수)
const SLOTS = [
  { key:'refuel',   label:'수리',   icon:'＋', hot:'1' },
  { key:'missile3', label:'유도탄', icon:'⋀', hot:'2' },
  { key:'bomb',     label:'폭탄',   icon:'◉', hot:'3' },
  { key:'nuke',     label:'원폭',   icon:'☢', hot:'4' },
  { key:'special',  label:'특수',   icon:'★', hot:'5' }
];

/* ==========================================================================
   기체 — 상점에서 포인트로 사고 자유롭게 바꿔 탄다.
   업그레이드는 기체마다 따로 쌓인다 (사이버제트를 키워도 랩터는 처음부터).
   hp       : 기본 최대 HP            speedMul : 이동 속도 배수 (CONFIG.moveSpeed 기준)
   discount : 업그레이드 가격 할인     special  : 그 기체만 쓰는 특수기능 (없으면 null)
   magnet   : true 면 가까운 동전을 끌어온다 (거리·세기는 CONFIG.magnetRange/Min/Max)
   autoMissile : true 면 유도탄이 저절로 나간다 (CONFIG.autoMissile…)
   autoShield  : true 면 보호막이 없을 때 저절로 생긴다 (CONFIG.autoShieldSec)
   ========================================================================== */
const SHIPS = {
  striker:  { name:'스트라이커', tex:'player',   hp:100, speedMul:1.00, cost:0,    discount:0,
              special:null,      desc:'기본 기체.' },
  cyberjet: { name:'사이버제트', tex:'shipCj',   hp:100, speedMul:1.00, cost:1100, discount:0,
              special:'laser',   desc:'앞으로 뻗는 레이저포를 씁니다.' },
  raptor:   { name:'랩터',       tex:'shipRp',   hp:100, speedMul:1.00, cost:1000, discount:0,
              special:'stealth', desc:'위험할 때 스텔스로 빠져나옵니다.' },
  boramae:  { name:'보라매',     tex:'shipBr',   hp:100, speedMul:1.00, cost:900,  discount:0,
              special:'support', desc:'지원 폭격기 3대를 불러 앞을 지킵니다.' },
  mirage:   { name:'미라주',     tex:'shipMr',   hp:100, speedMul:1.00, cost:1000, discount:0,
              special:'emp',     desc:'EMP 로 적의 사격을 한동안 끊습니다.' },
  mig21:    { name:'미그21',     tex:'shipMg',   hp:100, speedMul:1.00, cost:1000, discount:0,
              special:null,      magnet:true,
              desc:'특수기능이 없는 대신 가까운 동전을 자석처럼 끌어옵니다 (200px 안, 가까울수록 빠르게).' },
  b52:      { name:'B52',        tex:'shipB2',   hp:100, speedMul:1.00, cost:1000, discount:0,
              special:'bomb',
              desc:'특수기능이 폭탄입니다 — 3번(폭탄)을 눌러도 5번(특수)을 눌러도 폭탄이 터집니다. PvP 에서도 한 목숨에 한 번 씁니다.' },
  // 2026-12-17 선생님 요청으로 더한 두 기체
  typhoon:  { name:'타이푼',     tex:'shipTy',   hp:100, speedMul:1.00, cost:1000, discount:0,
              special:'missile', autoMissile:true,
              desc:`${CONFIG.autoMissileSec}초마다 유도탄이 1발씩 저절로 나갑니다. 공격력을 1단계 올릴 때마다 ${CONFIG.autoMissilePerPower}초씩 빨라집니다.` },
  cygnus:   { name:'시그너스',   tex:'shipCg',   hp:100, speedMul:1.00, cost:1000, discount:0,
              special:'repair',  autoShield:true,
              desc:`보호막이 없으면 ${CONFIG.autoShieldSec}초 뒤 1겹이 저절로 생깁니다. 특수기능은 수리 — PvP 에서는 우리 팀 모두를 고칩니다.` }
};

/* 기체 특수기능 — 다 썼을 때(0개)만 웨이브 시작 때 1개 공짜로 채워지고(아래 rechargeSpecial),
   상점에서 더 살 수 있다. 값은 표의 cost 가 아니라 itemPrice('special', …) 로 모두 같다(2026-12-07). */
// slot : 이 아이템 버튼과 같은 기능이라는 뜻 — PvP 에서는 그 번호를 눌러도 특수기능이 나간다 (B52 = 3번 폭탄)
const SPECIALS = {
  laser:   { name:'레이저포',  icon:'≣', max:3,
             desc:'10초간 앞으로 레이저를 쏩니다. 기체를 움직이면 줄처럼 출렁입니다 · 초당 ' + CONFIG.laserMul + 'd' },
  stealth: { name:'스텔스',    icon:'◌', max:3,
             desc:'10초간 모습을 감추고 무적이 됩니다 · 끝나기 2초 전부터 깜빡입니다' },
  support: { name:'지원 요청', icon:'✚', max:3,
             desc:'폭격기 3대가 앞을 막아 주고 같이 싸웁니다 · 공격 1d · 각 2번 맞으면 터집니다' },
  emp:     { name:'EMP',       icon:'⌁', max:3,
             desc:'10초간 적기가 총을 쏘지 못하고 ' + CONFIG.empSlowDiv + '배 느리게 내려옵니다' },
  // B52 — 특수기능 자체가 폭탄이다. 효과는 아이템 폭탄(ITEMS.bomb)과 똑같다(bombBlast 한 함수를 같이 쓴다).
  //   보유 수는 아이템 폭탄과 따로 센다: 3번은 산 폭탄(inv.bomb), 5번은 특수 폭탄(specials.bomb).
  //   값은 다른 특수기능과 같다 — itemPrice("special", …) (2026-12-07).
  bomb:    { name:'폭탄 투하', icon:'◉', max:3, slot:'bomb',
             desc:'화면의 모든 적에게 4d · 적 탄도 전부 지움 · PvP 에서는 상대 팀 전원에게 피해' },
  // 타이푼 — 아이템 유도탄과 똑같이 3발 (launchMissile3 을 같이 쓴다). 보유 수는 따로 센다.
  missile: { name:'유도탄 발사', icon:'⋀', max:3, slot:'missile3',
             desc:'유도탄 3발을 0.4초 간격으로 · 각 ' + CONFIG.missile3Mul + 'd' },
  // 시그너스 — 아이템 수리와 똑같이 회복 (healNow 를 같이 쓴다). 보유 수는 따로 센다.
  repair:  { name:'긴급 수리', icon:'＋', max:3, slot:'refuel',
             desc:`HP ${CONFIG.refuelHeal} 회복 · PvP 에서는 우리 팀 모두가 HP 의 ${CONFIG.pvpRepairMin}~${CONFIG.pvpRepairMax}% 를 회복` }
};

// 기체 특수기능(SPECIALS) 보유 수를 전부 0으로 — 새 특수기능을 더해도 여기 하나만 보면 된다.
// (예전엔 { laser:0, stealth:0, support:0, emp:0 } 을 세 군데에 그대로 박아 둬서,
//  새 특수기능을 추가할 때마다 세 곳을 빠짐없이 고쳐야 했다 — B52 를 더하며 이렇게 바꿨다.)
function zeroSpecials(){
  return Object.fromEntries(Object.keys(SPECIALS).map(k => [k, 0]));
}

// 타이푼의 유도탄이 저절로 나가는 간격(ms) — 공격력 단계가 오를수록 짧아진다 (아무리 빨라도 0.5초)
function autoMissileMs(powerLv){
  return Math.max(500, Math.round((CONFIG.autoMissileSec - powerLv * CONFIG.autoMissilePerPower) * 1000));
}

// 보호막 — 버튼 없이 자동으로 막아 준다. 겹칠수록 바깥에 고리가 하나씩 붙는다.
// 값은 겹 수와 무관하게 itemPrice('shield', …) 하나다(2026-12-07).
const SHIELD = {
  max: 3,
  colors: [0xffc247, 0xa8e34a, 0x3ddc97],  // 노랑 → 연두 → 초록
  scales: [0.95, 1.18, 1.41]
};

// 레벨 lv 을 사는 데 드는 값 (10 단위로 반올림). discount 는 기체별 할인율.
function upgradeCost(key, lv, discount = 0){
  const u = UPGRADES[key];
  return Math.round(u.cost * Math.pow(u.mul, lv) * (1 - discount) / 10) * 10;
}
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ========================== 화면 오버레이(HTML) ========================== */
/* ==========================================================================
   안내 상자 — 2026-12-06 선생님 요청으로 게임 화면 아래 안내문을 모두 지우고,
   필요한 것만 버튼으로 펼쳐 보게 했다.
   HELP_CONTROLS : 타이틀 '조작방법' 버튼   HELP_PVP : PvP 입구 'PvP란' 버튼
   ========================================================================== */
const HELP_CONTROLS = `
  <ul>
    <li><b>이동</b> — <kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> 또는 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>.
      태블릿·휴대폰은 화면 <b>아무 곳이나 누르면 그 자리에 조이스틱</b>이 생깁니다. 조금 밀면 천천히, 멀리 밀면 빠르게 움직입니다.
      멈춤 화면에서 <b>손가락 따라오기</b>로 바꿀 수 있습니다. <b>PvP 는 모두 손가락 따라오기</b>입니다.</li>
    <li><b>발사</b> — 자동입니다. 피하는 데만 집중하세요.</li>
    <li><b>아이템</b> — 화면 맨 위 버튼을 누르거나 숫자 키
      <kbd>1</kbd> 수리 · <kbd>2</kbd> 유도탄 · <kbd>3</kbd> 폭탄 · <kbd>4</kbd> 원자폭탄 · <kbd>5</kbd> 기체 특수기능.
      아이템은 <b>한 웨이브에 최대 개수만큼만</b> 쓸 수 있습니다(다 쓰면 다음 웨이브까지 못 삽니다).</li>
    <li><b>멈춤</b> — <kbd>Space</kbd> 또는 아이템 줄 아래 오른쪽의 멈춤 버튼. 멈춘 화면에서 상점·PvP 로 갈 수 있고, 그때 저장됩니다.</li>
    <li><b>동전</b> — 적을 잡으면 떨어집니다. <b>주워야</b> 포인트가 됩니다.
      가끔 동전 대신 <b>아이템</b>이 떨어지니 놓치지 마세요.</li>
    <li><b>출석 카드</b> — 선생님이 알려 주는 <b>오늘의 출석 코드</b>를 넣으면 카드 5장 중 한 장을 골라 포인트를 받습니다(하루 한 번).</li>
    <li><b>퀴즈</b> — 웨이브를 정리하면 나옵니다. 맞히면 포인트, 퀴즈 화면에서는 숫자 키로 보기를 고릅니다.</li>
  </ul>`;

const HELP_PVP = `
  <ul>
    <li><b>PvP 대전</b>은 친구들과 <b>블루팀 · 레드팀</b>으로 나뉘어 겨루는 대결입니다. 선생님이 방을 열고 팀을 정해 줍니다.</li>
    <li>선생님께 받은 <b>네 자리 번호</b>로 <b>방 들어가기</b>를 누르고 기다리면 경기가 시작됩니다.</li>
    <li>화면은 언제나 <b>우리 팀이 아래, 상대 팀이 위</b>입니다. 3초를 센 뒤 시작하고, 세는 동안은 아무도 다치지 않습니다.</li>
    <li><b>팀라이프</b> — 상대 팀 목숨을 먼저 다 없애면 승리. <b>타임어택</b> — 정한 시간 동안 더 많이 격추한 팀이 승리.</li>
    <li>격추되면 팀 목숨이 하나 줄고 4초 뒤 다시 나옵니다.</li>
    <li>아이템은 쓰지 않습니다. <b>기체 특수기능</b>만 한 목숨에 한 번(<kbd>5</kbd>) 쓸 수 있고(격추된 뒤 다시 태어나면 다시 채워집니다), 업그레이드와 보호막은 그대로 쓰입니다.</li>
    <li><b>시그너스</b>의 수리는 우리 팀 모두의 HP 를 채워 주고, <b>타이푼</b>의 유도탄은 상대를 따라가지만 느려서 피할 수 있어요.</li>
    <li>경기가 끝나면 <b>진 팀도 포인트</b>를 받습니다. 접전일수록 많이 받고, 매너 있게 인사하면 <b>보너스 카드</b>를 받을 수도 있어요.</li>
  </ul>`;

const ui = {
  pvpHelpOpen: false,     // PvP 입구 'PvP란' 상자를 펼쳐 두었는지 (다시 그려도 유지)
  el: document.getElementById('overlay'),
  scoreEl: document.getElementById('hud-score'),
  waveEl: document.getElementById('hud-wave'),
  pointEl: document.getElementById('hud-point'),
  hpBar: document.getElementById('hpbar'),
  hpFill: document.getElementById('hpbar-fill'),
  hpText: document.getElementById('hpbar-text'),
  powerEl: document.getElementById('hud-power'),
  barEl: document.getElementById('itembar'),
  shieldEl: document.getElementById('shield-pips'),
  bossBar: document.getElementById('bossbar'),
  bossFill: document.getElementById('bossbar-fill'),
  keyHandler: null,

  hide(){
    this.el.classList.remove('show','shopmode'); this.el.innerHTML = ''; this.unbindKeys();
    this.gameKeys(true);
  },
  show(html){
    this.el.innerHTML = html; this.el.classList.add('show');
    this.gameKeys(false);        // 입력칸에 WASD·1~5 를 칠 수 있어야 한다
  },

  // 게임의 조작키(WASD · 1~5 · Shift …)를 켜고 끈다.
  // 켜 둔 채로 두면 Phaser 가 그 키들을 가로채(preventDefault) 이름·비밀번호 칸에
  // 글자가 아예 안 들어간다 — 실제로 비밀번호를 못 치는 사고가 있었다.
  //
  // ★ 끌 때도 켤 때도 resetKeys() 로 '눌린 상태' 를 지운다 (2026-12-07, 선생님이 겪은 버그).
  //   꺼 둔 동안(퀴즈·상점·멈춤 화면) 키에서 손을 떼면 Phaser 가 그 keyup 을 버린다.
  //   그러면 화면이 닫히고 다시 켜졌을 때 그 키가 '아직 눌린 것' 으로 남아 기체가 한쪽으로 끝없이 갔다 —
  //   웨이브가 끝나는 순간 ← 나 ↙ 를 누르고 있었으면 그대로 굳었고, 같은 키를 다시 눌렀다 떼야 풀렸다.
  //   켤 때는 꺼 둔 동안 쌓인 키 입력 대기열(manager.queue)도 버린다 — 멈춤 화면에서 Space 로 계속하면
  //   그 Space 가 대기열에 남아 있다가 다음 프레임에 다시 '멈춤' 을 눌러 버렸다.
  gameKeys(on){
    const kb = this.phaserKeys;
    if(!kb) return;
    kb.resetKeys();
    if(on && kb.manager && Array.isArray(kb.manager.queue)) kb.manager.queue.length = 0;
    kb.enabled = on;
    if(on) kb.enableGlobalCapture(); else kb.disableGlobalCapture();
  },
  // 화면을 넘긴 바로 그 키가 새 화면의 버튼까지 눌러 버리지 않게 한 박자 뒤에 붙인다.
  // 엔터로 비밀번호를 확정하면 그 엔터가 타이틀의 '출격' 까지 눌러 버리는 사고가 실제로 있었다.
  bindKeys(fn){
    this.unbindKeys();
    this.keyHandler = fn;
    this.keyBind = setTimeout(() => {
      this.keyBind = null;
      if(this.keyHandler === fn) window.addEventListener('keydown', fn);
    }, 0);
  },
  unbindKeys(){
    if(this.keyBind){ clearTimeout(this.keyBind); this.keyBind = null; }
    if(this.keyHandler){ window.removeEventListener('keydown', this.keyHandler); this.keyHandler = null; }
  },

  setScore(v){ this.scoreEl.textContent = v.toLocaleString(); },
  setWave(v){ this.waveEl.textContent = v; },
  setPoint(v){ this.pointEl.textContent = v.toLocaleString(); },
  pulsePoint(){
    this.pointEl.classList.remove('pulse');
    void this.pointEl.offsetWidth;
    this.pointEl.classList.add('pulse');
  },
  setHp(cur, max, flash){
    const c = Math.max(0, cur), r = c / max;
    this.hpFill.style.width = (r * 100) + '%';
    this.hpText.textContent = `${c} / ${max}`;
    this.hpBar.classList.toggle('warn',   r <= 0.5 && r > 0.25);
    this.hpBar.classList.toggle('danger', r <= 0.25);
    if(flash){
      this.hpBar.classList.remove('hit');
      void this.hpBar.offsetWidth;
      this.hpBar.classList.add('hit');
    }
  },
  setPower(lv, max){
    this.powerEl.innerHTML = '';
    for(let i=1;i<=max;i++){ const d=document.createElement('div'); d.className='pip'+(i<=lv?' on':''); this.powerEl.appendChild(d); }
  },
  // 맨 위 버튼 줄을 그린다. 한 번 그린 뒤에는 숫자와 잠김 상태만 바꾼다.
  buildItemBar(){
    this.barEl.innerHTML = SLOTS.map(sl => `
      <button class="ibtn" type="button" data-slot="${sl.key}"
              ${sl.locked ? `disabled title="${sl.locked}"` : ''}>
        <span class="ikey">${sl.hot}</span>
        <span class="iico">${sl.icon}</span>
        <span class="iname">${sl.label}</span>
        <span class="icount">0</span>
      </button>`).join('');
  },
  // 전투 중에 누르는 버튼 — 손가락이 닿는 순간 바로 반응한다.
  // ★ 한 손가락으로 조이스틱을 잡고 있으면 휴대폰 브라우저가 다른 손가락의 click 을 안 보낸다. 그래서 touchstart 로 받는다.
  //   preventDefault 로 뒤따르는 click 을 막으므로 두 번 눌리지 않는다 (멈춤 화면의 버튼이 같이 눌리는 일도 없다).
  bindTap(b, fn){
    b.onclick = e => { e.preventDefault(); if(!b.disabled) fn(); };
    b.addEventListener('touchstart', e => { e.preventDefault(); if(!b.disabled) fn(); }, { passive:false });
  },
  bindItems(fn){
    this.barEl.querySelectorAll('.ibtn').forEach(b => this.bindTap(b, () => fn(b.dataset.slot)));
  },
  setItems(counts, shieldStacks, special){
    this.barEl.querySelectorAll('.ibtn').forEach(b => {
      const slot = b.dataset.slot;
      const n = counts[slot] || 0;
      let locked = SLOTS.find(s => s.key === slot).locked;
      if(slot === 'special' && special){
        locked = special.locked;
        b.querySelector('.iname').textContent = special.label;
        b.querySelector('.iico').textContent = special.icon;
        b.title = special.locked || '';
      }
      b.querySelector('.icount').textContent = locked ? '–' : n;
      b.classList.toggle('empty', n <= 0);
      b.disabled = !!locked || n <= 0;
    });
    this.shieldEl.innerHTML = Array.from({length: SHIELD.max}, (_, i) =>
      `<i class="${i < shieldStacks ? 'on s' + i : ''}"></i>`).join('');
  },
  // 멈춤 버튼 — 아이템 줄 바로 아래 오른쪽
  buildPauseBtn(fn){
    let b = document.getElementById('pausebtn');
    if(!b){
      b = document.createElement('button');
      b.id = 'pausebtn'; b.className = 'pausebtn'; b.type = 'button';
      b.innerHTML = '<span>II</span>멈춤';
      b.title = '잠시 멈추기';
      document.querySelector('.stage').appendChild(b);
      this.bindTap(b, () => this.onPause());
    }
    this.onPause = fn;
  },
  showPauseBtn(on){
    const b = document.getElementById('pausebtn');
    if(b) b.style.display = on ? 'flex' : 'none';
  },

  // 멈춤 화면 — 여기서 상점이나 PvP 로 갈 수 있다
  pauseMenu(s, h){
    this.show(`
      <div class="card">
        <span class="tag">PAUSE</span>
        <h2>잠시 멈췄습니다</h2>
        <p class="sub">웨이브 ${s.wave} 진행 중 · 보유 <b>${s.points.toLocaleString()} P</b><br>
          지금까지 모은 것은 <b>이미 저장됐습니다.</b></p>
        <button class="btn" id="btn-resume">계속하기</button>
        <div class="subbtns two">
          <button class="btn ghost" id="btn-pshop">상점</button>
          <button class="btn ghost" id="btn-ppvp">PvP 대전${s.pvp ? '' : ' <em>(서버 필요)</em>'}</button>
        </div>
        <button class="btn ghost ctlbtn" id="btn-ctl"></button>
        <p class="savenote ctlnote">손가락으로 터치할 때만 쓰입니다 · PvP 는 모두 손가락 따라오기</p>
        <div class="subbtns"><button class="btn ghost sm" id="btn-ptitle">그만하고 처음 화면으로</button></div>
      </div>`);
    const r = document.getElementById('btn-resume');
    // 계속하기 버튼에 포커스를 주지 않는다 — 스페이스로 멈췄을 때 그 스페이스를 떼는 순간(keyup)
    // 포커스된 버튼이 눌려 바로 다시 시작돼 버린다. 키는 아래 bindKeys 로 받는다.
    r.onclick = () => { this.hide(); h.resume(); };
    // 조작 바꾸기 — 누를 때마다 조이스틱 ↔ 손가락 따라오기
    const ctl = document.getElementById('btn-ctl');
    const drawCtl = () => { ctl.innerHTML = '조작 : <b>' + (SAVE.getCtl() === 'joy' ? '조이스틱' : '손가락 따라오기') + '</b> ⇄'; };
    drawCtl();
    ctl.onclick = () => { SAVE.setCtl(SAVE.getCtl() === 'joy' ? 'follow' : 'joy'); drawCtl(); ctl.blur(); };
    document.getElementById('btn-pshop').onclick  = () => { this.hide(); h.shop(); };
    document.getElementById('btn-ppvp').onclick   = () => { this.hide(); h.pvp(); };
    document.getElementById('btn-ptitle').onclick = () => { this.hide(); h.title(); };
    // Esc · Space · Enter 로 계속하기 (스페이스를 꾹 누르고 있어서 생기는 되풀이 입력은 무시한다)
    this.bindKeys(e => {
      if(e.repeat) return;
      if(e.key === 'Escape' || e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); r.click(); }
    });
  },

  flashItem(slot){
    const b = this.barEl.querySelector(`[data-slot="${slot}"]`);
    if(!b) return;
    b.classList.remove('used'); void b.offsetWidth; b.classList.add('used');
  },
  showBoss(show){ this.bossBar.style.display = show ? 'block' : 'none'; },
  setBoss(ratio){ this.bossFill.style.width = Math.max(0, ratio*100) + '%'; },

  // 조종사 이름 — 같은 이름으로 들어오면 지난번 기록을 이어받는다
  nameEntry(info, onGo){
    const known = (info.names || []).slice(0, 12);
    this.show(`
      <div class="card">
        <span class="tag">PILOT</span>
        <h2>이름을 넣어 주세요</h2>
        <p class="sub">같은 이름으로 다시 들어오면 <b>지난번에 하던 곳에서 이어집니다.</b>
          반과 이름처럼 다른 친구와 겹치지 않게 써 주세요 (12자까지).</p>
        <input class="namein" id="name-in" type="text" maxlength="12" autocomplete="off"
               placeholder="예: 3반 김하늘" value="${esc(info.last || '')}">
        <p class="namemsg" id="name-msg"></p>
        <button class="btn" id="btn-go">확인</button>
        ${known.length ? `<div class="knownwrap">
          <span class="klabel">이 기기에 저장된 이름</span>
          <div class="known">${known.map(n => `<button class="kname" type="button" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
        </div>` : ''}
      </div>`);
    const input = document.getElementById('name-in');
    const msg = document.getElementById('name-msg');
    const go = () => {
      const name = SAVE.norm(input.value);
      if(name.length < 1){ msg.textContent = '이름을 한 글자라도 넣어 주세요.'; input.focus(); return; }
      this.hide(); onGo(name);
    };
    input.focus(); input.select();
    document.getElementById('btn-go').onclick = go;
    this.el.querySelectorAll('.kname').forEach(b => {
      b.onclick = () => { input.value = b.dataset.n; go(); };
    });
    // 이름 칸에서 엔터를 누르면 바로 확인
    this.bindKeys(e => { if(e.key === 'Enter'){ e.preventDefault(); go(); } });
  },

  // 숫자만 들어가게 하고, 엔터를 누르면 확인 버튼을 누른 것으로 친다
  numOnly(el, onEnter){
    el.addEventListener('input', () => {
      const clean = el.value.replace(/[^0-9]/g, '').slice(0, PW_MAX);
      if(el.value !== clean) el.value = clean;
    });
    el.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); onEnter(); } });
  },

  // 이미 기록이 있는 이름 — 비밀번호를 맞혀야 이어받는다
  pwAsk(name, onTry, onBack){
    let tries = 0;
    this.show(`
      <div class="card">
        <span class="tag">PASSWORD</span>
        <h2>${esc(name)} 님, 비밀번호를 넣어 주세요</h2>
        <p class="sub">지난번에 정한 숫자 비밀번호입니다. 다른 친구가 내 기록을 건드리지 못하게 하는 잠금입니다.</p>
        <input class="namein pw" id="pw-in" type="password" inputmode="numeric" maxlength="${PW_MAX}"
               autocomplete="off" placeholder="숫자 ${PW_MIN}~${PW_MAX}자리">
        <p class="namemsg" id="pw-msg"></p>
        <button class="btn" id="btn-pwok">확인</button>
        <div class="subbtns"><button class="btn ghost sm" id="btn-back">이름 다시 넣기</button></div>
      </div>`);
    const input = document.getElementById('pw-in'), msg = document.getElementById('pw-msg');
    const btn = document.getElementById('btn-pwok');
    let busy = false;
    // 서버에 물어보므로 잠깐 기다릴 수 있다. 그동안 버튼을 잠근다.
    const go = async () => {
      if(busy) return;
      busy = true; btn.disabled = true;
      msg.className = 'namemsg wait'; msg.textContent = '확인하는 중…';
      let ok = false;
      try { ok = await onTry(SAVE.normPw(input.value)); } catch(e){ ok = false; }
      if(ok) return;                              // 맞았다 — onTry 가 다음 화면으로 넘어갔다
      busy = false; btn.disabled = false;
      tries++;
      msg.className = 'namemsg';
      msg.textContent = tries >= 3
        ? '또 다릅니다. 선생님께 비밀번호를 물어보세요.'
        : '비밀번호가 다릅니다. 다시 넣어 보세요.';
      input.value = ''; input.focus();
    };
    input.focus();
    this.numOnly(input, go);
    btn.onclick = go;
    document.getElementById('btn-back').onclick = () => { this.hide(); onBack(); };
    this.unbindKeys();                            // 엔터는 입력 칸이 직접 받는다
  },

  // 새로 만들기 / 바꾸기 — 두 번 넣어서 오타를 막는다
  pwMake(name, change, onSet, onBack){
    this.show(`
      <div class="card">
        <span class="tag">PASSWORD</span>
        <h2>${change ? '새 비밀번호를 정해 주세요' : esc(name) + ' 님, 비밀번호를 정해 주세요'}</h2>
        <p class="sub">숫자 <b>${PW_MIN}~${PW_MAX}자리</b>로 정합니다. 다음에 들어올 때 이 번호를 넣어야 이어서 할 수 있습니다.
          <b>다른 곳에서 쓰는 비밀번호는 쓰지 마세요.</b> 잊어버리면 선생님이 알려 줄 수 있습니다.</p>
        <input class="namein pw" id="pw1" type="password" inputmode="numeric" maxlength="${PW_MAX}"
               autocomplete="off" placeholder="숫자 ${PW_MIN}~${PW_MAX}자리">
        <input class="namein pw" id="pw2" type="password" inputmode="numeric" maxlength="${PW_MAX}"
               autocomplete="off" placeholder="한 번 더">
        <p class="namemsg" id="pw-msg"></p>
        <button class="btn" id="btn-pwset">${change ? '바꾸기' : '정했어요'}</button>
        <div class="subbtns"><button class="btn ghost sm" id="btn-back">${change ? '그냥 두기' : '이름 다시 넣기'}</button></div>
      </div>`);
    const a = document.getElementById('pw1'), b2 = document.getElementById('pw2');
    const msg = document.getElementById('pw-msg');
    const go = () => {
      const pw = SAVE.okPw(a.value);
      if(!pw){ msg.textContent = `숫자 ${PW_MIN}~${PW_MAX}자리로 넣어 주세요.`; a.focus(); return; }
      if(pw !== SAVE.normPw(b2.value)){ msg.textContent = '두 번 넣은 번호가 서로 다릅니다.'; b2.value = ''; b2.focus(); return; }
      this.hide(); onSet(pw);
    };
    a.focus();
    this.numOnly(a, () => b2.focus());
    this.numOnly(b2, go);
    document.getElementById('btn-pwset').onclick = go;
    document.getElementById('btn-back').onclick = () => { this.hide(); onBack(); };
    this.unbindKeys();
  },

  // 지금까지 닿아 본 웨이브 중에서 골라 시작한다. 최고 기록은 내려가지 않는다.
  wavePick(best, now, onPick, onBack){
    const cells = [];
    for(let i = 1; i <= best; i++){
      const boss = i % CONFIG.bossEvery === 0;
      cells.push(`<button class="wcell${boss ? ' boss' : ''}${i === now ? ' now' : ''}" data-w="${i}">${i}</button>`);
    }
    this.show(`
      <div class="card">
        <span class="tag">WAVE</span>
        <h2>어느 웨이브부터 할까요</h2>
        <p class="sub">지금까지 닿아 본 <b>웨이브 ${best}</b> 까지 고를 수 있습니다.
          앞 웨이브를 다시 해도 <b>최고 기록은 그대로</b> 남습니다.
          주황색은 보스가 나오는 웨이브입니다. 이미 넘어선 보스를 다시 잡으면
          <b>보스 동전은 ${Math.round(CONFIG.replayBossPts * 100)}%</b> 만 나옵니다.</p>
        <div class="wgrid">${cells.join('')}</div>
        <div class="subbtns"><button class="btn ghost sm" id="btn-back">돌아가기</button></div>
      </div>`);
    this.el.querySelectorAll('.wcell').forEach(b => {
      b.onclick = () => { this.hide(); onPick(+b.dataset.w); };
    });
    document.getElementById('btn-back').onclick = () => { this.hide(); onBack(); };
    this.unbindKeys();
  },

  // 서버에서 기록을 찾는 동안 잠깐 보여 주는 화면
  loading(text){
    this.show(`<div class="card"><span class="tag">LOADING</span><h2>${esc(text)}</h2>
      <p class="sub">인터넷이 느리면 몇 초 걸립니다. 안 되면 이 기기에 저장된 기록으로 시작합니다.</p></div>`);
    this.unbindKeys();
  },

  // 접속 차단 화면 (2026-12-17) — 선생님이 풀어 주면 저절로 이름 입력으로 넘어간다.
  // '다시 확인' 은 기다리지 못하는 학생을 위한 버튼이다. onRetry 가 true 를 돌려주면 다음 화면으로 넘어간 것.
  // why = 'one' 이면 이 학생만 막힌 것 (name 은 그 이름), 아니면 모두 막힌 것
  blocked(onRetry, why, name){
    const one = why === 'one';
    this.show(`
      <div class="card blockcard">
        <span class="tag">LOCKED</span>
        <div class="blockicon">🔒</div>
        <h2>${one ? esc(name) + ' 님은 ' : ''}지금은 접속할 수 없습니다</h2>
        <p class="sub">선생님이 ${one ? '<b>이 이름의</b> ' : ''}접속을 막아 두었습니다. 하던 기록은 저장되었습니다.<br>
          선생님이 풀어 주시면 <b>저절로</b> 다시 들어갈 수 있습니다.</p>
        <p class="namemsg" id="blk-msg"></p>
        <button class="btn ghost" id="btn-blk">다시 확인</button>
      </div>`);
    const btn = document.getElementById('btn-blk'), msg = document.getElementById('blk-msg');
    btn.onclick = async () => {
      btn.disabled = true; msg.className = 'namemsg wait'; msg.textContent = '확인하는 중…';
      let moved = false;
      try { moved = await onRetry(); } catch(e){}
      if(moved) return;
      btn.disabled = false; msg.className = 'namemsg'; msg.textContent = '아직 막혀 있습니다. 선생님이 풀어 주실 때까지 기다려 주세요.';
    };
    this.unbindKeys();
  },

  // 다른 기기에서 같은 이름으로 로그인해서 이 기기가 로그아웃됐을 때 (2026-12-17)
  otherDevice(name, onBack){
    this.show(`
      <div class="card blockcard othercard">
        <span class="tag">LOGOUT</span>
        <div class="blockicon">📱</div>
        <h2>다른 기기에서 로그인했습니다</h2>
        <p class="sub"><b>${esc(name)}</b> 이름으로 다른 기기에서 로그인해서 이 기기는 로그아웃되었습니다.<br>
          기록은 새로 로그인한 기기에서 이어집니다.</p>
        <p class="sub">내가 한 것이 아니라면 다시 로그인해서 비밀번호를 바꾸거나 선생님께 말씀드리세요.</p>
        <button class="btn" id="btn-other">이 기기에서 다시 로그인</button>
      </div>`);
    document.getElementById('btn-other').onclick = () => onBack();
    this.unbindKeys();
  },

  // s.save 가 있으면 이어하기 버튼이 함께 나온다
  title(s, onStart){
    const d = s.save;
    const where = s.where === 'server' ? '학급 서버에 저장됩니다'
                : s.where === 'local'  ? '이 기기에만 저장됩니다' : '저장되지 않습니다';
    const resume = d ? `
      <div class="resume">
        <span class="rlabel">지난 기록</span>
        <div class="stat-row">
          <!-- 2026-12-06 선생님 요청 — '최고'(=WAVE 와 같다)·POINT(아래 '보유 포인트' 와 같다)는 뺐다.
               남은 두 칸은 넓게 써서 큰 SCORE 도 칸 안에 들어온다. -->
          <div class="stat"><div class="label">WAVE</div><div class="value">${d.wave}</div></div>
          <div class="stat wide"><div class="label">SCORE</div><div class="value">${(d.score||0).toLocaleString()}</div></div>
        </div>
      </div>` : '';
    this.show(`
      <div class="card">
        <span class="tag">MISSION BRIEFING</span>
        <div class="headrow">
          <h2>${esc(s.name)} 조종사, 출격 준비</h2>
          <button class="helpbtn" id="btn-help" aria-expanded="false">조작방법</button>
        </div>
        <div class="helpbox" id="help-box" hidden>${HELP_CONTROLS}</div>
        <p class="sub">목숨은 하나, 대신 HP가 있습니다. 적 탄에 맞으면 그 탄만큼, 적 기체에 부딪히면 그 3배가 깎입니다.
          웨이브를 정리하면 퀴즈가 나오고, 맞히면 포인트를 받습니다. ${CONFIG.bossEvery}의 배수 웨이브에는 보스가 나옵니다.</p>
        ${resume}
        <p class="walletline">보유 포인트 <b>${((d && d.points) || 0).toLocaleString()} P</b></p>
        <button class="btn" id="btn-start">${d ? `웨이브 ${d.wave}부터 이어서 출격` : '출격'}</button>
        ${d && (d.best || d.wave) > 1
          ? '<button class="btn ghost pickbtn" id="btn-pick">웨이브 골라서 하기</button>' : ''}
        <div class="subbtns two">
          <button class="btn ghost" id="btn-shop">상점 들르기</button>
          <button class="btn ghost" id="btn-pvp">PvP 대전${s.pvp ? '' : ' <em>(서버 필요)</em>'}</button>
        </div>
        <button class="btn ghost attendbtn" id="btn-attend">🎴 출석 카드 받기${s.pvp ? '' : ' <em>(서버 필요)</em>'}</button>
        <div class="subbtns">
          <button class="btn ghost sm" id="btn-pw">비밀번호 바꾸기</button>
        </div>
        <p class="savenote">진행 상황은 웨이브가 시작될 때마다 자동으로 저장됩니다 · ${where}</p>
        <!-- 기체 그림 저작권 표시 (assets/ 의 그림 — CC BY-SA 3.0 은 출처·라이선스·변경 사실을 밝혀야 한다) -->
        <p class="credit">Ship images: Skorpio, wubitog
          (<a href="https://opengameart.org" target="_blank" rel="noopener">OpenGameArt.org</a>)<br>
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>
          / Resized and recolored.</p>
      </div>`);
    const b = document.getElementById('btn-start');
    b.focus();
    b.onclick = () => { this.hide(); onStart('resume'); };
    const pick = document.getElementById('btn-pick');
    if(pick) pick.onclick = () => { this.hide(); onStart('pick'); };
    document.getElementById('btn-pvp').onclick  = () => { this.hide(); onStart('pvp'); };
    document.getElementById('btn-shop').onclick = () => { this.hide(); onStart('shop'); };
    document.getElementById('btn-pw').onclick = () => { this.hide(); onStart('pw'); };
    document.getElementById('btn-attend').onclick = () => { this.hide(); onStart('attend'); };
    // '이름 바꾸기' 버튼은 2026-12-06 선생님 요청으로 뺐다 (onStart('name') 갈래는 남겨 둔다)
    this.bindHelp('btn-help', 'help-box');
    this.bindKeys(e => { if(e.key===' '||e.key==='Enter'){ e.preventDefault(); b.click(); } });
  },

  /* ================= 출석 카드 (2026-12-17) ================= */

  // 안내만 하는 화면 (코드가 아직 없음 · 서버 없음 · 오류)
  attendMsg(title, text, onBack){
    this.show(`
      <div class="card">
        <span class="tag">ATTENDANCE</span>
        <h2>${esc(title)}</h2>
        <p class="sub">${esc(text)}</p>
        <button class="btn" id="btn-att-out">돌아가기</button>
      </div>`);
    document.getElementById('btn-att-out').onclick = () => { this.hide(); onBack(); };
    this.unbindKeys();
  },

  // 오늘의 코드 넣기. onTry(코드) 는 '' (맞음 — 다음 화면으로 넘어갔다) 또는 안 되는 이유를 돌려준다
  attendCode(onTry, onBack){
    this.show(`
      <div class="card">
        <span class="tag">ATTENDANCE</span>
        <h2>오늘의 출석 코드</h2>
        <p class="sub">선생님이 알려 주신 <b>출석 코드</b>를 넣으면 카드 5장 중 한 장을 고를 수 있습니다. 하루에 한 번만 받을 수 있어요.</p>
        <input class="namein attcode" id="att-in" type="text" maxlength="12" autocomplete="off" placeholder="출석 코드">
        <p class="namemsg" id="att-msg"></p>
        <button class="btn" id="btn-att-ok">확인</button>
        <div class="subbtns"><button class="btn ghost sm" id="btn-att-out">돌아가기</button></div>
      </div>`);
    const input = document.getElementById('att-in'), msg = document.getElementById('att-msg');
    const btn = document.getElementById('btn-att-ok');
    let busy = false;
    const go = async () => {
      if(busy) return;
      const code = normAnswer(input.value);          // 빈칸·전각·대소문자 차이는 무시한다 (단답형과 같은 규칙)
      if(!code){ msg.className = 'namemsg'; msg.textContent = '코드를 넣어 주세요.'; input.focus(); return; }
      busy = true; btn.disabled = true;
      msg.className = 'namemsg wait'; msg.textContent = '확인하는 중…';
      const why = await onTry(code);
      if(!why) return;
      busy = false; btn.disabled = false;
      msg.className = 'namemsg'; msg.textContent = why;
      input.classList.remove('wrong'); void input.offsetWidth; input.classList.add('wrong');
      input.focus(); input.select();
    };
    input.focus();
    // 한글을 조합하는 중(isComposing)의 엔터는 무시한다 — 마지막 글자가 빠진 채 넘어간다
    input.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); go(); } });
    btn.onclick = go;
    document.getElementById('btn-att-out').onclick = () => { this.hide(); onBack(); };
    this.unbindKeys();
  },

  // 카드 다섯 장. d.cards 가 없으면 아직 뒷면 — onPick(번호) 이 결과 { cards, pick, pts } 를 돌려주면 뒤집는다.
  // (뒷면일 때는 서버가 값을 아예 안 보내므로, 화면을 뜯어봐도 무엇이 좋은 카드인지 알 수 없다)
  attendCards(d, onPick, onBack){
    const open = Array.isArray(d.cards);
    const cards = [0, 1, 2, 3, 4].map(i => `
      <button class="bcard attcard${open ? ' open' : ''}${open && d.pick === i ? ' mine' : ''}" data-i="${i}" ${open ? 'disabled' : ''}>
        <span class="bface">${open ? '+' + (+d.cards[i]) : '?'}</span>
        <span class="bwho">${open ? (d.pick === i ? '내 카드' : 'P') : (i + 1) + '번'}</span>
      </button>`).join('');
    this.show(`
      <div class="card">
        <span class="tag">ATTENDANCE</span>
        <h2>${open ? (d.old ? '오늘은 이미 받았습니다' : '출석 카드 공개!') : '카드 한 장을 고르세요'}</h2>
        <p class="sub">${open ? '내일 새 코드로 또 받을 수 있습니다.'
          : '카드 순서는 <b>사람마다 다릅니다</b> — 친구가 고른 번호를 따라 해도 소용없어요. 한 번 고르면 바꿀 수 없습니다.'}</p>
        <div class="bcards">${cards}</div>
        ${open ? `<div class="earn"><b>+${(+d.pts).toLocaleString()} P</b>
          <span class="total">${d.old ? '오늘 받은 출석 포인트' : '보유 포인트에 더했습니다'}</span></div>` : ''}
        <p class="namemsg" id="att-msg"></p>
        <button class="btn${open ? '' : ' ghost'}" id="btn-att-out">${open ? '확인' : '나중에 고르기'}</button>
      </div>`);
    const msg = document.getElementById('att-msg');
    const all = [...this.el.querySelectorAll('.attcard')];
    if(!open) all.forEach(b => {
      b.onclick = async () => {
        all.forEach(x => { x.disabled = true; });      // 두 번 누르지 못하게
        b.classList.add('mine');
        msg.className = 'namemsg wait'; msg.textContent = '카드를 뒤집는 중…';
        const r = await onPick(+b.dataset.i);
        if(!r || !b.isConnected) return;                // 그 사이 다른 화면으로 넘어갔다
        if(r.cards){ this.attendCards(r, onPick, onBack); return; }
        all.forEach(x => { x.disabled = false; });
        b.classList.remove('mine');
        msg.className = 'namemsg'; msg.textContent = r.why;
      };
    });
    document.getElementById('btn-att-out').onclick = () => { this.hide(); onBack(); };
    this.unbindKeys();
  },

  /* ================= PvP ================= */

  // 사람 한 명을 그리는 칩
  pvpChip(p, me, extra){
    const mine = p.name === me ? ' me' : '';
    const off  = p.online ? '' : ' off';
    return `<span class="pchip${mine}${off}">${esc(p.name)}${p.online ? '' : ' <i>끊김</i>'}${extra || ''}</span>`;
  },

  // 서버를 아직 붙이지 않았을 때 — 지금 무엇이 비어 있는지 그대로 보여 준다
  pvpNoServer(onBack){
    const got  = typeof window.STRIKER_SERVER === 'object' && window.STRIKER_SERVER !== null;
    const url  = (SERVER.url || '').trim();
    const key  = (SERVER.key || '').trim();
    const mark = ok => ok ? '<b class="yes">들어 있음</b>' : '<b class="no">비어 있음</b>';
    const peek = v => v ? ' — ' + esc(v.slice(0, 18)) + (v.length > 18 ? '…' : '') : '';
    this.show(`
      <div class="card">
        <span class="tag">PvP</span>
        <h2>서버 설정이 비어 있습니다</h2>
        <p class="sub">PvP 대전은 여러 사람이 같은 방에 모여야 해서 서버가 꼭 필요합니다.
          지금 이 게임이 읽은 값은 아래와 같습니다.</p>
        <div class="resume dim" style="text-align:left">
          <span class="rlabel">지금 읽힌 값</span>
          <ul class="diag">
            <li>설정 파일(<code>config.js</code>) ${got ? '<b class="yes">읽음</b>' : '<b class="no">못 읽음</b>'}</li>
            <li>주소(url) ${mark(url)}${peek(url)}</li>
            <li>키(key) ${mark(key)}${peek(key)}</li>
          </ul>
        </div>
        <div class="resume dim" style="text-align:left">
          <span class="rlabel">고치는 곳</span>
          <p class="roomsub">주소와 키는 <b><code>config.js</code></b> 에 적습니다.
            합본 <code>striker.html</code> 하나만 쓰신다면 그 파일 <b>맨 위</b>에 같은 칸이 있습니다.
            <b><code>game.js</code> 에는 적지 마세요</b> — 새 버전을 받으면 덮어써집니다.</p>
          <ol class="steps">
            <li><code>config.js</code> 의 <code>url</code> 과 <code>key</code> 에 Supabase 주소와
                publishable key 를 따옴표 안에 넣습니다.</li>
            <li>그 파일을 올리고 <b>Ctrl+F5</b> 로 새로고침합니다.</li>
            <li>이 화면을 다시 열어 위 세 줄이 전부 <b class="yes">들어 있음</b> 인지 봅니다.</li>
          </ol>
        </div>
        <p class="savenote">${got
          ? '설정 파일은 읽혔는데 값이 비어 있습니다 — 따옴표 안에 넣으셨는지 확인해 주세요.'
          : '설정 파일을 아예 못 읽었습니다 — <code>config.js</code> 를 <code>game.js</code> 와 같은 곳에 올리셨는지 확인해 주세요.'}</p>
        <button class="btn" id="btn-back">돌아가기</button>
      </div>`);
    const b = document.getElementById('btn-back');
    b.focus();
    b.onclick = () => { this.hide(); onBack(); };
    this.bindKeys(e => { if(e.key===' '||e.key==='Enter'){ e.preventDefault(); b.click(); } });
  },

  // 들어가는 입구 — 방 번호는 보여 주지 않는다. 선생님이 부른 학생에게만 번호를 알려 준다.
  pvpHome(info, h){
    const room = info.room;
    const open = room && room.state === 'lobby';
    const box = room
      ? `<div class="resume${open ? '' : ' dim'}">
           <span class="rlabel">지금 열린 방</span>
           <p class="roomsub">${KINDS[room.kind] ? KINDS[room.kind].name + ' · ' : ''}${PVP.names[room.mode] || ''} ·
             ${open ? '모으는 중 — 선생님께 받은 번호를 넣으세요'
                    : '이미 경기가 시작되어 들어갈 수 없습니다'}</p>
         </div>`
      : `<div class="resume dim">
           <span class="rlabel">지금 열린 방</span>
           <p class="roomsub">아직 선생님이 방을 열지 않았습니다. 잠시 기다려 주세요.</p>
         </div>`;
    this.show(`
      <div class="card">
        <span class="tag">PvP</span>
        <div class="headrow">
          <h2>대전 방</h2>
          <button class="helpbtn" id="btn-pvphelp" aria-expanded="${this.pvpHelpOpen ? 'true' : 'false'}">PvP란</button>
        </div>
        <div class="helpbox" id="pvphelp-box"${this.pvpHelpOpen ? '' : ' hidden'}>${HELP_PVP}</div>
        <p class="sub"><b>학생</b>은 선생님이 알려 준 <b>네 자리 번호</b>를 넣고 들어갑니다.
          <b>선생님</b>은 맨 아래 <b>방 만들기</b> 로 들어가 방을 엽니다.</p>
        ${box}
        <p class="namemsg" id="pvp-msg">${esc(info.msg || '')}</p>
        ${open ? `<button class="btn" id="btn-enter">방 들어가기</button>` : ''}
        <div class="teacherbox">
          <span class="rlabel">선생님이신가요?</span>
          <p class="roomsub">방을 열고 팀을 정하려면 여기로 들어오세요.
            선생님 비밀번호(<code>sql/setup.sql</code> 0단계에서 정한 것)가 필요합니다.</p>
          <button class="btn ghost" id="btn-teacher">방 만들기 (선생님)</button>
        </div>
        <div class="subbtns"><button class="btn ghost sm" id="btn-back">돌아가기</button></div>
      </div>`);
    const enter = document.getElementById('btn-enter');
    if(enter){ enter.focus(); enter.onclick = () => h.code(); }
    document.getElementById('btn-back').onclick = () => h.back();
    document.getElementById('btn-teacher').onclick = () => h.teacher();
    // 이 화면은 1.5초마다 다시 그려질 수 있다 — 펼침 상태를 pvpHelpOpen 에 기억해 두고 되살린다
    this.bindHelp('btn-pvphelp', 'pvphelp-box', open => { this.pvpHelpOpen = open; });
    this.unbindKeys();
  },

  // '조작방법'·'PvP란' 같은 안내 버튼 — 누르면 아래 상자가 펼쳐지고, 다시 누르면 접힌다
  bindHelp(btnId, boxId, onToggle){
    const btn = document.getElementById(btnId), box = document.getElementById(boxId);
    if(!btn || !box) return;
    btn.onclick = () => {
      const open = box.hidden;               // 지금 접혀 있으면 펼친다
      box.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.classList.toggle('on', open);
      if(open){ box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); }
      if(onToggle) onToggle(open);
    };
    if(!box.hidden) btn.classList.add('on');
  },

  // 방 번호 넣기 — '방 들어가기' 를 누르면 나온다
  pvpCodeAsk(msg, h){
    this.show(`
      <div class="card">
        <span class="tag">PvP</span>
        <h2>방 번호를 넣으세요</h2>
        <p class="sub">선생님이 알려 준 <b>네 자리 번호</b>입니다. 번호는 선생님 화면에만 있습니다.</p>
        <input class="namein pw big" id="code-in" inputmode="numeric" autocomplete="off"
               maxlength="4" placeholder="0000">
        <p class="namemsg" id="pvp-msg">${esc(msg || '')}</p>
        <button class="btn" id="btn-code-ok">들어가기</button>
        <div class="subbtns"><button class="btn ghost sm" id="btn-code-back">돌아가기</button></div>
      </div>`);
    const inp = document.getElementById('code-in');
    const ok = document.getElementById('btn-code-ok');
    inp.oninput = () => { inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 4); this.pvpMsg(''); };
    inp.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); ok.click(); } };
    inp.focus();
    ok.onclick = () => {
      const code = inp.value.trim();
      if(code.length !== 4){ this.pvpMsg('네 자리 번호를 넣어 주세요'); inp.focus(); return; }
      h.join(code);
    };
    document.getElementById('btn-code-back').onclick = () => h.back();
    this.unbindKeys();
  },

  // 학생 대기실 — 선생님이 시작할 때까지 기다린다
  pvpLobby(room, me, h){
    const team = n => room.players.filter(p => p.team === n);
    const slots = (n) => {
      const list = team(n);
      const empty = Math.max(0, room.mode - list.length);
      return list.map(p => this.pvpChip(p, me)).join('')
           + Array.from({length: empty}, () => '<span class="pchip empty">비어 있음</span>').join('');
    };
    const mine = room.players.find(p => p.name === me);
    const myTeam = mine ? mine.team : 0;
    // 팀이 정해졌으면 내 팀을 아래쪽에 놓는다 (경기 화면과 같은 배치로 미리 보여 준다)
    const mineT = myTeam || 1, foe = FOE(mineT);
    const waiting = team(0);
    this.show(`
      <div class="card">
        <span class="tag">PvP — ${KINDS[room.kind] ? KINDS[room.kind].name + ' · ' : ''}${PVP.names[room.mode] || ''}</span>
        <h2>${myTeam ? '나는 ' + TEAM[myTeam].name : '팀을 기다리는 중'}</h2>
        <p class="sub">${myTeam
          ? '경기가 시작되면 <b>상대 팀이 위, 우리 팀이 아래</b>에 나옵니다. 창을 닫지 마세요.'
          : '선생님이 팀을 정해 줄 때까지 기다려 주세요.'}<br>
          <b>${KINDS[room.kind] ? KINDS[room.kind].desc : KINDS.life.desc}</b></p>
        <div class="teams">
          <div class="team t${foe}"><span class="tlabel">${TEAM[foe].name} (상대 · 위)</span>
            <div class="chips">${slots(foe)}</div></div>
          <div class="vs">VS</div>
          <div class="team t${mineT}"><span class="tlabel">${TEAM[mineT].name}${myTeam ? ' (우리 · 아래)' : ''}</span>
            <div class="chips">${slots(mineT)}</div></div>
        </div>
        ${waiting.length ? `<div class="waitrow"><span class="tlabel">대기</span>
          <div class="chips">${waiting.map(p => this.pvpChip(p, me)).join('')}</div></div>` : ''}
        <p class="namemsg wait" id="pvp-msg">선생님을 기다리는 중…</p>
        <div class="subbtns"><button class="btn ghost sm" id="btn-leave">방에서 나가기</button></div>
      </div>`);
    document.getElementById('btn-leave').onclick = () => h.leave();
    this.unbindKeys();
  },

  // 선생님 화면 — 방을 열고 팀을 정하고 시작한다
  pvpTeacher(room, h, msg){
    if(!room){
      this.show(`
        <div class="card">
          <span class="tag">PvP — 선생님</span>
          <h2>방 열기</h2>
          <p class="sub">경기 방식을 고르고 인원을 누르면 방이 열립니다.
            <b>방 번호는 선생님 화면에만 보입니다</b> — 대전에 넣을 학생에게만 알려 주세요.</p>
          <div class="kinds">
            ${Object.keys(KINDS).map((k, i) => `
              <button class="btn kind${i === 0 ? ' on' : ''}" data-k="${k}">${KINDS[k].name}</button>`).join('')}
          </div>
          <p class="roomsub" id="kind-desc">${KINDS.life.desc}</p>
          <div class="timerow" id="time-row" style="display:none">
            <label>제한 시간
              <input class="namein pw" id="secs-in" inputmode="numeric" autocomplete="off"
                     maxlength="3" value="${CONFIG.pvpTimeDefault}"> 초</label>
            <p class="roomsub">${CONFIG.pvpTimeMin}~${CONFIG.pvpTimeMax}초 사이로 넣으세요.</p>
          </div>
          <div class="modes">
            <button class="btn mode" data-m="1">1 : 1</button>
            <button class="btn mode" data-m="2">2 : 2</button>
            <button class="btn mode" data-m="3">3 : 3</button>
          </div>
          <p class="namemsg" id="pvp-msg">${esc(msg || '')}</p>
          <div class="subbtns"><button class="btn ghost sm" id="btn-back">돌아가기</button></div>
        </div>`);
      const secsIn = document.getElementById('secs-in');
      const timeRow = document.getElementById('time-row');
      const desc = document.getElementById('kind-desc');
      const picked = () => (this.el.querySelector('.kind.on') || {}).dataset.k || 'life';
      secsIn.oninput = () => { secsIn.value = secsIn.value.replace(/[^0-9]/g, '').slice(0, 3); };
      this.el.querySelectorAll('.kind').forEach(b => {
        b.onclick = () => {
          this.el.querySelectorAll('.kind').forEach(x => x.classList.toggle('on', x === b));
          desc.textContent = KINDS[b.dataset.k].desc;
          timeRow.style.display = b.dataset.k === 'time' ? 'block' : 'none';
        };
      });
      this.el.querySelectorAll('.mode').forEach(b => {
        b.onclick = () => {
          const kind = picked();
          const secs = Phaser.Math.Clamp(+secsIn.value || CONFIG.pvpTimeDefault,
                                         CONFIG.pvpTimeMin, CONFIG.pvpTimeMax);
          h.open(+b.dataset.m, kind, secs);
        };
      });
      document.getElementById('btn-back').onclick = () => h.back();
      this.unbindKeys();
      return;
    }
    const kind = KINDS[room.kind] ? room.kind : 'life';
    const row = p => `
      <div class="prow${p.online ? '' : ' off'}">
        <span class="pname">${esc(p.name)}${p.online ? '' : ' <i>끊김</i>'}</span>
        <span class="pbtns">
          ${[1,2,0].map(t => `<button class="tbtn t${t}${p.team === t ? ' on' : ''}"
             data-n="${esc(p.name)}" data-t="${t}">${TEAM[t].name}</button>`).join('')}
        </span>
      </div>`;
    const n1 = room.players.filter(p => p.team === 1).length;
    const n2 = room.players.filter(p => p.team === 2).length;
    const canStart = n1 > 0 && n2 > 0 && room.state === 'lobby';

    // 이미 경기 중인 방이 남아 있으면 — 고를 거리를 주고, 마음대로 관전으로 넘기지 않는다
    if(room.state === 'playing'){
      this.show(`
        <div class="card">
          <span class="tag">PvP — 선생님 · ${KINDS[room.kind] ? KINDS[room.kind].name + ' · ' : ''}${PVP.names[room.mode] || ''}</span>
          <h2>경기 중인 방이 있습니다</h2>
          <div class="roomcode big">${esc(room.code)}</div>
          <p class="sub">전에 열어 둔 방이 아직 돌아가고 있습니다.
            <b>새로 1:1 · 2:2 · 3:3 을 고르려면 이 방을 먼저 닫아야 합니다.</b></p>
          <div class="tcount"><span class="cb">블루팀 <b>${n1}</b></span> ·
            <span class="cr">레드팀 <b>${n2}</b></span> ·
            대기 <b>${room.players.filter(p => p.team === 0).length}</b>명</div>
          <p class="namemsg" id="pvp-msg">${esc(msg || '')}</p>
          <button class="btn" id="btn-watch">관전하기</button>
          <div class="subbtns two">
            <button class="btn ghost" id="btn-close-room">방 닫고 새로 만들기</button>
            <button class="btn ghost" id="btn-back">돌아가기</button>
          </div>
        </div>`);
      document.getElementById('btn-watch').onclick     = () => h.watch();
      document.getElementById('btn-close-room').onclick = () => h.close();
      document.getElementById('btn-back').onclick      = () => h.back();
      this.unbindKeys();
      return;
    }
    this.show(`
      <div class="card">
        <span class="tag">PvP — 선생님 · ${KINDS[kind].name} · ${PVP.names[room.mode] || ''}</span>
        <h2>학생 모으는 중</h2>
        <div class="codeline">
          <span class="rlabel">대전에 넣을 학생에게만 알려 줄 번호</span>
          <span class="roomcode small">${esc(room.code)}</span>
        </div>
        <p class="sub">${kind === 'time'
            ? `제한 시간 <b>${room.seconds}초</b> · 더 많이 격추한 팀이 이깁니다.`
            : `팀마다 목숨 <b>${room.lives}개</b> · 먼저 0이 되는 팀이 집니다.`}
          들어온 학생을 팀에 넣고 시작을 누르세요. <b>이 창을 닫으면 방이 사라집니다.</b></p>
        <div class="tcount"><span class="cb">블루팀 <b>${n1}</b>/${room.mode}</span> ·
          <span class="cr">레드팀 <b>${n2}</b>/${room.mode}</span> ·
          대기 <b>${room.players.filter(p => p.team === 0).length}</b>명</div>
        <div class="plist">${room.players.length
          ? room.players.map(row).join('')
          : '<p class="roomsub">아직 들어온 학생이 없습니다.</p>'}</div>
        <p class="namemsg" id="pvp-msg">${esc(msg || '')}</p>
        <button class="btn" id="btn-start-match" ${canStart ? '' : 'disabled'}>
          ${room.state === 'playing' ? '경기 중' : '경기 시작'}</button>
        <div class="subbtns">
          <button class="btn ghost sm" id="btn-close-room">방 닫기</button>
          <button class="btn ghost sm" id="btn-back">돌아가기</button>
        </div>
      </div>`);
    this.el.querySelectorAll('.tbtn').forEach(b => {
      b.onclick = () => h.team(b.dataset.n, +b.dataset.t);
    });
    document.getElementById('btn-start-match').onclick = () => h.start();
    document.getElementById('btn-close-room').onclick = () => h.close();
    document.getElementById('btn-back').onclick = () => h.back();
    this.unbindKeys();
  },

  /* ----- 경기 중 화면 위 숫자판 ----- */
  // h.stop() 이 있으면 관전 화면 한가운데에 '경기 중단' 버튼을 단다
  pvpHudShow(spectate, h){
    const stage = document.querySelector('.stage');
    stage.classList.add('pvpmode');
    let el = document.getElementById('pvphud');
    if(!el){
      el = document.createElement('div');
      el.id = 'pvphud'; el.className = 'pvphud';
      stage.appendChild(el);
    }
    // 관전과 플레이는 숫자판 생김새가 다르다 — 들어올 때마다 새로 짠다
    el.innerHTML = spectate
      // 관전: 왼쪽에 블루팀 전원 HP · 가운데 시계와 중단 버튼 · 오른쪽에 레드팀
      ? `<div class="pvtop wide">
           <div class="pvside">
             <span class="pvteam" id="pv-foe"></span>
             <div class="pvlist" id="pv-foelist"></div>
           </div>
           <div class="pvmid">
             <span class="pvclock" id="pv-clock">--:--</span>
             <button class="pvstop" id="pv-stop" type="button">경기 중단</button>
           </div>
           <div class="pvside right">
             <span class="pvteam" id="pv-mine"></span>
             <div class="pvlist" id="pv-minelist"></div>
           </div>
         </div>`
      : `<div class="pvtop">
           <span class="pvteam foe" id="pv-foe"></span>
           <span class="pvclock" id="pv-clock">--:--</span>
           <span class="pvteam mine" id="pv-mine"></span>
         </div>
         <div class="pvlist" id="pv-foelist"></div>`;
    let bot = document.getElementById('pvpfoot');
    if(!bot){
      bot = document.createElement('div');
      bot.id = 'pvpfoot'; bot.className = 'pvpfoot';
      stage.appendChild(bot);
    }
    bot.innerHTML = spectate
      ? `<div class="pvnote" id="pv-note"></div>`
      : `<div class="pvnote" id="pv-note"></div>
         <div class="pvrow2">
           <div class="pvlist" id="pv-minelist"></div>
           <button class="pvsp" id="pv-sp" type="button" style="display:none"></button>
         </div>`;
    const stop = document.getElementById('pv-stop');
    if(stop && h && h.stop) stop.onclick = () => h.stop();
    const sp = document.getElementById('pv-sp');
    if(sp && h && h.special) this.bindTap(sp, () => h.special());
    el.classList.toggle('watching', !!spectate);
    el.style.display = 'block';
    bot.style.display = 'block';
    // 관전(선생님)은 화면을 가로로 눕혀 좌=블루 · 우=레드 로 크게 본다
    stage.classList.toggle('pvpwide', !!spectate);
    document.body.classList.toggle('pvpwide', !!spectate);
    this.pvpNote(spectate ? '관전 중입니다' : '연결하는 중…');
  },

  pvpHudHide(){
    const stage = document.querySelector('.stage');
    if(stage) stage.classList.remove('pvpmode', 'pvpwide');
    document.body.classList.remove('pvpwide');
    ['pvphud', 'pvpfoot'].forEach(id => {
      const el = document.getElementById(id);
      if(el) el.style.display = 'none';
    });
  },

  // def 가 null 이면 숨긴다. used 면 다 쓴 것으로 표시한다.
  pvpSpecialBtn(def, used){
    const b = document.getElementById('pv-sp');
    if(!b) return;
    if(!def){ b.style.display = 'none'; return; }
    b.style.display = '';
    b.disabled = !!used;
    b.innerHTML = `<i>5</i> ${esc(def.name)}${used ? ' <em>다 씀</em>' : ''}`;
  },

  pvpNote(text){
    const el = document.getElementById('pv-note');
    if(el){ el.textContent = text || ''; el.style.display = text ? 'block' : 'none'; }
  },

  pvpHudSet(d){
    // 타임어택은 남은 시간을 거꾸로 세고, 팀라이프는 흐른 시간을 센다
    const mm = Math.floor(d.left / 60), ss = String(d.left % 60).padStart(2, '0');
    const clock = document.getElementById('pv-clock');
    if(clock){
      clock.textContent = `${mm}:${ss}`;
      clock.classList.toggle('low', d.kind === 'time' && d.left <= 20);
    }
    const put = (id, t) => {
      const e = document.getElementById(id);
      if(e){ e.className = 'pvteam ' + TEAM[t].css; e.innerHTML =
        `<b>${TEAM[t].name}</b><i>${d.kind === 'time'
            ? '격추 ' + ((d.kills && d.kills[t]) || 0)
            : '목숨 ' + d.lives[t]}</i>`; }
    };
    // 관전(가로 화면)에서는 왼쪽이 블루, 오른쪽이 레드다
    if(d.spectate){ put('pv-foe', 1); put('pv-mine', 2); }
    else { put('pv-foe', d.foe); put('pv-mine', d.mine); }

    const row = p => `
      <div class="pvrow ${TEAM[p.team].css}${p.alive ? '' : ' out'}">
        <span class="pvn">${esc(p.name)}</span>
        <span class="pvbar"><i style="width:${p.max ? Math.max(0, Math.min(100, p.hp / p.max * 100)) : 0}%"></i></span>
      </div>`;
    // 위쪽에는 상대 팀, 아래쪽에는 우리 팀 — 화면에 선 자리와 같게 둔다
    const fl = document.getElementById('pv-foelist');
    const ml = document.getElementById('pv-minelist');
    const top = d.spectate ? 1 : d.foe, bot = d.spectate ? 2 : d.mine;
    if(fl) fl.innerHTML = d.players.filter(p => p.team === top).map(row).join('');
    if(ml) ml.innerHTML = d.players.filter(p => p.team === bot).map(row).join('');
    if(d.dead) this.pvpNote(d.respawn > 0 ? `격추 — ${d.respawn}초 뒤 다시 출격` : '목숨을 다 썼습니다');
    else if(!d.spectate) this.pvpNote('');
  },

  /* ----- 결과 ----- */
  pvpResult(r, h){
    const title = r.spectate
      ? (r.winner ? TEAM[r.winner].name + ' 승리' : '무승부')
      : (!r.winner ? '무승부' : (r.winner === r.mine ? '이겼습니다!' : '졌습니다'));
    // 관전(선생님) 화면에만 각자 얻은 포인트를 같이 보여 준다 — 학생 화면은 아래 .earn 에 자기 것만 보인다
    const row = p => `
      <div class="pvrow ${TEAM[p.team].css}">
        <span class="pvn">${esc(p.name)}</span>
        ${r.spectate ? `<span class="pvpts">+${(p.pts || 0).toLocaleString()}P</span>` : ''}
        <span class="pvbar"><i style="width:${p.max ? Math.max(0, Math.min(100, p.hp / p.max * 100)) : 0}%"></i></span>
      </div>`;
    this.show(`
      <div class="card">
        <span class="tag">MATCH OVER</span>
        <h2 class="${r.winner ? TEAM[r.winner].css + 'win' : ''}">${esc(title)}</h2>
        ${r.why ? `<p class="sub">${esc(r.why)}</p>` : ''}
        <div class="stat-row">
          <div class="stat"><div class="label">${TEAM[1].name}</div><div class="value">${
            r.kind === 'time' ? ((r.kills && r.kills[1]) || 0) : r.lives[1]}</div></div>
          <div class="stat"><div class="label">${r.kind === 'time' ? '격추' : '남은 목숨'}</div>
            <div class="value sm">vs</div></div>
          <div class="stat"><div class="label">${TEAM[2].name}</div><div class="value">${
            r.kind === 'time' ? ((r.kills && r.kills[2]) || 0) : r.lives[2]}</div></div>
        </div>
        <div class="pvlist still">${r.players.map(row).join('')}</div>
        ${r.spectate ? '' : `
          <div class="earn">
            <b>+${(r.got || 0).toLocaleString()} P</b>
            <span class="total">격차율 ${Math.round((r.prize ? r.prize.diff : 0) * 100)}% ·
              ${r.prize && r.prize.tie ? '무승부' : (r.winner === r.mine ? '이긴 팀' : '진 팀')} 보상</span>
          </div>`}
        ${r.spectate ? `
          <div class="teacherbox grant">
            <span class="rlabel">보너스 카드 선택권</span>
            <p class="roomsub">경기 뒤에 서로 매너 있게 인사한 학생을 골라 주세요.
              고른 학생만 카드를 한 장 뽑습니다. 카드는 얻은 포인트에 5~40% 를 더해 줍니다.</p>
            <div class="plist">${r.players.map(p => `
              <div class="prow">
                <span class="pname ${TEAM[p.team].css}">${esc(p.name)}</span>
                <span class="ppts">+${(p.pts || 0).toLocaleString()}P</span>
                <span class="pbtns"><button class="tbtn gsel" data-n="${esc(p.name)}">선택권</button></span>
              </div>`).join('')}</div>
            <p class="namemsg" id="pvp-msg"></p>
            <button class="btn" id="btn-cards">선택권 주기</button>
          </div>` : ''}
        ${r.spectate ? '' : `<p class="roomsub wait">선생님이 <b>보너스 카드</b>를 나눠 줄 수 있습니다.
          이 화면에서 잠시 기다려 주세요. (선생님이 마치면 저절로 나갑니다)</p>`}
        <button class="btn ghost${r.spectate ? '' : ' sm'}" id="btn-pvp-out">${
          r.spectate ? '보너스카드 없음 — 마치고 방 닫기' : '그냥 나가기'}</button>
      </div>`);
    this.el.querySelectorAll('.gsel').forEach(b => {
      b.onclick = () => b.classList.toggle('on');
    });
    const give = document.getElementById('btn-cards');
    if(give) give.onclick = () => {
      const list = [...this.el.querySelectorAll('.gsel.on')].map(x => x.dataset.n);
      if(!list.length){ this.pvpMsg('카드를 뽑을 학생을 먼저 골라 주세요'); return; }
      h.cards(list);
    };
    const b = document.getElementById('btn-pvp-out');
    if(!give) b.focus();
    b.onclick = () => { this.hide(); (r.spectate ? h.done : h.close)(); };
    this.bindKeys(e => { if(e.key==='Enter' && !r.spectate){ e.preventDefault(); b.click(); } });
  },

  /* ----- 보너스 카드 -----
     다섯 장 모두 같은 뒷면이다. 고른 사람이 전부 고르면 그때 열린다. */
  pvpCards(d, h){
    const picked = Object.keys(d.picks || {});
    const whoOn = i => picked.filter(n => d.picks[n] === i);
    const mine = d.picks[d.me];
    const cards = (d.vals || []).map((v, i) => {
      const who = whoOn(i);
      return `
        <button class="bcard${d.revealed ? ' open' : ''}${mine === i ? ' mine' : ''}"
                data-i="${i}" ${d.can ? '' : 'disabled'}>
          <span class="bface">${d.revealed ? '+' + v + '%' : '?'}</span>
          <span class="bwho">${who.map(n => esc(n)).join('<br>')}</span>
        </button>`;
    }).join('');
    const waiting = (d.list || []).filter(n => d.picks[n] == null);
    this.show(`
      <div class="card">
        <span class="tag">BONUS CARD</span>
        <h2>${d.revealed ? '보너스 카드 공개' : '보너스 카드'}</h2>
        <p class="sub">${d.revealed
          ? '고른 카드가 모두 열렸습니다.'
          : (d.can ? '한 장을 고르세요. 무엇인지는 모두 고른 뒤에 열립니다.'
                   : (d.teacher ? '학생들이 고르는 중입니다.'
                                : '선택권을 받은 학생이 고르는 중입니다.'))}</p>
        <div class="bcards">${cards}</div>
        ${!d.revealed ? `<p class="roomsub">아직 안 고른 학생 —
          <b>${waiting.length ? waiting.map(n => esc(n)).join(' · ') : '없음'}</b></p>` : ''}
        ${d.revealed && !d.teacher && mine != null ? `
          <div class="earn"><b>+${(d.extra || 0).toLocaleString()} P</b>
            <span class="total">경기 보상 ${(d.got || 0).toLocaleString()} P 에
              ${d.vals[mine]}% 를 더 받았습니다 ·
              모두 ${((d.got || 0) + (d.extra || 0)).toLocaleString()} P</span></div>` : ''}
        ${d.teacher && !d.revealed
          ? `<button class="btn" id="btn-reveal">지금 공개하기</button>` : ''}
        ${d.revealed || !d.teacher
          ? `<button class="btn ${d.revealed ? '' : 'ghost'}" id="btn-card-out">${
               d.teacher ? '마치고 방 닫기' : (d.revealed ? '대기실로' : '그냥 나가기')}</button>` : ''}
      </div>`);
    this.el.querySelectorAll('.bcard').forEach(b => {
      b.onclick = () => { if(!b.disabled) h.pick(+b.dataset.i); };
    });
    const rv = document.getElementById('btn-reveal');
    if(rv) rv.onclick = () => h.reveal();
    const out = document.getElementById('btn-card-out');
    if(out) out.onclick = () => { this.hide(); h.done(); };
    this.unbindKeys();
  },

  pvpMsg(text, bad){
    const el = document.getElementById('pvp-msg');
    if(el){ el.textContent = text || ''; el.className = 'namemsg' + (bad ? '' : ' wait'); }
  },

  // 선생님 비밀번호 넣기 (PvP 방을 열 때)
  adminPrompt(onTry, onCancel){
    this.show(`
      <div class="card">
        <span class="tag">PvP — 선생님</span>
        <h2>선생님 비밀번호</h2>
        <p class="sub">서버를 만들 때(<code>sql/setup.sql</code> 0단계) 정한 번호입니다.
          학생 비밀번호가 아닙니다. 이 번호는 어디에도 저장되지 않고, 이 창을 닫으면 잊힙니다.</p>
        <p class="savenote" style="margin:0 0 12px">기억이 안 나시면 Supabase 의 <b>SQL Editor</b> 에서
          <code>select pw from striker_admin;</code> 를 실행하면 지금 번호가 나옵니다.</p>
        <input class="namein" id="adm-pw" type="password" autocomplete="off" placeholder="선생님 비밀번호">
        <p class="namemsg" id="adm-msg"></p>
        <button class="btn" id="adm-ok">들어가기</button>
        <div class="subbtns"><button class="btn ghost sm" id="adm-cancel">돌아가기</button></div>
      </div>`);
    const inp = document.getElementById('adm-pw');
    const msg = document.getElementById('adm-msg');
    const btn = document.getElementById('adm-ok');
    let busy = false;
    const go = async () => {
      if(busy) return;
      busy = true; btn.disabled = true;
      msg.className = 'namemsg wait'; msg.textContent = '확인하는 중…';
      let why = '알 수 없는 이유로 들어가지 못했습니다.';
      try {
        const r = await onTry(inp.value);
        if(r === true) return;                 // 들어갔다 — 화면이 넘어갔다
        if(typeof r === 'string') why = r;
      } catch(e){ why = String(e && e.message || why); }
      busy = false; btn.disabled = false;
      msg.className = 'namemsg'; msg.textContent = why;
      inp.focus(); inp.select();
    };
    inp.focus();
    inp.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); go(); } };
    btn.onclick = go;
    document.getElementById('adm-cancel').onclick = () => { this.hide(); onCancel(); };
    this.unbindKeys();
  },

  // 지금 누가 하고 있는지 화면 위에 작게 띄워 둔다
  setWho(name){
    let el = document.getElementById('who');
    if(!el){
      el = document.createElement('div');
      el.id = 'who'; el.className = 'who';
      document.querySelector('.stage').appendChild(el);
    }
    el.textContent = name || '';
    el.style.display = name ? 'block' : 'none';
  },

  // 짧은 알림 한 줄 (저장 알림 자리를 같이 쓴다)
  toast(text){
    let el = document.getElementById('savetag');
    if(!el){
      el = document.createElement('div');
      el.id = 'savetag'; el.className = 'savetag';
      document.querySelector('.stage').appendChild(el);
    }
    if(this.saveHide) clearTimeout(this.saveHide);
    el.textContent = text;
    el.className = 'savetag show';
    this.saveHide = setTimeout(() => { el.className = 'savetag'; }, 2600);
  },

  // 경기 중단 — 어떻게 끝낼지 고른다
  pvpStopAsk(h){
    this.show(`
      <div class="card">
        <span class="tag">PvP — 경기 중단</span>
        <h2>어떻게 끝낼까요</h2>
        <p class="sub">지금 경기를 멈춥니다. 둘 중 하나를 고르세요.</p>
        <button class="btn" id="btn-stop-award">지금까지로 승패를 가리고 <b>보상 주기</b></button>
        <div class="subbtns">
          <button class="btn ghost sm" id="btn-stop-void">무효로 하고 방 닫기 (보상 없음)</button>
          <button class="btn ghost sm" id="btn-stop-cancel">그냥 계속하기</button>
        </div>
      </div>`);
    document.getElementById('btn-stop-award').onclick  = () => h.award();
    document.getElementById('btn-stop-void').onclick   = () => h.voidIt();
    document.getElementById('btn-stop-cancel').onclick = () => h.cancel();
    this.unbindKeys();
  },

  // 저장 중 / 저장 끝을 오른쪽 아래에 조용히 알려 준다
  saving(on, where){
    let el = document.getElementById('savetag');
    if(!el){
      el = document.createElement('div');
      el.id = 'savetag'; el.className = 'savetag';
      document.querySelector('.stage').appendChild(el);
    }
    if(this.saveHide) clearTimeout(this.saveHide);
    if(on){
      el.textContent = '저장 중…';
      el.className = 'savetag show';
      return;
    }
    el.textContent = where === 'server' ? '서버에 저장했습니다'
                   : where === 'local'  ? '이 기기에 저장했습니다'
                   : where === 'denied' ? '이 이름은 다른 친구가 쓰고 있습니다'
                   : where === 'other'  ? '다른 기기에서 로그인했습니다'
                   : '저장하지 못했습니다';
    el.className = 'savetag show' + (where === 'server' || where === 'local' ? '' : ' bad');
    this.saveHide = setTimeout(() => { el.className = 'savetag'; }, 1800);
  },

  /* 퀴즈 게이트 — 문제 유형(QUIZ_TYPES)마다 답하는 모양이 다르다.
     객관식은 누르는 즉시 판정하고, 나머지 넷은 다 고른 뒤 '제출' 을 눌러야 판정한다.
     맞았는지는 checkQuizAnswer() 한 군데에서만 가린다 — 여기서는 화면만 그린다. */
  quiz(wave, item, earn, onDone){
    const type = quizType(item);
    const keys = ['1','2','3','4','5','6','7','8','9'];     // 숫자키로 보기를 고른다 (9개까지)
    const opt = (t, i, extra) =>
      `<button class="choice${extra || ''}" data-i="${i}"><span class="key">${keys[i] || '·'}</span><span>${esc(t)}</span></button>`;

    // ── 유형마다 다른 '답하는 자리' ──
    let body = '', hint = '';
    if(type === 'short'){
      hint = '답을 직접 써서 제출하세요 (띄어쓰기는 상관없습니다)';
      body = `<div class="qshort">
                <input type="text" id="qa-in" class="qinput" autocomplete="off" maxlength="60" placeholder="여기에 답을 쓰세요">
              </div>`;
    } else if(type === 'multi'){
      hint = '정답을 <b>모두</b> 골라 제출하세요';
      body = `<div class="choices">${item.a.map((t, i) => opt(t, i)).join('')}</div>`;
    } else if(type === 'order'){
      hint = `<b>${item.ord.length}개</b>를 차례대로 누르세요 · 잘못 눌렀으면 그 보기를 다시 누르면 거기서부터 취소됩니다`;
      body = `<div class="choices">${item.a.map((t, i) => opt(t, i)).join('')}</div>`;
    } else if(type === 'match'){
      hint = '왼쪽을 누른 다음 짝이 되는 오른쪽을 누르세요 · 다시 누르면 짝이 풀립니다';
      // 오른쪽은 섞어서 보여 준다 (그대로 두면 줄만 맞춰 누르면 된다)
      const rightOrder = Phaser.Utils.Array.Shuffle(item.pairs.map((p, i) => i));
      body = `<div class="mcols">
                <div class="mcol">${item.pairs.map((p, i) =>
                  `<button class="choice mL" data-l="${i}"><span class="key">·</span><span>${esc(p[0])}</span></button>`).join('')}</div>
                <div class="mcol">${rightOrder.map(r =>
                  `<button class="choice mR" data-r="${r}"><span class="key">·</span><span>${esc(item.pairs[r][1])}</span></button>`).join('')}</div>
              </div>`;
    } else {
      body = `<div class="choices">${item.a.map((t, i) => opt(t, i)).join('')}</div>`;
    }
    const img = (typeof item.img === 'string' && /^https?:\/\//i.test(item.img))
      ? `<img class="qimg" src="${esc(item.img)}" alt="" onerror="this.remove()">` : '';
    const needSubmit = type !== 'mc';

    this.show(`
      <div class="card quizcard">
        <span class="tag">QUIZ GATE — WAVE ${wave}${type !== 'mc' ? ' · ' + QUIZ_TYPES[type] : ''}</span>
        <p class="q">${esc(item.q)}</p>
        ${img}
        ${hint ? `<p class="qhint">${hint}</p>` : ''}
        ${body}
        ${needSubmit ? '<button class="btn qsubmit" id="qa-go" disabled>제출</button>' : ''}
        <div id="verdict-slot"></div>
      </div>`);

    const el = this.el;
    const go = el.querySelector('#qa-go');
    const buttons = [...el.querySelectorAll('.choices .choice')];
    let answered = false;

    // ── 판정이 난 뒤 — 해설·포인트·'계속 진행' (유형과 상관없이 같다) ──
    const finish = (given) => {
      if(answered) return; answered = true;
      const ok = checkQuizAnswer(item, given);
      el.querySelectorAll('.choice, .qinput, #qa-go').forEach(b => { b.disabled = true; });
      if(go) go.style.display = 'none';
      reveal(given, ok);
      const earned = ok ? (earn.quiz != null ? earn.quiz : CONFIG.pointsCorrect) : CONFIG.pointsWrong;
      const e = earn;
      // ★ 틀렸을 때는 정답도 해설도 보여 주지 않는다 (2026-12-17 선생님 요청) — 일부러 틀려서 답을 알아낸 뒤
      //   같은 문제가 다시 나오면 맞히는 길을 막는다. 해설에는 정답이 적혀 있는 일이 많아 같이 감춘다.
      const note = ok ? esc(item.why || '') : '정답은 알려 주지 않습니다. 이 문제는 나중에 다시 나올 수 있으니 다시 생각해 보세요.';
      document.getElementById('verdict-slot').innerHTML =
        `<p class="verdict"><b>${ok ? '정답입니다!' : '아쉬워요.'}</b> ${note}</p>
         <div class="earn">
           이번 웨이브 격추 <b>+${e.wave} P</b> · 퀴즈 ${ok ? '정답' : '오답'} <b>+${earned} P</b>
           <span class="total">보유 포인트 <b>${(e.total + earned).toLocaleString()} P</b></span>
         </div>
         <button class="btn${ok?'':' ghost'}" id="btn-next">계속 진행</button>`;
      const nb = document.getElementById('btn-next');
      nb.focus();
      nb.onclick = () => { this.hide(); onDone(ok); };
      this.bindKeys(ev => { if(ev.key===' '||ev.key==='Enter'){ ev.preventDefault(); nb.click(); } });
    };

    // ── 판정 뒤 색칠 — 학생이 고른 것만 칠한다. 틀렸으면 고른 것 전부를 똑같이 빨강으로 한다
    //    (어느 것이 맞았는지 나눠 칠하면 그것도 정답을 알려 주는 셈이다) ──
    const reveal = (given, ok) => {
      const cls = ok ? 'correct' : 'wrong';
      if(type === 'mc') buttons[given].classList.add(cls);
      else if(type === 'multi' || type === 'order') given.forEach(bi => buttons[bi].classList.add(cls));
      else if(type === 'match'){
        // 짝 색(pc0~4)을 떼고 판정 색만 남긴다 — 둘 다 테두리 색이라 짝 색이 이기면 판정이 안 보인다
        el.querySelectorAll('.mL').forEach(b => { b.className = 'choice mL ' + cls; });
        el.querySelectorAll('.mR').forEach(b => { b.className = 'choice mR ' + cls; });
      } else el.querySelector('#qa-in').classList.add(cls);
    };

    // ── 유형별 조작 ──
    if(type === 'mc'){
      buttons[0].focus();
      buttons.forEach(b => b.onclick = () => finish(+b.dataset.i));
      this.bindKeys(ev => { const i = keys.indexOf(ev.key); if(i >= 0 && i < buttons.length) finish(i); });
      return;
    }

    if(type === 'short'){
      const input = el.querySelector('#qa-in');
      input.focus();
      const sync = () => { go.disabled = !input.value.trim(); };
      input.addEventListener('input', sync);
      // 한글 입력기가 글자를 조합하는 중에 누른 엔터는 무시한다 (마지막 글자가 빠진 채 제출된다)
      input.addEventListener('keydown', ev => {
        if(ev.key === 'Enter' && !ev.isComposing && input.value.trim()){ ev.preventDefault(); finish(input.value); }
      });
      go.onclick = () => { if(input.value.trim()) finish(input.value); };
      return;
    }

    if(type === 'multi'){
      const picked = new Set();
      const toggle = i => {
        if(answered || i < 0 || i >= buttons.length) return;
        if(picked.has(i)) picked.delete(i); else picked.add(i);
        buttons[i].classList.toggle('picked', picked.has(i));
        buttons[i].querySelector('.key').textContent = picked.has(i) ? '✓' : keys[i];
        go.disabled = picked.size === 0;
      };
      buttons.forEach(b => b.onclick = () => toggle(+b.dataset.i));
      go.onclick = () => { if(picked.size) finish([...picked]); };
      this.bindKeys(ev => {
        const i = keys.indexOf(ev.key);
        if(i >= 0) toggle(i);
        else if(ev.key === 'Enter' && picked.size){ ev.preventDefault(); finish([...picked]); }
      });
      return;
    }

    if(type === 'order'){
      let seq = [];
      const draw = () => {
        buttons.forEach((b, i) => {
          const pos = seq.indexOf(i);
          b.classList.toggle('picked', pos >= 0);
          b.querySelector('.key').textContent = pos >= 0 ? String(pos + 1) : '·';
        });
        go.disabled = seq.length !== item.ord.length;
      };
      const press = i => {
        if(answered || i < 0 || i >= buttons.length) return;
        const pos = seq.indexOf(i);
        if(pos >= 0) seq = seq.slice(0, pos);                 // 이미 고른 것 → 거기서부터 취소
        else if(seq.length < item.ord.length) seq.push(i);
        draw();
      };
      draw();
      buttons.forEach(b => b.onclick = () => press(+b.dataset.i));
      go.onclick = () => { if(seq.length === item.ord.length) finish(seq.slice()); };
      this.bindKeys(ev => {
        if(ev.key === 'Enter' && seq.length === item.ord.length){ ev.preventDefault(); finish(seq.slice()); }
      });
      return;
    }

    if(type === 'match'){
      const L = [...el.querySelectorAll('.mL')], R = [...el.querySelectorAll('.mR')];
      const link = {};          // 왼쪽 번호 → 오른쪽 번호
      let active = null;        // 지금 골라 둔 왼쪽 번호
      const draw = () => {
        // 짝마다 같은 번호·같은 색을 붙인다 — 번호는 왼쪽 줄 순서
        L.forEach(b => {
          const li = +b.dataset.l, has = link[li] != null;
          b.className = 'choice mL' + (has ? ' paired pc' + (li % 5) : '') + (active === li ? ' active' : '');
          b.querySelector('.key').textContent = has ? String(li + 1) : '·';
        });
        R.forEach(b => {
          const r = +b.dataset.r;
          const li = Object.keys(link).find(k => link[k] === r);
          b.className = 'choice mR' + (li != null ? ' paired pc' + (li % 5) : '');
          b.querySelector('.key').textContent = li != null ? String(+li + 1) : '·';
        });
        go.disabled = Object.keys(link).length !== item.pairs.length;
      };
      L.forEach(b => b.onclick = () => {
        if(answered) return;
        const li = +b.dataset.l;
        if(link[li] != null){ delete link[li]; active = li; }       // 짝 풀고 다시 고르기
        else active = (active === li ? null : li);
        draw();
      });
      R.forEach(b => b.onclick = () => {
        if(answered) return;
        const r = +b.dataset.r;
        const owner = Object.keys(link).find(k => link[k] === r);
        if(active == null){ if(owner != null){ delete link[owner]; draw(); } return; }
        if(owner != null) delete link[owner];                        // 그 오른쪽을 쓰던 짝은 풀린다
        link[active] = r; active = null;
        draw();
      });
      draw();
      go.onclick = () => { if(Object.keys(link).length === item.pairs.length) finish(Object.assign({}, link)); };
      return;
    }
  },
  /* 상점 — 웨이브 사이에 열린다.
     getState() 로 매번 최신 상태를 받아 다시 그리므로, 사고 나서 화면이 바로 바뀐다. */
  shop(getState, h){
    let draft = getState().spread;      // 슬라이더로 미리 맞춰 보는 값 (아직 산 게 아니다)
    let tab = 'up';                     // 'up' 업그레이드 / 'item' 아이템
    let drawnTab = null;                // 바로 앞에 그렸던 탭 (스크롤을 살릴지 판단한다)
    const render = () => {
      const s = getState();
      // 무언가를 사면 목록을 통째로 다시 그린다. 그때 보고 있던 자리를 기억했다가 되돌려 준다 —
      // 안 그러면 아래쪽 물건을 살 때마다 맨 위로 튕겨 올라간다. 탭을 바꿀 때만 맨 위에서 시작한다.
      const oldBody = this.el.querySelector('.shop-body');
      const keepTop = (oldBody && drawnTab === tab) ? oldBody.scrollTop : 0;
      const rows = Object.keys(UPGRADES).map(key => {
        const u = UPGRADES[key], lv = s.up[key];
        const maxed = lv >= u.max;
        const cost = maxed ? 0 : upgradeCost(key, lv, s.discount);
        const afford = !maxed && s.points >= cost;
        const pips = Array.from({length:u.max}, (_,i) =>
          `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
        const next = maxed ? '' : ` → <b>${u.show(lv + 1)}</b>`;
        return `
          <div class="urow${maxed ? ' maxed' : ''}">
            <span class="uico">${u.icon}</span>
            <span class="uinfo">
              <strong>${u.name} <em>Lv.${lv}</em></strong>
              <span class="udesc">${u.desc}</span>
              <span class="unow">지금 ${u.show(lv)}${next}</span>
              <span class="ulv">${pips}</span>
            </span>
            <button class="buy${afford ? '' : ' no'}" data-k="${key}" ${maxed || !afford ? 'disabled' : ''}>
              ${maxed ? '최대' : cost.toLocaleString() + ' P'}
            </button>
          </div>`;
      }).join('');

      const canSpread = s.bulletCount >= 2;
      const changed = draft !== s.spread;
      const canPay = s.points >= CONFIG.spreadCost;
      const spreadRow = `
        <div class="urow spread${canSpread ? '' : ' off'}">
          <span class="uico">∠</span>
          <span class="uinfo">
            <strong>발사각 <em>${draft}°</em></strong>
            <span class="udesc">${canSpread
              ? `0°면 나란히, ${SPREAD_MAX}°면 좌우로 활짝. 바꿀 때마다 ${CONFIG.spreadCost} P 가 듭니다.`
              : '총알이 2발 이상일 때 조절할 수 있습니다.'}</span>
            <span class="unow">지금 ${s.spread}°${changed ? ` → <b>${draft}°</b>` : ''}</span>
            <input type="range" id="spread-range" min="0" max="${SPREAD_MAX}" step="5"
                   value="${draft}" ${canSpread ? '' : 'disabled'}>
          </span>
          <button class="buy${canPay ? '' : ' no'}" id="spread-buy"
                  ${(!canSpread || !changed || !canPay) ? 'disabled' : ''}>
            ${changed ? CONFIG.spreadCost + ' P' : '그대로'}
          </button>
        </div>`;

      // --- 아이템 탭 ---
      // used = 이번 웨이브에 이미 써 버린 개수. 들고 있는 것 + 쓴 것이 최대치면 이번 웨이브엔 더 못 산다.
      const itemRow = (key, held, max, used, cost, name, desc, cls) => {
        const full = held >= max, spent = !full && held + used >= max;
        const maxed = full || spent;
        const afford = !maxed && s.points >= cost;
        if(used > 0) desc += ` · <b>이번 웨이브에 ${used}개 씀</b>`;
        return `
          <div class="urow${maxed ? ' maxed' : ''}">
            <span class="uico ${cls}">${held}</span>
            <span class="uinfo">
              <strong>${name}</strong>
              <span class="udesc">${desc}</span>
            </span>
            <button class="buy${afford ? '' : ' no'}" data-i="${key}" ${maxed || !afford ? 'disabled' : ''}>
              ${full ? '가득' : spent ? '다음 웨이브에' : cost.toLocaleString() + ' P'}
            </button>
          </div>`;
      };

      const itemRows = Object.keys(ITEMS).map(k => {
        const it = ITEMS[k], held = s.inv[k];
        return itemRow(k, held, it.max, s.usedWave[k] || 0, s.prices[k], it.name,
                       `${it.desc} · 한 웨이브에 최대 ${it.max}개`, 'it-' + it.slot);
      }).join('');
      // 지금 기체의 특수기능도 아이템 탭에서 산다
      let specialRow = '';
      if(s.specialKey){
        const sp = SPECIALS[s.specialKey], held = s.specials[s.specialKey];
        specialRow = itemRow('__special', held, sp.max, s.usedWave.special || 0, s.prices.special,
          `${sp.name} <em class="shipmark">${s.shipName} 전용</em>`,
          `${sp.desc} · 한 웨이브에 최대 ${sp.max}개 · 다 쓰면 다음 웨이브에 1개 공짜`, 'it-special');
      }

      const shieldRow = itemRow('__shield', s.shieldStacks, SHIELD.max, s.usedWave.shield || 0, s.prices.shield, '보호막',
        `다음 피격 1회를 대신 막아 줍니다 · 한 웨이브에 최대 ${SHIELD.max}겹 (노랑 → 연두 → 초록)`, 'it-shield');

      // --- 기체 탭 ---
      const shipRows = Object.keys(SHIPS).map(k => {
        const sh = SHIPS[k], owned = !!s.owned[k], here = k === s.ship;
        const afford = s.points >= sh.cost;
        const sp = sh.special ? SPECIALS[sh.special] : null;
        const lv = Object.values(s.upBy[k]).reduce((a, c) => a + c, 0);
        const btn = here
          ? '<button class="buy" disabled>탑승 중</button>'
          : owned
            ? `<button class="buy ride" data-s="${k}">갈아타기</button>`
            : `<button class="buy${afford ? '' : ' no'}" data-s="${k}" ${afford ? '' : 'disabled'}>${sh.cost.toLocaleString()} P</button>`;
        return `
          <div class="urow ship${here ? ' here' : ''}">
            <span class="uico sh"><img src="" alt="" data-ship="${k}"></span>
            <span class="uinfo">
              <strong>${sh.name}${here ? ' <em>탑승 중</em>' : (owned ? ' <em>보유</em>' : '')}</strong>
              <span class="udesc">${sh.desc}</span>
              <span class="unow">HP ${sh.hp} · 속도 ${Math.round(sh.speedMul * 100)}% ·
                ${sp ? '특수 ' + sp.name
                      : (sh.magnet ? `자석 ${CONFIG.magnetRange}px` : '특수 없음')}${
                  sh.autoMissile ? ` · 유도탄 ${(autoMissileMs(s.upBy[k].power) / 1000).toFixed(1)}초마다` : ''}${
                  sh.autoShield ? ` · 보호막 ${CONFIG.autoShieldSec}초` : ''} · 업그레이드 ${lv}단계</span>
            </span>
            ${btn}
          </div>`;
      }).join('');

      const body = tab === 'up' ? rows + spreadRow
                 : tab === 'item' ? `<p class="shopnote">아이템 값은 <b>격파한 최고 웨이브(${s.cleared})</b>를 따라 오릅니다 ·
                     한 웨이브에 최대 개수만큼만 쓸 수 있고, 다 쓰면 다음 웨이브(또는 재도전)에 다시 살 수 있습니다.</p>`
                                    + itemRows + specialRow + shieldRow
                 : shipRows;

      this.show(`
        <div class="card shop">
          <div class="shop-head">
            <span class="tag">SHOP — ${esc(s.head || ('웨이브 ' + (s.wave + 1) + ' 준비'))}</span>
            <span class="wallet">보유 <b>${s.points.toLocaleString()} P</b></span>
          </div>
          <div class="tabs">
            <button class="tab${tab === 'up' ? ' on' : ''}" data-tab="up">업그레이드</button>
            <button class="tab${tab === 'item' ? ' on' : ''}" data-tab="item">아이템</button>
            <button class="tab${tab === 'ship' ? ' on' : ''}" data-tab="ship">기체</button>
          </div>
          <div class="shop-body">${body}</div>
          <button class="btn" id="btn-next-wave">다음 웨이브로</button>
        </div>`);
      drawnTab = tab;
      const newBody = this.el.querySelector('.shop-body');
      if(newBody && keepTop) newBody.scrollTop = keepTop;

      this.el.querySelectorAll('.tab[data-tab]').forEach(t => {
        t.onclick = () => { tab = t.dataset.tab; render(); };
      });
      this.el.querySelectorAll('.buy[data-i]').forEach(b => {
        b.onclick = () => {
          if(b.disabled) return;
          if(b.dataset.i === '__shield')       h.buyShield();
          else if(b.dataset.i === '__special') h.buySpecial();
          else                                 h.buyItem(b.dataset.i);
          render();
        };
      });
      this.el.querySelectorAll('.buy[data-s]').forEach(b => {
        b.onclick = () => {
          if(b.disabled) return;
          const k = b.dataset.s;
          if(b.classList.contains('ride')) h.switchShip(k); else h.buyShip(k);
          render();
        };
      });
      // 기체 그림은 게임이 만든 텍스처를 그대로 가져다 쓴다
      this.el.querySelectorAll('img[data-ship]').forEach(img => {
        const src = h.shipImage(img.dataset.ship);
        if(src) img.src = src;
      });

      this.el.classList.add('shopmode');   // 상점일 때만 카드 높이를 화면에 맞춘다
      // 업그레이드 버튼만 고른다 — data-i 가 붙은 아이템 버튼까지 덮어쓰면 안 된다
      this.el.querySelectorAll('.buy[data-k]').forEach(b => {
        b.onclick = () => { if(!b.disabled){ h.buy(b.dataset.k); render(); } };
      });
      const sr = document.getElementById('spread-range');
      if(sr) sr.oninput = () => { draft = +sr.value; render(); };
      const sb = document.getElementById('spread-buy');
      if(sb) sb.onclick = () => { if(!sb.disabled && h.buySpread(draft)) render(); };
      const nb = document.getElementById('btn-next-wave');
      nb.onclick = () => { this.hide(); h.close(); };
      this.bindKeys(e => { if(e.key === 'Enter'){ e.preventDefault(); nb.click(); } });
    };
    render();
  },

  /* ----- 개발자 모드: 비밀번호 ----- */
  devPrompt(onOk){
    this.show(`
      <div class="card">
        <span class="tag">DEVELOPER</span>
        <h2>개발자 모드</h2>
        <p class="sub">비밀번호를 넣으면 테스트 화면이 열립니다.</p>
        <input class="devpass" id="dev-pass" type="password" inputmode="numeric"
               autocomplete="off" maxlength="8" placeholder="● ● ● ●">
        <p class="devmsg" id="dev-msg"></p>
        <button class="btn" id="dev-ok">열기</button>
        <button class="btn ghost" id="dev-cancel">닫기</button>
      </div>`);
    const inp = document.getElementById('dev-pass');
    const msg = document.getElementById('dev-msg');
    inp.focus();
    const tryOpen = () => {
      if(inp.value === DEV_PASSWORD){ this.hide(); onOk(); }
      else {
        msg.textContent = '비밀번호가 맞지 않습니다.';
        inp.value = ''; inp.focus();
        inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad');
      }
    };
    document.getElementById('dev-ok').onclick = tryOpen;
    document.getElementById('dev-cancel').onclick = () => { this.hide(); onOk(null); };
    inp.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); tryOpen(); } };
  },

  /* ----- 개발자 모드: 테스트 패널 ----- */
  dev(getState, h){
    const render = () => {
      const s = getState();
      const grp = (title, html) => `<div class="devgrp"><h4>${title}</h4><div class="devrow">${html}</div></div>`;
      const btn = (act, label, arg, on) =>
        `<button class="devbtn${on ? ' on' : ''}" data-act="${act}" data-arg="${arg ?? ''}">${label}</button>`;

      this.show(`
        <div class="card dev">
          <div class="shop-head">
            <span class="tag">DEVELOPER — 테스트 화면</span>
            <span class="wallet">웨이브 <b>${s.wave}</b> · <b>${s.points.toLocaleString()} P</b></span>
          </div>
          <div class="devbody">
            ${grp('포인트', btn('points','+1,000 P',1000) + btn('points','+10,000 P',10000) + btn('points','0 으로',-1))}
            ${grp('아이템', btn('fillItems','전부 가득') + btn('clearItems','전부 비우기') +
                            btn('shield','보호막 3겹',3) + btn('shield','보호막 0',0) +
                            btn('dropItem','아이템 떨어뜨려 보기') + btn('nukeTest','원자폭탄 터뜨려 보기') +
                            btn('usedReset','이번 웨이브 구매 제한 풀기'))}
            ${grp('기체 성능', btn('maxUp','업그레이드 전부 최대') + btn('resetUp','전부 초기화'))}
            ${grp('HP', btn('hp','가득',1) + btn('hp','절반',0.5) + btn('hp','1 만 남기기',0) +
                        btn('god','무적 ' + (s.god ? '끄기' : '켜기'), '', s.god))}
            ${grp('웨이브', btn('wave','이전',-1) + btn('wave','다음',1) +
                            btn('gotoWave','보스1 (5)',5) + btn('gotoWave','보스2 (10)',10) +
                            btn('gotoWave','보스3 (15)',15) + btn('gotoWave','보스4 (20)',20) +
                            btn('gotoWave','새 기종 (6)',6) + btn('gotoWave','새 기종 (11)',11) +
                            btn('clearWave','적 전멸 (웨이브 넘기기)'))}
            ${grp('기체', btn('allShips','전부 보유') +
                          Object.keys(SHIPS).map(k => btn('ride', SHIPS[k].name, k, s.ship === k)).join(''))}
            ${grp('특수기능', btn('fillSpecial','가득 채우기') + btn('useSpecial','지금 써 보기'))}
            ${grp('문제 은행 (' + (QUIZ_BANK === QUIZ_DATA ? '기본 예시 ' + QUIZ_DATA.length + '개'
                                    : '선생님이 올린 것 ' + QUIZ_BANK.length + '개') + ')',
                  btn('quizRefresh','서버에서 다시 불러오기') + btn('quizPeek','문제 하나 뽑아보기') +
                  Object.keys(QUIZ_TYPES).map(t => btn('quizTry', QUIZ_TYPES[t] + ' 풀어 보기', t)).join(''))}
            ${grp('적 소환', Object.keys(ENEMY).map(t =>
                            btn('spawn', ENEMY[t].label, t)).join('') + btn('spawn','보스','boss') +
                            btn('spawnEdge','양쪽 끝에 잡졸'))}
            ${grp('보기', btn('hitbox','판정 상자 ' + (s.hitbox ? '끄기' : '보기'), '', s.hitbox) +
                          btn('shop','상점 열기') + btn('attendTest','출석 카드 화면 (연습)') +
                          btn('joyMouse','마우스로 조이스틱 켜기/끄기'))}
            ${grp('이어하기 (' + (s.saveWhere === 'server' ? '서버 연결됨' : '서버 없음 — 이 기기에만') + ')',
                  btn('saveNow','지금 저장해 보기') + btn('saveWipe','내 저장 지우기') +
                  btn('saveShow','저장된 내용 보기') + btn('startOver','기록 처음부터'))}
            <p class="devnote">개발자 모드에서는 자동 저장이 멈춥니다 — 테스트로 채운 포인트가
              학생 기록에 남지 않게 하기 위한 것입니다. <b>지금 저장해 보기</b>를 누르면 그때만 저장합니다.
              조종사 이름: <b>${esc(s.playerName || '(없음)')}</b> · <b>저장된 내용 보기</b>를 누르면 그 학생의 비밀번호도 보입니다.</p>
          </div>
          <button class="btn" id="dev-close">닫고 계속하기</button>
        </div>`);

      this.el.querySelectorAll('.devbtn').forEach(b => {
        b.onclick = () => {
          // act 가 true 를 돌려주면 그 동작이 화면을 가져간 것이므로 패널을 다시 그리지 않는다
          if(h.act(b.dataset.act, b.dataset.arg) !== true) render();
        };
      });
      document.getElementById('dev-close').onclick = () => { this.hide(); h.close(); };
      this.bindKeys(e => { if(e.key === 'Escape'){ e.preventDefault(); this.hide(); h.close(); } });
    };
    render();
  },

  setDevBadge(on){
    let el = document.getElementById('dev-badge');
    if(on && !el){
      el = document.createElement('div');
      el.id = 'dev-badge'; el.className = 'dev-badge'; el.textContent = 'DEV';
      document.querySelector('.stage').appendChild(el);
    } else if(!on && el){ el.remove(); }
  },

  shotDown(s, onRetry, onShop){
    this.showBoss(false);
    const hint = s.attempt >= 3
      ? '<p class="sub">같은 웨이브에서 자꾸 막히면, 상점에서 수리와 보호막을 챙기고 다시 가 보세요.</p>' : '';
    this.show(`
      <div class="card">
        <span class="tag">SHOT DOWN</span>
        <h2>기체가 격추됐습니다</h2>
        <p class="sub">웨이브 ${s.wave}를 다시 시작합니다. 들고 있던 아이템은 잃었지만 포인트는 그대로입니다.
          <b>다시 가기 전에 상점에서 채워 가세요.</b></p>
        ${hint}
        <div class="stat-row">
          <div class="stat"><div class="label">WAVE</div><div class="value">${s.wave}</div></div>
          <div class="stat"><div class="label">도전</div><div class="value">${s.attempt}번째</div></div>
          <div class="stat"><div class="label">POINT</div><div class="value">${s.points.toLocaleString()}</div></div>
        </div>
        <button class="btn ghost" id="btn-shop">상점 열기</button>
        <button class="btn" id="btn-retry">다시 도전</button>
      </div>`);
    const b = document.getElementById('btn-retry');
    b.focus();
    b.onclick = () => { this.hide(); onRetry(); };
    document.getElementById('btn-shop').onclick = () => { this.hide(); onShop(); };
    this.bindKeys(e => { if(e.key===' '||e.key==='Enter'){ e.preventDefault(); b.click(); } });
  }
};

/* ========================== 배너 ========================== */
ui.banner = function(title, sub){
  const stage = document.querySelector('.stage');
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;left:0;right:0;top:38%;z-index:4;text-align:center;pointer-events:none;'+
    'opacity:0;transition:opacity .3s ease,transform .5s cubic-bezier(.2,.8,.3,1);transform:translateY(10px)';
  d.innerHTML = `<div style="font-family:var(--pixel);font-size:9px;letter-spacing:.24em;color:var(--cyan);
      text-shadow:0 0 14px rgba(53,224,255,.7)">${sub}</div>
    <div style="font-family:var(--display);font-size:30px;margin-top:8px;color:#fff;
      text-shadow:0 0 22px rgba(53,224,255,.6)">${title}</div>`;
  stage.appendChild(d);
  requestAnimationFrame(()=>{ d.style.opacity='1'; d.style.transform='none'; });
  setTimeout(()=>{ d.style.opacity='0'; setTimeout(()=>d.remove(), 400); }, 1300);
};

/* ========================== 스프라이트 생성(그림 파일 없이 코드로) ========================== */
function buildTextures(scene){
  const g = scene.make.graphics({ x:0, y:0, add:false });
  const poly = (color, pts) => { g.fillStyle(color,1); g.fillPoints(pts.map(p=>({x:p[0],y:p[1]})), true); };
  // 아이템 공통 틀: 둥근 네모 배경 + 글리프
  const chip = (color, glyph) => {
    g.clear();
    g.fillStyle(color,.28); g.fillRoundedRect(0,0,26,26,7);
    g.fillStyle(color,1);   g.fillRoundedRect(3,3,20,20,5);
    glyph();
  };

  // 플레이어 기체 44x48
  g.clear();
  poly(COL.deep,   [[2,42],[14,16],[14,44]]);
  poly(COL.deep,   [[42,42],[30,16],[30,44]]);
  g.fillStyle(COL.amber,1); g.fillRect(15,40,4,7); g.fillRect(25,40,4,7);
  poly(COL.cyan,   [[22,0],[31,20],[29,44],[15,44],[13,20]]);
  poly(COL.white,  [[22,5],[26,24],[18,24]]);
  g.fillStyle(COL.white,.8); g.fillRect(13,26,3,10); g.fillRect(28,26,3,10);
  g.generateTexture('player',44,48);

  // 사이버제트 44x48 — 얇고 날카로운 보라빛 쐐기
  g.clear();
  poly(0x3a2a6b, [[6,44],[18,14],[18,46]]);
  poly(0x3a2a6b, [[38,44],[26,14],[26,46]]);
  g.fillStyle(COL.cyan,1); g.fillRect(17,41,4,7); g.fillRect(23,41,4,7);
  poly(COL.violet, [[22,0],[29,22],[27,46],[17,46],[15,22]]);
  poly(0xe6d6ff,  [[22,6],[25,26],[19,26]]);
  g.fillStyle(COL.cyan,.9); g.fillRect(14,28,2,12); g.fillRect(28,28,2,12);
  g.generateTexture('shipCj',44,48);

  // 랩터 44x48 — 넓게 펼친 날개, 창백한 하늘빛
  g.clear();
  poly(0x2b4a66, [[0,30],[16,18],[16,40]]);
  poly(0x2b4a66, [[44,30],[28,18],[28,40]]);
  g.fillStyle(COL.cyan,1); g.fillRect(16,42,5,6); g.fillRect(23,42,5,6);
  poly(0xcfe9ff, [[22,0],[30,18],[30,44],[14,44],[14,18]]);
  poly(COL.cyan, [[22,5],[26,20],[18,20]]);
  g.fillStyle(0x2b4a66,1); g.fillRect(13,24,18,3); g.fillRect(16,32,12,3);
  g.generateTexture('shipRp',44,48);

  // 보라매 44x48 — 두껍고 둔한 강철빛 중폭격기
  g.clear();
  poly(0x4a5570, [[2,26],[14,12],[14,44]]);
  poly(0x4a5570, [[42,26],[30,12],[30,44]]);
  g.fillStyle(COL.amber,1); g.fillRect(14,42,6,6); g.fillRect(24,42,6,6);
  poly(COL.steel, [[22,0],[32,16],[32,46],[12,46],[12,16]]);
  poly(0x2b3448, [[22,4],[28,18],[16,18]]);
  g.fillStyle(COL.amber,1); g.fillCircle(22,26,5);
  g.fillStyle(0x2b3448,1); g.fillRect(12,32,20,4); g.fillRect(15,38,14,3);
  g.generateTexture('shipBr',44,48);

  // 미라주 44x48 — 삼각 날개, 분홍빛
  g.clear();
  poly(0x6b1038, [[1,46],[22,8],[43,46]]);
  g.fillStyle(COL.magenta,1); g.fillRect(16,42,4,6); g.fillRect(24,42,4,6);
  poly(COL.magenta, [[22,0],[34,42],[10,42]]);
  poly(0xffd6e6, [[22,8],[27,30],[17,30]]);
  g.fillStyle(0x6b1038,1); g.fillRect(8,40,28,3);
  g.generateTexture('shipMr',44,48);

  // 미그21 44x48 — 긴 원뿔 기수에 삼각 날개, 은회색 + 붉은 별
  g.clear();
  poly(0x5d6b82, [[1,45],[18,17],[18,46]]);              // 왼 삼각 날개
  poly(0x5d6b82, [[43,45],[26,17],[26,46]]);             // 오른 삼각 날개
  g.fillStyle(COL.cyan,.75); g.fillRect(10,41,6,2); g.fillRect(28,41,6,2);   // 날개 끝 표시
  g.fillStyle(COL.amber,1); g.fillRect(19,43,6,5);        // 꼬리 불꽃
  poly(COL.steel, [[22,0],[28,16],[28,46],[16,46],[16,16]]);   // 동체
  poly(0x8fa3c9, [[22,2],[25,14],[19,14]]);               // 기수
  g.fillStyle(0xcfe0ff,.95); g.fillRect(19,18,6,7);       // 조종석
  g.fillStyle(COL.red,1);                                  // 붉은 별 대신 작은 마름모
  g.fillPoints([{x:22,y:28},{x:26,y:33},{x:22,y:38},{x:18,y:33}], true);
  g.fillStyle(0x5d6b82,1); g.fillRect(14,40,16,3);
  g.generateTexture('shipMg',44,48);

  // B52 44x48 — 다른 기체처럼 뒤로 꺾이지 않고 넓게 일자로 뻗은 날개, 올리브빛 철갑의 커다란 폭격기
  g.clear();
  poly(0x3f4d36, [[0,24],[10,18],[34,18],[44,24],[38,30],[6,30]]);           // 넓은 일자 날개
  g.fillStyle(0x2b3448,1); g.fillRect(6,20,6,8); g.fillRect(32,20,6,8);      // 날개에 박힌 엔진 포드 2개
  g.fillStyle(COL.amber,1); g.fillRect(16,42,4,6); g.fillRect(24,42,4,6);    // 꼬리 불꽃
  poly(COL.steel, [[22,0],[28,14],[28,46],[16,46],[16,14]]);                 // 길쭉한 동체
  poly(0x3f4d36, [[22,4],[25,16],[19,16]]);                                  // 기수
  g.fillStyle(0xcfe0ff,.95); g.fillRect(18,18,8,6);                          // 조종석
  g.fillStyle(0x3f4d36,1); g.fillRect(17,40,10,3);                          // 꼬리 보강
  g.generateTexture('shipB2',44,48);

  // 타이푼 44x48 — 앞에 작은 귀날개(카나드), 뒤에 큰 삼각 날개. 남회색 + 주황 (2026-12-17)
  g.clear();
  poly(0x34507a, [[0,42],[16,16],[28,16],[44,42],[34,45],[10,45]]);          // 큰 삼각 날개
  poly(COL.orange, [[10,17],[17,9],[17,16]]);                                // 왼 귀날개
  poly(COL.orange, [[34,17],[27,9],[27,16]]);                                // 오른 귀날개
  g.fillStyle(COL.white,1); g.fillRect(6,30,3,11); g.fillRect(35,30,3,11);   // 날개 밑 유도탄 두 발
  g.fillStyle(COL.amber,1); g.fillRect(16,43,5,5); g.fillRect(23,43,5,5);    // 꼬리 불꽃
  poly(0x7f9cc9, [[22,0],[28,16],[29,45],[15,45],[16,16]]);                  // 동체
  poly(0xcfe0ff, [[22,5],[25,17],[19,17]]);                                  // 조종석
  g.fillStyle(COL.orange,1); g.fillRect(16,34,12,3);                         // 주황 띠
  g.generateTexture('shipTy',44,48);

  // 시그너스 44x48 — 백조처럼 긴 목과 활짝 편 흰 날개, 가슴에 초록 보호막 장치 (2026-12-17)
  g.clear();
  poly(0x9fb4d6, [[0,20],[14,22],[18,42],[8,38]]);                           // 왼 날개 깃
  poly(0x9fb4d6, [[44,20],[30,22],[26,42],[36,38]]);                         // 오른 날개 깃
  poly(COL.white, [[1,16],[17,22],[17,34],[10,31]]);                         // 왼 날개
  poly(COL.white, [[43,16],[27,22],[27,34],[34,31]]);                        // 오른 날개
  g.fillStyle(COL.cyan,1); g.fillRect(17,43,4,5); g.fillRect(23,43,4,5);     // 꼬리 불꽃
  poly(COL.white, [[22,0],[25,10],[25,20],[29,30],[27,45],[17,45],[15,30],[19,20],[19,10]]);   // 긴 목과 몸통
  poly(COL.amber, [[22,0],[24,7],[20,7]]);                                   // 부리
  g.fillStyle(0x2b4a66,1); g.fillRect(20,11,4,6);                            // 조종석
  g.fillStyle(COL.good,1); g.fillCircle(22,31,4);                            // 보호막 장치
  g.generateTexture('shipCg',44,48);

  // 지원 폭격기(아군) 40x30
  g.clear();
  poly(0x1f5f4a, [[0,14],[8,4],[32,4],[40,14],[34,22],[6,22]]);
  poly(COL.good,  [[20,0],[33,10],[31,26],[9,26],[7,10]]);
  g.fillStyle(0xffffff,1); g.fillRect(17,8,6,6);
  g.fillStyle(COL.amber,1); g.fillRect(9,24,5,5); g.fillRect(26,24,5,5);
  g.generateTexture('ally',40,30);

  // 잡졸 36x34
  g.clear();
  poly(0x7a1038, [[0,10],[10,0],[26,0],[36,10],[30,16],[6,16]]);
  poly(COL.magenta,[[18,34],[32,14],[26,2],[10,2],[4,14]]);
  g.fillStyle(0xffd6e6,1); g.fillRect(15,7,6,6);
  g.generateTexture('grunt',36,34);

  // 위버 42x30
  g.clear();
  poly(0x4a1d8a, [[0,6],[8,0],[34,0],[42,6],[36,14],[6,14]]);
  poly(COL.violet,[[21,30],[38,10],[30,3],[12,3],[4,10]]);
  g.fillStyle(0xe6d6ff,1); g.fillCircle(21,10,4);
  g.generateTexture('weaver',42,30);

  // 중장갑 58x46
  g.clear();
  poly(0x8a3312, [[0,8],[12,0],[46,0],[58,8],[50,20],[8,20]]);
  poly(COL.orange,[[29,46],[52,20],[44,6],[14,6],[6,20]]);
  g.fillStyle(0x2b1206,1); g.fillRect(8,20,10,12); g.fillRect(40,20,10,12);
  g.fillStyle(COL.amber,1); g.fillCircle(29,18,6);
  g.generateTexture('tank',58,46);

  // 쾌속정(돌진형) 28x40 — 가늘고 긴 붉은 창
  g.clear();
  poly(0x8a1f1f, [[2,6],[14,0],[26,6],[22,18],[6,18]]);
  poly(COL.red,   [[14,40],[24,16],[18,4],[10,4],[4,16]]);
  g.fillStyle(0xffd9d9,1); g.fillRect(12,8,4,9);
  g.fillStyle(COL.amber,1); g.fillRect(11,0,6,4);
  g.generateTexture('scout',28,40);

  // 폭격기 72x48 — 넓고 둔한 강철빛 기체
  g.clear();
  poly(0x53617d, [[0,12],[16,2],[56,2],[72,12],[62,26],[10,26]]);
  poly(COL.steel, [[36,48],[60,26],[52,8],[20,8],[12,26]]);
  g.fillStyle(0x232c3f,1); g.fillRect(14,26,12,14); g.fillRect(46,26,12,14);
  g.fillStyle(COL.red,1);  g.fillRect(16,38,8,4);  g.fillRect(48,38,8,4);
  g.fillStyle(0x0f1522,1); g.fillRect(28,14,16,10);
  g.fillStyle(COL.amber,1); g.fillRect(31,16,10,6);
  g.generateTexture('bomber',72,48);

  // 요격기 46x40 — 날카로운 화살촉 + 양쪽 앞날개 (2026-12-07)
  g.clear();
  poly(0x8a5a12, [[0,8],[10,0],[18,10],[28,10],[36,0],[46,8],[38,22],[8,22]]);
  poly(COL.amber, [[23,40],[36,18],[30,4],[16,4],[10,18]]);
  g.fillStyle(0x2a1a05,1); g.fillRect(6,20,6,10); g.fillRect(34,20,6,10);
  g.fillStyle(COL.red,1);  g.fillRect(7,28,4,4);  g.fillRect(35,28,4,4);
  g.fillStyle(0xfff1c2,1); g.fillRect(20,10,6,10);
  g.generateTexture('hunter',46,40);

  // 건십 90x60 — 폭격기보다 크고 붉은 중무장 기체 (2026-12-07)
  g.clear();
  poly(0x6a0f24, [[0,16],[20,2],[70,2],[90,16],[78,34],[12,34]]);
  poly(COL.crimson, [[45,60],[74,32],[64,8],[26,8],[16,32]]);
  g.fillStyle(0x240611,1); g.fillRect(14,32,14,16); g.fillRect(62,32,14,16);
  g.fillStyle(COL.amber,1); g.fillRect(17,44,8,5); g.fillRect(65,44,8,5);
  g.fillStyle(0x1a0510,1); g.fillCircle(45,26,11);
  g.fillStyle(COL.amber,1); g.fillCircle(45,26,6);
  g.fillStyle(COL.white,1); g.fillRect(43,40,4,12);
  g.generateTexture('gunship',90,60);

  // 보스 200x150
  g.clear();
  poly(0x7a1038, [[4,40],[28,30],[36,90],[10,106]]);
  poly(0x7a1038, [[196,40],[172,30],[164,90],[190,106]]);
  poly(0x5c0f26, [[16,18],[52,2],[148,2],[184,18],[196,50],[4,50]]);
  poly(COL.crimson,[[100,148],[168,84],[176,34],[24,34],[32,84]]);
  g.fillStyle(0x2b0410,1);
  g.fillRect(52,96,16,30); g.fillRect(132,96,16,30);
  g.fillRect(84,120,32,22);
  g.fillStyle(COL.magenta,1);
  g.fillRect(52,120,16,7); g.fillRect(132,120,16,7);
  g.fillStyle(0xffffff,.12);
  g.fillRect(30,58,140,4); g.fillRect(44,74,112,3);
  g.fillStyle(0x2b0410,1); g.fillCircle(100,58,25);
  g.fillStyle(COL.amber,1); g.fillCircle(100,58,19);
  g.fillStyle(COL.white,1); g.fillCircle(100,58,9);
  g.fillStyle(COL.amber,1); g.fillCircle(24,52,7); g.fillCircle(176,52,7);
  g.generateTexture('boss',200,150);

  // 내 탄
  g.clear();
  g.fillStyle(COL.cyan,.55); g.fillRoundedRect(0,0,8,20,4);
  g.fillStyle(COL.white,1);  g.fillRoundedRect(2,2,4,16,2);
  g.generateTexture('pbullet',8,20);

  // 유도 미사일 14x26 (위를 향한 모양)
  g.clear();
  poly(COL.violet, [[2,26],[2,16],[7,10]]);
  poly(COL.violet, [[12,26],[12,16],[7,10]]);
  g.fillStyle(COL.white,1); g.fillRoundedRect(4,2,6,22,3);
  poly(COL.violet, [[7,0],[11,8],[3,8]]);
  g.fillStyle(COL.amber,1); g.fillRect(5,22,4,4);
  g.generateTexture('missile',14,26);

  // 적 탄
  g.clear();
  g.fillStyle(COL.magenta,.5); g.fillCircle(7,7,7);
  g.fillStyle(COL.magenta,1);  g.fillCircle(7,7,4.5);
  g.fillStyle(0xffe0ec,1);     g.fillCircle(7,7,2);
  g.generateTexture('ebullet',14,14);

  // 파티클
  g.clear(); g.fillStyle(0xffffff,1); g.fillCircle(5,5,5);
  g.generateTexture('spark',10,10);

  // 보호막 / 폭탄 충격파
  // 보호막 고리는 흰색으로 구워야 한다 — 색은 겹마다 setTint 로 입히는데,
  // 바탕이 하늘색이면 노랑을 입혀도 초록으로 섞여 버린다.
  g.clear();
  g.lineStyle(3,0xffffff,.95); g.strokeCircle(40,40,36);
  g.lineStyle(9,0xffffff,.18); g.strokeCircle(40,40,36);
  g.generateTexture('shield',80,80);

  g.clear();
  g.lineStyle(4,COL.white,.95); g.strokeCircle(40,40,35);
  g.lineStyle(12,COL.red,.3);   g.strokeCircle(40,40,33);
  g.generateTexture('ring',80,80);

  // 아이템 4종
  chip(COL.amber, () => {   // P — 화력
    g.fillStyle(0x2b1a00,1);
    g.fillRect(9,7,4,12); g.fillRect(9,7,8,4); g.fillRect(9,11,8,4); g.fillRect(13,7,4,8);
  });
  g.generateTexture('pow',26,26);

  chip(0x3ddc97, () => {    // + — 목숨
    g.fillStyle(0x04231a,1); g.fillRect(11,7,4,12); g.fillRect(7,11,12,4);
  });
  g.generateTexture('heal',26,26);

  chip(COL.violet, () => {  // ▲ — 유도 미사일
    g.fillStyle(0x1a0733,1);
    g.fillPoints([{x:13,y:6},{x:18,y:17},{x:8,y:17}], true);
    g.fillRect(11,17,4,3);
  });
  g.generateTexture('msl',26,26);

  chip(COL.red, () => {     // ● — 폭탄
    g.fillStyle(0x2b0606,1); g.fillCircle(13,15,6);
    g.fillRect(12,5,2,5); g.fillRect(14,4,4,2);
  });
  g.generateTexture('bomb',26,26);

  // 떨어지는 아이템 5종 (2026-12-06) — 동전 대신 가끔 나온다. 'drop_' + 아이템 이름
  chip(COL.good, () => {    // + — 공중급유
    g.fillStyle(0x04231a,1); g.fillRect(11,6,4,14); g.fillRect(6,11,14,4);
  });
  g.generateTexture('drop_refuel',26,26);
  chip(COL.red, () => {     // ● — 폭탄
    g.fillStyle(0x2b0606,1); g.fillCircle(13,15,6);
    g.fillRect(12,5,2,5); g.fillRect(14,4,4,2);
  });
  g.generateTexture('drop_bomb',26,26);
  chip(COL.violet, () => {  // ▲▲▲ — 유도탄
    g.fillStyle(0x1a0733,1);
    [6,13,20].forEach(cx => g.fillPoints([{x:cx,y:7},{x:cx+3,y:16},{x:cx-3,y:16}], true));
    g.fillRect(5,17,16,2);
  });
  g.generateTexture('drop_missile3',26,26);
  chip(COL.amber, () => {   // ◯ — 보호막
    g.lineStyle(3,0x2b1a00,1); g.strokeCircle(13,13,6.5);
    g.fillStyle(0x2b1a00,1); g.fillCircle(13,13,2);
  });
  g.generateTexture('drop_shield',26,26);
  chip(COL.amber, () => {   // ☢ — 원자폭탄 (2026-12-07 부터 떨어진다)
    g.fillStyle(0x2b1a00,1); g.fillCircle(13,13,2.4);
    [0, 2.094, 4.189].forEach(a => { g.beginPath(); g.slice(13, 13, 8, a - 0.5, a + 0.5, false); g.fillPath(); });
  });
  g.generateTexture('drop_nuke',26,26);

  // 원자폭탄 (2026-12-07) — 뚱뚱한 몸통 + 꼬리날개. 위가 머리로 그리고 떨어질 때 180° 돌린다.
  g.clear();
  g.fillStyle(0x3d4a5c,1); g.fillRect(14,2,4,8); g.fillRect(6,2,20,4);           // 꼬리날개
  g.fillStyle(0x6b7d95,1); g.fillEllipse(16,26,22,38);                            // 몸통
  g.fillStyle(0x8fa2bb,1); g.fillEllipse(12,22,6,20);                             // 반짝임
  g.fillStyle(COL.amber,1); g.fillRect(6,24,20,4);                                // 노란 띠
  g.fillStyle(0x2b1a00,1); g.fillCircle(16,26,1.6);
  g.generateTexture('nuke',32,46);
  // 버섯구름 기둥 — 아래가 넓고 위로 갈수록 가늘다 (origin 아래 가운데)
  g.clear();
  g.fillStyle(0xff9a3d,.85); g.fillPoints([{x:14,y:0},{x:46,y:0},{x:60,y:200},{x:0,y:200}], true);
  g.fillStyle(0xffe08a,.9);  g.fillPoints([{x:22,y:0},{x:38,y:0},{x:44,y:200},{x:16,y:200}], true);
  g.generateTexture('nukeStem',60,200);
  // 버섯구름 머리 — 뭉게뭉게 겹친 원
  g.clear();
  g.fillStyle(0xd9542b,.9);
  [[40,70,34],[80,52,42],[120,52,42],[160,70,34],[100,82,40]].forEach(([x,y,r]) => g.fillCircle(x,y,r));
  g.fillStyle(0xff9a3d,.95);
  [[52,62,28],[86,44,34],[118,44,34],[150,62,28],[100,70,32]].forEach(([x,y,r]) => g.fillCircle(x,y,r));
  g.fillStyle(0xffe9a8,1);
  [[90,40,20],[112,40,20],[100,56,22]].forEach(([x,y,r]) => g.fillCircle(x,y,r));
  g.generateTexture('nukeCap',200,120);

  // 동전 — 적을 잡으면 떨어지는 포인트
  const coin = (size, face, edge, shine) => {
    const r = size / 2;
    g.clear();
    g.fillStyle(edge,.3);  g.fillCircle(r, r, r);
    g.fillStyle(edge,1);   g.fillCircle(r, r, r - 2);
    g.fillStyle(face,1);   g.fillCircle(r, r, r - 4);
    g.fillStyle(shine,.9); g.fillCircle(r - r*0.28, r - r*0.28, r * 0.22);
    g.fillStyle(edge,1);   g.fillRect(r - 1.5, r - r*0.45, 3, r*0.9);
    g.fillRect(r - r*0.3, r - r*0.45, r*0.6, 3);
  };
  coin(18, COL.amber, 0x7a5204, COL.white);  g.generateTexture('coin',   18, 18);
  coin(26, COL.amber, 0x7a5204, COL.white);  g.generateTexture('coin2',  26, 26);
  coin(38, COL.white, 0xa07010, COL.amber);  g.generateTexture('coin3',  38, 38);

  // 별밭 3겹
  const layers = [ {n:70,r:0.7,a:.35}, {n:40,r:1.1,a:.6}, {n:18,r:1.7,a:.95} ];
  layers.forEach((L,i)=>{
    g.clear();
    for(let k=0;k<L.n;k++){
      const a = L.a * (0.5 + Math.random()*0.5);
      g.fillStyle(k%9===0 ? COL.cyan : 0xffffff, a);
      g.fillCircle(Math.random()*240, Math.random()*240, L.r);
    }
    g.generateTexture('star'+i,240,240);
  });

  g.destroy();
}

/* ========================== 적 종류 설정 ==========================
   tex   : 텍스처 이름            hp    : 체력
   dmg   : 탄 1발의 피해          pts   : 격추 포인트
   score : 격추 점수(기록용)       speed : 낙하 속도(px/s)
   fire  : 발사 간격(ms)          body  : 판정 상자 [가로,세로,x여백,y여백]
   color : 폭발 파티클 색         from  : 몇 번째 웨이브부터 나오는가
   share : 다 자랐을 때 나오는 비율 (잡졸은 없음 — 남는 몫이 잡졸이다)
           처음 나오는 웨이브에는 이 값의 CONFIG.newEnemyStart 배만, 그 뒤 조금씩 는다 (enemyMix 참고)
   from 은 보스 웨이브(10의 배수) 바로 다음으로 둔다 — 보스 웨이브에는 잡졸이 안 나와서
   10 으로 적으면 '새 적기' 알림만 보스 웨이브에 뜨고 정작 적은 다음 웨이브에 나왔다.

   충돌 피해 = dmg × CONFIG.collisionMul (기본 3배).
   쏘지 않는 기종(쾌속정)도 dmg 를 적어 두어야 부딪혔을 때 피해가 계산됩니다.
   ================================================================= */
const ENEMY = {
  grunt : { label:'잡졸',   tex:'grunt',  hp:6,  dmg:4, pts:5,  score:100, speed:118, fire:1500, body:[26,24,5,6], color:COL.magenta, from:1 },
  weaver: { label:'위버',   tex:'weaver', hp:15, dmg:5, pts:8,  score:190, speed:74,  fire:1250, body:[30,20,6,6], color:COL.violet,  from:11, share:0.20 },
  scout : { label:'쾌속정', tex:'scout',  hp:10, dmg:6, pts:10, score:220, speed:250, fire:99999,body:[18,30,5,6], color:COL.red,     from:21, share:0.18 },
  tank  : { label:'중장갑', tex:'tank',   hp:32, dmg:6, pts:15, score:360, speed:48,  fire:1700, body:[42,32,8,8], color:COL.orange,  from:31, share:0.14 },
  bomber: { label:'폭격기', tex:'bomber', hp:28, dmg:5, pts:18, score:420, speed:52,  fire:1900, body:[54,34,9,8], color:COL.steel,   from:41, share:0.10 },
  // 2026-12-07 — 폭격기보다 센 두 기종
  // 요격기: 기체를 좌우로 쫓아오며 조준 3연사
  hunter: { label:'요격기', tex:'hunter', hp:45, dmg:6, pts:20, score:520, speed:70,  fire:1600, body:[32,30,7,6], color:COL.amber,   from:51, share:0.08 },
  // 건십: 느리고 단단하다. 사방으로 퍼지는 고리 탄 + 조준탄
  gunship:{ label:'건십',   tex:'gunship',hp:90, dmg:7, pts:25, score:700, speed:34,  fire:2400, body:[70,40,10,10],color:COL.crimson, from:61, share:0.06 }
};
/* 보스 — 10의 배수 웨이브마다 나오고, 나올 때마다 한 단계씩 세진다.
   단계(tier) = 웨이브 ÷ 5.  1단계 = 5웨이브, 2단계 = 10웨이브, 3단계 = 15웨이브 …
   체력만 느는 게 아니라 아래처럼 패턴이 하나씩 추가된다. */
const BOSS = {
  dmg:8, pts:100, score:2500,
  hpBase: 600, hpPerTier: 1600,     // 체력: 1단계 600, 단계마다 +1600 (2026-12-07 선생님 결정 — 보통 학생 30초 남짓)
  fireBase: 1500, firePerTier: -150, fireMin: 600,   // 사격 간격(ms) — 단계마다 빨라진다
  fanBase: 7, fanPerTier: 2,        // 부채꼴 탄 수
  moveBase: 2600, movePerTier: -300, moveMin: 1000,  // 좌우 왕복 시간(ms)
  summonFrom: 2,                    // 2단계(20웨이브)부터 졸몹을 불러낸다
  summonEvery: 5000,                // 소환 주기(ms) — 가끔씩만 부른다
  summonChance: 0.7,                // 주기가 와도 이 확률로만 실제로 부른다
  // 한 번에 부르는 수: 2단계 2기 · 3단계 3~4기 · 4단계 4~5기 …
  summonMin: tier => tier,
  summonMax: tier => tier + (tier >= 3 ? 1 : 0),
  spiralFrom: 3,                    // 3단계(30웨이브)부터 나선 탄막
  spiralShots: 10
};

/* ==========================================================================
   기체 그림 (2026-12-07 선생님 요청) — assets/ 폴더의 PNG 를 기체 그림으로 쓴다.
   build.py 가 assets/<기체 키>.png 를 읽어 ships.js(window.SHIP_IMAGES)로 만든다.
   그림을 바꾸려면 assets/ 의 파일을 바꾸고 build.py(또는 build.bat)를 다시 돌리면 된다.
   그림이 없는 기체(스트라이커 등)는 buildTextures() 에서 코드로 그린 그림을 그대로 쓴다.
   - 그림 바깥의 투명한 여백은 잘라 내고, 원래 그림 칸(44×48) 안에 비율을 지켜 맞춘다.
     칸 크기를 그대로 두는 것은 맞는 판정(player.body 16×24)이 그 칸을 기준으로 잡혀 있기 때문이다.
   ========================================================================== */
const SHIP_IMAGES = window.SHIP_IMAGES || {};

function applyShipImages(scene){
  Object.keys(SHIPS).forEach(k => {
    const imgKey = 'shipimg_' + k, tex = SHIPS[k].tex;
    if(!SHIP_IMAGES[k] || !scene.textures.exists(imgKey) || !scene.textures.exists(tex)) return;
    const img = scene.textures.get(imgKey).getSourceImage();
    const old = scene.textures.get(tex).getSourceImage();
    const w = old.width, h = old.height;
    // 투명하지 않은 부분의 상자(여백 자르기)
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const cx = c.getContext('2d');
    cx.drawImage(img, 0, 0);
    const px = cx.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for(let y = 0; y < c.height; y++) for(let x = 0; x < c.width; x++){
      if(px[(y * c.width + x) * 4 + 3] > 8){
        if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y;
      }
    }
    if(x1 < 0) return;                                // 다 투명하면 코드 그림을 그대로 둔다
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const scale = Math.min(w / bw, h / bh);
    const dw = bw * scale, dh = bh * scale;
    scene.textures.remove(tex);
    const ct = scene.textures.createCanvas(tex, w, h);
    const ctx = ct.getContext();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c, x0, y0, bw, bh, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ct.refresh();
  });
}

/* ========================== 게임 장면 ========================== */
class GameScene extends Phaser.Scene {
  constructor(){ super('game'); }

  // 기체 그림(data URI)을 미리 읽어 둔다 — create() 전에 끝난다
  preload(){
    Object.keys(SHIP_IMAGES).forEach(k => this.load.image('shipimg_' + k, SHIP_IMAGES[k]));
  }

  create(){
    buildTextures(this);
    applyShipImages(this);           // assets/ 의 기체 그림으로 바꿔 끼운다 (없으면 코드 그림 그대로)
    ui.buildItemBar();

    this.starLayers = [0,1,2].map(i => {
      const t = this.add.tileSprite(W/2, H/2, W, H, 'star'+i).setDepth(-10+i);
      t.tileScrollSpeed = [0.25, 0.6, 1.4][i];
      return t;
    });

    this.boomers = {};
    [COL.cyan, COL.magenta, COL.violet, COL.orange, COL.amber,
     COL.white, COL.crimson, COL.steel, COL.red, COL.good].forEach(c => {
      this.boomers[c] = this.add.particles(0, 0, 'spark', {
        speed:{min:50,max:260}, lifespan:{min:200,max:520}, scale:{start:.95,end:0},
        alpha:{start:1,end:0}, blendMode:'ADD', tint:c, emitting:false
      }).setDepth(6);
    });

    this.pbullets = this.physics.add.group();
    this.missiles = this.physics.add.group();
    this.ebullets = this.physics.add.group();
    this.enemies  = this.physics.add.group();
    this.pickups  = this.physics.add.group();
    this.allies   = this.physics.add.group();      // 지원 폭격기
    this.laserGfx = this.add.graphics().setDepth(4).setBlendMode(Phaser.BlendModes.ADD);

    this.player = this.physics.add.sprite(W/2, H-110, 'player').setDepth(4);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(16, 24).setOffset(14, 12);
    this.player.setVisible(false).setActive(false);
    this.player.body.enable = false;

    this.trail = this.add.particles(0, 0, 'spark', {
      speedY:{min:70,max:170}, speedX:{min:-14,max:14}, lifespan:330,
      scale:{start:.5,end:0}, alpha:{start:.65,end:0}, blendMode:'ADD',
      tint:[COL.amber, COL.cyan], frequency:26, quantity:1,
      follow:this.player, followOffset:{x:0,y:20}, emitting:false
    }).setDepth(3);

    // 미사일 연기 — 매 프레임 미사일 위치에 직접 뿌린다
    this.smoke = this.add.particles(0, 0, 'spark', {
      speed:{min:5,max:35}, lifespan:430, scale:{start:.5,end:0},
      alpha:{start:.55,end:0}, blendMode:'ADD', tint:[COL.violet, COL.white], emitting:false
    }).setDepth(2);

    // 보호막 고리 — 겹칠수록 바깥에 하나씩 더 보인다 (노랑 → 연두 → 초록)
    this.shieldRings = SHIELD.colors.map((c, i) => {
      const r = this.add.image(0, 0, 'shield').setDepth(5).setVisible(false)
        .setBlendMode(Phaser.BlendModes.ADD).setTint(c).setScale(SHIELD.scales[i]);
      r.fillColorValue = c;
      return r;
    });

    ui.phaserKeys = this.input.keyboard;     // 오버레이가 떴을 때 조작키를 꺼 두기 위해
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D');
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT,X,SHIFT,ONE,TWO,THREE,FOUR,FIVE');
    SLOTS.forEach((sl, i) => {
      this.input.keyboard.on('keydown-' + ['ONE','TWO','THREE','FOUR','FIVE'][i],
        () => this.useItem(sl.key));
    });
    this.input.keyboard.on('keydown-X', () => this.useItem('bomb'));
    // 스페이스 = 멈춤 버튼 (2026-12-07). 멈춘 화면에서는 Space · Esc · Enter 로 계속한다.
    this.input.keyboard.on('keydown-SPACE', e => { if(!(e && e.repeat)) this.pauseGame(); });
    // 창을 벗어났다 돌아왔을 때도 눌린 상태를 지운다 (위 gameKeys 와 같은 이유)
    window.addEventListener('blur', () => this.input.keyboard.resetKeys());
    this.input.keyboard.on('keydown-SHIFT', () => this.useItem('bomb'));
    ui.bindItems(slot => this.useItem(slot));
    ui.buildPauseBtn(() => this.pauseGame());
    ui.showPauseBtn(false);

    this.dragging = false;
    this.joy = null;                         // 조이스틱을 잡고 있으면 { ptr, bx, by, x, y } — (bx,by)=가운데, (x,y)=손가락
    this.joyMouse = false;                   // 개발자 확인용 — 마우스로도 조이스틱이 나오게
    this.joyGfx = this.add.graphics().setDepth(30);
    this.input.on('pointerdown', p => {
      if(this.useJoy(p)){ if(!this.joy) this.joyStart(p); return; }
      this.dragging = true; this.dragTo = { x:p.x, y:p.y };
    });
    this.input.on('pointermove', p => {
      if(this.joy){ if(this.joy.ptr === p) this.joyMove(p); return; }
      if(this.dragging) this.dragTo = { x:p.x, y:p.y };
    });
    this.input.on('pointerup', p => {
      if(this.joy){ if(this.joy.ptr === p) this.joyEnd(); return; }
      this.dragging = false;
    });

    this.physics.add.overlap(this.pbullets, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.missiles, this.enemies, this.hitEnemy, null, this);
    // 스텔스 동안에는 적 탄이 기체를 그냥 통과한다 (맞고 사라지는 게 아니라 아예 안 닿는다 — 2026-12-16 선생님 요청)
    this.physics.add.overlap(this.player, this.ebullets, this.playerHitByBullet,
                             () => !this.stealthNow(), this);
    // 스텔스 동안에는 적 기체(보스 포함)도 그냥 통과한다 — 부딪혀서 적이 터지지 않는다 (2026-12-16 선생님 요청)
    this.physics.add.overlap(this.player, this.enemies, this.playerHitByEnemy,
                             () => !this.stealthNow(), this);
    this.physics.add.overlap(this.player, this.pickups, this.grabPickup, null, this);
    this.physics.add.overlap(this.allies, this.ebullets, this.allyHitByBullet, null, this);
    this.physics.add.overlap(this.allies, this.enemies, this.allyHitByEnemy, null, this);

    // PvP 전용 — 탄은 한 그룹에 모아 두고, 그중 '상대 팀 것' 만 내 기체와 부딪친다.
    // 맞았는지는 맞은 쪽이 판단한다 (내 화면의 내 위치가 가장 정확하다).
    this.pvpB = this.physics.add.group();
    // 스텔스 동안에는 상대 탄도 그냥 통과한다(남의 화면에서는 원래 탄이 남의 기체와 부딪치지 않는다)
    this.physics.add.overlap(this.player, this.pvpB, this.pvpHitMe,
                             (pl, b) => b.getData('foe') === true && !this.stealthNow(), this);
    // 지원 폭격기도 경기에서 상대 탄에 맞는다 (무적이 아니다)
    this.physics.add.overlap(this.allies, this.pvpB, this.allyHitByBullet,
                             (a, b) => b.getData('foe') === true, this);

    this.state = 'title';
    this.quizPool = [];
    this.devOn = false; this.god = false; this.hitbox = false;
    this.playerName = '';     // 조종사 이름 — 저장을 찾는 열쇠
    this.playerPw = '';       // 그 학생이 정한 숫자 비밀번호
    this.loadedSave = null;   // 불러온 지난 기록 (없으면 null)
    this.titleStage = 'name';
    this.resetRun();
    this.setupDevEntry();
    this.setupLeaveSave();
    this.setupGiftPoll();
    this.setupLockPoll();
    this.openNameEntry();
  }

  /* ========== 시작 흐름 ==========
     이름 입력 → 기록 찾기 →  (기록 있음) 비밀번호 확인
                            (기록 없음) 비밀번호 만들기
                          → 타이틀 → 게임
     ================================================================= */
  openNameEntry(){
    this.state = 'title';
    this.titleStage = 'name';
    this.playerPw = '';
    SAVE.release();
    this.blockedName = ''; this.blockedWhy = '';
    ui.nameEntry({ names: SAVE.lsNames(), last: SAVE.lastName() }, name => {
      this.playerName = name;
      ui.setWho(name);
      ui.loading(`${name} 님의 기록을 찾는 중…`);
      // 선생님이 접속을 막아 두었으면 여기서 멈춘다 (2026-12-17)
      // 서버가 느려도 게임이 멈추지 않는다 — 실패하면 브라우저 저장으로 내려간다
      SAVE.locked(name)
        .then(lk => {
          if(this.mustBlock(lk)){ this.kickOut(lk); return null; }
          return SAVE.has(name);
        })
        .then(info => { if(info) this.afterCheck(info); })
        .catch(() => this.afterCheck({ found:false, haspw:false }));
    });
  }

  // 이름이 있는지 알아본 뒤 — 비밀번호를 확인하거나 새로 정하게 한다
  afterCheck(info){
    this.titleStage = 'pw';
    this.loadedSave = null;
    const name = this.playerName;
    const back = () => this.openNameEntry();

    // (1) 비밀번호가 걸린 기록 — 맞혀야 열린다. 맞는지는 서버가 판단한다.
    if(info.found && info.haspw){
      ui.pwAsk(name, async pw => {
        let d;
        try { d = await SAVE.open(name, pw); }
        catch(e){                                   // 그 사이 선생님이 접속을 막았다
          if(/STRIKER_LOCKED/.test(e.message)){ this.kickOut(/STRIKER_LOCKED_ONE/.test(e.message) ? 'one' : 'all'); return true; }
          throw e;
        }
        if(!this.validSave(d)) return false;
        this.playerPw = pw;
        this.loadedSave = d;
        ui.hide();
        this.showTitle();
        return true;
      }, back);
      return;
    }

    // (2) 비밀번호가 없던 옛 기록 — 진행은 살리고 번호만 새로 정한다
    if(info.found){
      ui.pwMake(name, false, pw => {
        ui.loading('비밀번호를 저장하는 중…');
        SAVE.open(name, '')
          .then(d => {
            this.playerPw = pw;
            this.loadedSave = this.validSave(d) ? d : null;
            if(this.loadedSave) this.loadedSave.pw = pw;
            return SAVE.setPw(name, '', pw);
          })
          .catch(() => { this.playerPw = pw; })
          .then(() => this.showTitle());
      }, back);
      return;
    }

    // (3) 처음 보는 이름 — 번호만 정하고 바로 시작
    ui.pwMake(name, false, pw => {
      this.playerPw = pw;
      this.loadedSave = null;
      this.showTitle();
    }, back);
  }

  showTitle(){
    this.state = 'title';
    this.titleStage = 'title';
    const where = SAVE.on() && SAVE.serverOk !== false ? 'server' : 'local';
    ui.title({ name: this.playerName, save: this.loadedSave, where,
               pvp: SAVE.on() }, mode => {
      if(mode === 'name'){ this.openNameEntry(); return; }
      if(mode === 'pw'){ this.changePw(); return; }
      if(mode === 'pvp'){ this.openPvp(); return; }
      if(mode === 'shop'){ this.openShopAtTitle(); return; }
      if(mode === 'pick'){ this.openWavePick(); return; }
      if(mode === 'attend'){ this.openAttend(); return; }
      this.beginRun(mode === 'resume' ? this.loadedSave : null);
    });
  }

  /* ---------- 출석 카드 (2026-12-17 선생님 요청) ----------
     선생님이 teacher.html 에서 오늘의 출석 코드(1~5글자)를 정한다. 학생이 그 코드를 넣으면 카드 다섯 장 중 하나를 고른다.
     카드의 값과 순서는 **서버가 학생마다 따로** 섞고(striker_attend_open), 고르기 전에는 알려 주지 않는다.
     하루 한 번도 서버가 지킨다 — 다른 기기에서 다시 들어와도 같은 카드, 이미 골랐으면 그 결과만 보인다.
     포인트는 선생님 지급과 같은 길(gift → striker_gift_take)로 들어와서 자동 저장에 덮이지 않는다. */
  openAttend(){
    this.titleStage = 'attend';
    const back = () => this.showTitle();
    if(!SAVE.on()){
      ui.attendMsg('서버가 필요합니다', '출석 카드는 학급 서버가 연결되어 있어야 쓸 수 있습니다. config.js 의 주소와 키를 확인해 주세요.', back);
      return;
    }
    ui.loading('출석을 확인하는 중…');
    const who = { p_name: this.playerName, p_pw: this.playerPw };
    // 기다리는 사이 접속이 막히는 등 다른 화면으로 넘어갔으면 그 화면을 덮지 않는다
    const here = () => this.state === 'title' && this.titleStage === 'attend' && this.playerName === who.p_name;

    const pick = async i => {
      try {
        const r = await SAVE.rpc('striker_attend_pick', Object.assign({ p_i: i }, who));
        await this.takeAttendGift(r.pts);
        return here() ? r : null;
      } catch(e){ return { why: this.attendWhy(e) }; }
    };
    const showCards = d => ui.attendCards(d, pick, back);
    const tryCode = async code => {
      try {
        const r = await SAVE.rpc('striker_attend_open', Object.assign({ p_code: code }, who));
        if(!here()) return '';
        if(r.why === 'wrong')  return '코드가 다릅니다. 선생님이 알려 주신 코드를 다시 확인해 보세요.';
        if(r.why === 'closed') return '선생님이 아직 오늘의 코드를 정하지 않았습니다.';
        showCards(r.done ? Object.assign({ old: true }, r) : {});
        return '';
      } catch(e){ return here() ? this.attendWhy(e) : ''; }
    };

    (async () => {
      try {
        const s = await SAVE.rpc('striker_attend_state', who);
        if(!here()) return;
        // 아직 한 번도 저장하지 않은 새 학생 — 포인트를 담을 기록부터 만든다
        if(!s.found){
          if(!this.loadedSave){ this.resetRun(); this.loadedSave = this.makeSave(1); }
          const where = await SAVE.save(this.playerName, this.playerPw, this.loadedSave);
          if(where !== 'server') throw new Error('save failed');
          if(!here()) return;
        }
        if(s.done)         showCards(Object.assign({ old: true }, s));
        else if(s.pending) showCards({});               // 코드는 맞혔는데 아직 안 골랐다
        else if(!s.open)   ui.attendMsg('아직 출석 코드가 없습니다', '선생님이 오늘의 코드를 정하면 받을 수 있습니다. 조금 뒤에 다시 눌러 보세요.', back);
        else               ui.attendCode(tryCode, back);
      } catch(e){ if(here()) ui.attendMsg('출석을 확인하지 못했습니다', this.attendWhy(e), back); }
    })();
  }

  // 고른 카드의 포인트를 바로 받아 온다. 실패해도 서버에 쌓여 있으므로 10초마다 묻는 쪽(setupGiftPoll)이 받아 온다.
  async takeAttendGift(pts){
    if(!this.loadedSave || this.giftBusy) return;
    this.giftBusy = true;
    try {
      const g = await SAVE.takeGift(this.playerName, this.playerPw);
      if(g) this.applyGift(g, pts);
    } finally { this.giftBusy = false; }
  }

  attendWhy(e){
    const m = String(e && e.message || '');
    if(/PGRST202|HTTP 404|Could not find the function/i.test(m))
      return '서버에 출석 기능이 아직 없습니다 — 선생님이 sql/setup.sql 을 Supabase 에 다시 실행해야 합니다.';
    const found = m.match(/"message"\s*:\s*"([^"]+)"/);
    if(found) return found[1];
    return '서버에 닿지 못했습니다 — 인터넷 연결을 확인하고 다시 해 보세요.';
  }

  // 웨이브 골라서 시작하기 — 최고 기록은 건드리지 않는다
  openWavePick(){
    const d = this.loadedSave;
    const best = Math.max(1, (d && (d.best || d.wave)) | 0);
    ui.wavePick(best, d ? d.wave : 1,
      w => {
        const save = d ? Object.assign({}, d, { wave: w }) : null;
        this.beginRun(save);
      },
      () => this.showTitle());
  }

  // 출격 전에 상점 들르기 — 저장된 기록을 불러와 쓰고, 산 것을 다시 저장한다.
  // 타이틀에서는 게임 상태가 초기화돼 있으므로 반드시 applySave 를 먼저 해야
  // 포인트와 업그레이드가 제대로 보인다.
  openShopAtTitle(){
    this.resetRun();
    if(this.loadedSave) this.applySave(this.loadedSave);
    this.shopHead = '출격 전 준비';
    this.state = 'shop';              // 이 동안에는 개발자 모드가 열리지 않는다
    this.openShop(() => {
      this.shopHead = null;
      const d = this.makeSave(this.wave > 0 ? this.wave : 1);
      this.loadedSave = d;
      if(this.playerName){
        ui.saving(true);
        SAVE.save(this.playerName, this.playerPw, d)
          .then(where => ui.saving(false, where))
          .catch(() => ui.saving(false, 'none'));
      }
      this.state = 'title';
      this.showTitle();
    });
  }

  // 비밀번호 바꾸기 — 진행 기록은 그대로 두고 번호만 바꾼다
  changePw(){
    this.titleStage = 'pw';
    const old = this.playerPw;
    ui.pwMake(this.playerName, true, pw => {
      ui.saving(true);
      SAVE.setPw(this.playerName, old, pw)
        .then(ok => {
          if(ok){
            this.playerPw = pw;
            if(this.loadedSave) this.loadedSave.pw = pw;
          }
          ui.saving(false, ok ? (SAVE.on() && SAVE.serverOk !== false ? 'server' : 'local') : 'none');
          this.showTitle();
        })
        .catch(() => { ui.saving(false, 'none'); this.showTitle(); });
    }, () => this.showTitle());
  }

  // 저장이 쓸 만한지 본다. 형식이 다르면(옛날 저장) 못 쓴다고 본다.
  validSave(d){
    return !!(d && d.v === SAVE_V && typeof d.wave === 'number' && d.wave >= 1);
  }

  /* 선생님이 준 포인트 받기 (2026-12-05)
     teacher.html 의 '지급하기' 는 서버의 gift(받을 몫)에만 쌓는다. 게임이 켜져 있는 동안
     CONFIG.giftPollMs 마다 받아 와서 지금 들고 있는 포인트에 더한다 — 이게 없으면 게임이
     자기가 들고 있던 옛 포인트로 곧 저장해서, 준 포인트가 덮여 사라졌다(선생님이 실제로 겪었다).
     어디에 더하는지가 상태마다 다르다:
       · 전투·멈춤·퀴즈·상점·격추 화면 → this.points (그 뒤 저장이 이 값을 쓴다)
       · 타이틀·PvP → loadedSave.points (출격·상점·PvP 보상이 전부 이 기록에서 다시 시작한다)
     진행 기록이 아직 없는 학생(타이틀, loadedSave 없음)은 받아 가지 않는다 — 서버가 다음에 준다. */
  setupGiftPoll(){
    const RUN = ['playing', 'paused', 'gate', 'shop', 'down'];
    setInterval(async () => {
      if(!this.playerName || this.giftBusy) return;
      const st = this.state === 'dev' ? this.devPrevState : this.state;
      const inRun = RUN.includes(st);
      if(!inRun && !this.loadedSave) return;
      if(this.pvp && this.pvp.on && this.pvp.spectate) return;   // 관전(선생님 화면)은 받지 않는다
      if(this.titleStage === 'attend' && this.state === 'title') return;   // 출석 카드 화면은 스스로 받아 온다
      this.giftBusy = true;
      try {
        const g = await SAVE.takeGift(this.playerName, this.playerPw);
        if(g) this.applyGift(g);
      } finally { this.giftBusy = false; }
    }, CONFIG.giftPollMs);
  }

  // attendPts = 그중 출석 카드로 받은 몫 — 카드 화면이 이미 보여 주므로 알림에서는 뺀다
  applyGift(g, attendPts = 0){
    // 받는 동안 상태가 바뀌었을 수 있으니 여기서 다시 본다
    const st = this.state === 'dev' ? this.devPrevState : this.state;
    const inRun = ['playing', 'paused', 'gate', 'shop', 'down'].includes(st);
    if(inRun){
      this.points = Math.max(0, this.points + g);
      ui.setPoint(this.points); ui.pulsePoint();
      // 서버 기록은 striker_gift_take 가 이미 더해 두었다 — 여기서는 다음 저장 때 같은 값이 가게만 한다.
      // (바로 autoSave 하면 '저장 중…' 표시가 아래 알림을 덮어서 학생이 못 본다)
      this.saveDirty = true;
    } else if(this.loadedSave){
      this.loadedSave.points = Math.max(0, (this.loadedSave.points | 0) + g);
      SAVE.lsSet(this.playerName, this.loadedSave);   // 기기 쪽 사본도 맞춰 둔다
      if(this.state === 'title' && this.titleStage === 'title') this.showTitle();   // 타이틀의 포인트 숫자 갱신
    }
    g -= attendPts;
    if(!g) return;
    ui.toast(g > 0 ? '선생님이 포인트 +' + g + ' P 를 주셨습니다!' : '선생님이 포인트 ' + g + ' P 를 조정했습니다');
  }

  /* 접속 차단 (2026-12-17, 선생님 요청)
     teacher.html 의 '접속 차단' 을 누르면 서버에 표시(striker_admin.locked)가 켜진다.
     게임은 CONFIG.lockPollMs 마다 그 표시를 묻고, 켜져 있으면 kickOut() 으로
     ① 하던 것을 저장하고 ② 전투·PvP 를 정리하고 ③ 로그아웃해서 '접속이 막혀 있습니다' 화면을 띄운다.
     그 화면에서도 계속 묻다가, 선생님이 풀면 저절로 이름 입력 화면으로 돌아간다.
     새로 들어오는 것은 이름을 넣는 순간(openNameEntry)과 서버의 striker_login 두 곳에서 막는다.
     ※ 선생님 기기는 쫓아내지 않는다 — 개발자 모드(devOn)·PvP 관전 중인 화면.

     학생별 막기 (2026-12-17) — teacher.html 에서 학생을 골라 '접속 막기' 를 누르면 그 이름만 막힌다
     (striker_saves.blocked). 같은 길을 쓰되 이유가 'one' 이다. 이름을 콕 집어 막은 것이므로
     개발자 모드여도 막는다(학생이 개발자 비밀번호를 알아도 소용없게). */
  mustBlock(lk){
    if(lk === 'one') return true;
    // 다른 기기에서 로그인 — 개발자 모드여도 로그아웃한다(두 기기가 같은 기록을 서로 덮어쓰므로).
    // 다만 선생님이 방을 열었거나 관전하는 동안은 미룬다: 경기의 결과를 그 화면이 정한다.
    if(lk === 'other') return !(this.pvp && this.pvp.spectate) && !(this.state === 'pvp' && this.pvpRole === 'teacher');
    const teacher = this.devOn || !!(this.pvp && this.pvp.spectate) || !!this.adminPw;
    return lk === 'all' && !teacher;
  }

  setupLockPoll(){
    setInterval(async () => {
      if(this.lockBusy) return;
      this.lockBusy = true;
      try {
        // 막힌 화면에서는 이름을 지운 뒤이므로 쫓겨난 이름(blockedName)으로 묻는다
        const name = this.playerName || this.blockedName;
        const lk = await SAVE.locked(name);
        if(name !== (this.playerName || this.blockedName)) return;   // 묻는 사이 다른 학생이 되었다
        if(this.titleStage === 'blocked'){
          if(!lk) this.openNameEntry();                    // 선생님이 풀었다 — 다시 들어올 수 있다
          else if(lk !== this.blockedWhy){ this.blockedWhy = lk; this.showBlocked(); }   // 막힌 까닭이 바뀌었다
        } else if(this.mustBlock(lk)) this.kickOut(lk);
      } finally { this.lockBusy = false; }
    }, CONFIG.lockPollMs);
  }

  // why = 'all'(모두 막힘) | 'one'(이 학생만 막힘) | 'other'(다른 기기에서 로그인 — 저장하지 않고 나간다)
  kickOut(why = 'all'){
    let st = this.state;
    if(st === 'dev'){ st = this.devPrevState || 'title'; this.devPrevState = null; this.devBusy = false; this.state = st; }
    const name = this.playerName, pw = this.playerPw;
    // ① 하던 웨이브 — 지금 상태로 저장하고 전장을 비운다 (멈춤 화면의 '타이틀로' 와 같은 길)
    if(['playing', 'paused', 'gate', 'shop', 'down'].includes(st)){
      if(name && why !== 'other') this.autoSave(this.wave > 0 ? this.wave : 1);   // 저장할 값은 지금 바로 만들어진다
      this.cancelPendingBoss();
      this.leaveWaveTo(() => {});
      ui.showBoss(false);
    }
    // ② PvP — 경기 중이면 통로를 끊고 나간다(보상 없음), 대기실이면 방에서 빠진다
    if(st === 'pvpplay' && this.pvp) this.pvpLeaveMatch();
    if(this.state === 'pvp' || st === 'pvp'){
      this.pvpStopPolling();
      if(name && this.pvpRole === 'lobby' && why !== 'other')      // 새 기기가 같은 방에 들어와 있을 수 있다
        SAVE.rpc('striker_room_leave', { p_name: name, p_pw: pw }).catch(() => {});
      this.pvpRole = null;
    }
    // ③ 로그아웃 — 이 기기에서 이름·비밀번호·불러온 기록을 지운다
    this.blockedName = name; this.blockedWhy = why;     // 풀렸는지 이 이름으로 계속 묻는다
    this.playerName = ''; this.playerPw = ''; this.loadedSave = null;
    this.resetRun();
    ui.setWho('');
    if(why === 'other'){
      SAVE.release();
      this.blockedName = ''; this.blockedWhy = '';
      this.state = 'title'; this.titleStage = 'other';
      ui.otherDevice(name, () => this.openNameEntry());
      return;
    }
    this.showBlocked();
  }

  showBlocked(){
    this.state = 'title';
    this.titleStage = 'blocked';
    ui.blocked(async () => {
      const lk = await SAVE.locked(this.blockedName);
      if(!this.mustBlock(lk)){ this.openNameEntry(); return true; }
      return false;
    }, this.blockedWhy, this.blockedName);
  }

  // 창을 닫거나 다른 탭으로 옮겨 갈 때 한 번 더 저장한다.
  // 서버까지 못 보낼 수도 있지만 브라우저 저장은 확실히 남는다.
  setupLeaveSave(){
    const save = () => {
      if(this.playerName && this.saveDirty && (this.state === 'playing' || this.state === 'paused'))
        this.autoSave(this.wave || 1);
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if(document.hidden) save(); });
  }

  /* ========== 개발자 모드 ========== */
  setupDevEntry(){
    // 제목을 1.5초 안에 3번 클릭하거나, ` 또는 F9
    let taps = [], h1 = document.querySelector('.brand h1');
    if(h1){
      h1.style.cursor = 'default';
      h1.addEventListener('click', () => {
        const now = Date.now();
        taps = taps.filter(t => now - t < 1500);
        taps.push(now);
        if(taps.length >= 3){ taps = []; this.askDev(); }
      });
    }
    window.addEventListener('keydown', e => {
      // ` 는 글자라서, 입력칸에 치는 중이면 단축키로 보지 않는다 (F9 는 글자가 아니라 언제나 듣는다)
      const t = e.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if(e.key === '`' && typing) return;
      if(e.key === '`' || e.key === 'F9'){ e.preventDefault(); this.askDev(); }
    });
  }

  askDev(){
    if(this.devBusy) return;
    if(this.state === 'dev') return;                       // 이미 열려 있다
    // 퀴즈·상점·격추 화면이 떠 있을 때 열면 그 화면을 덮어써서 돌아갈 곳이 없어진다
    if(this.state !== 'playing' && this.state !== 'title') return;
    if(this.devOn){ this.openDev(); return; }              // 이미 비밀번호를 푼 뒤
    this.devBusy = true;
    this.pauseForDev();
    ui.devPrompt(ok => {
      this.devBusy = false;
      if(ok === null){ this.resumeFromDev(); return; }
      this.devOn = true;
      ui.setDevBadge(true);
      ui.dev(() => this.devState(), this.devHandlers());   // pauseForDev 를 두 번 부르지 않는다
    });
  }

  // 게임을 멈추고 'dev' 로 들어간다. 이미 'dev' 면 아무것도 하지 않는다 —
  // 두 번 부르면 돌아갈 상태(devPrevState)가 'dev' 로 덮여서 영영 못 돌아온다.
  pauseForDev(){
    if(this.state === 'dev') return;
    this.devPrevState = this.state;
    this.state = 'dev';
    if(this.devPrevState === 'playing'){ this.physics.world.pause(); this.trail.stop(); }
  }

  // 들어오기 전 상태로 정확히 되돌린다
  resumeFromDev(){
    const prev = this.devPrevState || 'title';
    this.devPrevState = null;
    this.state = prev;
    if(prev === 'playing'){ this.physics.world.resume(); this.trail.start(); }
    // 타이틀 화면을 다시 띄운다 — 이름 입력 중이었으면 이름 입력으로 돌아간다
    else if(prev === 'title'){
      if(this.titleStage === 'blocked') this.showBlocked();
      else (this.titleStage === 'name' || this.titleStage === 'pw' || this.titleStage === 'other') ? this.openNameEntry() : this.showTitle();
    }
  }

  devState(){
    return { wave:this.wave, points:this.points, god:this.god, hitbox:this.hitbox,
             playing:this.devPrevState === 'playing',
             playerName:this.playerName,
             saveWhere:(SAVE.on() && SAVE.serverOk !== false) ? 'server' : 'local' };
  }

  devHandlers(){
    return { act:(a, v) => this.devAct(a, v), close:() => this.resumeFromDev() };
  }

  openDev(){
    this.pauseForDev();
    ui.dev(() => this.devState(), this.devHandlers());
  }

  devAct(act, arg){
    const n = Number(arg);
    switch(act){
      case 'points':
        this.points = arg === '-1' ? 0 : this.points + n;
        ui.setPoint(this.points); break;
      case 'fillItems':
        Object.keys(ITEMS).forEach(k => { this.inv[k] = ITEMS[k].max; });
        this.refreshItems(); break;
      case 'clearItems':
        Object.keys(ITEMS).forEach(k => { this.inv[k] = 0; });
        this.refreshItems(); break;
      case 'shield':
        this.shieldStacks = Phaser.Math.Clamp(n, 0, SHIELD.max);
        this.refreshItems(); break;
      case 'nukeTest':     // 패널을 닫고 바로 원자폭탄을 써 본다 (하나 넣어 주고)
        if(this.state !== 'dev' || this.devPrevState !== 'playing'){ ui.toast('전투 중에만 써 볼 수 있습니다'); break; }
        this.inv.nuke = Math.max(this.inv.nuke, 1);
        ui.hide();
        this.resumeFromDev();
        this.useItem('nuke');
        return true;
      case 'usedReset':
        this.resetUsedWave(); ui.toast('이번 웨이브 구매 제한을 풀었습니다'); break;
      case 'dropItem':     // 기체 위쪽에 아이템 하나를 떨어뜨린다 (꽉 찬 것은 빼고 무작위)
        if(!this.dropItem(this.player.x, Math.max(160, this.player.y - 220))) ui.toast('아이템이 전부 꽉 찼습니다');
        break;
      case 'maxUp':
        Object.keys(UPGRADES).forEach(k => { this.up[k] = UPGRADES[k].max; });
        this.hp = this.maxHp;
        ui.setPower(this.up.power, UPGRADES.power.max); ui.setHp(this.hp, this.maxHp); break;
      case 'resetUp':
        Object.keys(UPGRADES).forEach(k => { this.up[k] = 0; });
        this.hp = Math.min(this.hp, this.maxHp);
        ui.setPower(0, UPGRADES.power.max); ui.setHp(this.hp, this.maxHp); break;
      case 'hp':
        this.hp = n <= 0 ? 1 : Math.max(1, Math.round(this.maxHp * n));
        ui.setHp(this.hp, this.maxHp); break;
      case 'god':
        this.god = !this.god; break;
      case 'wave':
        this.devGoto(Math.max(1, this.wave + n)); break;
      case 'gotoWave':
        this.devGoto(n); break;
      case 'clearWave':
        this.toSpawn = 0;
        this.cancelPendingBoss();   // 아직 등장 전인 보스까지 취소해야 웨이브가 끝난다
        this.enemies.getChildren().slice().forEach(e => { if(e.active) this.killEnemy(e); });
        break;
      case 'spawn':
        this.devSpawn(arg); break;
      case 'spawnEdge':    // 왼쪽 끝·오른쪽 끝 줄에 잡졸 하나씩
        this.devSpawn('grunt', this.edgeX(0)); this.devSpawn('grunt', this.edgeX(1)); break;
      case 'joyMouse':     // PC 에서도 조이스틱을 확인할 수 있게 — 켜면 마우스로 눌러도 나온다
        this.joyMouse = !this.joyMouse;
        ui.toast('마우스 조이스틱 ' + (this.joyMouse ? '켬 — 전투 화면을 누른 채 밀어 보세요' : '끔')); break;
      case 'attendTest': { // 출석 카드 화면만 연습으로 본다 — 포인트도 서버도 건드리지 않는다
        const vals = Phaser.Utils.Array.Shuffle([105, 118, 233, 74, 327]);
        ui.attendCards({}, async i => ({ cards: vals, pick: i, pts: vals[i] }), () => this.openDev());
        return true;
      }
      case 'allShips':
        Object.keys(SHIPS).forEach(k => { this.owned[k] = true; });
        break;
      case 'ride':
        this.owned[arg] = true;
        this.switchShip(arg); break;
      case 'fillSpecial':
        Object.keys(SPECIALS).forEach(k => { this.specials[k] = SPECIALS[k].max; });
        this.refreshItems(); break;
      case 'useSpecial': {
        // 패널을 닫고 바로 써 봐야 눈으로 확인할 수 있다
        const k = this.specialKey;
        if(!k) break;
        if(this.specials[k] <= 0) this.specials[k] = 1;
        ui.hide();
        this.resumeFromDev();
        this.useItem('special');
        return true;
      }
      case 'hitbox':
        this.toggleHitbox(); break;
      case 'quizRefresh':
        // 서버에서 다시 받아오는 동안은 지금 상태로 그대로 둔다 — 끝나면 패널을 다시 그려서
        // 바뀐 문제 수를 보여 준다(SAVE.on() 이 아니면 바로 돌아오므로 거의 그 자리에서 끝난다).
        refreshQuizBank().then(() => { ui.toast('문제 은행 — ' + QUIZ_BANK.length + '개'); this.openDev(); });
        return true;
      case 'quizTry': {
        // 유형별 보기 문제를 그 자리에서 풀어 본다 — 포인트는 안 주고, 끝나면 패널로 돌아온다
        const item = QUIZ_SAMPLES[arg];
        if(!item) break;
        ui.quiz(this.wave || 1, item, { wave: 0, total: this.points, quiz: quizPoints(this.wave || 1) }, () => this.openDev());
        return true;
      }
      case 'quizPeek': {
        const item = this.drawQuestion();
        ui.toast('(' + QUIZ_TYPES[quizType(item)] + ') ' + item.q + '  →  정답: ' + quizAnswerText(item));
        break;
      }
      // 개발자 모드에서는 autoSave 가 멈추므로, 저장 확인은 이 버튼으로 직접 한다
      case 'saveNow': {
        if(!this.playerName){ alert('조종사 이름이 없습니다. 이름 입력 화면부터 시작하세요.'); break; }
        const data = this.makeSave(this.wave || 1);
        SAVE.save(this.playerName, this.playerPw, data).then(where => {
          alert(where === 'server' ? '학급 서버에 저장했습니다.'
              : where === 'local'  ? '이 기기(브라우저)에 저장했습니다.\n서버 주소·키가 비어 있거나 연결되지 않았습니다.'
              : where === 'other'  ? '다른 기기에서 이 이름으로 로그인해서 저장하지 않았습니다.'
              : where === 'denied' ? '서버가 거절했습니다.\n이 이름은 이미 다른 비밀번호로 쓰이고 있습니다.'
              : '저장하지 못했습니다. 브라우저 저장이 막혀 있는지 확인하세요.');
        });
        break;
      }
      case 'saveWipe':
        if(this.playerName){ SAVE.lsDel(this.playerName); this.loadedSave = null; }
        alert('이 기기에 저장된 ' + (this.playerName || '이 조종사') + ' 기록을 지웠습니다.\n'
            + '서버 기록은 Supabase 표에서 직접 지워야 합니다.');
        break;
      // 타이틀의 '처음부터' 는 실수로 누르기 쉬워 없앴다. 꼭 필요할 때는 여기서.
      case 'startOver': {
        if(!confirm('포인트·업그레이드·기체를 모두 지우고 웨이브 1부터 다시 시작합니다.\n정말 하시겠습니까?')) break;
        ui.hide();
        this.devOn = false; ui.setDevBadge(false);
        this.resumeFromDev();
        this.loadedSave = null;
        this.beginRun(null);
        return true;
      }
      case 'saveShow': {
        const d = this.playerName ? SAVE.lsGet(this.playerName) : null;
        alert(d ? ('이 기기에 저장된 내용\n\n'
                  + '이름 ' + d.name + ' · 비밀번호 ' + (d.pw || '(없음)') + '\n'
                  + '웨이브 ' + d.wave + ' · ' + d.points + ' P · ' + d.score + '점\n'
                  + '기체 ' + ((SHIPS[d.ship] || {}).name || d.ship) + ' · HP ' + d.hp + '\n'
                  + '저장 시각 ' + String(d.at || '').replace('T', ' ').slice(0, 16))
                : '이 기기에 저장된 기록이 없습니다.');
        break;
      }
      default: break;
      case 'shop':
        ui.hide();
        this.openShop(() => this.openDev());   // 닫으면 다시 개발자 패널로
        return true;                           // 화면을 상점에 넘겼으니 패널을 다시 그리지 않는다
    }
  }

  // 원하는 웨이브로 바로 이동. 타이틀 화면에서 눌러도 기체가 제대로 서도록 launch() 를 쓴다.
  devGoto(w){
    if(this.spawnTimer) this.spawnTimer.remove();
    if(this.bossTimer) this.bossTimer.remove();
    this.cancelPendingBoss();
    this.boss = null; ui.showBoss(false);
    this.wave = Math.max(1, w);
    this.attempt = 1;
    this.hp = this.maxHp;
    ui.setHp(this.hp, this.maxHp);
    this.devPrevState = 'playing';     // 패널을 닫으면 전투로 돌아간다
    this.state = 'playing';
    this.launch();                     // 화면 정리 + 기체 세우기 + startWave(this.wave)
    this.physics.world.pause();        // 패널이 열려 있는 동안은 멈춰 둔다
    this.trail.stop();
    this.state = 'dev';
  }

  devSpawn(type, atX){
    const resume = this.physics.world.isPaused;
    if(resume) this.physics.world.resume();
    const prev = this.state;
    this.state = 'playing';
    if(type === 'boss') this.spawnBoss(this.wave || 3);
    else {
      const cfg = ENEMY[type];
      const x = atX || Phaser.Math.Between(60, W - 60);
      const e = this.enemies.create(x, -40, cfg.tex).setDepth(2);
      e.body.setSize(cfg.body[0], cfg.body[1]).setOffset(cfg.body[2], cfg.body[3]);
      e.setData('type', type); e.setData('hp', cfg.hp); e.setData('score', cfg.score);
      e.setData('pts', cfg.pts); e.setData('color', cfg.color);
      e.setData('cd', Phaser.Math.Between(400, 1200));
      e.setVelocityY(cfg.speed);
      if(type === 'weaver'){
        e.setData('baseX', x); e.setData('amp', 70);
        e.setData('freq', 0.0025); e.setData('phase', 0);
      }
    }
    this.state = prev;
    if(resume) this.physics.world.pause();
  }

  toggleHitbox(){
    this.hitbox = !this.hitbox;
    if(this.hitbox){
      if(!this.physics.world.debugGraphic) this.physics.world.createDebugGraphic();
      this.physics.world.drawDebug = true;
      this.physics.world.debugGraphic.setVisible(true).setDepth(20);
    } else {
      this.physics.world.drawDebug = false;
      if(this.physics.world.debugGraphic) this.physics.world.debugGraphic.clear().setVisible(false);
    }
  }

  /* ---------- 가상 조이스틱 (2026-12-17 선생님 요청) ----------
     손가락으로 누른 자리에 나타나고 떼면 사라진다. 잡고 있는 동안 가운데는 처음 누른 자리에 그대로 있고,
     조금 밀면 천천히, joyRadius 만큼(또는 그보다 멀리) 밀면 키보드와 같은 최고 속도다.
     마우스는 예전처럼 기체가 따라온다. 혼자 하기에서는 멈춤 화면에서 고르고(SAVE.getCtl),
     PvP 는 무엇을 골랐든 손가락 따라오기다(2026-12-17 선생님 결정 — 그 전엔 모두 조이스틱이었다). */
  joyOk(){                                   // 지금 내 기체를 움직일 수 있는 화면인가
    return this.state === 'playing' || (this.state === 'pvpplay' && !!this.pvp && !this.pvp.spectate);
  }
  useJoy(p){
    if(this.state === 'pvpplay') return false;              // PvP 는 언제나 손가락 따라오기
    if(!this.joyOk() || !(p.wasTouch || this.joyMouse)) return false;
    return this.joyMouse || SAVE.getCtl() === 'joy';
  }
  joyStart(p){
    this.dragging = false;
    this.joy = { ptr:p, bx:p.x, by:p.y, x:p.x, y:p.y };
    this.joyDraw();
  }
  joyMove(p){
    this.joy.x = p.x; this.joy.y = p.y;      // 가운데(bx,by)는 옮기지 않는다 (2026-12-17 선생님 요청)
    this.joyDraw();
  }
  joyEnd(){ this.joy = null; this.joyGfx.clear(); }
  joyDraw(){
    const j = this.joy, R = CONFIG.joyRadius;
    // 손가락이 원 밖으로 나가도 손잡이는 원 테두리까지만 그린다
    const dx = j.x - j.bx, dy = j.y - j.by, k = Math.min(1, R / (Math.hypot(dx, dy) || 1));
    this.joyGfx.clear()
      .fillStyle(COL.cyan, 0.10).fillCircle(j.bx, j.by, R)
      .lineStyle(3, COL.cyan, 0.45).strokeCircle(j.bx, j.by, R)
      .fillStyle(COL.white, 0.45).fillCircle(j.bx + dx * k, j.by + dy * k, 25);
  }
  // 이번 프레임에 움직일 방향 — 길이 0~1 (1 = 최고 속도, 안 움직이면 null). 키보드가 먼저, 다음이 조이스틱. 혼자 하기와 PvP 가 같이 쓴다.
  moveInput(){
    let x = 0, y = 0;
    if(this.cursors.left.isDown  || this.keys.A.isDown) x -= 1;
    if(this.cursors.right.isDown || this.keys.D.isDown) x += 1;
    if(this.cursors.up.isDown    || this.keys.W.isDown) y -= 1;
    if(this.cursors.down.isDown  || this.keys.S.isDown) y += 1;
    if(x || y){
      const n = Math.hypot(x, y);            // 대각선으로 가도 빨라지지 않게 길이로 나눈다
      return { x: x / n, y: y / n, tilt: x * 7 };
    }
    if(!this.joy) return null;
    const dx = this.joy.x - this.joy.bx, dy = this.joy.y - this.joy.by, d = Math.hypot(dx, dy);
    const power = Phaser.Math.Clamp((d - CONFIG.joyDead) / (CONFIG.joyRadius - CONFIG.joyDead), 0, 1);
    if(!power) return null;
    return { x: dx / d * power, y: dy / d * power, tilt: dx / d * power * 7 };
  }

  /* ---------- 잠시 멈추기 ---------- */
  pauseGame(){
    if(this.state !== 'playing') return;
    this.state = 'paused';
    this.physics.world.pause();
    this.trail.stop();
    ui.showPauseBtn(false);
    this.autoSave(this.wave || 1);          // 멈추는 순간 바로 저장해 둔다
    this.showPauseMenu();
  }

  showPauseMenu(){
    ui.pauseMenu({ wave: this.wave, points: this.points, pvp: SAVE.on() }, {
      resume: () => this.resumeGame(),
      shop:   () => {
        this.shopHead = `웨이브 ${this.wave} 잠시 멈춤`;
        this.openShop(() => {
          this.shopHead = null;
          this.autoSave(this.wave || 1);
          this.showPauseMenu();             // 상점을 닫으면 멈춤 화면으로 돌아온다
        });
      },
      pvp:    () => { this.autoSave(this.wave || 1); this.leaveWaveTo(() => this.openPvp()); },
      title:  () => { this.autoSave(this.wave || 1); this.leaveWaveTo(() => this.showTitle()); }
    });
  }

  resumeGame(){
    if(this.state !== 'paused') return;
    this.state = 'playing';
    this.physics.world.resume();
    this.trail.start();
    ui.showPauseBtn(true);
  }

  // 하던 웨이브를 접고 다른 화면으로 — 전장을 비우고 기체를 내린다
  leaveWaveTo(go){
    this.pvpClearField();
    this.trail.stop();
    this.player.setVisible(false).setActive(false);
    this.player.body.enable = false;
    this.physics.world.pause();
    ui.showPauseBtn(false);
    this.state = 'title';
    // 다음에 이어할 자리를 지금 상태로 맞춰 둔다 (처음 하는 학생도 여기서 기록이 생긴다)
    this.loadedSave = this.makeSave(this.wave || 1);
    go();
  }

  /* ---------- 진행 상태 ---------- */
  resetRun(){
    this.bossPending = false; this.bossSpawnTimer = null;
    this.score = 0; this.points = 0; this.wavePoints = 0;
    this.wave = 0; this.attempt = 1;
    this.best = 0;                 // 지금까지 닿아 본 가장 높은 웨이브 (이전 웨이브를 다시 해도 안 내려간다)
    this.replay = false;           // 이미 넘어선 웨이브를 다시 하는 중인가 (보스 동전이 줄어든다)
    this.saveDirty = false;
    // 기체마다 업그레이드와 발사각을 따로 쌓는다
    this.ship = 'striker';
    this.owned = { striker:true };
    this.upBy = {}; this.spreadBy = {};
    Object.keys(SHIPS).forEach(k => {
      this.upBy[k] = { power:0, rate:0, count:0, defense:0, hp:0 };
      this.spreadBy[k] = 20;
    });
    this.specials = zeroSpecials();
    this.laserUntil = 0; this.stealthUntil = 0; this.empUntil = 0;
    this.xTrail = [];
    this.hp = this.maxHp;
    this.inv = { refuel:0, missile3:0, bomb:1, nuke:0 };
    this.usedWave = {};            // 이번 웨이브에 써 버린 아이템 수 (상점 구매 제한 — resetUsedWave 참고)
    this.cleared = 0;              // 격파한(퀴즈까지 지나간) 가장 높은 웨이브 — 아이템 값의 기준
    this.nukeCalmUntil = 0;        // 원자폭탄이 터진 뒤 적이 안 나오고 못 쏘는 시각
    this.nukeFalling = false;      // 원자폭탄이 떨어지는 중인가 (한 번에 하나만)
    this.shieldStacks = 0;
    this.resetAuto();              // 기체 고유 능력(타이푼 유도탄 · 시그너스 보호막) 시계를 처음으로
    this.invuln = 0; this.fireCd = 0;
    this.correct = 0; this.asked = 0;
    // 같은 탭에서 다른 이름으로 다시 시작해도 앞사람이 맞힌 문제가 안 새어 들어가게 비운다
    // (저장을 불러오면 applySave() 가 바로 이어서 그 사람의 기록으로 다시 채운다)
    this.quizPool = []; this.quizCorrect = new Set();
    this.toSpawn = 0; this.boss = null;
    ui.setScore(0); ui.setPoint(0); ui.setWave(1);
    ui.setPower(0, UPGRADES.power.max);
    ui.setHp(this.hp, this.maxHp); ui.showBoss(false);
    this.refreshItems();
  }

  /* ----- 지금 탄 기체와 그 기체의 업그레이드로 결정되는 값들 ----- */
  get shipDef(){ return SHIPS[this.ship]; }
  get up(){ return this.upBy[this.ship]; }                 // 기체별 업그레이드 레벨
  get spread(){ return this.spreadBy[this.ship]; }
  set spread(v){ this.spreadBy[this.ship] = v; }
  get d(){ return CONFIG.baseDamage + this.up.power * UPGRADES.power.step; }
  get fireInterval(){ return 60000 / (CONFIG.fireBpm + this.up.rate * UPGRADES.rate.step); }
  get bulletCount(){ return 1 + this.up.count; }
  get defense(){ return this.up.defense * UPGRADES.defense.step; }
  get maxHp(){ return this.shipDef.hp + this.up.hp * UPGRADES.hp.step; }
  get moveSpeed(){ return CONFIG.moveSpeed * this.shipDef.speedMul; }
  get specialKey(){ return this.shipDef.special; }
  get specialStock(){ return this.specialKey ? this.specials[this.specialKey] : 0; }
  // 지금 상점 값 — 격파한 최고 웨이브(cleared)의 MaxP 로 정해진다. 어디에도 저장하지 않는다.
  get prices(){
    const c = this.cleared | 0;
    const out = { shield: itemPrice('shield', c), special: itemPrice('special', c) };
    Object.keys(ITEMS).forEach(k => { out[k] = itemPrice(k, c); });
    return out;
  }

  /* ========== PvP — 1단계: 방 만들기와 대기실 ==========
     경기 자체는 아직 없다. 여기서는 방을 열고, 들어가고, 팀을 정하는 것까지만 한다.
     서버와는 striker_room_* 함수로만 이야기한다 (SETUP 의 잠금 규칙과 같다).
     ================================================================= */

  openPvp(){
    this.state = 'pvp';
    this.pvpSig = null;
    // 서버가 없으면 PvP 자체가 불가능하다. 조용히 숨기지 말고 이유를 알려 준다.
    if(!SAVE.on()){
      ui.pvpNoServer(() => { this.state = 'title'; this.showTitle(); });
      return;
    }
    this.pvpRole = 'home';        // home | lobby | teacher
    this.adminPw = this.adminPw || '';   // 선생님 비밀번호는 기억만 하고 저장하지 않는다
    this.pvpMsg = '';
    this.pvpTick();               // 한 번 당겨오고
    this.pvpStartPolling();       // 그다음부터 되풀이
  }

  closePvp(){
    this.pvpStopPolling();
    this.pvpRole = null;
    this.showTitle();
  }

  pvpStartPolling(){
    this.pvpStopPolling();
    this.pvpTimer = setInterval(() => this.pvpTick(), PVP.pollMs);
  }
  pvpStopPolling(){
    if(this.pvpTimer){ clearInterval(this.pvpTimer); this.pvpTimer = null; }
  }

  /* 방 정보를 받는 호출은 모두 여기를 거친다 (2026-12-17).
     서버가 준 '시작한 지 몇 ms'(elapsed)로 시작 순간을 내 기기의 시간(performance.now)으로 바꿔 pvpClock 에 적는다.
     답이 오가는 데 걸린 시간의 절반을 뺀다. elapsed 는 부를 때마다 달라서 방 정보에서 뗀다 — 두면 화면을 계속 다시 그린다. */
  pvpRoomRpc(fn, args){
    const t0 = performance.now();
    return SAVE.rpc(fn, args).then(r => {
      if(r && r.elapsed != null){
        const t1 = performance.now(), rtt = t1 - t0;
        this.pvpClock = { code: r.code, at: t1 - rtt / 2 - r.elapsed, rtt };
      }
      if(r) delete r.elapsed;
      return r;
    });
  }
  // 경기 중에도 시계를 맞춘다 — 더 정확한(왕복이 짧은) 답이거나, 오차로 볼 수 없을 만큼 어긋났을 때만 바꾼다
  pvpSync(){
    const P = this.pvp, c = this.pvpClock;
    if(!P || !c || c.code !== P.code) return;
    const start = c.at + CONFIG.pvpCountdown * 1000;
    if(c.rtt > P.rtt && Math.abs(start - P.startAt) <= (c.rtt + P.rtt) / 2) return;
    P.rtt = c.rtt; P.startAt = start;
    if(P.kind === 'time') P.endAt = start + P.secs * 1000;
  }

  // 서버에 지금 상황을 묻고 화면을 다시 그린다
  pvpTick(){
    if(this.state !== 'pvp' || this.pvpBusy) return;
    this.pvpBusy = true;
    const ask = this.pvpRole === 'lobby'
      ? this.pvpRoomRpc('striker_room_beat', { p_name: this.playerName, p_pw: this.playerPw })
      : this.pvpRoomRpc('striker_room_state', {});
    ask.then(room => this.pvpRender(room))
       .catch(e => {
         // 방에서 쫓겨났거나(방이 닫힘) 인터넷이 끊긴 경우
         console.warn('[PvP] 상황을 받지 못했습니다.', e.message);
         if(this.pvpRole === 'lobby'){ this.pvpRole = 'home'; this.pvpMsg = '방이 닫혔습니다.'; }
         this.pvpRender(null);
       })
       .then(() => { this.pvpBusy = false; });
  }

  pvpRender(room, force){
    if(this.state !== 'pvp') return;
    this.pvpRoom = room;

    // 1.5초마다 화면을 통째로 다시 그리면 깜빡인다.
    // 바뀐 게 없으면 그리지 않는다 — 누가 들어오거나 팀이 바뀔 때만 다시 그린다.
    const sig = JSON.stringify([this.pvpRole, this.pvpMsg, room]);
    if(!force && sig === this.pvpSig) return;
    this.pvpSig = sig;

    // 선생님은 **직접 시작을 눌렀을 때만** 관전 화면으로 넘어간다.
    // 지난 시간에 열어 둔 방이 'playing' 인 채로 남아 있으면, 로그인하자마자 관전으로 끌려가
    // 1:1·2:2·3:3 을 고를 기회조차 없었다 — 실제로 겪은 일이다.
    if(this.pvpRole === 'teacher' && room && room.state === 'playing' && this.pvpWantWatch){
      this.pvpEnterMatch(room, true); return;
    }
    if(this.pvpRole === 'teacher'){
      ui.pvpTeacher(room, {
        open:  (m, kind, secs) => { this.pvpWantWatch = false;
                      this.pvpAdmin('striker_room_open',
                        { p_mode: m, p_kind: kind || 'life',
                          p_lives: CONFIG.pvpLivesPer * m,
                          p_seconds: secs || CONFIG.pvpTimeDefault }); },
        team:  (n, t) => this.pvpAdmin('striker_room_team', { p_name: n, p_team: t }),
        start: () => { this.pvpWantWatch = true;
                       this.pvpAdmin('striker_room_phase', { p_state: 'playing' }); },
        watch: () => { this.pvpWantWatch = true; this.pvpSig = null; this.pvpRender(this.pvpRoom, true); },
        close: () => { this.pvpWantWatch = false; this.pvpAdmin('striker_room_close', {}); },
        back:  () => { this.pvpWantWatch = false; this.pvpRole = 'home'; this.pvpSig = null; this.pvpTick(); }
      }, this.pvpMsg);
      return;
    }

    // 내가 그 방에 들어가 있으면 대기실, 아니면 입구
    const inRoom = room && room.players &&
                   room.players.some(p => p.name === this.playerName);
    if(inRoom && room.state === 'lobby'){
      this.pvpRole = 'lobby';
      ui.pvpLobby(room, this.playerName, { leave: () => this.pvpLeave() });
      return;
    }
    if(inRoom && room.state === 'playing'){ this.pvpEnterMatch(room, false); return; }
    this.pvpRole = 'home';
    ui.pvpHome({ room, msg: this.pvpMsg }, {
      code: () => this.pvpAskCode(),
      join: code => this.pvpJoin(code),
      // 번호를 고쳐 쓰기 시작하면 그때 지운다. 1.5초 뒤에 저절로 사라지면
      // "번호가 틀렸다" 는 말을 학생이 읽기도 전에 없어진다.
      clear: () => { this.pvpMsg = ''; },
      back: () => this.closePvp(),
      teacher: () => this.pvpTeacherLogin()
    });
  }

  // 방 번호 넣는 화면. 되풀이 폴링이 이 화면을 덮지 않도록 잠깐 멈춘다.
  pvpAskCode(){
    this.pvpStopPolling();
    ui.pvpCodeAsk('', {
      join: code => { this.pvpJoinFromAsk(code); },
      back: () => { this.pvpMsg = ''; this.pvpSig = null; this.pvpTick(); this.pvpStartPolling(); }
    });
  }

  pvpJoinFromAsk(code){
    ui.pvpMsg('들어가는 중…');
    SAVE.rpc('striker_room_join',
             { p_name: this.playerName, p_pw: this.playerPw, p_code: code })
      .then(room => { this.pvpRole = 'lobby'; this.pvpStartPolling(); this.pvpRender(room, true); })
      .catch(e => ui.pvpCodeAsk(this.pvpWhy(e), {
        join: c => this.pvpJoinFromAsk(c),
        back: () => { this.pvpMsg = ''; this.pvpSig = null; this.pvpTick(); this.pvpStartPolling(); }
      }));
  }

  pvpJoin(code){
    ui.pvpMsg('들어가는 중…');
    SAVE.rpc('striker_room_join',
             { p_name: this.playerName, p_pw: this.playerPw, p_code: code })
      .then(room => { this.pvpRole = 'lobby'; this.pvpRender(room, true); })
      .catch(e => { this.pvpMsg = this.pvpWhy(e); this.pvpTick(); });
  }

  pvpLeave(){
    SAVE.rpc('striker_room_leave', { p_name: this.playerName, p_pw: this.playerPw })
      .catch(() => {})
      .then(() => { this.pvpRole = 'home'; this.pvpSig = null; this.pvpTick(); });
  }

  /* ----- 선생님 ----- */
  pvpTeacherLogin(){
    this.pvpStopPolling();
    ui.adminPrompt(async pw => {
      try {
        await SAVE.rpc('striker_admin_check', { p_admin: pw });
        this.adminPw = pw;
        this.pvpRole = 'teacher';
        this.pvpWantWatch = false;        // 들어오자마자 관전으로 끌려가지 않게
        this.pvpMsg = '';
        this.pvpSig = null;
        this.pvpTick();
        this.pvpStartPolling();
        return true;
      } catch(e){ return this.pvpWhy(e); }
    }, () => { this.pvpRole = 'home'; this.pvpSig = null; this.pvpTick(); this.pvpStartPolling(); });
  }

  // 선생님 전용 함수를 부르고, 끝나면 화면을 새로 그린다
  pvpAdmin(fn, args){
    ui.pvpMsg('처리하는 중…');
    SAVE.rpc(fn, Object.assign({ p_admin: this.adminPw }, args))
      .then(() => { this.pvpMsg = ''; this.pvpTick(); })
      .catch(e => { this.pvpMsg = this.pvpWhy(e); this.pvpTick(); });
  }

  // 서버가 돌려준 이유를 사람이 읽을 수 있게 — 흔한 원인은 할 일까지 알려 준다
  pvpWhy(e){
    const m = String(e && e.message || '');
    const found = m.match(/"message"\s*:\s*"([^"]+)"/);
    const why = found ? found[1] : '';

    // PvP 용 SQL 을 아직 실행하지 않았을 때 (PostgREST 가 함수를 못 찾는다)
    if(/PGRST202/.test(m) || /Could not find the function/i.test(m) || /schema cache/i.test(m)){
      return 'PvP 기능이 서버에 아직 없습니다 — sql/pvp.sql 을 Supabase 에서 한 번 실행해 주세요.';
    }
    if(/HTTP 401/.test(m) || /Invalid API key/i.test(m)){
      return '서버 키가 맞지 않습니다 — config.js 의 key 를 확인해 주세요.';
    }
    if(why) return why;
    if(/HTTP 404/.test(m)) return '서버에서 그 기능을 찾지 못했습니다 — sql/pvp.sql 을 실행했는지 확인해 주세요.';
    if(/HTTP 4\d\d|HTTP 5\d\d/.test(m)) return '서버가 거절했습니다. (' + m.slice(0, 60) + ')';
    if(/abort/i.test(m)) return '서버가 제때 답하지 않았습니다 — 인터넷 연결을 확인해 주세요.';
    return '서버에 닿지 못했습니다 — 인터넷 연결과 config.js 의 주소를 확인해 주세요.';
  }

  /* ========================== PvP 경기 ==========================
     화면은 **언제나 내 팀이 아래, 상대 팀이 위**다.
     서로 주고받는 좌표는 '블루 기준'(canon)으로 통일하고, 레드 쪽에서는 위아래를
     뒤집어 그린다. 그래서 두 사람이 같은 장면을 서로 자기 쪽에서 보게 된다.
     기체끼리는 부딪히지 않는다 — 두 컴퓨터의 위치가 조금씩 달라 생기는 다툼을 없앤 것이다.
     ============================================================ */

  // 블루 기준 ↔ 내 화면. 같은 함수를 두 번 쓰면 제자리로 돌아온다.
  pvpFlip(y){ return this.pvp.team === 2 ? H - y : y; }

  // 내가 움직일 수 있는 아래쪽 반
  get pvpLowY(){ return H / 2 + CONFIG.pvpMargin; }
  get pvpHighY(){ return H - CONFIG.pvpMargin; }

  pvpEnterMatch(room, spectate){
    this.pvpStopPolling();
    ui.hide();
    ui.showPauseBtn(false);

    const me = this.playerName;
    const mine = (room.players || []).find(p => p.name === me);
    const team = spectate ? 1 : (mine ? mine.team : 0);
    if(!spectate && !team){ this.pvpMsg = '팀이 정해지지 않았습니다.'; this.pvpTick(); return; }

    // 능력치는 저장된 기록 그대로 쓴다 (선생님이 '각자 키운 그대로' 로 정했다)
    this.resetRun();
    if(this.loadedSave) this.applySave(this.loadedSave);

    const kind  = KINDS[room.kind] ? room.kind : 'life';
    const lives = room.lives || (CONFIG.pvpLivesPer * room.mode);
    const secs  = room.seconds || CONFIG.pvpTimeDefault;
    // 3초 세고 나서 시작한다. 시계도 그때부터 간다.
    // ★ 시작 순간은 서버가 정한다(2026-12-17). 각자 '알아챈 순간' 부터 셌더니 화면마다 몇 초씩 달랐다.
    //   this.time.now 를 쓰지 않는다 — 창이 가려져 있으면 멈춰 있던 옛 시각이라 그만큼 어긋난다.
    const ck = this.pvpClock && this.pvpClock.code === room.code ? this.pvpClock : null;
    const startAt = (ck ? ck.at : performance.now()) + CONFIG.pvpCountdown * 1000;
    this.pvp = {
      on: true, spectate: !!spectate, room, code: room.code, mode: room.mode,
      kind, team, foe: FOE(team), ships: {},
      lives: { 1: lives, 2: lives }, lives0: lives,
      kills: { 1: 0, 2: 0 }, secs, rtt: ck ? ck.rtt : Infinity, tickAt: performance.now(), timeUp: 0,
      startAt, endAt: kind === 'time' ? startAt + secs * 1000 : Infinity,
      ended: false, posCd: 0, fireCd: 0, fireNetCd: 0, fireQ: [], respawnAt: 0, hudCd: 0, netErr: ''
    };

    this.pvpClearField();
    this.pvpDrawArena();
    this.state = 'pvpplay';
    ui.setWho('');
    ui.pvpHudShow(spectate, {
      stop:    () => this.pvpStopNow(),            // 관전 — 경기 중단
      special: () => this.pvpUseSpecial()          // 플레이 — 기체 특수기능
    });
    // 시작 전 숫자 세기 — 관전 화면은 가로로 눕혀 보므로 글자도 같이 돌려 준다
    this.pvpFx = this.add.graphics().setDepth(3);     // 남의 레이저 줄기를 그릴 곳
    this.pvp.cd = this.add.text(W / 2, H / 2, String(CONFIG.pvpCountdown), {
      fontFamily: '"Press Start 2P", monospace', fontSize: '56px', color: '#e8f0ff'
    }).setOrigin(0.5).setDepth(9).setAngle(spectate ? -90 : 0);

    // 내 기체 세우기
    if(spectate){
      this.player.setVisible(false).setActive(false);
      this.player.body.enable = false;
      this.shieldRings.forEach(r => r.setVisible(false));
    } else {
      // 기체 특수기능은 한 판에 딱 한 번 쓸 수 있다 (아이템은 쓰지 않는다)
      this.specials = zeroSpecials();
      if(this.specialKey) this.specials[this.specialKey] = 1;
      this.laserUntil = 0; this.stealthUntil = 0; this.stealthOn = false;
      this.hp = this.maxHp * CONFIG.pvpHpMul;
      this.player.setTexture(this.shipDef.tex)
        .setPosition(W / 2, this.pvpHighY - 40)
        .setVisible(true).setActive(true).setAlpha(1).setAngle(0)
        .setTint(TEAM[team].col);          // 내 기체도 우리 팀 색으로
      this.player.body.enable = true;
      this.drawShields();
      this.trail.start();
      this.pvp.ships[me] = { name: me, me: true, team, hp: this.hp, max: this.hp,
                             alive: true, last: this.time.now, spr: this.player };
    }
    this.physics.world.resume();
    // 세는 동안은 아무도 다치지 않는다
    this.invuln = startAt;
    ui.pvpSpecialBtn(spectate ? null : (this.specialKey ? SPECIALS[this.specialKey] : null));

    // 통로 열기
    NET.join(room.code, me, m => this.pvpOnMsg(m))
      .then(() => {
        if(!this.pvp.on) return;
        NET.send(this.pvpHello());
        ui.pvpNote(spectate && !ck && SAVE.on() ? '화면마다 시계가 다를 수 있습니다 — sql/pvp.sql 을 다시 실행해 주세요' : '');
      })
      .catch(e => {
        this.pvp.netErr = String(e && e.message || '연결에 실패했습니다');
        ui.pvpNote('연결 실패 — ' + this.pvp.netErr);
      });

    // 선생님이 경기를 끝내거나 방을 닫았는지 가끔 확인한다
    // (창이 가려져 update() 가 멈춰 있어도 이 확인은 돈다 — 시간이 다 된 것도 여기서 한 번 더 본다)
    const P = this.pvp, mineOn = () => this.pvp === P && P.on && !P.ended;
    if(this.pvpWatch) clearInterval(this.pvpWatch);
    this.pvpWatch = setInterval(() => {
      if(!mineOn()) return;
      this.pvpCheckEnd(performance.now());
      if(!mineOn()) return;
      this.pvpRoomRpc('striker_room_state', {}).then(r => {
        if(!mineOn()) return;
        // ★ 방 번호까지 본다 — 새 경기가 시작되면 그 방을 내 방으로 착각해 영영 안 끝났다
        if(r && r.code === P.code && r.state === 'playing'){ this.pvpSync(); return; }
        this.pvpTold(r && r.code === P.code ? r.result : null, '선생님이 경기를 끝냈습니다');
      }).catch(() => {});
    }, 4000);
  }

  // 위는 상대, 아래는 우리 — 눈으로 바로 알 수 있게 옅게 칠하고 가운데 선을 긋는다
  pvpDrawArena(){
    if(this.pvpGfx) this.pvpGfx.destroy();
    const g = this.add.graphics().setDepth(0.5);
    const mineC = TEAM[this.pvp.team].col, foeC = TEAM[this.pvp.foe].col;
    g.fillStyle(foeC, 0.07).fillRect(0, 0, W, H / 2);
    g.fillStyle(mineC, 0.07).fillRect(0, H / 2, W, H / 2);
    g.lineStyle(2, 0xffffff, 0.16);
    for(let x = 0; x < W; x += 18) g.lineBetween(x, H / 2, x + 10, H / 2);
    this.pvpGfx = g;
  }

  pvpHello(){
    return { t: 'hi', tm: this.pvp.team, sh: this.ship, v: GAME_VER,
             hp: Math.round(this.hp), mx: Math.round(this.maxHp * CONFIG.pvpHpMul),
             // 살았는지도 같이 보낸다 — 'd' 소식을 놓쳐도 5초마다 스스로 바로잡는다 (아래 'hi' 처리 참고)
             alive: !this.pvp.dead, at: Math.round(this.time.now),
             sd: this.shieldStacks,       // 보호막 겹 수 — 남의 화면에도 고리가 보이게
             sp: this.pvp.spectate ? 1 : 0 };
  }

  pvpClearField(){
    [this.enemies, this.ebullets, this.pbullets, this.missiles, this.pickups,
     this.allies, this.pvpB].forEach(g => g && g.clear(true, true));
    if(this.laserGfx) this.laserGfx.clear();
    if(this.spawnTimer) this.spawnTimer.remove();
    if(this.bossTimer) this.bossTimer.remove();
    this.cancelPendingBoss();
    this.boss = null;
    ui.showBoss(false);
    this.laserUntil = 0; this.stealthUntil = 0; this.empUntil = 0;
  }

  /* ---------- 받은 소식 ---------- */
  pvpOnMsg(m){
    const P = this.pvp;
    if(!P || !P.on || !m || !m.n || m.n === this.playerName) return;
    // 두 번 보낸 소식은 한 번만 센다 (번호가 같거나 더 낮으면 이미 받은 것)
    if(m.q != null){
      P.seenQ = P.seenQ || {};
      if((P.seenQ[m.n] || 0) >= m.q) return;
      P.seenQ[m.n] = m.q;
    }
    let sh = P.ships[m.n];

    if(m.t === 'hi'){
      // 판 번호가 다르면 누군가 옛 파일을 들고 있는 것이다 — 조용히 넘기지 말고 알린다
      if(m.v && m.v !== GAME_VER && !P.verWarned){
        P.verWarned = true;
        ui.pvpNote('⚠ 게임 판이 서로 다릅니다 (' + m.n + ': ' + m.v + ' / 나: ' + GAME_VER +
                   ') — 새로고침(Ctrl+F5) 하세요');
      }
      if(m.sp) return;                                  // 관전자는 기체를 만들지 않는다
      if(!sh) sh = this.pvpAddShip(m.n, m.tm, m.sh);
      sh.max = m.mx || sh.max; sh.hp = m.hp != null ? m.hp : sh.hp;
      if(m.sd != null) sh.sd = m.sd;
      sh.last = this.time.now;
      // ★ 'd'(죽음) 소식을 놓치면 그 사람이 계속 살아 있는 것처럼 남아 팀라이프 경기가
      //   영영 안 끝났다(3:3 에서 실제로 겪었다) — 5초마다 다시 오는 이 소개에 살았는지도
      //   실어서 어긋나면 스스로 바로잡는다. 순서가 뒤바뀐 옛 소식에 속지 않게
      //   보낸 시각(`at`)이 더 최신일 때만 따른다. `pvpKill`/`pvpRevive` 를 그대로 써서
      //   목숨·격추 수 계산이 실제 죽음을 놓쳤을 때와 똑같이 한 번만 들어가게 한다.
      if(m.alive != null && (m.at || 0) >= (sh.hiAt || 0)){
        sh.hiAt = m.at || 0;
        if(!m.alive && sh.alive) this.pvpKill(sh);
        else if(m.alive && !sh.alive) this.pvpRevive(sh);
      }
      // 처음 보는 사람이면 나도 내 소개를 한 번 돌려준다
      if(!this._helloBack) this._helloBack = {};
      if(!this._helloBack[m.n]){ this._helloBack[m.n] = 1; NET.send(this.pvpHello()); }
      return;
    }
    // ★ 기체가 없는 사람(관전 중인 선생님)도 보내는 소식이다 — 기체 확인보다 먼저 처리한다.
    //   아래 `if(!sh) return;` 뒤에 두었다가 선생님이 보낸 카드·종료 소식이 통째로 버려졌다.
    if(m.t === 'dmg'){ if(m.to === this.playerName) this.pvpTakeHit(m.v || 1); return; }
    if(m.t === 'sp'){ this.pvpFoeSpecial(m); return; }
    if(m.t === 'cards'){ this.pvpCardsOpen(m.list || [], m.vals || []); return; }
    if(m.t === 'pick'){ this.pvpCardPicked(m.n, m.i); return; }
    if(m.t === 'reveal'){ this.pvpCardsReveal(m.picks || {}, m.vals || []); return; }
    if(m.t === 'end'){ this.pvpTold(m, P.timeUp ? '' : '선생님이 경기를 끝냈습니다'); return; }
    if(m.t === 'void'){ this.pvpVoid(false); return; }

    if(!sh){                                            // 소개를 못 받았어도 자리는 만든다
      if(m.t === 'p' && m.tm) sh = this.pvpAddShip(m.n, m.tm, null);
      if(!sh) return;
    }
    sh.last = this.time.now;

    if(m.t === 'p'){
      sh.tx = m.x; sh.ty = this.pvpFlip(m.y);
      if(m.a) this.pvpSetAllies(m.n, sh.team, m.a);
      if(m.sd != null) sh.sd = m.sd;
      if(m.hp != null){
        const drop = (sh.hp || 0) - m.hp;
        sh.hp = m.hp;
        if(drop > 0 && sh.spr && sh.alive) this.pvpHitFx(sh, drop);
      }
      if(!sh.alive) this.pvpRevive(sh);
    }
    else if((m.t === 'f' || m.t === 'af') && this.pvpStale(sh, m)){ /* 밀린 탄 — 관전 화면에는 그리지 않는다 */ }
    else if(m.t === 'f'){
      // 묶어 보낸 자리들을 **쏜 간격 그대로** 뿌린다 (위력·개수·발사각은 묶음 전체가 같다).
      // 받은 순간 한꺼번에 뿌렸더니 여러 발이 겹쳐 한 덩어리로 보이고 그 사이가 비었다(2026-12-17 관전 화면).
      // 묶는 간격만큼 일정하게 늦춰 그리면 고르게 나온다 — 기체 자리도 그만큼 늦게 오므로 서로 맞는다.
      // `p` 가 없으면 옛 판이 보낸 한 발짜리 소식이다 — 판이 섞여도 동작은 하게 둔다.
      if(m.p) m.p.forEach(q => {
        const put = () => { if(this.pvp === P && P.on && !P.ended) this.pvpSpawnBullets(sh.team, q[0], this.pvpFlip(q[1]), m.d, m.c, m.s); };
        const wait = q[2] == null ? 0 : CONFIG.pvpFireMs * P.mode - q[2];     // 옛 판은 셋째 칸이 없다 → 바로
        if(wait > 0) this.time.delayedCall(wait, put); else put();
      });
      else this.pvpSpawnBullets(sh.team, m.x, this.pvpFlip(m.y), m.d, m.c, m.s);
      // 타이푼의 저절로 나가는 유도탄 — 같은 소식에 자리만 얹어 온다
      if(m.ms) m.ms.forEach(q => this.pvpSpawnMissile(sh.team, q[0], this.pvpFlip(q[1]), m.md, 0));
    }
    else if(m.t === 'h'){
      // 누군가 맞았다 — **모든 화면에서** 맞는 효과가 보여야 한다
      const drop = (sh.hp || 0) - m.hp;
      sh.hp = m.hp;
      if(drop > 0 && sh.spr && sh.alive) this.pvpHitFx(sh, drop);
    }
    else if(m.t === 'al'){ this.pvpSetAllies(m.n, sh.team, m.a || []); }
    else if(m.t === 'af'){
      (m.p || []).forEach(q => this.pvpSpawnBullets(sh.team, q[0], this.pvpFlip(q[1]), m.d, 1, 0));
    }
    else if(m.t === 'st'){
      // 스텔스 — **남은 시간까지 받아** 둬서 내 화면에서와 똑같이 흐려지고 똑같이 깜빡이게 한다.
      // 투명도를 여기서 바로 넣지 않는다 — update() 의 '남의 기체 따라 그리기' 가 매 프레임
      // alpha 를 1 로 되돌려 버리기 때문이다 (그래서 남의 화면에는 스텔스가 안 보였다).
      sh.stealth = !!m.on;
      sh.stUntil = m.on ? this.time.now + (m.ms || CONFIG.stealthSec * 1000) : 0;
      if(!m.on && sh.spr) sh.spr.setAlpha(1);
    }
    else if(m.t === 'lz'){ sh.laser = !!m.on; }
    else if(m.t === 'd'){ this.pvpKill(sh); }
    else if(m.t === 'r'){ sh.hp = m.hp; sh.tx = m.x; sh.ty = this.pvpFlip(m.y); this.pvpRevive(sh); }
  }

  /* 관전 화면 — 밀린 탄 소식인가 (2026-12-17)
     화면이 멈춘 동안(가려진 창)이나 통신이 막혔다 풀릴 때 밀린 탄을 모두 그리면 한꺼번에 쏟아져 보인다.
     학생 화면은 그대로 그린다 — 창을 가려서 탄을 피하는 길이 생기지 않게.
     at = 보낸 쪽의 시각. 두 기기의 시각은 서로 다르므로 '가장 빨리 온 것' 을 기준(off)으로 얼마나 늦었는지만 본다.
     off 를 조금씩 따라가게 해서, 보낸 쪽이 새로고침해 시각이 바뀌어도 저절로 다시 맞는다. */
  pvpStale(sh, m){
    const P = this.pvp, now = performance.now();
    if(!P.spectate) return false;
    let late = 0;
    if(m.at != null){
      const off = now - m.at;
      if(sh.off == null || off < sh.off || m.at < sh.offAt) sh.off = off;
      late = off - sh.off;
      sh.off += late * 0.05; sh.offAt = m.at;
    }
    return late > CONFIG.pvpLateMs || now - P.tickAt > CONFIG.pvpLateMs;
  }

  /* 남의 기체를 얼마나 흐리게 그릴지 — 스텔스가 켜져 있으면 내 화면에서와 같은 값을 쓴다.
     (스텔스 중이 아니면 1 = 그대로 보인다)
     'st' 소식의 꺼짐을 놓쳐도 받은 남은 시간이 지나면 저절로 풀린다. */
  pvpStealthAlpha(sh, time){
    if(!sh.stealth) return 1;
    if(!sh.stUntil) return 0.32;                      // 남은 시간을 못 받았으면 그냥 흐리게
    const left = sh.stUntil - time;
    if(left <= 0){ sh.stealth = false; sh.stUntil = 0; return 1; }
    return left < CONFIG.stealthWarnSec * 1000        // 끝나기 2초 전부터 깜빡인다
      ? (Math.floor(left / 130) % 2 ? 0.9 : 0.15) : 0.32;
  }

  // 맞는 효과 (내가 맞든 남이 맞든 같은 모양)
  pvpHitFx(sh, dmg){
    const x = sh.spr.x, y = sh.spr.y;
    this.boomers[COL.cyan].explode(Math.min(26, 6 + Math.round(dmg)), x, y);
    this.boomers[COL.amber].explode(3, x, y);
    if(sh.me) return;
    sh.spr.setTintFill(0xffffff);
    this.time.delayedCall(70, () => {
      if(sh.spr && sh.spr.active){ sh.spr.clearTint(); sh.spr.setTint(TEAM[sh.team].col); }
    });
  }

  // 동그란 파장 (EMP 처럼 '무슨 일이 일어났다' 를 멀리서도 알게)
  pvpRing(x, y, color){
    const c = this.add.circle(x, y, 70).setStrokeStyle(3, color, 0.9)
                  .setFillStyle(color, 0.05).setDepth(6).setScale(0.1);
    this.tweens.add({ targets:c, scale:1, alpha:0, duration:600, ease:'Quad.easeOut',
                      onComplete: () => c.destroy() });
  }

  // 남의 지원 폭격기 — 주인이 보내 주는 자리에 그려 준다 (주인 화면에서만 맞는다)
  pvpSetAllies(name, team, list){
    const P = this.pvp;
    if(!P) return;
    P.gh = P.gh || {};
    const arr = P.gh[name] = P.gh[name] || [];
    while(arr.length > list.length){ const g = arr.pop(); if(g) g.destroy(); }
    list.forEach((pos, i) => {
      const x = pos[0], y = this.pvpFlip(pos[1]);
      if(!arr[i]){
        arr[i] = this.add.image(x, y, 'ally').setDepth(3).setTint(TEAM[team].col);
        if(team !== P.team) arr[i].setFlipY(true);
      }
      arr[i].setPosition(Phaser.Math.Linear(arr[i].x, x, 0.4),
                         Phaser.Math.Linear(arr[i].y, y, 0.4));
    });
  }

  pvpClearGhosts(name){
    const P = this.pvp;
    if(!P || !P.gh) return;
    const names = name ? [name] : Object.keys(P.gh);
    names.forEach(n => { (P.gh[n] || []).forEach(g => g && g.destroy()); delete P.gh[n]; });
  }

  pvpAddShip(name, team, shipKey){
    const tex = (SHIPS[shipKey] || SHIPS.striker).tex;
    // 아직 자리를 못 받았을 때의 첫 자리 — 자기 반쪽에 세운다 (가운데 선 위에 겹치지 않게)
    const y0 = team === this.pvp.team ? H - 90 : 90;
    const spr = this.add.image(W / 2, y0, tex).setDepth(4);
    spr.setTint(TEAM[team].col);
    if(team !== this.pvp.team) spr.setFlipY(true);      // 상대는 이쪽을 보고 있다
    const lab = this.add.text(W / 2, 0, name, {
      fontFamily: 'Gothic A1, sans-serif', fontSize: '11px', color: '#e8f0ff'
    }).setOrigin(0.5).setDepth(5).setAlpha(0.85).setAngle(this.pvp.spectate ? -90 : 0);
    const sh = { name, team, hp: 100, max: 100, alive: true, last: this.time.now,
                 spr, lab, tx: spr.x, ty: spr.y };
    this.pvp.ships[name] = sh;
    return sh;
  }

  /* ---------- 탄 ---------- */
  pvpSpawnBullets(team, x, y, dmg, count, spread){
    const foe = team !== this.pvp.team;
    const up  = foe ? 1 : -1;                           // 상대 탄은 내려오고, 우리 탄은 올라간다
    const n = Math.max(1, Math.min(5, count || 1));
    for(let i = 0; i < n; i++){
      const t = n === 1 ? 0 : (i / (n - 1)) - 0.5;
      const deg = t * (spread || 0);
      const dx = t * 13 * (n - 1);
      const b = this.pvpB.create(x + dx, y + 18 * up, 'pbullet').setDepth(3);
      b.body.setSize(6, 16, true);
      b.setTint(TEAM[team].col);
      b.setAngle(deg * up);
      b.setData('dmg', dmg);
      b.setData('foe', foe);
      b.setData('team', team);                          // B52 폭탄이 어느 팀 탄을 지울지 가린다
      this.physics.velocityFromRotation(
        Phaser.Math.DegToRad(up < 0 ? (-90 + deg) : (90 - deg)), 580 * CONFIG.pvpBulletMul, b.body.velocity);
    }
  }

  /* ---------- PvP 유도탄 (타이푼, 2026-12-17) ----------
     탄과 같은 그룹(pvpB)에 넣어서 맞는 판정·폭탄에 지워지는 것·화면 밖 정리가 모두 탄과 똑같이 돈다.
     방향은 화면마다 스스로 튼다 — 맞았는지는 언제나 맞은 쪽 화면이 정하므로 조금 달라도 어긋나지 않는다. */
  pvpSpawnMissile(team, x, y, dmg, deg){
    const foe = team !== this.pvp.team;
    const m = this.pvpB.create(x, y + (foe ? 14 : -14), 'missile').setDepth(3);
    m.body.setSize(9, 16, true);
    m.setTint(TEAM[team].col);
    m.setData('dmg', dmg); m.setData('foe', foe); m.setData('team', team);
    m.setData('homing', true);
    m.setData('ang', Phaser.Math.DegToRad(foe ? 90 - deg : -90 + deg));
    m.setData('spd', 130);
    m.setData('life', 4000);
    m.setRotation(m.getData('ang') + Math.PI / 2);
  }

  // 유도탄 3발을 0.4초 간격으로 — 쏜 사람(sh)이 그때 있는 자리에서 나간다. 쏜 사람도 남도 이 함수를 쓴다.
  pvpLaunchMissiles(sh, dmg){
    const P = this.pvp;
    for(let i = 0; i < 3; i++){
      this.time.delayedCall(i * CONFIG.missile3GapMs, () => {
        if(this.pvp !== P || P.ended || !sh.alive || !sh.spr) return;
        this.pvpSpawnMissile(sh.team, sh.spr.x, sh.spr.y, dmg, (i - 1) * 25);
      });
    }
  }

  // 매 프레임 — 가장 가까운 상대(스텔스 중이면 못 찾는다) 쪽으로 천천히 방향을 튼다
  pvpUpdateMissiles(delta){
    const P = this.pvp;
    this.pvpB.getChildren().slice().forEach(m => {
      if(!m.active || !m.getData('homing')) return;
      const life = m.getData('life') - delta;
      if(life <= 0){ this.popMissile(m); return; }
      m.setData('life', life);
      const spd = Math.min(CONFIG.pvpMissileSpeed, m.getData('spd') + delta * 0.4);
      m.setData('spd', spd);
      let best = null, bestD = Infinity;
      Object.values(P.ships).forEach(sh => {
        if(sh.team === m.getData('team') || !sh.alive || !sh.spr) return;
        if(sh.me ? this.stealthNow() : sh.stealth) return;
        const d = Phaser.Math.Distance.Between(m.x, m.y, sh.spr.x, sh.spr.y);
        if(d < bestD){ bestD = d; best = sh; }
      });
      let ang = m.getData('ang');
      if(best){
        // 남의 기체와는 물리로 부딪치지 않는다 — 닿으면 그림만 터뜨린다 (안 그러면 둘레를 빙빙 돈다)
        if(!best.me && bestD < 18){ this.popMissile(m); return; }
        ang = Phaser.Math.Angle.RotateTo(ang, Phaser.Math.Angle.Between(m.x, m.y, best.spr.x, best.spr.y),
                                         CONFIG.pvpMissileTurn * delta);
        m.setData('ang', ang);
      }
      this.physics.velocityFromRotation(ang, spd, m.body.velocity);
      m.setRotation(ang + Math.PI / 2);
      this.smoke.emitParticleAt(m.x, m.y);
    });
  }

  /* ---------- PvP 수리 (시그너스, 2026-12-17) ----------
     쓴 사람이 회복 비율(%)을 한 번 뽑아 알리고, 우리 팀은 **각자 자기 HP 를** 채운다 (HP 의 주인은 본인이다). */
  pvpRepairMe(pct){
    const P = this.pvp, max = this.maxHp * CONFIG.pvpHpMul;
    if(P.dead || P.ended) return;
    this.hp = Math.min(max, this.hp + Math.round(max * pct / 100));
    const mine = P.ships[this.playerName];
    if(mine) mine.hp = this.hp;
    P.hpDirty = true;                      // 다음 자리 소식에 바뀐 HP 를 싣는다
  }
  // 고쳐진 기체마다 초록 빛 — 모든 화면에서 부른다
  pvpRepairFx(team){
    Object.values(this.pvp.ships).forEach(sh => {
      if(sh.team !== team || !sh.alive || !sh.spr) return;
      this.boomers[COL.good].explode(22, sh.spr.x, sh.spr.y);
      this.pvpRing(sh.spr.x, sh.spr.y, COL.good);
    });
  }

  pvpFire(){
    if(this.pvp.spectate || this.pvp.dead) return;
    const n = this.bulletCount, dmg = this.d;
    this.pvpSpawnBullets(this.pvp.team, this.player.x, this.player.y, dmg, n, this.spread);
    // 소식은 바로 보내지 않고 모아 둔다 — 업그레이드로 빨라진 발사 속도만큼 매번 보내면
    // 사람이 늘수록(3:3) 통신량이 그대로 는다. 위력·개수·발사각은 경기 중 안 바뀌므로
    // 한 번만 적어 두고(pvpUpdate 의 fireNetCd 가 자리만 모아서) 묶어 보낸다.
    const P = this.pvp;
    P.fireQ = P.fireQ || [];
    P.fireQ.push([Math.round(this.player.x), Math.round(this.pvpFlip(this.player.y)), this.time.now]);   // 셋째 = 쏜 시각
    P.fireD = dmg; P.fireC = n; P.fireS = this.spread;
  }

  // 내 기체가 상대 탄에 맞았다 — 판단은 내가 한다
  pvpHitMe(player, b){
    const dmg = b.getData('dmg') || 1;
    b.destroy();
    this.pvpTakeHit(dmg);
  }

  // 레이저처럼 탄이 아닌 것에 맞았을 때도 여기로 온다 (피해 계산은 한 군데만)
  pvpTakeHit(dmg){
    const P = this.pvp;
    if(!P || !P.on || P.dead || P.spectate || P.ended || P.timeUp) return;
    if(this.time.now < this.invuln || this.god) return;

    if(this.shieldStacks > 0){                          // 보호막이 한 겹 벗겨진다
      this.shieldStacks--;
      this.drawShields();
      this.boomers[COL.good].explode(24, this.player.x, this.player.y);
      this.invuln = this.time.now + 700;
      return;
    }
    const real = Math.max(1, (dmg || 1) - this.defense);
    this.hp -= real;
    this.boomers[COL.cyan].explode(Math.min(30, 6 + real), this.player.x, this.player.y);
    this.blink(260);
    // 내가 맞았다는 소식에는 맞은 양이 함께 간다 — 쏜 사람 화면에서도 효과가 보이게
    const mine = P.ships[this.playerName];
    if(mine) mine.hp = this.hp;
    if(this.hp <= 0) this.pvpIDied();
    else P.hpDirty = true;        // 맞을 때마다 보내면 한도를 넘는다 — 0.15초마다 모아 보낸다
  }

  /* ---------- 경기 중 특수기능 (한 목숨에 한 번 — 다시 태어나면 pvpMyRespawn 이 채운다) ---------- */
  pvpUseSpecial(){
    const P = this.pvp;
    if(!P || !P.on || P.spectate || P.dead || P.ended) return false;
    if(this.time.now < P.startAt) return false;         // 세는 동안은 못 쓴다
    const k = this.specialKey;
    if(!k || this.specials[k] <= 0) return false;
    if(this.time.now < (P.mutedUntil || 0) && (k === 'laser' || k === 'emp' || k === 'missile')){
      ui.pvpNote('EMP 에 걸려 있어 지금은 쓸 수 없습니다');
      return false;                                   // 아직 쓰지 않은 것으로 둔다
    }
    // 우리 팀이 모두 멀쩡하면 수리를 아껴 둔다 (혼자 하기의 수리와 같은 규칙)
    if(k === 'repair' && !Object.values(P.ships).some(sh => sh.team === P.team && sh.alive && sh.hp < sh.max)){
      ui.pvpNote('우리 팀 HP 가 모두 가득합니다');
      return false;
    }
    this.specials[k] = 0;
    ui.pvpSpecialBtn(SPECIALS[k], true);                // 다 썼다고 표시
    if(k === 'laser')   this.startLaser();
    if(k === 'stealth') this.startStealth();
    if(k === 'support') this.callSupport();
    if(k === 'emp'){                                    // 상대는 한동안 못 쏜다
      this.pvpRing(this.player.x, this.player.y, TEAM[P.team].col);
      this.boomers[COL.cyan].explode(40, this.player.x, this.player.y);
      ui.pvpNote('EMP! 상대가 ' + CONFIG.empSec + '초 동안 못 쏩니다');
    }
    let v;
    if(k === 'bomb'){
      // B52 폭탄 — 내 화면의 상대 탄을 지우고, 상대 팀 모두에게 피해를 알린다.
      // 맞았는지·얼마나 깎이는지는 맞은 쪽이 판단한다(레이저와 같은 규칙) — 그래서 피해량만 실어 보낸다.
      v = Math.round(this.d * CONFIG.pvpBombMul);
      this.pvpBombFx(this.player.x, this.player.y, P.team);
      ui.pvpNote('폭탄! 상대 팀 모두에게 ' + v + ' 피해');
    }
    if(k === 'missile'){                                // 타이푼 — 유도탄 3발
      v = Math.round(this.d * CONFIG.missile3Mul);
      this.pvpLaunchMissiles(P.ships[this.playerName], v);
    }
    if(k === 'repair'){                                 // 시그너스 — 우리 팀 모두 10~20% 회복
      v = Phaser.Math.Between(CONFIG.pvpRepairMin, CONFIG.pvpRepairMax);
      this.pvpRepairMe(v);
      this.pvpRepairFx(P.team);
      ui.pvpNote('수리! 우리 팀 모두 HP ' + v + '% 회복');
    }
    NET.sure({ t: 'sp', k, tm: P.team, v });
    return true;
  }

  // 남이 특수기능을 썼다
  pvpFoeSpecial(m){
    const P = this.pvp;
    if(!P || !P.on) return;
    const foe = m.tm && m.tm !== P.team;
    const who = SPECIALS[m.k] ? SPECIALS[m.k].name : '특수기능';
    const sh = P.ships[m.n];
    if(m.k === 'bomb'){
      // 모두의 화면이 같은 것을 보게 — 터지는 그림과 '쓴 팀의 상대 탄 지우기' 는 누구 화면에서나 한다
      if(sh && sh.spr) this.pvpBombFx(sh.spr.x, sh.spr.y, m.tm || 1);
      if(foe && !P.spectate){
        this.pvpTakeHit(m.v || 1);        // 무적·스텔스·보호막·방어력은 pvpTakeHit 이 알아서 본다
        ui.pvpNote(m.n + ' 의 폭탄에 맞았습니다!');
        return;
      }
    }
    if(m.k === 'missile' && sh) this.pvpLaunchMissiles(sh, m.v || 1);
    if(m.k === 'repair'){
      this.pvpRepairFx(m.tm || 1);                      // 빛은 상대·관전 화면에서도 보인다
      if(!foe && !P.spectate){
        this.pvpRepairMe(Math.min(CONFIG.pvpRepairMax, m.v || 0));
        ui.pvpNote(m.n + ' 의 수리 — HP ' + m.v + '% 회복!');
        return;
      }
    }
    if(m.k === 'emp'){
      if(sh && sh.spr) this.pvpRing(sh.spr.x, sh.spr.y, TEAM[m.tm || 1].col);
      if(foe && !P.spectate){
        P.mutedUntil = this.time.now + CONFIG.empSec * 1000;
        // 쏘는 것뿐 아니라 **켜져 있던 레이저포까지** 꺼진다
        if(this.time.now < this.laserUntil){
          this.laserUntil = 0; P.lzSent = false;
          if(this.laserGfx) this.laserGfx.clear();
          NET.sure({ t:'lz', on:0 });   // 꺼짐은 놓치면 남의 화면에 남는다 — 반드시 두 번 보낸다
        }
        ui.pvpNote('EMP 에 맞았습니다 — ' + CONFIG.empSec + '초 동안 못 쏩니다');
        return;
      }
    }
    ui.pvpNote(m.n + ' — ' + who);
  }

  // PvP 폭탄이 터지는 그림 + team 의 상대 팀 탄을 전부 지운다.
  // 쓴 사람·맞은 사람·관전자 모두 이 함수를 부른다 — 그래야 어느 화면에서나 같은 탄이 사라진다.
  pvpBombFx(x, y, team){
    const ring = this.add.image(x, y, 'ring')
      .setDepth(7).setBlendMode(Phaser.BlendModes.ADD).setTint(TEAM[team].col).setScale(0.3);
    this.tweens.add({ targets:ring, scale:16, alpha:{ from:.95, to:0 },
      duration:620, ease:'Cubic.easeOut', onComplete:() => ring.destroy() });
    this.cameras.main.flash(200, 190, 225, 255);
    if(!REDUCED) this.cameras.main.shake(300, 0.01);
    this.pvpB.getChildren().slice().forEach(b => {
      if(!b.active || b.getData('team') === team) return;
      this.boomers[COL.white].explode(3, b.x, b.y);
      b.destroy();
    });
  }

  pvpIDied(){
    const P = this.pvp;
    P.dead = true;
    this.hp = 0;
    // 쓰던 레이저는 여기서 끝난다 (줄기가 남지 않게)
    this.laserUntil = 0;
    if(this.laserGfx) this.laserGfx.clear();
    // 스텔스도 여기서 끝난다 — 안 끄면 다시 태어난 뒤 무적 없이 투명한 채로 남는다
    this.stealthUntil = 0; this.stealthOn = false; this.player.setAlpha(1);
    // 묶여서 아직 안 나간 발사 소식도 비운다 — 안 비우면 되살아날 때 죽은 자리에서
    // 뒤늦게 총알 하나가 나가는 것처럼 보인다(발사 소식은 죽어 있는 동안 멈춰 있으니까).
    P.fireQ = []; P.misQ = [];
    const mine = P.ships[this.playerName];
    if(mine){ mine.hp = 0; mine.alive = false; }
    this.boomers[COL.cyan].explode(46, this.player.x, this.player.y);
    this.boomers[COL.amber].explode(28, this.player.x, this.player.y);
    if(!REDUCED) this.cameras.main.shake(380, 0.012);
    this.player.setVisible(false).setActive(false);
    this.player.body.enable = false;
    this.shieldRings.forEach(r => r.setVisible(false));
    NET.sure({ t: 'd' });
    P.kills[P.foe] = (P.kills[P.foe] || 0) + 1;      // 나를 잡은 쪽의 격추 수
    if(P.kind === 'life'){
      P.lives[P.team] = Math.max(0, P.lives[P.team] - 1);
      P.respawnAt = P.lives[P.team] > 0 ? this.time.now + CONFIG.pvpRespawnMs : 0;
    } else {
      P.respawnAt = this.time.now + CONFIG.pvpRespawnMs;   // 타임어택은 목숨을 세지 않는다
    }
    this.pvpCheckEnd();
  }

  pvpMyRespawn(){
    const P = this.pvp;
    P.dead = false; P.respawnAt = 0;
    this.resetAuto();             // 저절로 나가는 유도탄·생기는 보호막도 처음부터 다시 센다
    this.hp = this.maxHp * CONFIG.pvpHpMul;
    this.player.setPosition(W / 2, this.pvpHighY - 40)
      .setVisible(true).setActive(true).setAlpha(1);
    this.player.body.enable = true;
    this.invuln = 0;              // 선생님 요청 — 경기에서는 다시 태어나도 무적 시간이 없다
    // 선생님 요청(2026-12-16) — 다시 태어나면 기체 특수기능(레이저포·EMP·스텔스 등)도 다시 1개.
    // 그래서 '한 판에 한 번' 이 아니라 '한 목숨에 한 번' 이다. 안 썼으면 그대로 1개(쌓이지 않는다).
    if(this.specialKey){
      this.specials[this.specialKey] = 1;
      ui.pvpSpecialBtn(SPECIALS[this.specialKey], false);
    }
    const mine = P.ships[this.playerName];
    if(mine){ mine.hp = this.hp; mine.alive = true; }
    NET.sure({ t: 'r', x: Math.round(this.player.x),
               y: Math.round(this.pvpFlip(this.player.y)), hp: Math.round(this.hp) });
  }

  pvpKill(sh){
    if(!sh.alive) return;
    sh.alive = false; sh.hp = 0;
    sh.stealth = false; sh.stUntil = 0;    // 죽으면 스텔스도 끝난다 (되살아날 때 투명하지 않게)
    if(sh.spr) sh.spr.setAlpha(1);
    this.pvpClearGhosts(sh.name);          // 주인이 죽으면 폭격기도 사라진다
    if(sh.spr && sh.spr !== this.player){
      this.boomers[COL.cyan].explode(40, sh.spr.x, sh.spr.y);
      sh.spr.setVisible(false);
      if(sh.lab) sh.lab.setVisible(false);
    }
    const P = this.pvp;
    P.kills[FOE(sh.team)] = (P.kills[FOE(sh.team)] || 0) + 1;
    if(P.kind === 'life') P.lives[sh.team] = Math.max(0, P.lives[sh.team] - 1);
    this.pvpCheckEnd();
  }

  pvpRevive(sh){
    if(sh.alive) return;
    sh.alive = true;
    if(sh.spr && sh.spr !== this.player){
      sh.spr.setVisible(true);
      if(sh.lab) sh.lab.setVisible(true);
    }
  }

  /* ---------- 끝내기 ---------- */
  pvpCheckEnd(now = this.time.now){
    const P = this.pvp;
    if(!P.on || P.ended || now < P.startAt) return null;

    if(P.kind === 'life'){
      // 목숨을 다 쓰고 그 팀이 전부 쓰러지면 끝
      const wiped = t => P.lives[t] <= 0 &&
        Object.values(P.ships).filter(s => s.team === t).every(s => !s.alive);
      if(wiped(1)) return this.pvpFinish(2);
      if(wiped(2)) return this.pvpFinish(1);
      return null;
    }
    // 타임어택 — 시간이 다 되면 격추 수로 가린다 (같으면 무승부)
    if(P.timeUp || now >= P.endAt){
      // 학생은 멈추고 선생님 화면의 승패('end')를 잠깐 기다린다 — 마지막 순간의 격추로 화면마다 승패가 갈리지 않게.
      if(!P.spectate){
        if(!P.timeUp){
          P.timeUp = now;
          this.physics.world.pause();
          const c = document.getElementById('pv-clock'); if(c) c.textContent = '0:00';
          ui.pvpNote('시간 끝! 결과를 확인하는 중…');
        }
        if(now - P.timeUp < CONFIG.pvpVerdictMs) return null;
      }
      return this.pvpFinish(this.pvpJudgeNow());
    }
    return null;
  }

  /* 보상 — 선생님이 정한 식 그대로 쓴다.
       격차율 diff — 타임어택: (이긴 팀 격추 − 진 팀 격추) ÷ (두 팀 격추 합)
                     팀라이프: 이긴 팀의 남은 목숨 ÷ (두 팀 처음 목숨의 합)
       진 팀  = CONFIG.pvpRewardBase × (1 − diff)²
       이긴 팀 = 진 팀 + CONFIG.pvpWinBonus
       비기면 두 팀 모두 CONFIG.pvpRewardBase */
  pvpPrize(winner){
    const P = this.pvp, base = CONFIG.pvpRewardBase;
    if(!winner) return { diff: 0, win: base, lose: base, tie: true };
    let diff = 0;
    if(P.kind === 'time'){
      const w = P.kills[winner] || 0, l = P.kills[FOE(winner)] || 0;
      diff = (w + l) > 0 ? (w - l) / (w + l) : 0;
    } else {
      const total = (P.lives0 || 0) * 2;
      diff = total > 0 ? (P.lives[winner] || 0) / total : 0;
    }
    diff = Math.max(0, Math.min(1, diff));
    const lose = Math.round(base * Math.pow(1 - diff, 2));
    return { diff, lose, win: lose + CONFIG.pvpWinBonus, tie: false };
  }

  /* 포인트를 더해 저장한다. 경기 중에 바꿔 놓은 HP·자리는 버리고
     경기 전 기록으로 되돌린 뒤 포인트만 얹는다 — 그래야 다음 웨이브가 멀쩡하다. */
  pvpAward(pts){
    pts = Math.round(pts || 0);
    if(pts <= 0 || (this.pvp && this.pvp.spectate)) return 0;
    const keep = this.loadedSave;
    this.resetRun();
    if(keep) this.applySave(keep);
    this.addPoints(pts);
    this.loadedSave = this.makeSave(this.wave || 1);
    this.autoSave(this.wave || 1);
    return pts;
  }

  // 선생님 화면이 정한 결과로 끝낸다 (res 가 없으면 내가 아는 격추·목숨으로 가린다)
  pvpTold(res, why){
    const P = this.pvp;
    if(!P || !P.on || P.ended) return;
    if(res){
      if(res.k) P.kills = { 1: res.k[1] || 0, 2: res.k[2] || 0 };
      if(res.l) P.lives = { 1: res.l[1] || 0, 2: res.l[2] || 0 };
    }
    this.pvpFinish(res && res.w != null ? res.w : this.pvpJudgeNow(), why, true);
  }

  // told = 남(선생님 화면·서버)이 알려 줘서 끝나는 것 — 그때는 다시 알리지 않는다
  pvpFinish(winner, why, told){
    const P = this.pvp;
    if(!P.on || P.ended) return;
    P.ended = true; P.winner = winner;
    // ★ 선생님 화면이 심판이다 — 시간이 다 됐든 중단했든, 끝나면 승패를 모두에게 알린다(2026-12-17).
    //   소식을 놓친 학생도 끝나도록 서버에도 '끝' 과 승패를 적어 둔다 (각자 4초마다 확인한다)
    if(P.spectate && !told){
      // 격추 수와 남은 목숨도 같이 — 보상이 그 차이로 정해지므로 승패만 같아서는 포인트가 달라진다
      const res = { w: winner, k: P.kills, l: P.lives };
      NET.sure(Object.assign({ t: 'end' }, res));
      if(this.adminPw){
        const a = { p_admin: this.adminPw, p_state: 'done' };
        SAVE.rpc('striker_room_phase', Object.assign({ p_result: res }, a))
          .catch(() => SAVE.rpc('striker_room_phase', a))       // 옛 pvp.sql 에는 p_result 칸이 없다
          .catch(() => {});
      }
    }
    if(this.pvpWatch){ clearInterval(this.pvpWatch); this.pvpWatch = null; }
    if(P.cd){ P.cd.destroy(); P.cd = null; }
    this.physics.world.pause();
    this.trail.stop();
    ui.pvpHudHide();
    const mine = P.spectate ? 0 : P.team;
    const prize = this.pvpPrize(winner);
    const pts = !winner ? prize.win : (winner === mine ? prize.win : prize.lose);
    P.got = P.spectate ? 0 : this.pvpAward(pts);
    // 끝난 뒤에도 방을 지켜본다 — 선생님이 마치면 학생 화면이 저절로 빠져나온다
    if(!P.spectate){
      if(this.pvpAfter) clearInterval(this.pvpAfter);
      this.pvpAfter = setInterval(() => {
        SAVE.rpc('striker_room_state', {})
          .then(r => { if(this.pvp === P && (!r || r.code !== P.code)) this.pvpLeaveMatch(); })   // 방이 사라졌거나 새 방이면 나간다
          .catch(() => {});
      }, 4000);
    }
    ui.pvpResult({
      winner, mine, why: why || '', spectate: P.spectate,
      kind: P.kind, kills: P.kills, lives: P.lives, prize, got: P.got,
      // 관전(선생님) 화면은 자기 포인트가 없으니(P.got = 0), 각자 받았을 포인트를
      // 학생과 **같은 식**으로 미리 계산해 둔다 — 승패·팀만 알면 결과가 같다.
      players: Object.keys(P.ships).map(n => {
        const team = P.ships[n].team;
        const pts = !winner ? prize.win : (winner === team ? prize.win : prize.lose);
        return { name: n, team, hp: Math.max(0, Math.round(P.ships[n].hp)),
                 max: Math.round(P.ships[n].max), alive: P.ships[n].alive, pts };
      })
    }, {
      close: () => this.pvpLeaveMatch(),
      cards: list => this.pvpCardsSend(list),     // 선생님 — 고른 학생에게 선택권
      done:  () => this.pvpEndRoom()              // 선생님 — 보너스 없이 마치고 방 닫기
    });
  }

  // 지금 상태로 누가 이겼는지 (중단할 때 쓴다)
  pvpJudgeNow(){
    const P = this.pvp;
    const a = P.kind === 'time' ? (P.kills[1] || 0) : (P.lives[1] || 0);
    const b = P.kind === 'time' ? (P.kills[2] || 0) : (P.lives[2] || 0);
    return a === b ? 0 : (a > b ? 1 : 2);
  }

  // 선생님이 관전 화면에서 '경기 중단' 을 눌렀다 — 어떻게 끝낼지 먼저 고른다
  pvpStopNow(){
    const P = this.pvp;
    if(!P || !P.on || P.ended) return;
    ui.pvpStopAsk({
      // ① 지금까지로 승패를 가리고 보상을 준다
      award: () => {
        ui.hide();
        if(!P.on || P.ended) return;
        this.pvpFinish(this.pvpJudgeNow(), '선생님이 경기를 중단했습니다');
      },
      // ② 없었던 판으로 하고 방까지 닫는다 (보상 없음)
      voidIt: () => {
        ui.hide();
        if(!P.on || P.ended) return;
        NET.sure({ t: 'void' });
        this.pvpVoid(true);
      },
      cancel: () => ui.hide()
    });
  }

  // 무효 — 보상도 결과 화면도 없다. 선생님 쪽은 방까지 닫는다.
  pvpVoid(iAmTeacher){
    const P = this.pvp;
    if(!P || !P.on) return;
    P.ended = true;
    if(this.pvpWatch){ clearInterval(this.pvpWatch); this.pvpWatch = null; }
    if(this.pvpAfter){ clearInterval(this.pvpAfter); this.pvpAfter = null; }
    if(P.cd){ P.cd.destroy(); P.cd = null; }
    const out = () => { ui.toast('경기가 무효 처리되었습니다'); this.pvpLeaveMatch(); };
    if(iAmTeacher && this.adminPw){
      SAVE.rpc('striker_room_close', { p_admin: this.adminPw }).catch(() => {}).then(out, out);
    } else out();
  }

  /* ---------- 경기 끝 — 선생님이 방까지 닫는다 ---------- */
  pvpEndRoom(){
    const out = () => this.pvpLeaveMatch();
    SAVE.rpc('striker_room_phase', { p_admin: this.adminPw, p_state: 'done' })
      .catch(() => {})
      .then(() => SAVE.rpc('striker_room_close', { p_admin: this.adminPw }).catch(() => {}))
      .then(out, out);
  }

  /* ---------- 보너스 카드 ----------
     다섯 장(BONUS)을 섞어서 모두에게 같은 뒷면으로 보여 준다.
     선택권을 받은 학생이 전부 고르면 그때 열고, 얻은 포인트에 그 비율만큼 더 준다. */
  pvpCardsSend(list){
    const P = this.pvp;
    if(!P || !list || !list.length) return;
    const vals = Phaser.Utils.Array.Shuffle(BONUS.slice());
    P.cards = { list, vals, picks: {} };
    NET.sure({ t: 'cards', list, vals });
    this.pvpCardsDraw();
  }

  pvpCardsOpen(list, vals){
    const P = this.pvp;
    if(!P) return;
    // 카드를 고르는 동안에는 '방이 닫혔나' 지켜보기를 멈춘다 (고르는 중에 끌려 나가면 안 된다)
    if(this.pvpAfter){ clearInterval(this.pvpAfter); this.pvpAfter = null; }
    P.cards = { list, vals, picks: {} };
    this.pvpCardsDraw();
  }

  pvpPick(i){
    const P = this.pvp;
    if(!P || !P.cards || P.cards.picks[this.playerName] != null) return;
    P.cards.picks[this.playerName] = i;
    NET.sure({ t: 'pick', i });
    this.pvpCardsDraw();
  }

  pvpCardPicked(name, i){
    const P = this.pvp;
    if(!P || !P.cards) return;
    P.cards.picks[name] = i;
    this.pvpCardsDraw();
    // 선생님 화면이 심판이다 — 모두 고르면 바로 연다
    if(P.spectate && !P.cards.revealed &&
       P.cards.list.every(n => P.cards.picks[n] != null)) this.pvpCardsRevealSend();
  }

  pvpCardsRevealSend(){
    const P = this.pvp;
    if(!P || !P.cards || P.cards.revealed) return;
    NET.sure({ t: 'reveal', picks: P.cards.picks, vals: P.cards.vals });
    this.pvpCardsReveal(P.cards.picks, P.cards.vals);
  }

  pvpCardsReveal(picks, vals){
    const P = this.pvp;
    if(!P) return;
    P.cards = P.cards || { list: Object.keys(picks || {}) };
    P.cards.picks = picks || {}; P.cards.vals = vals || P.cards.vals || [];
    P.cards.revealed = true;
    if(this.pvpAfter){ clearInterval(this.pvpAfter); this.pvpAfter = null; }
    const i = P.cards.picks[this.playerName];
    let extra = 0;
    if(!P.spectate && i != null && P.got > 0) extra = this.pvpAward(P.got * (P.cards.vals[i] || 0) / 100);
    P.extra = extra;
    // 카드가 열리는 순간 방은 할 일을 다 했다 — 선생님 쪽이 바로 닫는다
    if(P.spectate && this.adminPw && !P.roomClosed){
      P.roomClosed = true;
      SAVE.rpc('striker_room_close', { p_admin: this.adminPw }).catch(() => {});
    }
    this.pvpCardsDraw();
  }

  pvpCardsDraw(){
    const P = this.pvp, C = P && P.cards;
    if(!C) return;
    ui.pvpCards({
      list: C.list || [], vals: C.vals || [], picks: C.picks || {}, revealed: !!C.revealed,
      teacher: !!P.spectate, me: this.playerName,
      can: !P.spectate && (C.list || []).indexOf(this.playerName) >= 0
           && C.picks[this.playerName] == null && !C.revealed,
      got: P.got || 0, extra: P.extra || 0
    }, {
      pick:   i => this.pvpPick(i),
      reveal: () => this.pvpCardsRevealSend(),
      done:   () => (P.spectate ? this.pvpEndRoom() : this.pvpLeaveMatch())
    });
  }

  pvpLeaveMatch(){
    const wasSpectate = !!(this.pvp && this.pvp.spectate);
    if(this.pvpWatch){ clearInterval(this.pvpWatch); this.pvpWatch = null; }
    if(this.pvpAfter){ clearInterval(this.pvpAfter); this.pvpAfter = null; }
    NET.leave();
    const P = this.pvp;
    if(P){
      Object.values(P.ships).forEach(s => {
        if(s.spr && s.spr !== this.player) s.spr.destroy();
        if(s.lab) s.lab.destroy();
      });
    }
    this.pvpClearGhosts();
    this.pvp = null;
    this._helloBack = null;
    if(this.pvpGfx){ this.pvpGfx.destroy(); this.pvpGfx = null; }
    if(this.pvpFx){ this.pvpFx.destroy(); this.pvpFx = null; }
    this.player.clearTint();
    this.pvpClearField();
    ui.pvpHudHide();
    this.player.setVisible(false).setActive(false);
    this.player.body.enable = false;
    this.physics.world.pause();
    ui.setWho(this.playerName);
    this.pvpWantWatch = false;      // 관전을 마쳤으니 다시 끌려 들어가지 않는다
    this.pvpRole = 'home';
    this.pvpSig = null;
    if(wasSpectate){                // 선생님은 PvP 입구로 (새 방을 열 수 있게)
      this.state = 'pvp';
      this.pvpTick();
      this.pvpStartPolling();
    } else {                        // 학생은 타이틀로 — 경기가 끝났는데 PvP 창이 또 뜨면 안 된다
      this.state = 'pvp';
      this.closePvp();
    }
  }

  /* ---------- 매 프레임 ---------- */
  pvpUpdate(time, delta){
    const P = this.pvp;
    if(!P.on) return;
    P.tickAt = performance.now();        // 화면이 살아 있다는 표시 (pvpStale 이 본다)
    // Phaser 는 클릭하지 않은 창(포커스 없음)에서 한 프레임을 길어야 1/60초로 쳐서, 느린 기기면 게임이 몇 배 느리게
    // 흐르고 탄이 쌓인다(2026-12-17, 모니터 두 대로 관전할 때). 경기에서는 언제나 실제 시간대로 흐르게 한다.
    this.game.loop.inFocus = true; this.game.loop._coolDown = 0;
    if(P.timeUp){ this.pvpCheckEnd(); return; }        // 시간이 다 됐다 — 승패를 기다리는 중

    // 시작 전 — 숫자만 세고 아무도 움직이지 않는다. 모든 기체가 깜빡이고 무적이다.
    if(time < P.startAt){
      if(P.cd) P.cd.setText(String(Math.max(1, Math.ceil((P.startAt - time) / 1000))));
      const blink = Math.floor(time / 140) % 2 ? 0.9 : 0.28;
      if(!P.spectate && this.player.active) this.player.setAlpha(blink);
      Object.keys(P.ships).forEach(n => {
        const sh = P.ships[n];
        if(sh.spr && !sh.me) sh.spr.setAlpha(blink);
      });
      this.invuln = Math.max(this.invuln, P.startAt);
      return;
    }
    if(P.cd){                                   // 셋을 다 세면 '시작!' 을 잠깐 보여 준다
      const t = P.cd; P.cd = null;
      t.setText('시작!').setFontSize(36);
      this.time.delayedCall(700, () => t.destroy());
      if(!P.spectate) this.player.setAlpha(1);
      Object.keys(P.ships).forEach(n => {
        const sh = P.ships[n];
        if(sh.spr && !sh.me) sh.spr.setAlpha(1);
      });
      this.invuln = 0;                          // 시작과 동시에 무적 끝
    }

    if(!P.spectate && !P.dead && this.player.active){
      // 이동 — 내 반쪽 안에서만
      const p = this.player, sp = this.moveSpeed * (delta / 1000);
      const mv = this.moveInput();
      if(mv){
        p.x = Phaser.Math.Clamp(p.x + mv.x * sp, 24, W - 24);
        p.y = Phaser.Math.Clamp(p.y + mv.y * sp, this.pvpLowY, this.pvpHighY);
        p.setAngle(mv.tilt);
      } else if(this.dragging && this.dragTo){
        p.x = Phaser.Math.Linear(p.x, Phaser.Math.Clamp(this.dragTo.x, 24, W - 24), CONFIG.dragEase);
        p.y = Phaser.Math.Linear(p.y, Phaser.Math.Clamp(this.dragTo.y - 46, this.pvpLowY, this.pvpHighY), CONFIG.dragEase);
      } else p.setAngle(p.angle * 0.85);

      this.shieldRings.forEach((r, i) => {
        if(!r.visible) return;
        r.setPosition(p.x, p.y).setAlpha(0.5 + Math.sin(time / 170 + i * 1.1) * 0.22);
      });

      // 발사 (EMP 에 맞았으면 한동안 못 쏜다)
      this.fireCd -= delta;
      if(this.fireCd <= 0){
        if(time >= (P.mutedUntil || 0)) this.pvpFire();
        this.fireCd = this.fireInterval;
      }
      this.updateAuto(delta);       // 타이푼 유도탄 · 시그너스 보호막
      // 기체 특수기능 — 지원 폭격기와 레이저는 경기 중에도 돌아간다
      this.updateAllies(delta);
      this.updateLaser(delta);
      // 스텔스 — 끝나기 2초 전부터 깜빡인다
      if(time < this.stealthUntil){
        const left = this.stealthUntil - time;
        this.player.setAlpha(left < CONFIG.stealthWarnSec * 1000
          ? (Math.floor(left / 130) % 2 ? 0.9 : 0.15) : 0.32);
        this.stealthOn = true;
      } else if(this.stealthOn){ this.stealthOn = false; this.player.setAlpha(1); }

      // 내 위치 알리기 — 폭격기 자리와 깎인 HP 를 **한 소식에 같이** 담는다 (통신량 아끼기)
      // 간격에 팀 인원수(mode)를 곱한다 — 사람이 늘어도 방 전체 통신량은 그대로다.
      P.posCd -= delta;
      if(P.posCd <= 0){
        P.posCd = CONFIG.pvpPosMs * P.mode;
        const msg = { t: 'p', x: Math.round(p.x), y: Math.round(this.pvpFlip(p.y)), tm: P.team };
        const al = this.allies.getChildren().filter(a => a.active)
                     .map(a => [Math.round(a.x), Math.round(this.pvpFlip(a.y))]);
        if(al.length || P.hadAllies){ msg.a = al; P.hadAllies = al.length > 0; }
        if(P.hpDirty){ msg.hp = Math.round(this.hp); P.hpDirty = false; }
        if(this.shieldStacks !== P.sdSent){ msg.sd = P.sdSent = this.shieldStacks; }   // 보호막이 바뀌었을 때만
        NET.send(msg);
      }
      // 쏜 자리 모아 보내기 — 역시 인원수만큼 느리게. 쏘는 속도 자체는 fireCd 가 그대로 맡는다.
      P.fireNetCd -= delta;
      if(P.fireNetCd <= 0){
        P.fireNetCd = CONFIG.pvpFireMs * P.mode;
        const mis = P.misQ && P.misQ.length;
        if((P.fireQ && P.fireQ.length) || mis){
          // 셋째 칸은 '보내기 몇 ms 전에 쐈는지' 로 바꿔 보낸다 — 받는 쪽이 쏜 간격 그대로 그린다
          const msg = { t:'f', at:Math.round(time), p:(P.fireQ || []).map(q => [q[0], q[1], Math.round(time - q[2])]), d:P.fireD, c:P.fireC, s:P.fireS, tm:P.team };
          if(mis){ msg.ms = P.misQ; msg.md = P.misD; P.misQ = []; }   // 유도탄도 같은 소식에 얹는다 (통신량 아끼기)
          NET.send(msg);
          P.fireQ = [];
        }
      }
    }

    // 5초마다 자기소개를 다시 한다 — 중간에 소식 하나를 놓쳐도 기체·체력·팀이 저절로 맞춰진다
    P.helloCd = (P.helloCd || 0) - delta;
    if(P.helloCd <= 0){ P.helloCd = 5000; NET.send(this.pvpHello()); }

    // 레이저·스텔스가 켜지고 꺼지는 것을 알린다 — **죽었을 때도** 반드시 꺼짐을 보낸다.
    // (죽는 순간 못 보내서 남의 화면과 관전 화면에 줄기가 영영 남아 있었다)
    if(!P.spectate){
      const lzOn = time < this.laserUntil && !P.dead;
      if(lzOn !== !!P.lzSent){ P.lzSent = lzOn; NET.sure({ t:'lz', on: lzOn ? 1 : 0 }); }
      const stOn = time < this.stealthUntil && !P.dead;
      if(stOn !== !!P.stSent){
        P.stSent = stOn;
        // 남은 시간(ms)을 함께 보낸다 — 받는 쪽이 끝나기 2초 전 깜빡임까지 똑같이 그린다
        NET.sure({ t:'st', on: stOn ? 1 : 0,
                   ms: stOn ? Math.round(this.stealthUntil - time) : 0 });
      }
    }

    // 다시 살아나기
    if(P.respawnAt && time >= P.respawnAt) this.pvpMyRespawn();

    // 남의 기체 따라 그리기 (받은 자리로 부드럽게)
    Object.keys(P.ships).forEach(name => {
      const s = P.ships[name];
      if(s.me || !s.spr) return;
      if(s.tx != null) s.spr.x = Phaser.Math.Linear(s.spr.x, s.tx, CONFIG.pvpLerp);
      if(s.ty != null) s.spr.y = Phaser.Math.Linear(s.spr.y, s.ty, CONFIG.pvpLerp);
      if(s.lab) s.lab.setPosition(s.spr.x, s.spr.y + 24);
      // 지나온 자취를 기억해 둔다 — 레이저 줄기를 내 것과 똑같이 출렁이게 그리려고
      s.xTrail = s.xTrail || [];
      s.xTrail.unshift(s.spr.x);
      if(s.xTrail.length > 70) s.xTrail.pop();
      const gone = time - s.last > CONFIG.pvpGoneMs;
      if(gone && P.gh && P.gh[name]) this.pvpClearGhosts(name);   // 끊긴 사람의 폭격기는 지운다
      const fade = this.pvpStealthAlpha(s, time);   // 스텔스가 켜져 있으면 흐려진다
      s.spr.setAlpha(gone ? 0.25 : fade);
      if(s.lab) s.lab.setAlpha(gone ? 0.25 : 0.85 * fade);   // 이름표도 같이 흐려진다
    });

    this.pvpUpdateMissiles(delta);

    // 남의 보호막 고리 · 레이저 줄기 — 관전 화면에서도 보인다
    if(this.pvpFx){
      this.pvpFx.clear();
      Object.values(P.ships).forEach(sh => {
        if(sh.me || !sh.sd || !sh.spr || !sh.alive || sh.stealth) return;   // 숨은 기체는 고리도 숨긴다
        for(let i = 0; i < Math.min(sh.sd, SHIELD.max); i++)
          this.pvpFx.lineStyle(2, SHIELD.colors[i], 0.7).strokeCircle(sh.spr.x, sh.spr.y, 36 * SHIELD.scales[i]);
      });
      Object.keys(P.ships).forEach(n => {
        const sh = P.ships[n];
        if(!sh.laser || sh.me || !sh.spr || !sh.alive) return;
        const dir = sh.team === P.team ? -1 : 1;       // 우리 팀은 위로, 상대는 아래로 쏜다
        const step = 12, trail = sh.xTrail || [sh.spr.x];
        const pts = [];
        for(let i = 0; i < trail.length; i++){
          const y = sh.spr.y + dir * (20 + i * step);
          if(dir < 0 ? y < -10 : y > H + 10) break;
          pts.push({ x: trail[i], y });
        }
        if(pts.length < 2) return;
        [[16, 0.18], [7, 0.55], [3, 0.95]].forEach(([w, a]) => {
          this.pvpFx.lineStyle(w, w === 3 ? 0xffffff : TEAM[sh.team].col, a);
          this.pvpFx.beginPath();
          this.pvpFx.moveTo(pts[0].x, pts[0].y);
          for(let i = 1; i < pts.length; i++) this.pvpFx.lineTo(pts[i].x, pts[i].y);
          this.pvpFx.strokePath();
        });
      });
    }

    // 화면 밖 탄 치우기
    this.pvpB.getChildren().forEach(b => {
      if(b.active && (b.y < -30 || b.y > H + 30 || b.x < -30 || b.x > W + 30)) b.destroy();
    });

    // 화면 위 숫자는 초당 다섯 번만 갱신한다
    P.hudCd -= delta;
    if(P.hudCd <= 0){
      P.hudCd = 200;
      ui.pvpHudSet({
        kind: P.kind, kills: P.kills,
        left: P.kind === 'time' ? Math.max(0, Math.ceil((P.endAt - time) / 1000))
                                : Math.max(0, Math.floor((time - P.startAt) / 1000)),
        mine: P.spectate ? 1 : P.team, foe: P.spectate ? 2 : P.foe,
        spectate: P.spectate, lives: P.lives,
        dead: P.dead, respawn: P.respawnAt ? Math.ceil((P.respawnAt - time) / 1000) : 0,
        players: Object.keys(P.ships).map(n => ({
          name: n, team: P.ships[n].team, alive: P.ships[n].alive,
          hp: Math.max(0, Math.round(P.ships[n].hp)), max: Math.round(P.ships[n].max) }))
      });
    }

    this.pvpCheckEnd();
  }

  // save 를 넘기면 그 기록에서 이어서, 안 넘기면 처음부터
  beginRun(save){
    this.resetRun();
    if(save) this.applySave(save);
    this.launch();
  }

  /* ---------- 이어하기: 지금 상태를 덩어리로 만들고, 되돌리고, 자동 저장 ---------- */

  // waveToStart = 다음에 시작할 웨이브 번호
  makeSave(waveToStart){
    return {
      v: SAVE_V,
      name: this.playerName,
      pw: this.playerPw,
      wave: Math.max(1, waveToStart | 0),
      best: Math.max(this.best | 0, waveToStart | 0, 1),
      cleared: this.cleared | 0,
      points: this.points, score: this.score,
      ship: this.ship,
      owned: Object.assign({}, this.owned),
      upBy: JSON.parse(JSON.stringify(this.upBy)),
      spreadBy: Object.assign({}, this.spreadBy),
      inv: Object.assign({}, this.inv),
      specials: Object.assign({}, this.specials),
      shieldStacks: this.shieldStacks,
      hp: this.hp,
      correct: this.correct, asked: this.asked,
      // 이미 맞힌 문제 번호 — 문제 은행을 다 풀기 전까지 다시 안 나오게 두 세션에 걸쳐 기억한다.
      // 문제 은행 자체가 바뀌면(선생님이 새로 올리면) 번호가 다른 문제를 가리킬 수 있지만,
      // 범위를 벗어난 번호는 그냥 걸리는 문제가 없을 뿐이라 깨지지 않는다.
      quizCorrect: [...this.quizCorrect],
      at: new Date().toISOString()
    };
  }

  // 저장된 덩어리를 지금 상태로 되돌린다.
  // 값은 전부 표의 최대치로 잘라서 넣는다 — 손으로 고친 저장이나 옛 저장이 들어와도 안 깨지게.
  applySave(d){
    if(!this.validSave(d)) return false;
    const clamp = (v, lo, hi) => Phaser.Math.Clamp(typeof v === 'number' ? v : lo, lo, hi);
    this.wave = Math.max(1, d.wave | 0);
    // 최고 기록이 없는 옛 저장은 그때 하던 웨이브를 최고로 본다
    this.best = Math.max(d.best | 0, this.wave);
    // 격파한 최고 웨이브 — 옛 저장에는 없으므로 '도달한 최고 - 1' 로 본다
    this.cleared = Math.max(0, typeof d.cleared === 'number' ? d.cleared | 0 : this.best - 1);
    this.points = Math.max(0, d.points | 0);
    this.score  = Math.max(0, d.score | 0);
    if(d.owned) Object.keys(d.owned).forEach(k => { if(SHIPS[k] && d.owned[k]) this.owned[k] = true; });
    if(SHIPS[d.ship] && this.owned[d.ship]) this.ship = d.ship;
    if(d.upBy) Object.keys(this.upBy).forEach(sh => {
      const src = d.upBy[sh]; if(!src) return;
      Object.keys(this.upBy[sh]).forEach(k => { this.upBy[sh][k] = clamp(src[k], 0, UPGRADES[k].max); });
    });
    if(d.spreadBy) Object.keys(this.spreadBy).forEach(sh => {
      if(typeof d.spreadBy[sh] === 'number') this.spreadBy[sh] = clamp(d.spreadBy[sh], 0, SPREAD_MAX);
    });
    if(d.inv) Object.keys(this.inv).forEach(k => { this.inv[k] = clamp(d.inv[k], 0, ITEMS[k].max); });
    if(d.specials) Object.keys(this.specials).forEach(k => { this.specials[k] = clamp(d.specials[k], 0, SPECIALS[k].max); });
    // B52 의 특수기능이 '보급(supply)' 이던 시절의 저장 — 그 개수를 '폭탄 투하(bomb)' 로 옮겨 준다
    if(d.specials && typeof d.specials.supply === 'number' && d.specials.bomb == null)
      this.specials.bomb = clamp(d.specials.supply, 0, SPECIALS.bomb.max);
    this.shieldStacks = clamp(d.shieldStacks, 0, SHIELD.max);
    this.resetAuto();                        // 공격력 단계를 불러온 뒤라야 타이푼의 간격이 맞다
    this.hp = clamp(d.hp, 1, this.maxHp);    // maxHp 는 위에서 업그레이드를 넣은 뒤라야 맞다
    this.correct = Math.max(0, d.correct | 0);
    this.asked   = Math.max(0, d.asked | 0);
    this.quizCorrect = new Set(Array.isArray(d.quizCorrect) ? d.quizCorrect : []);
    ui.setScore(this.score); ui.setPoint(this.points); ui.setWave(this.wave);
    ui.setPower(this.up.power, UPGRADES.power.max);
    ui.setHp(this.hp, this.maxHp);
    this.refreshItems();
    return true;
  }

  // 자동 저장 — 웨이브가 시작될 때, 전투 중 가끔, 그리고 창을 닫거나 가릴 때.
  // 개발자 모드로 바꾼 것도 그대로 저장한다 (선생님이 그렇게 해 달라고 했다).
  autoSave(waveToStart){
    if(!this.playerName) return;
    this.saveDirty = false;
    ui.saving(true);
    const name = this.playerName;
    SAVE.save(name, this.playerPw, this.makeSave(waveToStart))
      .then(where => {
        ui.saving(false, where);
        if(where === 'other' && this.playerName === name && this.mustBlock('other')) this.kickOut('other');
      })
      .catch(() => ui.saving(false, 'none'));
  }

  // 전투 화면을 깨끗이 하고 현재 웨이브를 시작한다 (첫 출격·재도전 공용)
  launch(){
    [this.enemies, this.ebullets, this.pbullets, this.missiles, this.pickups, this.allies]
      .forEach(grp => grp.clear(true, true));
    this.laserUntil = 0; this.stealthUntil = 0; this.empUntil = 0;
    this.laserGfx.clear();
    this.player.setTexture(this.shipDef.tex).clearTint();
    this.player.setPosition(W/2, H-110).setVisible(true).setActive(true).setAlpha(1);
    this.player.body.enable = true;
    this.drawShields();
    this.trail.start();
    this.physics.world.resume();
    this.state = 'playing';
    ui.showPauseBtn(true);
    this.startWave(this.wave > 0 ? this.wave : 1);
  }

  // 격추 후 같은 웨이브 재도전 — 아이템은 잃고 업그레이드·포인트는 남는다
  retryWave(){
    this.attempt++;
    this.cancelPendingBoss();
    this.hp = this.maxHp;
    ui.setHp(this.hp, this.maxHp);
    this.refreshItems();
    this.launch();
  }

  // 버튼 줄과 보호막 고리를 지금 상태에 맞춘다
  refreshItems(){
    const counts = {
      refuel: this.inv.refuel, missile3: this.inv.missile3,
      bomb: this.inv.bomb, nuke: this.inv.nuke,
      special: this.specialStock
    };
    const sp = this.specialKey ? SPECIALS[this.specialKey] : null;
    ui.setItems(counts, this.shieldStacks,
      { label: sp ? sp.name : '특수', icon: sp ? sp.icon : '★',
        locked: sp ? null : '이 기체는 특수기능이 없습니다' });
    this.drawShields();
  }

  drawShields(){
    this.shieldRings.forEach((r, i) => r.setVisible(i < this.shieldStacks));
  }

  startWave(n){
    if(n !== this.wave) this.attempt = 1;     // 새 웨이브면 도전 횟수 초기화
    this.rechargeSpecial();
    // 이미 넘어선 웨이브인가? (보스 동전을 깎을지 여기서 한 번만 정한다)
    this.replay = n < (this.best | 0);
    this.wave = n;
    this.best = Math.max(this.best | 0, n);
    this.wavePoints = 0;
    this.resetUsedWave();          // 새 웨이브·재도전 — 아이템 구매 제한이 풀린다
    this.nukeCalmUntil = 0;
    ui.setWave(n);
    // 저장 지점 ① — 첫 출격·상점을 닫고 다음 웨이브·격추 후 재도전이 모두 여기를 지나간다.
    this.autoSave(n);
    const isBoss = n % CONFIG.bossEvery === 0;
    const newbie = this.newEnemyAt(n);
    ui.banner(isBoss ? (this.replay ? '보스 출현 (다시 도전)' : '보스 출현') : `웨이브 ${n}`,
              isBoss ? 'WARNING' : `WAVE ${String(n).padStart(2,'0')}`);
    if(newbie && n > 1) this.time.delayedCall(1500, () => {
      if(this.state === 'playing' && this.wave === n)
        ui.banner(`새 적기 — ${ENEMY[newbie].label}`, 'NEW ENEMY');
    });
    this.state = 'playing';
    if(this.bossSpawnTimer) this.bossSpawnTimer.remove();   // 이전 웨이브의 예약이 남아 있지 않게
    this.bossPending = false;

    // 잡졸은 보스 웨이브에도 같이 나온다 (비율은 CONFIG.bossWaveMobPct)
    // 보스 웨이브는 bossWaveMobPct 가 0 이면 잡졸이 아예 안 나온다 (최소 1 을 강제하지 않는다)
    this.toSpawn = isBoss
      ? Math.round(CONFIG.waveBase * CONFIG.wavePct * n * CONFIG.bossWaveMobPct)
      : waveMobCount(n);
    this.planCoins(n, this.toSpawn, isBoss);   // 이번 웨이브 동전을 모두 합치면 MaxP 가 되게 나눠 둔다
    this.planItemDrop(n, isBoss);              // 이번 웨이브에 아이템이 떨어질지
    if(this.spawnTimer) this.spawnTimer.remove();
    this.spawnTimer = this.time.addEvent({
      delay: spawnGapOf(n), loop:true, callback:() => this.spawnEnemy(n)
    });

    if(isBoss){
      this.bossPending = true;               // 보스가 나오기 전에 웨이브가 끝났다고 판정되지 않게
      this.bossSpawnTimer = this.time.delayedCall(900, () => this.spawnBoss(n));
    }
  }

  // 아이템 드롭 — 이번 웨이브에 아이템이 몇 개(1~2), 몇 번째 동전과 같이 나올지 정한다.
  // itemDropAts = 아이템이 같이 나올 동전 번호들. 동전을 떨어뜨릴 때마다(coinIdx) 그 번호에 닿으면
  // 동전과 **같이** 아이템을 떨어뜨린다 (killEnemy) — 동전 '대신' 이 아니라서 MaxP 는 다 벌 수 있다.
  // 보스 웨이브는 itemDropBoss 개를 보스가 터질 때 같이 떨어뜨린다.
  // 2026-12-07 선생님 요청 — 웨이브마다 반드시 1개, itemDropTwoChance(20%) 확률로 2개.
  planItemDrop(n, boss){
    const howMany = Math.random() < CONFIG.itemDropTwoChance ? 2 : 1;
    this.itemDropAts = [];
    this.itemDropBoss = boss ? howMany : 0;           // 보스 웨이브 — 보스가 터질 때 이만큼
    if(boss) return;
    const coins = Math.max(1, Math.floor(this.coinTotal * CONFIG.itemDropSpan));
    const pool = Array.from({ length: coins }, (_, i) => i + 1);
    for(let i = 0; i < howMany; i++){
      // 동전이 하나뿐이면 같은 동전에 두 개가 같이 나온다
      this.itemDropAts.push(pool.length ? pool.splice(Phaser.Math.Between(0, pool.length - 1), 1)[0] : coins);
    }
    this.itemDropAts.sort((a, b) => a - b);
  }

  /* ---------- 격추 포인트 — 한 웨이브의 동전을 모두 합치면 MaxP (2026-12-07) ----------
     동전 수 = 적 수 × dropRate. 어느 적이 동전을 떨어뜨릴지는 '남은 동전 ÷ 남은 적' 확률로 고른다 —
     그러면 적을 모두 잡았을 때 동전이 정확히 그 수만큼 나온다(무작위인데도 합계가 맞는다).
     값은 MaxP 를 동전 수로 고르게 나눈다(나머지는 앞쪽 동전에 1씩). 놓친 동전·놓친 적만큼 덜 번다.
     보스 웨이브는 잡졸이 없고 보스 동전 하나가 MaxP 다(소환된 졸몹은 동전을 떨어뜨리지 않는다). */
  planCoins(n, mobs, boss){
    this.waveMaxP = maxPOf(n);
    this.mobLeft = boss ? 0 : mobs;                 // 아직 잡히거나 빠져나가지 않은 잡졸 수
    this.coinTotal = boss || mobs <= 0 ? 0
      : Phaser.Math.Clamp(Math.round(mobs * CONFIG.dropRate), 1, mobs);
    this.coinLeft = this.coinTotal;
    this.coinIdx = 0;                               // 지금까지 떨어뜨린 동전 수
  }
  // 다음 동전의 값 — i 번째 동전 = floor((i+1)·MaxP/C) − floor(i·MaxP/C) → 모두 합치면 정확히 MaxP
  nextCoinValue(){
    const C = this.coinTotal, M = this.waveMaxP, i = this.coinIdx++;
    return Math.floor((i + 1) * M / C) - Math.floor(i * M / C);
  }
  // 잡졸 하나가 사라질 때(잡혔든 화면 밖으로 빠져나갔든) 한 번 부른다. 동전을 떨어뜨릴 차례면 값을 돌려준다.
  coinTurn(killed){
    if(this.mobLeft <= 0) return 0;
    const drop = killed && this.coinLeft > 0 && Math.random() < this.coinLeft / this.mobLeft;
    this.mobLeft--;
    if(drop){ this.coinLeft--; return this.nextCoinValue(); }
    // 빠져나간 적 몫 — 남은 적보다 남은 동전이 많아지면 그만큼은 못 번다
    if(this.coinLeft > this.mobLeft){ this.coinLeft = this.mobLeft; this.coinIdx = this.coinTotal - this.coinLeft; }
    return 0;
  }

  // 아이템을 쓴 수 — 한 웨이브에 최대 개수(ITEMS[].max · SPECIALS[].max · SHIELD.max)까지만 쓰게 한다.
  // 들고 있는 것 + 이번 웨이브에 쓴 것 = 최대치면 상점에서 더 못 산다. 새 웨이브·재도전·웨이브를 깬 뒤(상점)에 풀린다.
  resetUsedWave(){ this.usedWave = {}; }
  markUsed(kind){ this.usedWave[kind] = (this.usedWave[kind] || 0) + 1; this.saveDirty = true; }
  canBuyMore(kind, held, max){ return held + (this.usedWave[kind] || 0) < max; }

  // 아이템 하나를 떨어뜨린다. 이미 꽉 찬 아이템은 고르지 않는다 — 다 꽉 찼으면 false (그냥 동전)
  dropItem(x, y){
    const W8 = CONFIG.itemDropWeights;
    const room = Object.keys(W8).filter(k =>
      k === 'shield' ? this.shieldStacks < SHIELD.max : this.inv[k] < ITEMS[k].max);
    if(!room.length) return false;
    // 비율대로 고르기 (꽉 찬 것은 빼고)
    let roll = Math.random() * room.reduce((a, k) => a + W8[k], 0);
    let kind = room[room.length - 1];
    for(const k of room){ roll -= W8[k]; if(roll < 0){ kind = k; break; } }
    const it = this.pickups.create(x, y, 'drop_' + kind).setDepth(3);
    it.setData('kind', 'item');
    it.setData('item', kind);
    it.setVelocityY(CONFIG.coinSpeed);
    it.setVelocityX(Phaser.Math.Between(-35, 35));
    // 동전과 구별되게 — 빙글 돌지 않고 커졌다 작아졌다 하며 반짝인다
    this.tweens.add({ targets:it, scale:{ from:1, to:1.25 }, duration:420, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
    return true;
  }

  // 떨어진 아이템을 주웠을 때 — 보유 수를 늘리고 버튼 줄을 갱신한다
  grabItem(kind){
    if(kind === 'shield'){
      if(this.shieldStacks >= SHIELD.max) return;
      this.shieldStacks++;
    } else {
      if(!ITEMS[kind] || this.inv[kind] >= ITEMS[kind].max) return;
      this.inv[kind]++;
    }
    this.refreshItems();
    if(kind !== 'shield') ui.flashItem(ITEMS[kind].slot);   // 받은 버튼이 반짝인다
    ui.toast((kind === 'shield' ? '보호막' : ITEMS[kind].name) + ' 획득!');
    this.saveDirty = true;
  }

  // 이 웨이브에서 처음 등장하는 기종이 있으면 그 이름을 돌려준다 (5의 배수 + 1 웨이브)
  newEnemyAt(n){
    return Object.keys(ENEMY).find(k => ENEMY[k].from === n) || null;
  }

  // 지금 탄 기체의 특수기능을 웨이브마다 1개씩 공짜로 채워 준다
  // 2026-12-05 — 선생님 요청으로 바뀐 규칙: **다 썼을 때(0개)만** 1개를 공짜로 채운다.
  // 산 것이 남아 있으면(0이 아니면) 공짜로 더 채워 주지 않는다. (예전엔 남아 있어도 max 까지 +1 씩 채웠다.)
  rechargeSpecial(){
    const k = this.specialKey;
    if(!k) return;
    if(this.specials[k] <= 0) this.specials[k] = 1;
    this.refreshItems();
  }

  completeWave(){
    if(this.state !== 'playing') return;
    this.state = 'gate';
    ui.showPauseBtn(false);
    if(this.spawnTimer) this.spawnTimer.remove();
    this.ebullets.clear(true, true);
    this.cleared = Math.max(this.cleared | 0, this.wave);   // 아이템 값의 기준이 되는 '격파한 최고 웨이브'
    this.resetUsedWave();                                    // 지금 상점은 다음 웨이브를 위한 것 — 제한을 푼다
    this.time.delayedCall(650, () => {
      if(this.state !== 'gate') return;
      this.physics.world.pause();
      this.trail.stop();
      const item = this.drawQuestion();
      this.asked++;
      const quizPts = quizPoints(this.wave);                  // 이 웨이브 퀴즈 정답 포인트 (MaxP × 0.5, 최소 100)
      const earn = { wave: this.wavePoints, total: this.points, quiz: quizPts };
      ui.quiz(this.wave, item, earn, ok => {
        if(ok){
          this.correct++; this.addScore(500); this.addPoints(quizPts);
          // 맞힌 문제는 전체 은행을 다 풀기 전까지 다시 안 나오게 번호를 적어 둔다 (drawQuestion 참고)
          const qi = QUIZ_BANK.indexOf(item);
          if(qi >= 0) this.quizCorrect.add(qi);
        }
        else  { this.addPoints(CONFIG.pointsWrong); }
        this.openShop();
      });
    });
  }

  openShop(onClose){
    ui.shop(() => ({
      wave: this.wave, points: this.points, up: this.up, head: this.shopHead,
      spread: this.spread, bulletCount: this.bulletCount,
      inv: this.inv, shieldStacks: this.shieldStacks,
      hp: this.hp, maxHp: this.maxHp,
      ship: this.ship, shipName: this.shipDef.name, owned: this.owned,
      upBy: this.upBy, specials: this.specials, specialKey: this.specialKey,
      discount: this.shipDef.discount,
      prices: this.prices, usedWave: this.usedWave, cleared: this.cleared | 0
    }), {
      buy: key => this.buyUpgrade(key),
      buySpread: v => this.buySpread(v),
      buyItem: key => this.buyItem(key),
      buyShield: () => this.buyShield(),
      buySpecial: () => this.buySpecial(),
      buyShip: key => this.buyShip(key),
      switchShip: key => this.switchShip(key),
      shipImage: key => {
        const t = this.textures.get(SHIPS[key].tex);
        return t && t.getSourceImage() ? t.getSourceImage().toDataURL() : null;
      },
      close: () => { if(onClose) onClose(); else this.resumeAfterGate(); }
    });
  }

  // 발사각은 레벨이 없다. 바꿀 때마다 같은 값(CONFIG.spreadCost)을 낸다.
  buySpread(deg){
    if(this.bulletCount < 2) return false;
    if(deg === this.spread) return false;
    if(this.points < CONFIG.spreadCost) return false;
    this.points -= CONFIG.spreadCost;
    this.spread = Phaser.Math.Clamp(deg, 0, SPREAD_MAX);
    ui.setPoint(this.points);
    return true;
  }

  buyItem(key){
    const it = ITEMS[key];
    if(!it || !this.canBuyMore(key, this.inv[key], it.max)) return false;
    const cost = itemPrice(key, this.cleared);
    if(this.points < cost) return false;
    this.points -= cost;
    this.inv[key]++;
    ui.setPoint(this.points);
    this.refreshItems();
    return true;
  }

  buyShip(key){
    const sh = SHIPS[key];
    if(!sh || this.owned[key]) return false;
    if(this.points < sh.cost) return false;
    this.points -= sh.cost;
    this.owned[key] = true;
    ui.setPoint(this.points);
    return true;
  }

  // 바꿔 타기 — HP 는 비율을 유지한다 (가득 채워 주면 갈아타기로 회복하는 꼼수가 된다)
  switchShip(key){
    if(!this.owned[key] || key === this.ship) return false;
    const ratio = this.hp / this.maxHp;
    this.ship = key;
    this.hp = Math.max(1, Math.round(this.maxHp * ratio));
    this.player.setTexture(this.shipDef.tex);
    ui.setHp(this.hp, this.maxHp);
    ui.setPower(this.up.power, UPGRADES.power.max);
    this.refreshItems();
    return true;
  }

  buySpecial(){
    const k = this.specialKey;
    if(!k) return false;
    const sp = SPECIALS[k];
    if(!this.canBuyMore('special', this.specials[k], sp.max)) return false;
    const cost = itemPrice('special', this.cleared);
    if(this.points < cost) return false;
    this.points -= cost;
    this.specials[k]++;
    ui.setPoint(this.points);
    this.refreshItems();
    return true;
  }

  buyShield(){
    if(!this.canBuyMore('shield', this.shieldStacks, SHIELD.max)) return false;
    const cost = itemPrice('shield', this.cleared);
    if(this.points < cost) return false;
    this.points -= cost;
    this.shieldStacks++;
    ui.setPoint(this.points);
    this.refreshItems();
    return true;
  }

  buyUpgrade(key){
    const u = UPGRADES[key], lv = this.up[key];
    if(lv >= u.max) return false;
    const cost = upgradeCost(key, lv, this.shipDef.discount);
    if(this.points < cost) return false;
    this.points -= cost;
    this.up[key]++;
    // 총 HP 를 올리면 늘어난 만큼 바로 채워 준다
    if(key === 'hp') this.hp += u.step;
    ui.setPoint(this.points);
    ui.setPower(this.up.power, UPGRADES.power.max);
    ui.setHp(this.hp, this.maxHp);
    return true;
  }

  resumeAfterGate(){
    this.physics.world.resume();
    this.trail.start();
    ui.showPauseBtn(true);
    this.startWave(this.wave + 1);
  }

  // 문제 은행(QUIZ_BANK — 선생님이 올린 것이 있으면 그것, 없으면 QUIZ_DATA)에서 하나 뽑는다.
  // 이미 맞힌 문제(quizCorrect)는 **전체를 다 풀기 전까지** 다시 안 뽑는다 — 틀린 문제는 그대로 섞여
  // 다시 나올 수 있다(그래야 다시 풀어 볼 기회가 있다). 전체를 다 맞히면 처음부터 다시 돈다.
  drawQuestion(){
    if(this.quizPool.length === 0){
      const left = QUIZ_BANK.filter((q, i) => !this.quizCorrect.has(i));
      if(left.length === 0) this.quizCorrect.clear();    // 다 맞혔다 — 한 바퀴를 다 돌았으니 새로 시작
      this.quizPool = Phaser.Utils.Array.Shuffle((left.length ? left : QUIZ_BANK).slice());
    }
    return this.quizPool.pop();
  }

  addScore(v){ this.score += v; this.saveDirty = true; ui.setScore(this.score); }
  addPoints(v){ this.points += v; this.wavePoints += v; this.saveDirty = true; ui.setPoint(this.points); }

  /* ---------- 적 ---------- */
  // 웨이브 n 에서 어떤 기종이 나올지 고른다 — 비율은 enemyMix(n) (ENEMY.share · CONFIG.newEnemy… 로 정해진다)
  pickType(n){
    const mix = enemyMix(n);
    let roll = Math.random();
    for(const k of Object.keys(mix)){
      if(k === 'grunt') continue;
      roll -= mix[k];
      if(roll < 0) return k;
    }
    return 'grunt';
  }

  // 가장자리 줄의 x — side 0 = 왼쪽 끝, 1 = 오른쪽 끝. 벽에 붙은 기체(x=24)가 반드시 걸리는 폭이다.
  edgeX(side){
    const off = Phaser.Math.Between(CONFIG.edgeLaneMin, CONFIG.edgeLaneMax);
    return side ? W - off : off;
  }

  spawnEnemy(n){
    if(this.state !== 'playing') return;
    if(this.time.now < this.nukeCalmUntil) return;   // 원자폭탄 직후 — 잠깐 아무도 안 나온다
    if(this.toSpawn <= 0){ if(this.spawnTimer) this.spawnTimer.remove(); return; }
    this.toSpawn--;
    const type = this.pickType(n);
    const cfg = ENEMY[type];
    // 일부는 양쪽 끝 줄로 내려온다 — 끝에 붙어 가만히 있으면 안전하던 것을 막는다 (CONFIG.edgeSpawnPct)
    const edge = Math.random() < CONFIG.edgeSpawnPct ? (Math.random() < 0.5 ? 0 : 1) : -1;
    const x = edge >= 0 ? this.edgeX(edge) : Phaser.Math.Between(46, W - 46);
    const e = this.enemies.create(x, -50, cfg.tex).setDepth(2);
    e.body.setSize(cfg.body[0], cfg.body[1]).setOffset(cfg.body[2], cfg.body[3]);
    e.setData('type', type);
    e.setData('hp', Math.round(cfg.hp * (1 + (n - 1) * CONFIG.enemyHpPerWave)));
    e.setData('score', cfg.score);
    e.setData('pts', cfg.pts);
    e.setData('color', cfg.color);
    e.setData('cd', Phaser.Math.Between(500, Math.min(cfg.fire, 2000)));
    e.setVelocityY(cfg.speed + n * 4);
    if(type === 'weaver'){
      e.setData('baseX', x);
      e.setData('amp', Phaser.Math.Between(50, 100));
      e.setData('freq', Phaser.Math.FloatBetween(0.0018, 0.0034));
      e.setData('phase', Math.random() * 6.28);
      // 끝 줄의 위버는 흔들림의 바깥쪽 끝이 벽에 닿게 — 안 그러면 절반은 화면 밖에 나가 있다
      if(edge >= 0) e.setData('baseX', edge ? x - e.getData('amp') : x + e.getData('amp'));
    }
    if(type === 'scout'){
      // 플레이어 쪽으로 비스듬히 돌진
      const dir = Math.sign((this.player.x - x) || 1);
      e.setVelocityX(dir * Phaser.Math.Between(40, 110));
    }
  }

  // 아직 나오지 않은 보스의 등장 예약을 취소한다
  cancelPendingBoss(){
    if(this.bossSpawnTimer){ this.bossSpawnTimer.remove(); this.bossSpawnTimer = null; }
    if(this.bossSummonTimer){ this.bossSummonTimer.remove(); this.bossSummonTimer = null; }
    this.bossPending = false;
  }

  // 보스 단계 — 5웨이브 1단계, 10웨이브 2단계 …
  bossTier(n){ return Math.max(1, Math.round(n / CONFIG.bossEvery)); }

  spawnBoss(n){
    this.bossPending = false;
    this.bossSpawnTimer = null;
    const tier = this.bossTier(n);
    const hp = BOSS.hpBase + (tier - 1) * BOSS.hpPerTier;
    const b = this.enemies.create(W/2, -110, 'boss').setDepth(2);
    b.body.setSize(150, 96).setOffset(25, 34);
    b.setData('type','boss'); b.setData('hp', hp); b.setData('max', hp);
    // 보스 동전 = 그 웨이브의 MaxP (2026-12-07). 이미 넘어선 웨이브를 다시 하는 중이면 CONFIG.replayBossPts 배만.
    const pts = Math.max(1, Math.round(maxPOf(n) * (this.replay ? CONFIG.replayBossPts : 1)));
    b.setData('score', BOSS.score * tier); b.setData('pts', pts);
    b.setData('color', COL.crimson); b.setData('tier', tier);
    b.setVelocityY(0);
    this.boss = b;
    this.bossShotIdx = 0;
    ui.showBoss(true); ui.setBoss(1);

    const moveMs = Math.max(BOSS.moveMin, BOSS.moveBase + (tier - 1) * BOSS.movePerTier);
    this.tweens.add({ targets:b, y:190, duration:1500, ease:'Sine.easeOut', onComplete:() => {
      if(!b.active) return;
      this.tweens.add({ targets:b, x:W-112, duration:moveMs / 2, ease:'Sine.easeInOut', onComplete:() => {
        if(!b.active) return;
        this.tweens.add({ targets:b, x:112, duration:moveMs, ease:'Sine.easeInOut', yoyo:true, repeat:-1 });
      }});
    }});

    if(this.bossTimer) this.bossTimer.remove();
    const fireMs = Math.max(BOSS.fireMin, BOSS.fireBase + (tier - 1) * BOSS.firePerTier);
    this.bossTimer = this.time.addEvent({ delay:fireMs, loop:true, callback:() => this.bossFire(n, tier) });

    // 2단계부터 졸몹을 불러낸다
    if(this.bossSummonTimer) this.bossSummonTimer.remove();
    this.bossSummonTimer = null;
    if(tier >= BOSS.summonFrom){
      this.bossSummonTimer = this.time.addEvent({
        delay: BOSS.summonEvery, loop:true, callback:() => this.bossSummon(n) });
    }
  }

  // 보스가 졸몹을 뱉어낸다 — 웨이브 할당량과 별개로 추가되는 적이다.
  // 매번 부르지 않고 가끔씩, 단계가 높을수록 여러 기를 부른다.
  bossSummon(n){
    const b = this.boss;
    if(!b || !b.active || this.state !== 'playing') return;
    if(this.time.now < this.nukeCalmUntil) return;   // 원자폭탄 직후에는 부르지 못한다
    if(Math.random() > BOSS.summonChance) return;
    const tier = b.getData('tier') || 1;
    const howMany = Phaser.Math.Between(BOSS.summonMin(tier), BOSS.summonMax(tier));
    for(let i = 0; i < howMany; i++){
      const type = this.pickType(n);
      const cfg = ENEMY[type];
      const spreadX = (i - (howMany - 1) / 2) * 62;
      const x = Phaser.Math.Clamp(b.x + spreadX, 46, W - 46);
      const e = this.enemies.create(x, b.y + 40, cfg.tex).setDepth(2);
      e.body.setSize(cfg.body[0], cfg.body[1]).setOffset(cfg.body[2], cfg.body[3]);
      e.setData('type', type);
      e.setData('hp', Math.round(cfg.hp * (1 + (n - 1) * CONFIG.enemyHpPerWave)));
      e.setData('score', cfg.score); e.setData('pts', 0); e.setData('color', cfg.color);
      e.setData('summon', true);     // 보스가 부른 졸몹 — 동전 없음 (보스 웨이브의 MaxP 는 보스 동전 하나)
      e.setData('cd', Phaser.Math.Between(600, 1600));
      e.setVelocityY(cfg.speed);
      if(type === 'weaver'){
        e.setData('baseX', x); e.setData('amp', 60);
        e.setData('freq', 0.0025); e.setData('phase', Math.random() * 6.28);
      }
      this.boomers[COL.magenta].explode(8, x, b.y + 40);
    }
  }

  bossFire(n, tier){
    const b = this.boss;
    if(!b || !b.active || this.state !== 'playing') return;
    if(this.time.now < this.nukeCalmUntil) return;   // 원자폭탄 직후에는 보스도 못 쏜다
    this.bossShotIdx = (this.bossShotIdx || 0) + 1;
    // 3단계부터는 패턴이 셋(부채꼴 → 조준 연사 → 나선), 그 전에는 둘
    const modes = tier >= BOSS.spiralFrom ? 3 : 2;
    const mode = this.bossShotIdx % modes;

    if(mode === 1){                       // 부채꼴 탄막
      const count = BOSS.fanBase + (tier - 1) * BOSS.fanPerTier;
      for(let i = 0; i < count; i++){
        const a = Phaser.Math.DegToRad(90 - 46 + (92 / (count - 1)) * i);
        this.enemyShot(b.x, b.y + 52, a, 190, BOSS.dmg);
      }
    } else if(mode === 0){                // 조준 2연장 3연사
      for(let i = 0; i < 3; i++){
        this.time.delayedCall(i * 130, () => {
          if(!b.active || this.state !== 'playing') return;
          const a = Phaser.Math.Angle.Between(b.x, b.y + 52, this.player.x, this.player.y);
          this.enemyShot(b.x - 34, b.y + 46, a, 260, BOSS.dmg);
          this.enemyShot(b.x + 34, b.y + 46, a, 260, BOSS.dmg);
        });
      }
    } else {                              // 나선 탄막 (3단계부터)
      this.spiralPhase = (this.spiralPhase || 0) + 0.5;
      for(let r = 0; r < 3; r++){
        this.time.delayedCall(r * 150, () => {
          if(!b.active || this.state !== 'playing') return;
          for(let i = 0; i < BOSS.spiralShots; i++){
            const a = (Math.PI * 2 / BOSS.spiralShots) * i + this.spiralPhase + r * 0.25;
            this.enemyShot(b.x, b.y + 30, a, 165, BOSS.dmg);
          }
        });
      }
    }
  }

  enemyShot(x, y, angle, speed, dmg){
    if(this.state !== 'playing') return;
    const s = this.ebullets.create(x, y, 'ebullet').setDepth(3);
    s.body.setCircle(5, 2, 2);
    s.setData('dmg', dmg);
    this.physics.velocityFromRotation(angle, speed, s.body.velocity);
  }

  enemyFire(e, type){
    const p = this.player, dm = ENEMY[type].dmg;
    const aim = () => Phaser.Math.Angle.Between(e.x, e.y, p.x, p.y);
    if(type === 'grunt'){
      this.enemyShot(e.x, e.y + 16, Phaser.Math.DegToRad(90), 210, dm);
    } else if(type === 'weaver'){
      this.enemyShot(e.x, e.y + 14, aim(), 245, dm);
    } else if(type === 'tank'){
      const a = aim();
      [-0.22, 0, 0.22].forEach(d => this.enemyShot(e.x, e.y + 20, a + d, 215, dm));
    } else if(type === 'bomber'){
      // 아래로 넓게 쏟아붓는 느린 탄막
      const base = Phaser.Math.DegToRad(90);
      [-0.52, -0.26, 0, 0.26, 0.52].forEach(d => this.enemyShot(e.x, e.y + 22, base + d, 165, dm));
    } else if(type === 'hunter'){
      // 조준 3연사 — 0.12초 간격, 쏠 때마다 다시 겨눈다
      [0, 120, 240].forEach(ms => this.time.delayedCall(ms, () => {
        // (쏘는 도중에 EMP 에 걸리면 남은 발도 못 쏜다)
        if(e.active && this.state === 'playing' && this.time.now >= this.empUntil) this.enemyShot(e.x, e.y + 16, aim(), 270, dm);
      }));
    } else if(type === 'gunship'){
      // 사방으로 퍼지는 고리 탄 10발 + 기체를 노리는 탄 1발
      const turn = Math.random() * 0.6;
      for(let i = 0; i < 10; i++) this.enemyShot(e.x, e.y + 10, (Math.PI * 2 / 10) * i + turn, 150, dm);
      this.enemyShot(e.x, e.y + 24, aim(), 230, dm);
    }
    // scout 은 쏘지 않는다 — 몸으로 부딪혀 온다
  }

  /* ---------- 내 공격 ---------- */
  // 탄을 발사각(this.spread) 안에 고르게 펼쳐서 쏜다.
  // 발사각 0 이면 모두 평행, 120(SPREAD_MAX) 이면 좌우 60°로 활짝 퍼진다.
  shoot(){
    const n = this.bulletCount, dmg = this.d;
    for(let i = 0; i < n; i++){
      const t = n === 1 ? 0 : (i / (n - 1)) - 0.5;   // -0.5 ~ +0.5
      const deg = t * this.spread;
      const dx  = t * 13 * (n - 1);                  // 평행이어도 겹치지 않게 좌우로 벌린다
      const b = this.pbullets.create(this.player.x + dx, this.player.y - 18, 'pbullet').setDepth(3);
      b.body.setSize(6, 16, true);
      b.setAngle(deg);
      b.setData('dmg', dmg);
      this.physics.velocityFromRotation(Phaser.Math.DegToRad(-90 + deg), 580, b.body.velocity);
    }
  }

  // 유도탄을 쏜다. shots = 발 수, mul = d 의 몇 배, fan = 부채꼴 전체 각도(도), bias = 기울기(도)
  fireMissiles(shots, mul, fan, bias = 0){
    for(let i = 0; i < shots; i++){
      const t = shots === 1 ? 0 : (i / (shots - 1)) - 0.5;
      const deg = -90 + t * fan + bias;
      const dx  = (shots === 1 ? bias / 25 * 0.5 : t) * 34;
      const m = this.missiles.create(this.player.x + dx, this.player.y - 4, 'missile').setDepth(3);
      m.body.setSize(9, 16, true);
      m.setData('dmg', Math.round(this.d * mul));
      m.setData('ang', Phaser.Math.DegToRad(deg));
      m.setData('spd', 150);
      m.setData('life', 4200);
      m.setRotation(m.getData('ang') + Math.PI / 2);
    }
  }

  /* ---------- 아이템 사용 ---------- */
  useItem(slot){
    // 경기(PvP)에서는 기체 특수기능만, 한 목숨에 한 번 쓸 수 있다
    // B52 는 특수기능이 폭탄이라 3번(폭탄)을 눌러도 같은 한 번을 쓴다
    if(this.state === 'pvpplay'){
      // (타이푼은 2번 유도탄, 시그너스는 1번 수리도 마찬가지 — SPECIALS[].slot)
      const sp = SPECIALS[this.specialKey];
      if(slot === 'special' || (sp && sp.slot === slot)) return this.pvpUseSpecial();
      return false;
    }
    if(this.state !== 'playing') return false;
    const ok = this.useItemInner(slot);
    if(ok){
      ui.flashItem(slot);
      this.markUsed(slot);           // 이번 웨이브에 쓴 수 — 상점 구매 제한 (특수기능은 'special')
    }
    return ok;
  }

  useItemInner(slot){
    if(slot === 'refuel')   return this.useRefuel();
    if(slot === 'bomb')     return this.useBomb();
    if(slot === 'nuke')     return this.useNuke();
    if(slot === 'missile3'){
      if(this.inv.missile3 <= 0) return false;
      this.inv.missile3--;
      this.launchMissile3();
      this.refreshItems();
      return true;
    }
    if(slot === 'special') return this.useSpecial();
    return false;
  }

  // 유도탄 3발 — 한꺼번에가 아니라 0.4초 간격으로 한 발씩 (아이템 유도탄과 타이푼 특수기능이 같이 쓴다)
  launchMissile3(){
    for(let i = 0; i < 3; i++){
      const deg = (i - 1) * 25;
      this.time.delayedCall(i * CONFIG.missile3GapMs, () => {
        if(this.state === 'playing') this.fireMissiles(1, CONFIG.missile3Mul, 0, deg);
      });
    }
  }

  /* ---------- 기체 고유 능력 (2026-12-17) — 버튼 없이 저절로 ----------
     타이푼  : autoMissileMs 마다 유도탄 1발. EMP 에 걸린 동안(PvP)에는 안 나간다.
     시그너스: 보호막이 0겹이 된 때부터 autoShieldSec 초를 세어 1겹을 만든다. 이미 있으면 세지 않는다. */
  resetAuto(){
    this.autoMisCd = autoMissileMs(this.up.power);
    this.autoShieldCd = CONFIG.autoShieldSec * 1000;
    this.autoShieldOn = false;        // 지금 맨 안쪽 보호막이 저절로 생긴 것인가 (상점 구매 제한에서 뺀다)
  }
  updateAuto(delta){
    const def = this.shipDef, P = this.pvp && this.pvp.on ? this.pvp : null;
    if(def.autoMissile){
      this.autoMisCd -= delta;
      if(this.autoMisCd <= 0){
        this.autoMisCd = autoMissileMs(this.up.power);
        if(!P) this.fireMissiles(1, CONFIG.autoMissileMul, 0);
        else if(this.time.now >= (P.mutedUntil || 0)){
          const dmg = Math.round(this.d * CONFIG.autoMissileMul);
          this.pvpSpawnMissile(P.team, this.player.x, this.player.y, dmg, 0);
          (P.misQ = P.misQ || []).push([Math.round(this.player.x), Math.round(this.pvpFlip(this.player.y))]);
          P.misD = dmg;
        }
      }
    }
    if(def.autoShield){
      if(this.shieldStacks > 0) this.autoShieldCd = CONFIG.autoShieldSec * 1000;
      else {
        this.autoShieldCd -= delta;
        if(this.autoShieldCd <= 0){
          this.autoShieldCd = CONFIG.autoShieldSec * 1000;
          this.shieldStacks = 1;
          this.autoShieldOn = true;
          this.shieldRings.forEach(r => r.setPosition(this.player.x, this.player.y));
          this.boomers[COL.amber].explode(16, this.player.x, this.player.y);
          if(P) this.drawShields(); else this.refreshItems();
        }
      }
    }
  }

  /* ---------- 기체 특수기능 ---------- */
  useSpecial(){
    const k = this.specialKey;
    if(!k || this.specials[k] <= 0) return false;
    if(k === 'repair' && !this.healNow()) return false;   // 시그너스 — HP 가 가득이면 쓰지 않고 아껴 둔다
    this.specials[k]--;
    this.refreshItems();
    if(k === 'laser')   this.startLaser();
    if(k === 'stealth') this.startStealth();
    if(k === 'support') this.callSupport();
    if(k === 'emp')     this.fireEmp();
    if(k === 'bomb')    this.bombBlast();       // B52 — 아이템 폭탄과 똑같이 터진다
    if(k === 'missile') this.launchMissile3();  // 타이푼 — 아이템 유도탄과 똑같이 나간다
    return true;
  }

  // 레이저포 — 기체가 지나온 자리를 따라 출렁이는 줄처럼 뻗는다
  startLaser(){
    this.laserUntil = this.time.now + CONFIG.laserSec * 1000;
    this.xTrail = [];
    this.laserDmgCd = 0;
  }

  // 지금 스텔스 중인가? — 탄·적기가 통과할지 정하는 곳(create 의 overlap 세 군데)이 이것만 본다
  stealthNow(){ return this.time.now < (this.stealthUntil || 0); }

  // 스텔스 — 잠깐 사라지고 무적 (탄은 통과, 레이저·폭탄 같은 탄 아닌 피해는 무적으로 막는다)
  startStealth(){
    const ms = CONFIG.stealthSec * 1000;
    this.stealthUntil = this.time.now + ms;
    this.invuln = Math.max(this.invuln, this.stealthUntil);
    this.boomers[COL.cyan].explode(26, this.player.x, this.player.y);
  }

  // 지원 요청 — 호위 폭격기 여러 대가 앞을 막아 준다
  callSupport(){
    const n = CONFIG.supportCount;
    for(let i = 0; i < n; i++){
      const ox = (i - (n - 1) / 2) * 72;          // 좌우로 벌려 세운다
      const a = this.allies.create(this.player.x + ox, this.player.y - 90, 'ally').setDepth(3);
      a.body.setSize(32, 22).setOffset(4, 4);
      a.setData('hp', CONFIG.supportHp);
      a.setData('invuln', this.time.now + CONFIG.supportInvulnSec * 1000);
      a.setData('cd', i * 90);
      a.setData('ox', ox);
      this.boomers[COL.good].explode(18, a.x, a.y);
    }
  }

  // EMP — 적기가 잠시 총을 쏘지 못하고 천천히 내려온다 (느려지는 것은 update 의 '적 행동' 에서)
  fireEmp(){
    this.empUntil = this.time.now + CONFIG.empSec * 1000;
    const ring = this.add.image(this.player.x, this.player.y, 'ring')
      .setDepth(7).setBlendMode(Phaser.BlendModes.ADD).setTint(0x8fd8ff).setScale(0.3);
    this.tweens.add({ targets:ring, scale:18, alpha:{ from:.9, to:0 },
      duration:700, ease:'Cubic.easeOut', onComplete:() => ring.destroy() });
    this.ebullets.getChildren().slice().forEach(b => { if(b.active) b.destroy(); });
    if(!REDUCED) this.cameras.main.shake(220, 0.006);
  }

  // 공중급유 — 전투 중에 눌러 그 자리에서 회복한다. HP 가 가득이면 아깝게 쓰지 않도록 막는다.
  useRefuel(){
    if(this.inv.refuel <= 0 || !this.healNow()) return false;
    this.inv.refuel--;
    this.refreshItems();
    return true;
  }
  // 그 자리에서 HP refuelHeal 회복 (아이템 수리와 시그너스 특수기능이 같이 쓴다). 가득이면 false
  healNow(){
    if(this.hp >= this.maxHp) return false;
    this.hp = Math.min(this.maxHp, this.hp + CONFIG.refuelHeal);
    ui.setHp(this.hp, this.maxHp);
    this.boomers[COL.good].explode(22, this.player.x, this.player.y);
    return true;
  }

  nearestEnemy(x, y){
    let best = null, bestD = Infinity;
    this.enemies.getChildren().forEach(e => {
      if(!e.active || e.y < -30) return;
      const d = Phaser.Math.Distance.Squared(x, y, e.x, e.y);
      if(d < bestD){ bestD = d; best = e; }
    });
    return best;
  }

  updateMissiles(delta){
    this.missiles.getChildren().forEach(m => {
      if(!m.active) return;
      const life = m.getData('life') - delta;
      if(life <= 0 || m.y < -50 || m.x < -50 || m.x > W + 50 || m.y > H + 50){ this.popMissile(m); return; }
      m.setData('life', life);

      const spd = Math.min(440, m.getData('spd') + delta * 0.55);
      m.setData('spd', spd);

      let ang = m.getData('ang');
      const t = this.nearestEnemy(m.x, m.y);
      if(t){
        const want = Phaser.Math.Angle.Between(m.x, m.y, t.x, t.y);
        ang = Phaser.Math.Angle.RotateTo(ang, want, 0.0052 * delta);
        m.setData('ang', ang);
      }
      this.physics.velocityFromRotation(ang, spd, m.body.velocity);
      m.setRotation(ang + Math.PI / 2);
      this.smoke.emitParticleAt(m.x, m.y);
    });
  }

  // 지원 폭격기 — 기체 앞을 지키며 위로 쏜다
  updateAllies(delta){
    const inPvp = !!(this.pvp && this.pvp.on);
    const dmg = Math.round(this.d * CONFIG.supportMul);
    const shots = [];
    this.allies.getChildren().forEach(a => {
      if(!a.active) return;
      const ox = a.getData('ox') || 0;
      a.x = Phaser.Math.Linear(a.x, Phaser.Math.Clamp(this.player.x + ox, 30, W - 30), 0.12);
      a.y = Phaser.Math.Linear(a.y, Math.max(90, this.player.y - 95), 0.1);
      a.setAlpha(this.time.now < a.getData('invuln') ? 0.55 + Math.sin(this.time.now / 90) * 0.25 : 1);
      let cd = a.getData('cd') - delta;
      if(cd <= 0){
        cd = inPvp ? CONFIG.pvpAllyFireMs * this.pvp.mode : 260;
        if(inPvp){
          // 경기에서는 내 팀 탄으로 나가고, 세 대의 사격을 **한 소식에 모아** 알린다
          this.pvpSpawnBullets(this.pvp.team, a.x, a.y, dmg, 1, 0);
          shots.push([Math.round(a.x), Math.round(this.pvpFlip(a.y))]);
        } else {
          const b = this.pbullets.create(a.x, a.y - 16, 'pbullet').setDepth(3);
          b.body.setSize(6, 16, true);
          b.setData('dmg', dmg);
          b.setTint(COL.good);
          this.physics.velocityFromRotation(Phaser.Math.DegToRad(-90), 540, b.body.velocity);
        }
      }
      a.setData('cd', cd);
    });
    if(shots.length) NET.send({ t:'af', at: Math.round(this.time.now), p: shots, d: dmg, tm: this.pvp.team });
  }

  // 레이저포 — 기체가 지나온 x 자취를 따라 그려서 움직이면 출렁이게 한다
  updateLaser(delta){
    this.laserGfx.clear();
    if(this.time.now >= this.laserUntil) return;

    this.xTrail.unshift(this.player.x);
    if(this.xTrail.length > 70) this.xTrail.pop();

    const step = 12, topY = -10;
    const pts = [];
    for(let i = 0; i < this.xTrail.length; i++){
      const y = this.player.y - 20 - i * step;
      if(y < topY) break;
      pts.push({ x: this.xTrail[i], y });
    }
    if(pts.length < 2) return;

    const draw = (w, color, alpha) => {
      this.laserGfx.lineStyle(w, color, alpha);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(pts[0].x, pts[0].y);
      for(let i = 1; i < pts.length; i++) this.laserGfx.lineTo(pts[i].x, pts[i].y);
      this.laserGfx.strokePath();
    };
    draw(16, COL.cyan, 0.18);
    draw(7,  COL.cyan, 0.55);
    draw(3,  0xffffff, 0.95);

    // 피해는 0.1초마다 한 번씩 나눠 준다 (1초에 d × laserMul)
    this.laserDmgCd -= delta;
    if(this.laserDmgCd > 0) return;
    this.laserDmgCd = Math.max(0, this.laserDmgCd + 100);   // 조금 넘친 시간은 다음 번에서 뺀다 — 1초에 꼭 열 번
    // 소수점 아래는 버리지 않고 다음 번으로 넘긴다 (반올림하면 d 가 작을 때 초당 8d 에서 어긋난다)
    this.laserRest = (this.laserRest || 0) + this.d * CONFIG.laserMul / 10;
    const per = Math.max(1, Math.floor(this.laserRest + 1e-6));
    this.laserRest = Math.max(0, this.laserRest - per);

    // 경기에서는 상대 기체에 닿았는지만 보고 **맞은 쪽에 알린다** (피해는 그쪽이 깎는다)
    if(this.pvp && this.pvp.on){
      const P = this.pvp;
      Object.keys(P.ships).forEach(n => {
        const sh = P.ships[n];
        if(sh.me || !sh.spr || !sh.alive || sh.team === P.team) return;
        const hit = pts.some(pt => Math.abs(pt.x - sh.spr.x) < 24 && Math.abs(pt.y - sh.spr.y) < 28);
        if(hit){
          this.boomers[COL.white].explode(2, sh.spr.x, sh.spr.y + 10);
          NET.send({ t:'dmg', to:n, v:per });
        }
      });
      return;
    }
    this.enemies.getChildren().slice().forEach(e => {
      if(!e.active) return;
      const halfW = e.displayWidth / 2 + 6;
      const hit = pts.some(pt => Math.abs(pt.x - e.x) < halfW && Math.abs(pt.y - e.y) < e.displayHeight / 2 + step);
      if(!hit) return;
      const hp = e.getData('hp') - per;
      e.setData('hp', hp);
      this.boomers[COL.white].explode(2, e.x, e.y + 10);
      if(hp <= 0) this.killEnemy(e);
      else if(e.getData('type') === 'boss') ui.setBoss(hp / e.getData('max'));
    });
  }

  popMissile(m){
    this.boomers[COL.violet].explode(8, m.x, m.y);
    m.destroy();
  }

  // 아이템 폭탄(3번) — 산 폭탄을 하나 쓰고 터뜨린다
  useBomb(){
    if(this.state !== 'playing' || this.inv.bomb <= 0) return false;
    this.inv.bomb--;
    this.refreshItems();
    this.bombBlast();
    return true;
  }

  // 폭탄이 터지는 효과 — 아이템 폭탄과 B52 특수 폭탄이 같이 쓴다 (위력·효과를 한 군데에서만 정한다)
  bombBlast(){
    const ring = this.add.image(this.player.x, this.player.y, 'ring')
      .setDepth(7).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3);
    this.tweens.add({ targets:ring, scale:16, alpha:{ from:.95, to:0 },
      duration:620, ease:'Cubic.easeOut', onComplete:() => ring.destroy() });
    this.cameras.main.flash(240, 190, 225, 255);
    if(!REDUCED) this.cameras.main.shake(420, 0.013);

    // 적 탄을 모두 지운다
    this.ebullets.getChildren().slice().forEach(b => {
      if(!b.active) return;
      this.boomers[COL.white].explode(3, b.x, b.y);
      this.addScore(10);
      b.destroy();
    });
    // 화면의 적에게 큰 피해
    this.enemies.getChildren().slice().forEach(e => {
      if(!e.active) return;
      const isBoss = e.getData('type') === 'boss';
      const hp = e.getData('hp') - this.d * CONFIG.bombMul;
      e.setData('hp', hp);
      if(hp <= 0){ this.killEnemy(e); }
      else if(isBoss){ ui.setBoss(hp / e.getData('max')); }
    });
  }

  /* ---------- 원자폭탄 (2026-12-07) ----------
     화면 한가운데로 폭탄이 떨어지고(nukeFallMs), 터지면 버섯구름 + 화면이 하얗게 →
     모든 적에게 d × nukeMul(보스는 전체 HP × nukeBossPct), 적 탄 전부 지움. 그 뒤 nukeCalmMs 동안 새 적이 안 나오고 남은 적도 못 쏜다
     (spawnEnemy · bossSummon · 적 사격 · bossFire 가 모두 nukeCalmUntil 을 본다). */
  useNuke(){
    if(this.state !== 'playing' || this.inv.nuke <= 0 || this.nukeFalling) return false;
    this.inv.nuke--;
    this.refreshItems();
    this.nukeFalling = true;
    const bomb = this.add.image(W/2, -50, 'nuke').setDepth(8);
    bomb.setAngle(180);                             // 머리를 아래로
    this.tweens.add({ targets:bomb, angle:{ from:174, to:186 }, duration:160, yoyo:true, repeat:-1 });
    this.tweens.add({ targets:bomb, y:H/2, duration:CONFIG.nukeFallMs, ease:'Quad.easeIn', onComplete:() => {
      this.tweens.killTweensOf(bomb);
      bomb.destroy();
      this.nukeLand();
    }});
    return true;
  }
  // 폭탄이 땅에 닿았을 때 — 멈춤·개발자 화면이면 돌아올 때까지 기다렸다가 터진다
  nukeLand(){
    if(this.state === 'paused' || this.state === 'dev'){ this.time.delayedCall(120, () => this.nukeLand()); return; }
    this.nukeFalling = false;
    if(this.state !== 'playing') return;             // 그 사이 격추·웨이브 종료 — 터지지 않는다
    this.nukeBlast();
  }
  nukeBlast(){
    const cx = W/2, cy = H/2;
    // 화면이 하얗게 — 오래 밝았다가 서서히 걷힌다
    this.cameras.main.flash(1100, 255, 255, 255);
    if(!REDUCED) this.cameras.main.shake(900, 0.02);
    // 땅을 쓸고 지나가는 충격파 고리 두 겹
    [0, 160].forEach(delay => {
      const ring = this.add.image(cx, cy, 'ring').setDepth(7).setBlendMode(Phaser.BlendModes.ADD)
        .setTint(0xfff1c2).setScale(0.3);
      this.tweens.add({ targets:ring, scale:24, alpha:{ from:1, to:0 }, delay,
        duration:900, ease:'Cubic.easeOut', onComplete:() => ring.destroy() });
    });
    // 버섯구름 — 기둥이 솟으며 머리가 부풀어 오른다
    const stem = this.add.image(cx, cy + 10, 'nukeStem').setDepth(7).setOrigin(0.5, 1)
      .setScale(1, 0.1).setAlpha(0.95);
    const cap = this.add.image(cx, cy, 'nukeCap').setDepth(7).setScale(0.25).setAlpha(0.95);
    this.tweens.add({ targets:stem, scaleY:1, duration:900, ease:'Cubic.easeOut' });
    this.tweens.add({ targets:cap, y:cy - 170, scale:1.25, duration:900, ease:'Cubic.easeOut' });
    this.tweens.add({ targets:[stem, cap], alpha:0, delay:1100, duration:900,
      onComplete:() => { stem.destroy(); cap.destroy(); } });
    this.boomers[COL.amber].explode(80, cx, cy);
    this.boomers[COL.orange].explode(60, cx, cy);
    this.boomers[COL.white].explode(50, cx, cy);

    // 적 탄 전부 지우기
    this.ebullets.getChildren().slice().forEach(b => {
      if(!b.active) return;
      this.boomers[COL.white].explode(2, b.x, b.y);
      this.addScore(10);
      b.destroy();
    });
    // 모든 적에게 d × nukeMul — 보스만은 전체 HP 의 nukeBossPct(30%)만큼 깎는다
    this.enemies.getChildren().slice().forEach(e => {
      if(!e.active) return;
      const isBoss = e.getData('type') === 'boss';
      const dmg = isBoss ? Math.ceil(e.getData('max') * CONFIG.nukeBossPct) : this.d * CONFIG.nukeMul;
      const hp = e.getData('hp') - dmg;
      e.setData('hp', hp);
      if(hp <= 0) this.killEnemy(e);
      else if(e.getData('type') === 'boss') ui.setBoss(hp / e.getData('max'));
    });
    this.nukeCalmUntil = this.time.now + CONFIG.nukeCalmMs;
  }

  /* ---------- 충돌 ---------- */
  hitEnemy(shot, e){
    if(!shot.active || !e.active) return;
    const isMissile = shot.texture.key === 'missile';
    const dmg = shot.getData('dmg') || 1;
    const hp = e.getData('hp') - dmg;
    e.setData('hp', hp);

    if(isMissile){
      this.boomers[COL.violet].explode(14, shot.x, shot.y);
      this.boomers[COL.white].explode(6, shot.x, shot.y);
    } else {
      this.boomers[COL.white].explode(4, shot.x, shot.y);
    }
    shot.destroy();

    if(hp <= 0){ this.killEnemy(e); return; }
    if(e.getData('type') === 'boss'){
      ui.setBoss(hp / e.getData('max'));
      e.setTint(0xffd8e2);
      this.time.delayedCall(70, () => { if(e.active) e.clearTint(); });
    } else {
      e.setTintFill(0xffffff);
      this.time.delayedCall(60, () => { if(e.active) e.clearTint(); });
    }
  }

  killEnemy(e){
    if(!e.active) return;
    const isBoss = e.getData('type') === 'boss';
    const color = e.getData('color');
    this.addScore(e.getData('score'));
    this.boomers[color].explode(isBoss ? 90 : 22, e.x, e.y);
    this.boomers[COL.amber].explode(isBoss ? 50 : 8, e.x, e.y);
    if(!REDUCED) this.cameras.main.shake(isBoss ? 460 : 90, isBoss ? 0.014 : 0.004);
    // 포인트는 즉시 주지 않는다 — 동전으로 떨어뜨려서 주워 가게 한다.
    // 동전 값은 planCoins 가 나눠 둔 MaxP 몫이다 (보스는 MaxP 전부, 소환된 졸몹은 0).
    if(isBoss){
      this.dropCoin(e.x, e.y, e.getData('pts') || 0);
      for(let i = 0; i < (this.itemDropBoss || 0); i++) this.dropItem(e.x + 30 - i * 60, e.y);
      this.itemDropBoss = 0;
    } else if(!e.getData('summon')){
      const v = this.coinTurn(true);
      if(v > 0){
        this.dropCoin(e.x, e.y, v);
        // 이번 웨이브의 '아이템 차례' 동전이면 아이템도 같이 떨어뜨린다 (planItemDrop) — 한 웨이브에 1~2개
        let k = 0;
        while(this.itemDropAts && this.itemDropAts.length && this.coinIdx >= this.itemDropAts[0]){
          this.itemDropAts.shift(); this.dropItem(e.x + 26 + k * 24, e.y); k++;
        }
      }
    }
    e.destroy();
    if(isBoss){
      this.boss = null;
      if(this.bossTimer) this.bossTimer.remove();
      if(this.bossSummonTimer) this.bossSummonTimer.remove();
      this.bossSummonTimer = null;
      ui.showBoss(false);
      // 웨이브 종료는 update 의 판정에 맡긴다 — 보스가 불러낸 졸몹까지 정리해야 끝난다
    }
  }

  // 값에 따라 동전 크기가 달라진다 (작은 적 → 작은 동전, 보스 → 큰 동전)
  dropCoin(x, y, value){
    if(value <= 0) return;
    const tex = value >= 50 ? 'coin3' : value >= 13 ? 'coin2' : 'coin';
    const c = this.pickups.create(x, y, tex).setDepth(3);
    c.setData('kind', 'coin');
    c.setData('value', value);
    c.setVelocityY(CONFIG.coinSpeed);
    c.setVelocityX(Phaser.Math.Between(-35, 35));
    this.tweens.add({ targets:c, scaleX:{ from:1, to:0.25 }, duration:620, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
  }

  grabPickup(player, p){
    if(!p.active) return;
    // 동전이면 포인트, 아이템(2026-12-06, 웨이브마다 확률로 동전 대신 나온다)이면 보유 수를 늘린다
    if(p.getData('kind') === 'coin'){
      this.addPoints(p.getData('value') || 0);
      ui.pulsePoint();
    } else if(p.getData('kind') === 'item'){
      this.grabItem(p.getData('item'));
    }
    this.boomers[COL.amber].explode(12, p.x, p.y);
    p.destroy();
  }

  allyHitByBullet(a, b){
    if(!a.active || !b.active) return;
    b.destroy();
    this.damageAlly(a, 1);
  }

  allyHitByEnemy(a, e){
    if(!a.active || !e.active) return;
    if(e.getData('type') !== 'boss') this.killEnemy(e);
    this.damageAlly(a, 1);
  }

  damageAlly(a, n){
    if(this.time.now < (a.getData('invuln') || 0)) return;
    const hp = a.getData('hp') - n;
    a.setData('hp', hp);
    this.boomers[COL.good].explode(10, a.x, a.y);
    if(hp <= 0){
      this.boomers[COL.good].explode(28, a.x, a.y);
      this.boomers[COL.amber].explode(14, a.x, a.y);
      a.destroy();
    } else {
      a.setTintFill(0xffffff);
      this.time.delayedCall(70, () => { if(a.active) a.clearTint(); });
    }
  }

  playerHitByBullet(player, b){
    const dmg = b.getData('dmg') || 1;
    b.destroy();
    this.damagePlayer(dmg);
  }

  playerHitByEnemy(player, e){
    const type = e.getData('type');
    // 적 기체에 부딪히면 그 적이 쏘는 탄 피해의 3배를 받는다
    const base = type === 'boss' ? BOSS.dmg : ENEMY[type].dmg;
    const dmg = base * CONFIG.collisionMul;
    if(type !== 'boss') this.killEnemy(e);
    this.damagePlayer(dmg);
  }

  // raw = 맞은 것의 원래 피해. 실제로 깎이는 HP = max(1, raw - 방어력)
  damagePlayer(raw){
    if(this.state !== 'playing' || this.time.now < this.invuln) return;
    if(this.god) return;                     // 개발자 모드 무적
    // 보호막이 있으면 바깥 고리부터 한 겹 벗겨지고 HP 는 깎이지 않는다
    if(this.shieldStacks > 0){
      const ring = this.shieldRings[this.shieldStacks - 1];
      this.shieldStacks--;
      // 시그너스가 저절로 만든 것(맨 안쪽 한 겹)은 산 것이 아니므로 구매 제한에 넣지 않는다
      if(this.shieldStacks === 0 && this.autoShieldOn) this.autoShieldOn = false;
      else this.markUsed('shield');  // 벗겨진 보호막도 '쓴 것' — 이번 웨이브엔 그만큼 덜 산다
      this.boomers[COL.good].explode(26, this.player.x, this.player.y);
      if(ring){
        const burst = this.add.image(this.player.x, this.player.y, 'shield')
          .setDepth(6).setBlendMode(Phaser.BlendModes.ADD)
          .setTint(ring.fillColorValue).setScale(ring.scaleX);
        this.tweens.add({ targets:burst, scale:ring.scaleX * 2.1, alpha:0,
          duration:360, ease:'Cubic.easeOut', onComplete:() => burst.destroy() });
      }
      this.refreshItems();
      this.invuln = this.time.now + 900;
      if(!REDUCED) this.cameras.main.shake(140, 0.005);
      this.blink(900);
      return;
    }
    const dmg = Math.max(1, Math.round((raw || 1) * CONFIG.enemyDamageMul) - this.defense);
    this.hp -= dmg;
    ui.setHp(this.hp, this.maxHp, true);
    this.boomers[COL.cyan].explode(Math.min(40, 8 + dmg), this.player.x, this.player.y);
    if(!REDUCED) this.cameras.main.shake(Math.min(300, 80 + dmg * 8), 0.004 + dmg * 0.0004);
    if(this.hp <= 0){ this.hp = 0; ui.setHp(0, this.maxHp); this.shotDown(); return; }
    this.invuln = this.time.now + CONFIG.invulnMs;
    this.blink(CONFIG.invulnMs);
  }

  blink(ms){
    this.tweens.killTweensOf(this.player);
    this.player.setAlpha(1);
    const t = this.tweens.add({ targets:this.player, alpha:0.25, duration:110, yoyo:true, repeat:-1 });
    this.time.delayedCall(ms, () => { t.remove(); this.player.setAlpha(1); });
  }

  shotDown(){
    this.state = 'down';
    ui.showPauseBtn(false);
    if(this.spawnTimer) this.spawnTimer.remove();
    if(this.bossTimer) this.bossTimer.remove();
    this.cancelPendingBoss();
    this.boss = null;
    ui.showBoss(false);
    this.trail.stop();
    this.boomers[COL.cyan].explode(50, this.player.x, this.player.y);
    this.boomers[COL.amber].explode(30, this.player.x, this.player.y);
    if(!REDUCED) this.cameras.main.shake(420, 0.014);
    this.player.setVisible(false).setActive(false);
    this.player.body.enable = false;
    this.shieldRings.forEach(r => r.setVisible(false));
    // 아이템은 격추되는 순간에 잃는다 — 그래야 재도전 전에 상점에서 새로 챙길 수 있다
    this.inv = { refuel:0, missile3:0, bomb:0, nuke:0 };
    this.specials = zeroSpecials();
    this.shieldStacks = 0;
    this.resetAuto();
    this.resetUsedWave();          // 같은 웨이브를 다시 도전하므로 구매 제한도 풀린다
    // 어차피 재도전은 HP 가득으로 시작한다. 여기서 미리 채워 둬야
    // 격추 화면에서 연 상점이 "수리"를 팔아 포인트를 버리게 하지 않는다.
    this.hp = this.maxHp;
    ui.setHp(this.hp, this.maxHp);
    this.refreshItems();
    this.time.delayedCall(850, () => {
      this.physics.world.pause();
      this.showShotDown();
    });
  }

  showShotDown(){
    ui.shotDown({ wave:this.wave, attempt:this.attempt, points:this.points },
      () => this.retryWave(),
      () => this.openShop(() => this.showShotDown()));   // 상점을 닫으면 이 화면으로 돌아온다
  }

  /* ---------- 매 프레임 ---------- */
  update(time, delta){
    const step = delta / 16.666;
    this.starLayers.forEach(l => { l.tilePositionY -= l.tileScrollSpeed * step * 1.6; });

    // 손을 뗐거나(놓친 pointerup 포함) 화면이 넘어갔으면 조이스틱을 거둔다 — 기체가 한쪽으로 굳지 않게
    if(this.joy && (!this.joy.ptr.isDown || !this.joyOk())) this.joyEnd();
    if(this.pvp && this.pvp.on){ this.pvpUpdate(time, delta); return; }
    if(this.state !== 'playing') return;

    // 이동 — 초당 CONFIG.moveSpeed 픽셀. 프레임이 느려도 같은 속도로 움직인다.
    const p = this.player, sp = this.moveSpeed * (delta / 1000);
    const mv = this.moveInput();
    if(mv){
      p.x = Phaser.Math.Clamp(p.x + mv.x * sp, 24, W - 24);
      p.y = Phaser.Math.Clamp(p.y + mv.y * sp, 60, H - 30);
      p.setAngle(mv.tilt);
    } else if(this.dragging && this.dragTo){
      p.x = Phaser.Math.Linear(p.x, Phaser.Math.Clamp(this.dragTo.x, 24, W - 24), CONFIG.dragEase);
      p.y = Phaser.Math.Linear(p.y, Phaser.Math.Clamp(this.dragTo.y - 46, 60, H - 30), CONFIG.dragEase);
      p.setAngle((this.dragTo.x - p.x) * 0.14);
    } else {
      p.setAngle(p.angle * 0.85);
    }

    this.shieldRings.forEach((r, i) => {
      if(!r.visible) return;
      r.setPosition(p.x, p.y).setAlpha(0.5 + Math.sin(time / 170 + i * 1.1) * 0.22);
    });

    // 전투 중에도 가끔 저장한다 — 웨이브를 못 깨고 나가도 모은 포인트가 남는다
    this.saveCd = (this.saveCd || 0) - delta;
    if(this.saveCd <= 0){
      this.saveCd = CONFIG.saveEveryMs;
      if(this.saveDirty) this.autoSave(this.wave || 1);
    }

    // 발사 (쿨타임은 delta 누적 — 프레임이 느려도 간격이 유지된다)
    this.fireCd -= delta;
    if(this.fireCd <= 0){ this.shoot(); this.fireCd = this.fireInterval; }
    this.updateAuto(delta);            // 타이푼 유도탄 · 시그너스 보호막
    this.updateMissiles(delta);
    this.updateAllies(delta);
    this.updateLaser(delta);

    // 스텔스 — 반투명하게. 끝나기 2초 전부터는 깜빡여서 곧 풀린다는 걸 알려 준다.
    // 끝나면 한 번만 되돌린다 (피격 깜빡임 연출과 싸우지 않게)
    if(time < this.stealthUntil){
      const left = this.stealthUntil - time;
      this.player.setAlpha(
        left < CONFIG.stealthWarnSec * 1000
          ? (Math.floor(left / 130) % 2 ? 0.9 : 0.15)   // 곧 끝남 — 깜빡깜빡
          : 0.32);                                       // 완전히 숨은 상태
      this.stealthOn = true;
    } else if(this.stealthOn){ this.stealthOn = false; this.player.setAlpha(1); }

    // 적 행동
    this.enemies.getChildren().forEach(e => {
      if(!e.active) return;
      const type = e.getData('type');
      if(type === 'weaver' && e.getData('baseX') != null){
        e.x = e.getData('baseX') + Math.sin(time * e.getData('freq') + e.getData('phase')) * e.getData('amp');
      }
      if(type === 'scout'){
        // 벽에 닿으면 튕기고, 플레이어 쪽으로 조금씩 휜다
        // (부호를 뒤집지 않고 '안쪽으로' 정한다 — 끝 줄에서 나오면 벽 밖에서 떨며 갇힐 수 있다)
        if(e.x < 20) e.setVelocityX(Math.abs(e.body.velocity.x));
        else if(e.x > W - 20) e.setVelocityX(-Math.abs(e.body.velocity.x));
        const pull = Math.sign(p.x - e.x) * 14 * (delta / 16.666);
        e.setVelocityX(Phaser.Math.Clamp(e.body.velocity.x + pull, -170, 170));
        e.setAngle(Phaser.Math.Clamp(e.body.velocity.x * 0.12, -28, 28));
      }
      if(type === 'hunter'){
        // 요격기 — 기체의 좌우 위치를 천천히 쫓아온다 (최대 초당 110px)
        e.setVelocityX(Phaser.Math.Clamp((p.x - e.x) * 1.4, -110, 110));
      }
      if(type !== 'boss' && e.y > H + 70){
        if(!e.getData('summon')) this.coinTurn(false);   // 놓친 적 — 그 몫의 동전은 못 번다
        e.destroy(); return;
      }
      if(type === 'boss') return;
      // EMP · 원자폭탄 직후에는 파랗게 굳어 못 쏜다
      const frozen = time < this.empUntil || time < this.nukeCalmUntil;
      // EMP 동안에는 empSlowDiv 배 느리게 내려온다 — EMP 중에 새로 나온 적도, 끝나면 원래 속도로
      const slow = time < this.empUntil;
      if(slow !== !!e.getData('slow')){
        e.setData('slow', slow);
        e.setVelocityY(slow ? e.body.velocity.y / CONFIG.empSlowDiv : e.body.velocity.y * CONFIG.empSlowDiv);
      }
      if(frozen){ e.setTint(0x7fd4ff); }
      else if(e.tintTopLeft === 0x7fd4ff) e.clearTint();
      e.setData('cd', e.getData('cd') - delta);
      if(!frozen && e.y > 24 && e.y < H * 0.74 && e.getData('cd') <= 0){
        e.setData('cd', ENEMY[type].fire + Phaser.Math.Between(-250, 450));
        this.enemyFire(e, type);
      }
    });

    // 화면 밖 정리
    this.pbullets.getChildren().forEach(b => { if(b.active && (b.y < -30 || b.x < -30 || b.x > W+30)) b.destroy(); });
    this.ebullets.getChildren().forEach(b => {
      if(b.active && (b.y > H + 30 || b.y < -40 || b.x < -40 || b.x > W + 40)) b.destroy();
    });
    // 동전 — 자석 기체(미그21)면 가까운 것부터 끌어온다
    const mag = this.shipDef.magnet ? CONFIG.magnetRange : 0;
    this.pickups.getChildren().forEach(b => {
      if(!b.active) return;
      if(b.y > H + 30){ b.destroy(); return; }
      if(mag){
        const dx = p.x - b.x, dy = p.y - b.y, dist = Math.hypot(dx, dy);
        if(dist > 1 && dist < mag){
          // 가까울수록 빠르게 — 가장자리 magnetMin, 바로 옆 magnetMax (제곱으로 가파르게)
          const near = 1 - dist / mag;
          const sp2 = CONFIG.magnetMin + (CONFIG.magnetMax - CONFIG.magnetMin) * near * near;
          b.setVelocity(dx / dist * sp2, dy / dist * sp2);
          b.setData('pulled', true);
          return;                                    // 끌려가는 중에는 벽 튕김을 건너뛴다
        }
        if(b.getData('pulled')){                     // 범위를 벗어났으면 다시 떨어지게 되돌린다
          b.setData('pulled', false);
          b.setVelocity(Phaser.Math.Between(-35, 35), CONFIG.coinSpeed);
        }
      }
      if(b.x < 14 || b.x > W - 14) b.setVelocityX(-b.body.velocity.x);   // 동전이 벽에서 튕긴다
    });

    // 웨이브 종료 판정 — 보스 웨이브도 같은 규칙으로 본다.
    // (개발자 모드로 보스를 지워 버렸을 때 영영 안 끝나던 문제를 막는다)
    if(this.toSpawn <= 0 && !this.bossPending && !this.boss && this.enemies.countActive(true) === 0){
      this.completeWave();
    }
  }
}

/* ========================== 부팅 ========================== */
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W, height: H,
  backgroundColor: '#04060f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default:'arcade', arcade:{ debug:false } },
  scene: [GameScene]
});
