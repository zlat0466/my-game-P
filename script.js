const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let player, bullets, coin, enemy, boss, bossBullets;
let score, playerHP, level, startTime, elapsed, rafId;
let isGameOver = false;
let medkits = [];
const keys = {}; 

// --- Кнопка збереження рівня ---
 document.getElementById("saveLevelBtn").addEventListener("click", () => {
  const val = parseInt(document.getElementById("levelInput").value) || 1;
  level = Math.max(1, val);
  localStorage.setItem("level", level);
  alert("Level save: " + level);
  
 });
// Очищення збережень
function clearStorage() {
  localStorage.removeItem("score");
  localStorage.removeItem("level");
  score = 0;
  level = 1;
  document.getElementById("levelInput").value = level;
  alert("SAVE CLEARED");
}

// --- СТАРТ ГРИ ---
function startGame() {

  isGameOver = false;
  document.getElementById("menu").style.display = "none";
  canvas.style.display = "block";

  score = parseInt(localStorage.getItem("score")) || 0;
  level = parseInt(localStorage.getItem("level")) || 1;
  document.getElementById("levelInput").value = level;

  player = { x: 100, y: 100, size: 30, color: "lime" };
  bullets = [];
  bossBullets = [];
  coin = { x: Math.random() * 700 + 50, y: Math.random() * 500 + 50, size: 15 };
  enemy = { x: 400, y: 300, size: 25, speed: 2, hp: 1 };

   boss = { 
        x: 500, y: 100, size: 50, hp: 5, color: "purple", alive: level >= 2, 
        speed: 2, dirX: Math.random() < 0.5 ? 1 : -1, dirY: Math.random() < 0.5 ? 1 : -1,
        lastShotTime: 0
    };

  playerHP = 3;

  startTime = Date.now();
  elapsed = 0;

  if (rafId) cancelAnimationFrame(rafId);
  gameLoop();
}

// --- КЕРУВАННЯ ---
window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();

    if (["w", "a", "s", "d", " "].includes(key)) {
    e.preventDefault();
    keys[key] = key;
  }
});

