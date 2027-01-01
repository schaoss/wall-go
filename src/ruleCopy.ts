import type { Language } from './site'

type Guide = {
  title: string
  description: string
  heading: string
  example: string
  points: string
  alt: string
  tips: string
  faq: [string, string][]
}

// Kept out of the playable bundle. The static article shares its four core
// sections and diagrams with the in-game dialog.
export const ruleCopy: Record<Language['code'], Guide> = {
  'zh-Hant': {
    alt: 'Wall Go 遊戲規則說明，7×7 棋盤上的紅藍棋子與牆',
    title: '牆壁圍棋怎麼玩？Wall Go 2–4 人規則、計分與破牆圖解',
    description:
      '圖解牆壁圍棋的開局順序、移動與築牆方式。看範例學會計算領地、判定同分勝負，了解三人和四人局何時能破牆。',
    heading: '牆壁圍棋怎麼玩？',
    example: '領地計分範例',
    points:
      '紅方圍住左上角的 2×2 區域。棋子占一格，另有三格空地，一共 4 分。若仍有通路連到其他玩家的棋子，這一區就還沒確定歸屬。',
    tips: '第一次對局常見問題',
    faq: [
      ['可以原地築牆嗎？', '可以。選好棋子後，直接點旁邊的牆線或方向按鈕。築牆就會結束這一手。'],
      [
        '最高分有兩人以上並列，怎麼判定勝負？',
        '只比較同分者各自最大的一塊領地。例如雙方都是 20 分，最大的一塊分別是 12 格和 9 格，擁有 12 格的玩家獲勝。最大領地也相同才是和局。',
      ],
      [
        '第一道牆該放哪裡？',
        '試著利用角落已有的兩條邊界，用較少的牆圍出領地。同時留一顆能走向中央的棋子，爭取更大的空間。',
      ],
      [
        '沒有棋子的空格也算分嗎？',
        '空格只要能連到同一方的棋子，且連不到對手，就算那一方的領地。完全沒有棋子的封閉區域是零分。封住最後一個缺口前，先看看裡面留下了誰的棋子。',
      ],
    ],
  },
  'zh-Hans': {
    alt: 'Wall Go 游戏规则说明，7×7 棋盘上的红蓝棋子与墙',
    title: '墙壁围棋怎么玩？Wall Go 2–4 人规则、计分与破墙图解',
    description:
      '图解墙壁围棋的开局顺序、移动和筑墙规则。通过例子学会计算领地、判断同分时的胜负，了解三人和四人对局如何破墙。',
    heading: '墙壁围棋怎么玩？',
    example: '领地计分示例',
    points:
      '红方围住左上角的 2×2 区域。棋子占一格，另有三格空地，共 4 分。如果还有通路连到其他玩家的棋子，这一区的归属就还没确定。',
    tips: '新手常见问题',
    faq: [
      ['可以原地筑墙吗？', '可以。选好棋子后，直接点旁边的墙线或方向按钮。筑墙就会结束这一回合。'],
      [
        '最高分有多人并列，怎么判定胜负？',
        '只比较并列第一的玩家各自最大的一块领地。例如双方都是 20 分，最大的一块分别是 12 格和 9 格，拥有 12 格的玩家获胜。最大领地也相同才是平局。',
      ],
      [
        '第一道墙该放在哪里？',
        '试着利用角落已有的两条边界，用更少的墙围出领地。同时留一颗能走向中央的棋子，争取更大的空间。',
      ],
      [
        '没有棋子的空格也算分吗？',
        '空格只要能连到同一方的棋子，且连不到对手，就算那一方的领地。完全没有棋子的封闭区域是零分。封住最后一个缺口前，先看看里面留下了谁的棋子。',
      ],
    ],
  },
  en: {
    alt: 'Wall Go game rules with red and blue stones and walls on a 7×7 board',
    title: 'How to play Wall Go | Rules and scoring for 2–4 players',
    description:
      'See how Wall Go works with illustrated examples of placement, movement, walls and scoring. Learn when you can break a wall in a 3- or 4-player game and how ties are settled.',
    heading: 'How to play Wall Go',
    example: 'Scoring example',
    points:
      'Red has sealed a 2×2 corner. One square holds a red stone and three are empty. All four score, for 4 points. If a path still leads to another player’s stone, the region is contested.',
    tips: 'Questions from new players',
    faq: [
      [
        'Can I build without moving?',
        'Yes. Select a stone and tap a wall marker beside it or a direction button. Building ends your turn.',
      ],
      [
        'What if players tie for first place?',
        'Compare the largest connected territories of the tied players. At 20 points each, a largest region of 12 beats one of 9. If those regions are the same size, the game is a draw.',
      ],
      [
        'Where should I build first?',
        'Try a corner. The two board edges help you claim space with fewer walls. Keep another stone free to move toward the center.',
      ],
      [
        'Do empty spaces count?',
        'An empty square scores if it connects to stones of only one color. A sealed area with no stones scores zero. Before closing the last gap, check which stones are inside.',
      ],
    ],
  },
  es: {
    alt: 'Reglas de Wall Go con fichas y muros rojos y azules en un tablero de 7×7',
    title: 'Cómo jugar a Wall Go | Reglas y puntuación para 2–4 jugadores',
    description:
      'Aprende a colocar fichas, levantar muros y contar puntos con ejemplos ilustrados. Descubre cómo se resuelven los empates y cuándo romper un muro en partidas de 3 o 4.',
    heading: 'Cómo jugar a Wall Go',
    example: 'Ejemplo de puntuación',
    points:
      'Rojo ha cerrado una esquina de 2×2. Una casilla tiene una ficha roja y las otras tres están vacías. Las cuatro cuentan y suman 4 puntos. Si aún hay un camino hasta una ficha de otro jugador, la zona sigue en disputa.',
    tips: 'Preguntas frecuentes',
    faq: [
      [
        '¿Puedo construir sin moverme?',
        'Sí. Elige una ficha y toca una marca de muro a su lado o un botón de dirección. Al construir termina tu turno.',
      ],
      [
        '¿Qué pasa si hay un empate en el primer puesto?',
        'Se compara el territorio continuo más grande de cada jugador empatado. Con 20 puntos por lado, un territorio de 12 casillas supera a uno de 9. Si también coinciden, la partida acaba en empate.',
      ],
      [
        '¿Dónde construyo el primer muro?',
        'Prueba en una esquina. Los dos bordes permiten cerrar una zona con menos muros. Deja otra ficha libre para avanzar hacia el centro.',
      ],
      [
        '¿Cuentan las casillas vacías?',
        'Una casilla vacía suma puntos si solo conecta con fichas de un color. Una zona sin fichas vale cero. Antes de cerrar la última salida, comprueba qué fichas quedan dentro.',
      ],
    ],
  },
  ja: {
    alt: 'Wall Go のゲームルールと、赤と青の石と壁を配置した7×7の盤面',
    title: 'ウォール碁の遊び方｜Wall Go の2〜4人用ルールと得点計算',
    description:
      '石を置く順番や動かし方、壁の作り方を図解。陣地の数え方や同点時の勝敗に加え、3人戦と4人戦で壁を壊せる条件も紹介します。',
    heading: 'ウォール碁の遊び方',
    example: '得点計算の例',
    points:
      '赤が左上の2×2の区画を囲みました。赤い石がある1マスと空き3マスで、合計4点です。他のプレイヤーの石まで道がつながっていれば、まだ赤の陣地にはなりません。',
    tips: 'よくある質問',
    faq: [
      [
        '移動せずに壁を作れますか？',
        'はい。石を選んで隣の壁の印か方向ボタンを押してください。壁を作ると手番が終わります。',
      ],
      [
        '最高得点が同じ場合は？',
        '同点の首位同士で最も広い一続きの陣地を比べます。両者が20点で、最大の陣地が12マスと9マスなら、12マスの側が勝ちます。広さも同じなら引き分けです。',
      ],
      [
        '最初の壁はどこに作るとよいですか？',
        '隅なら盤の二辺を使って少ない壁で囲めます。別の石は中央へ動けるようにしておきましょう。',
      ],
      [
        '空きマスも得点になりますか？',
        '一方の色の石だけにつながる空きマスは、その色の得点になります。石がない区画は0点です。最後の隙間を閉じる前に、どちらの石が中にあるか確かめましょう。',
      ],
    ],
  },
  ko: {
    alt: 'Wall Go 게임 규칙 안내와 빨간색과 파란색 돌과 벽이 놓인 7×7 게임판',
    title: '벽 바둑 하는 법 | Wall Go 2~4인 규칙과 점수 계산',
    description:
      '돌을 놓는 순서와 이동 방법, 벽을 세우는 법을 그림으로 알아보세요. 영역 점수 계산과 동점 판정, 3인 및 4인 대전에서 벽을 부수는 방법도 설명합니다.',
    heading: '벽 바둑 하는 법',
    example: '점수 계산 예시',
    points:
      '빨강이 왼쪽 위의 2×2 영역을 둘러쌌습니다. 빨간 돌이 있는 한 칸과 빈 세 칸을 합해 4점입니다. 다른 플레이어의 돌까지 길이 이어져 있다면 아직 빨강의 영역이 아닙니다.',
    tips: '자주 묻는 질문',
    faq: [
      [
        '이동하지 않고 벽을 세워도 되나요?',
        '네. 돌을 선택한 다음 옆의 벽 표시나 방향 버튼을 누르세요. 벽을 세우면 차례가 끝납니다.',
      ],
      [
        '최고 점수가 같으면 어떻게 되나요?',
        '공동 1위인 플레이어끼리 가장 넓은 단일 영역을 비교합니다. 둘 다 20점이고 가장 넓은 영역이 각각 12칸과 9칸이면 12칸인 쪽이 이깁니다. 크기도 같으면 무승부입니다.',
      ],
      [
        '첫 벽은 어디에 세울까요?',
        '모서리에서는 두 변을 이용해 적은 수의 벽으로 영역을 확보할 수 있습니다. 다른 돌 하나는 중앙으로 나갈 수 있게 두세요.',
      ],
      [
        '빈칸도 점수에 포함되나요?',
        '한쪽 색의 돌에만 연결된 빈칸은 그 색의 점수입니다. 돌이 없는 구역은 0점입니다. 마지막 틈을 막기 전에 어느 쪽 돌이 안에 있는지 확인하세요.',
      ],
    ],
  },
}
