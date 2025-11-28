const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 850;
canvas.height = 500;

// ゲーム状態
let gameState = {
    score: 0,
    health: 100,
    level: 1,
    isGameOver: false,
    isGameClear: false,
    keys: {},
    cameraX: 0
};

// プレイヤー
const player = {
    x: 100,
    y: 350,
    width: 40,
    height: 50,
    velocityY: 0,
    velocityX: 0,
    speed: 5,
    jumpPower: 15,
    gravity: 0.6,
    isJumping: false,
    isAttacking: false,
    attackCooldown: 0,
    direction: 1, // 1: 右, -1: 左
    color: '#FF0000'
};

// 敵
let enemies = [];
const enemySpawnInterval = 3000;
let lastEnemySpawn = 0;

// コイン
let coins = [];
const coinSpawnInterval = 2000;
let lastCoinSpawn = 0;

// プラットフォーム - 連続した道を作成
const platforms = [
    // 地面
    { x: 0, y: 450, width: 500, height: 50 },

    // ステージ1
    { x: 450, y: 380, width: 200, height: 20 },
    { x: 600, y: 320, width: 150, height: 20 },
    { x: 700, y: 260, width: 150, height: 20 },

    // ステージ2
    { x: 800, y: 320, width: 180, height: 20 },
    { x: 930, y: 380, width: 150, height: 20 },
    { x: 1050, y: 450, width: 200, height: 50 },

    // ステージ3
    { x: 1200, y: 380, width: 150, height: 20 },
    { x: 1320, y: 320, width: 150, height: 20 },
    { x: 1440, y: 260, width: 150, height: 20 },
    { x: 1560, y: 320, width: 150, height: 20 },

    // ステージ4
    { x: 1680, y: 380, width: 200, height: 20 },
    { x: 1850, y: 320, width: 150, height: 20 },
    { x: 1970, y: 380, width: 180, height: 20 },

    // ゴール前の地面
    { x: 2120, y: 450, width: 400, height: 50 }
];

// ゴール
const goal = {
    x: 2400,
    y: 350,
    width: 60,
    height: 100
};

// キーボード入力
document.addEventListener('keydown', (e) => {
    gameState.keys[e.code] = true;

    if (e.code === 'Space' && !player.isJumping) {
        player.velocityY = -player.jumpPower;
        player.isJumping = true;
    }

    if (e.code === 'KeyZ' && player.attackCooldown === 0) {
        player.isAttacking = true;
        player.attackCooldown = 30;
    }
});

document.addEventListener('keyup', (e) => {
    gameState.keys[e.code] = false;
});

// 敵の生成
function spawnEnemy() {
    const enemy = {
        x: gameState.cameraX + canvas.width + 50,
        y: 400,
        width: 40,
        height: 40,
        speed: 2,
        health: 50,
        color: '#8B4513'
    };
    enemies.push(enemy);
}

// コインの生成
function spawnCoin() {
    const coin = {
        x: gameState.cameraX + canvas.width + Math.random() * 200,
        y: 200 + Math.random() * 150,
        width: 20,
        height: 20,
        collected: false
    };
    coins.push(coin);
}

// 衝突判定
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// プレイヤーの更新
function updatePlayer() {
    // 移動
    player.velocityX = 0;
    if (gameState.keys['ArrowLeft']) {
        player.velocityX = -player.speed;
        player.direction = -1;
    }
    if (gameState.keys['ArrowRight']) {
        player.velocityX = player.speed;
        player.direction = 1;
    }

    player.x += player.velocityX;

    // 重力
    player.velocityY += player.gravity;
    player.y += player.velocityY;

    // プラットフォームとの衝突
    player.isJumping = true;
    platforms.forEach(platform => {
        if (checkCollision(player, platform)) {
            if (player.velocityY > 0) {
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.isJumping = false;
            }
        }
    });

    // 画面外に落ちた場合
    if (player.y > canvas.height) {
        gameState.health = 0;
    }

    // 攻撃クールダウン
    if (player.attackCooldown > 0) {
        player.attackCooldown--;
    } else {
        player.isAttacking = false;
    }

    // カメラの追従
    if (player.x > canvas.width / 2) {
        gameState.cameraX = player.x - canvas.width / 2;
    }

    // ゴール判定
    if (checkCollision(player, goal)) {
        gameState.isGameClear = true;
    }
}

// 敵の更新
function updateEnemies() {
    enemies = enemies.filter(enemy => {
        enemy.x -= enemy.speed;

        // プレイヤーとの衝突
        if (checkCollision(player, enemy)) {
            if (player.isAttacking) {
                enemy.health -= 50;
                gameState.score += 10;
                if (enemy.health <= 0) {
                    return false;
                }
            } else {
                gameState.health -= 10;
                player.x -= 50; // ノックバック
            }
        }

        // 画面外に出たら削除
        return enemy.x + enemy.width > gameState.cameraX - 100;
    });
}

// コインの更新
function updateCoins() {
    coins = coins.filter(coin => {
        if (!coin.collected && checkCollision(player, coin)) {
            coin.collected = true;
            gameState.score += 5;
            return false;
        }
        return coin.x > gameState.cameraX - 100;
    });
}

