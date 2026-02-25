// ════════════════════════════════════════════
//  七並べ ─ 2人対戦
// ════════════════════════════════════════════

// ── 定数 ──────────────────────────────────
const SUITS = ['♠', '♥', '♦', '♣'];         // 表示順
const SUIT_IDS = ['spade', 'heart', 'diamond', 'club'];
const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const RED_SUITS = new Set(['♥', '♦']);
const MAX_PASS = 3;

// ── 状態 ──────────────────────────────────
let state;

// ── ユーティリティ ────────────────────────
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function rankLabel(r) {
    if (r === 1) return 'A';
    if (r === 11) return 'J';
    if (r === 12) return 'Q';
    if (r === 13) return 'K';
    return String(r);
}

function suitSymbol(suit) { return suit; }  // ♠♥♦♣ そのまま

// ── ゲーム初期化 ──────────────────────────
function initGame() {
    // デッキ生成
    const deck = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({ suit, rank });
        }
    }
    shuffle(deck);

    // 7を先に除いて場に置く
    const sevens = deck.filter(c => c.rank === 7);
    const rest = deck.filter(c => c.rank !== 7);

    // フィールド: { スート → { min, max } }
    const field = {};
    for (const suit of SUITS) {
        field[suit] = { min: 7, max: 7 };
    }

    // 配布（7除いた48枚 → 24枚ずつ）
    const hands = [
        rest.slice(0, 24),
        rest.slice(24, 48),
    ];

    // 手札をソート（スート・ランク順）
    for (const hand of hands) {
        sortHand(hand);
    }

    state = {
        field,
        hands,
        current: 0,      // 0: P1, 1: P2
        passes: [MAX_PASS, MAX_PASS],
        awaitingTurnConfirm: false,
    };
}

function sortHand(hand) {
    const suitOrder = { '♠': 0, '♥': 1, '♦': 2, '♣': 3 };
    hand.sort((a, b) => suitOrder[a.suit] - suitOrder[b.suit] || a.rank - b.rank);
}

// ── 出せるかチェック ───────────────────────
function canPlay(card) {
    const f = state.field[card.suit];
    return card.rank === f.min - 1 || card.rank === f.max + 1;
}

function hasPlayable(playerIdx) {
    return state.hands[playerIdx].some(canPlay);
}

// ── カードを出す ──────────────────────────
function playCard(playerIdx, cardIndex) {
    const card = state.hands[playerIdx][cardIndex];
    if (!canPlay(card)) return;

    // 場を更新
    const f = state.field[card.suit];
    if (card.rank < f.min) f.min = card.rank;
    if (card.rank > f.max) f.max = card.rank;

    // 手札から削除
    state.hands[playerIdx].splice(cardIndex, 1);

    return card;
}

// ── パス処理 ──────────────────────────────
function doPass(playerIdx) {
    if (state.passes[playerIdx] > 0) {
        state.passes[playerIdx]--;
        return 'passed';
    } else {
        // 没収: 出せないカードから1枚場に戻す（場の端を強制的に拡張）
        const hand = state.hands[playerIdx];
        if (hand.length === 0) return 'no-cards';
        // 最初のカードを没収（ランク・スートだけ場に登録して削除）
        const confiscated = hand.splice(0, 1)[0];
        // 没収カードを場に反映（ランクに関係なく、そのスートの端に追加）
        const f = state.field[confiscated.suit];
        if (confiscated.rank < f.min) f.min = confiscated.rank;
        if (confiscated.rank > f.max) f.max = confiscated.rank;
        return 'confiscated';
    }
}

// ════════════════════════════════════════════
//  描画
// ════════════════════════════════════════════

function render() {
    renderPlayerInfo();
    renderField();
    renderHand();
    updateMsg('カードを選んで出してください');
    highlightPlayable();
}

// ── プレイヤー情報 ────────────────────────
function renderPlayerInfo() {
    const p = state.current;
    document.getElementById('p1Count').textContent = state.hands[0].length;
    document.getElementById('p2Count').textContent = state.hands[1].length;
    document.getElementById('p1Pass').textContent = state.passes[0];
    document.getElementById('p2Pass').textContent = state.passes[1];
    document.getElementById('turnBanner').textContent = `プレイヤー${p + 1} のターン`;
    document.getElementById('handTitle').textContent = `プレイヤー${p + 1} の手札`;

    document.getElementById('p1Info').classList.toggle('active', p === 0);
    document.getElementById('p2Info').classList.toggle('active', p === 1);
}