window.addEventListener("mousedown", (e) => {
  if (e.button === 0 && bullets && player && !isGameOver) {
    bullets.push({
      x: player.x + player.size / 2, 
      y: player.y,
      size: 5,
      speed: 7
    });
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

// --- РУХ ГРАВЦЯ ---
function movePlayer() {
  const speed = 5;
  if (keys["w"]) player.y -= speed;
  if (keys["s"]) player.y += speed;
  if (keys["a"]) player.x -= speed;
  if (keys["d"]) player.x += speed;

  player.x = Math.max(0, Math.min(canvas.width - player.size, player.x));
  player.y = Math.max(0, Math.min(canvas.height - player.size, player.y));
}

function drawPlayer() {
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.size, player.size);
}
function drawMedkits() {
  medkits.forEach(m => {
    ctx.fillStyle = "white";
    ctx.fillRect(m.x - 8, m.y - 8, 16, 16);

    ctx.fillStyle = "red";
    ctx.fillRect(m.x - 2, m.y - 6, 4, 16);
    ctx.fillRect(m.x - 6, m.y - 2, 12, 4);
  });
}

function checkMedkitPickup() {
  for (let i = medkits.length - 1; i >=0; i--) {
    const m = medkits[i];
    const dx =(player.x + player.size/2) - m.x;
    const dy =(player.y + player.size/2) - m.y;

    if(Math.sqrt(dx*dx + dy*dy) < player.size/2 + 8) {
      playerHP = Math.min(playerHP + 1, 7);
      medkits.splice(i, 1);
    }
  }
}

// --- КУЛІ ---
function moveBullets() {
  bullets.forEach(b => b.y -= b.speed);
  bullets = bullets.filter(b => b.y > 0);
}

function drawBullets() {
  ctx.fillStyle = "cyan";
  bullets.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

// --- Кулі по ворогу ---
function checkBulletHitEnemy() {
  bullets.forEach((b, i) => {
    const dx = b.x - enemy.x;
    const dy = b.y - enemy.y;

    if (Math.sqrt(dx * dx + dy * dy) < enemy.size + b.size) {
      bullets.splice(i, 1);

      if (Math.random() < 0.5 ) {
        medkits.push({
          x: enemy.x,
          y: enemy.y
        })
      }

      enemy.x = Math.random() * 700 + 50;
      enemy.y = Math.random() * 500 + 50;

      score++;
      localStorage.setItem("score", score);
    }
  });
}

// --- МОНЕТКА ---
function drawCoin() {
  ctx.fillStyle = "yellow";
  ctx.beginPath();
  ctx.arc(coin.x, coin.y, coin.size, 0, Math.PI * 2);
  ctx.fill();
}

function checkCoinCollision() {
  const dx = (player.x + player.size / 2) - coin.x;
  const dy = (player.y + player.size / 2) - coin.y;

  if (Math.sqrt(dx * dx + dy * dy) < player.size / 2 + coin.size) {

    // --- нова позиція монетки ---
    coin.x = Math.random() * 700 + 50;
    coin.y = Math.random() * 500 + 50;

    score++;
    localStorage.setItem("score", score);

    // --- перехід на 2-й рівень ---
    if (score >= 10 && level < 2) {
      level = 2;
      boss.alive = true;
      localStorage.setItem("level", level);
      alert("🎉 Ти перейшов на 2 рівень З'явився БОС!");
    }
  }
}

// --- ВОРОГ ---
function drawEnemy() {
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.size, 0, Math.PI * 2);
  ctx.fill();
}

function moveEnemy() {
  const dx = (player.x + player.size/2) - enemy.x;
  const dy = (player.y + player.size/2) - enemy.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > 0.1) {
    enemy.x += (dx / dist) * enemy.speed;
    enemy.y += (dy / dist) * enemy.speed;
  }
}

function checkEnemyCollision() {
  const dx = (player.x + player.size/2) - enemy.x;
  const dy = (player.y + player.size/2) - enemy.y;

  if (Math.sqrt(dx * dx + dy * dy) < player.size/2 + enemy.size) {
    playerHP--;
    enemy.x = Math.random() * 700 + 50;
    enemy.y = Math.random() * 500 + 50;

    if (playerHP <= 0) gameOver("Тебе знищено ворогом!");
  }
}

// --- БОС ---
function moveBoss() {
  if (!boss.alive) return;

  boss.x += boss.dirX * boss.speed;
  boss.y += boss.dirY * boss.speed;

  if (boss.x - boss.size <= 0 || boss.x + boss.size >= canvas.width) {
    boss.dirX *= -1;
  }

  if (boss.y - boss.size <= 0 || boss.y + boss.size >= canvas.height) {
    boss.dirY *= -1;
  }

  const now = Date.now();
  if (now - boss.lastShotTime > 2000) {
    boss.lastShotTime = now;
    shootBossBullet();
  }
}

function shootBossBullet() {
  bossBullets.push({
    x: boss.x, y: boss.y,
    size: 6,
    dx: (player.x + player.size/2 - boss.x) / 60,
    dy: (player.y + player.size/2 - boss.y) / 60
  });
}

function drawBoss() {
  if (!boss.alive) return;

  ctx.fillStyle = boss.color;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.size, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.fillText("HP: " + boss.hp, boss.x - 15, boss.y - boss.size - 10);
}

function moveBossBullets() {
  bossBullets.forEach(b =>{
    b.x += b.dx;
    b.y += b.dy;
  });

  bossBullets = bossBullets.filter(b =>
    b.x > 0 && b.x < canvas.width && b.y > 0 && b.y < canvas.height
  );
}

function drawBossBullets() {
  ctx.fillStyle = "orange";
  bossBullets.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

// --- Потрапляння кулі боса по гравцю ---
function checkBossBulletHit() {
  for (let b of bossBullets) {
    const dx = (player.x + player.size/2) - b.x;
    const dy = (player.y + player.size/2) - b.y;

    if (Math.sqrt(dx * dx + dy * dy) < player.size/2 + b.size) {
      gameOver("ಥ_ಥ you destroiedヽ（≧□≦）ノ")
    }
  }
}
// --- Зіткнення з босом ---
function checkBossCollision() {
  if (!boss.alive) return;

  const dx = (player.x + player.size/2) - boss.x;
  const dy = (player.y + player.size/2) - boss.y;

  if(Math.sqrt(dx*dx + dy*dy) < player.size/2 + boss.size) {
        gameOver("you destroied ");
  }
}
// --- Потрапляння кулі в боса ---
function checkBossHitByPlayer() {
  bullets.forEach((b, i) => {
      const dx = b.x - boss.x;
      const dy = b.y - boss.y;

      if (Math.sqrt(dx * dx + dy * dy)< boss.size + b.size) {
        bullets.splice(i, 1);
        boss.hp--;

        if (boss.hp <= 0) {
          boss.alive = false
          boss.color = "gray";
          gameWin();
        }
      }
  }); 
}

// --- HUD ---
function drawHUD() {
  ctx.fillStyle = "white";
  ctx.font = "20px Arial";

  ctx.fillText("Score: " + score, 10, 24);
  ctx.fillText("HP: " + playerHP, 10, 46);

  const levelText = "Level: " + level;
  const levelWidth = ctx.measureText(levelText).width;
  ctx.fillText(levelText, canvas.width - levelWidth - 10, 20);

  const timeText = "Time: " + elapsed + "s";
  const timeWidth = ctx.measureText(timeText).width;
  ctx.fillText(timeText, canvas.width / 2 - timeWidth / 2, 20);
}

function updateTimer() {
  elapsed = Math.floor((Date.now() - startTime) / 1000);
}

// --- Програш ---
function gameOver(msg) {
  if (isGameOver) return;
  isGameOver = true;

  cancelAnimationFrame(rafId);
  alert(msg);

  localStorage.setItem("score", 0);
  localStorage.setItem("level", 1);

  returnToMenu();
}

// --- Виграш ---
function gameWin() {
  if (isGameOver) return;
    isGameOver = true;

  cancelAnimationFrame(rafId);
  alert("You won boss!");

  localStorage.setItem("score", 0);
  localStorage.setItem("level", 1);

  returnToMenu();
}
// --- Повернення в меню ---
function returnToMenu() {
  document.getElementById("menu").style.display = "block";
  canvas.style.display = "none";
}

// --- ГОЛОВНИЙ ЦИКЛ ---
function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  movePlayer();
  moveEnemy();
  moveBoss();
  moveBossBullets();
  moveBullets();
  updateTimer();

  drawCoin();
  drawPlayer();
  drawEnemy();
  drawBoss();
  drawBossBullets();
  drawBullets();
  drawHUD();

  drawMedkits();
  checkMedkitPickup();

  checkCoinCollision();
  checkEnemyCollision();
  checkBulletHitEnemy();   
  checkBossCollision();
  checkBossBulletHit();
  checkBossHitByPlayer();

  if (!isGameOver) 
    rafId = requestAnimationFrame(gameLoop);
}