// 描画
function drawPlayer() {
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x - gameState.cameraX, player.y, player.width, player.height);

    // 顔
    ctx.fillStyle = '#FFF';
    ctx.fillRect(player.x - gameState.cameraX + 10, player.y + 10, 8, 8);
    ctx.fillRect(player.x - gameState.cameraX + 22, player.y + 10, 8, 8);

    // 攻撃エフェクト
    if (player.isAttacking) {
        ctx.fillStyle = 'rgba(255, 255, 0, 0.5)';
        ctx.fillRect(
            player.x - gameState.cameraX + (player.direction === 1 ? player.width : -30),
            player.y + 15,
            30,
            20
        );
    }
}

function drawEnemies() {
    enemies.forEach(enemy => {
        ctx.fillStyle = enemy.color;
        ctx.fillRect(enemy.x - gameState.cameraX, enemy.y, enemy.width, enemy.height);

        // 目
        ctx.fillStyle = '#FFF';
        ctx.fillRect(enemy.x - gameState.cameraX + 8, enemy.y + 10, 6, 6);
        ctx.fillRect(enemy.x - gameState.cameraX + 26, enemy.y + 10, 6, 6);
    });
}

function drawCoins() {
    coins.forEach(coin => {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(coin.x - gameState.cameraX + 10, coin.y + 10, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(coin.x - gameState.cameraX + 10, coin.y + 10, 6, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawPlatforms() {
    platforms.forEach(platform => {
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(platform.x - gameState.cameraX, platform.y, platform.width, platform.height);

        // 草のディテール
        ctx.fillStyle = '#228B22';
        ctx.fillRect(platform.x - gameState.cameraX, platform.y, platform.width, 5);
    });
}

function drawGoal() {
    // ゴールの旗
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(goal.x - gameState.cameraX, goal.y, 10, goal.height);

    // 旗の布
    ctx.fillStyle = '#FF1493';
    ctx.beginPath();
    ctx.moveTo(goal.x - gameState.cameraX + 10, goal.y);
    ctx.lineTo(goal.x - gameState.cameraX + 50, goal.y + 20);
    ctx.lineTo(goal.x - gameState.cameraX + 10, goal.y + 40);
    ctx.fill();

    // "GOAL"の文字
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 14px Arial';
    ctx.fillText('GOAL', goal.x - gameState.cameraX + 5, goal.y - 10);
}

function drawBackground() {
    // 空
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 雲
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 5; i++) {
        const x = (i * 300 - gameState.cameraX * 0.5) % (canvas.width + 200);
        ctx.beginPath();
        ctx.arc(x, 80 + i * 30, 30, 0, Math.PI * 2);
        ctx.arc(x + 25, 80 + i * 30, 35, 0, Math.PI * 2);
        ctx.arc(x + 50, 80 + i * 30, 30, 0, Math.PI * 2);
        ctx.fill();
    }
}

// UI更新
function updateUI() {
    document.getElementById('score').textContent = `スコア: ${gameState.score}`;
    document.getElementById('health').textContent = `HP: ${Math.max(0, gameState.health)}`;
    document.getElementById('level').textContent = `レベル: ${gameState.level}`;
}

// ゲームループ
function gameLoop(timestamp) {
    if (gameState.isGameOver || gameState.isGameClear) {
        return;
    }

    // 敵のスポーン
    if (timestamp - lastEnemySpawn > enemySpawnInterval) {
        spawnEnemy();
        lastEnemySpawn = timestamp;
    }

    // コインのスポーン
    if (timestamp - lastCoinSpawn > coinSpawnInterval) {
        spawnCoin();
        lastCoinSpawn = timestamp;
    }

    // 更新
    updatePlayer();
    updateEnemies();
    updateCoins();
    updateUI();

    // レベルアップ
    if (gameState.score >= gameState.level * 50) {
        gameState.level++;
    }

    // ゲームオーバー判定
    if (gameState.health <= 0) {
        gameState.isGameOver = true;
        document.getElementById('finalScore').textContent = gameState.score;
        document.getElementById('gameOver').classList.remove('hidden');
        return;
    }

    // ゲームクリア判定
    if (gameState.isGameClear) {
        document.getElementById('clearScore').textContent = gameState.score;
        document.getElementById('gameClear').classList.remove('hidden');
        return;
    }

    // 描画
    drawBackground();
    drawPlatforms();
    drawGoal();
    drawCoins();
    drawEnemies();
    drawPlayer();

    requestAnimationFrame(gameLoop);
}

// ゲーム再開
function restartGame() {
    gameState = {
        score: 0,
        health: 100,
        level: 1,
        isGameOver: false,
        isGameClear: false,
        keys: {},
        cameraX: 0
    };

    player.x = 100;
    player.y = 350;
    player.velocityY = 0;
    player.velocityX = 0;
    player.isJumping = false;
    player.isAttacking = false;
    player.attackCooldown = 0;

    enemies = [];
    coins = [];
    lastEnemySpawn = 0;
    lastCoinSpawn = 0;

    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('gameClear').classList.add('hidden');
    requestAnimationFrame(gameLoop);
}

// ゲーム開始
requestAnimationFrame(gameLoop);