// ── 場札 ──────────────────────────────────
function renderField() {
    const grid = document.getElementById('fieldGrid');
    grid.innerHTML = '';

    SUITS.forEach(suit => {
        const f = state.field[suit];
        const row = document.createElement('div');
        row.className = 'field-row';

        const label = document.createElement('div');
        label.className = 'field-suit-label';
        label.textContent = suit;
        row.appendChild(label);

        const slots = document.createElement('div');
        slots.className = 'field-slots';

        RANKS.forEach(rank => {
            const slot = document.createElement('div');
            slot.className = 'field-slot';

            if (rank >= f.min && rank <= f.max) {
                slot.classList.add('filled');
                slot.classList.add(RED_SUITS.has(suit) ? 'red-card' : 'black-card');

                const rEl = document.createElement('div');
                rEl.className = 'slot-rank';
                rEl.textContent = rankLabel(rank);

                const sEl = document.createElement('div');
                sEl.className = 'slot-suit';
                sEl.textContent = suit;

                slot.appendChild(rEl);
                slot.appendChild(sEl);
            } else {
                slot.textContent = rankLabel(rank);
            }

            slots.appendChild(slot);
        });

        row.appendChild(slots);
        grid.appendChild(row);
    });
}

// ── 手札 ──────────────────────────────────
function renderHand() {
    const area = document.getElementById('handArea');
    area.innerHTML = '';
    const hand = state.hands[state.current];

    hand.forEach((card, i) => {
        const el = document.createElement('div');
        el.className = 'hand-card';
        el.classList.add(RED_SUITS.has(card.suit) ? 'red-card' : 'black-card');
        el.dataset.index = i;

        const rEl = document.createElement('div');
        rEl.className = 'card-rank';
        rEl.textContent = rankLabel(card.rank);

        const sEl = document.createElement('div');
        sEl.className = 'card-suit';
        sEl.textContent = card.suit;

        el.appendChild(rEl);
        el.appendChild(sEl);

        el.addEventListener('click', () => onCardClick(i));
        area.appendChild(el);
    });
}

// ── 出せるカードをハイライト ──────────────
function highlightPlayable() {
    const cards = document.querySelectorAll('.hand-card');
    const hand = state.hands[state.current];
    cards.forEach((el, i) => {
        if (canPlay(hand[i])) {
            el.classList.add('playable');
            el.classList.remove('not-playable');
        } else {
            el.classList.remove('playable');
            el.classList.add('not-playable');
        }
    });
}

function updateMsg(text) {
    document.getElementById('gameMsg').textContent = text;
}

// ════════════════════════════════════════════
//  イベントハンドラ
// ════════════════════════════════════════════

// ── カードをクリック ──────────────────────
function onCardClick(index) {
    if (state.awaitingTurnConfirm) return;
    const p = state.current;
    const card = state.hands[p][index];

    if (!canPlay(card)) {
        updateMsg('そのカードは今は出せません。');
        return;
    }

    playCard(p, index);

    // 勝利判定
    if (state.hands[p].length === 0) {
        showResult(p);
        return;
    }

    nextTurn();
}

// ── パスボタン ────────────────────────────
document.getElementById('btnPass').addEventListener('click', () => {
    if (state.awaitingTurnConfirm) return;
    const p = state.current;

    // 出せるカードがある場合はパス不可
    if (hasPlayable(p)) {
        updateMsg('出せるカードがあるのでパスできません！');
        return;
    }

    const result = doPass(p);

    if (result === 'passed') {
        updateMsg(`パスしました（残り ${state.passes[p]} 回）`);
    } else if (result === 'confiscated') {
        updateMsg(`パス回数が0なので手札1枚が没収されました！`);
        // 没収後に手札0になったら負け（没収された方が負け）
        if (state.hands[p].length === 0) {
            showResult(p);
            return;
        }
    }

    nextTurn();
});

// ── ターン交代 ────────────────────────────
function nextTurn() {
    state.current = 1 - state.current;
    const next = state.current;

    // オーバーレイで交代確認
    state.awaitingTurnConfirm = true;
    document.getElementById('turnOverlayText').textContent = `プレイヤー${next + 1} のターンです`;
    document.getElementById('turnOverlay').classList.remove('hidden');
}

document.getElementById('turnOverlay').addEventListener('click', () => {
    document.getElementById('turnOverlay').classList.add('hidden');
    state.awaitingTurnConfirm = false;
    render();
});

// ── 結果画面 ──────────────────────────────
function showResult(winnerIdx) {
    document.getElementById('screenGame').classList.add('hidden');
    document.getElementById('resultTitle').textContent = `プレイヤー${winnerIdx + 1} の勝利！`;
    document.getElementById('screenResult').classList.remove('hidden');
}

// ── ゲームスタート ────────────────────────
document.getElementById('btnStartGame').addEventListener('click', () => {
    initGame();
    document.getElementById('screenTitle').classList.add('hidden');
    document.getElementById('screenGame').classList.remove('hidden');
    render();
});

// ── リプレイ ──────────────────────────────
document.getElementById('btnReplay').addEventListener('click', () => {
    document.getElementById('screenResult').classList.add('hidden');
    document.getElementById('screenTitle').classList.remove('hidden');
});
