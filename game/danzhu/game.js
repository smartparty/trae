class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        
        this.balls = [];
        this.bullets = [];
        this.paddle = {
            x: this.canvas.width / 2 - 50,
            y: this.canvas.height - 30,
            width: 100,
            height: 10,
            speed: 8
        };
        this.bricks = [];
        this.powerups = [];
        this.score = 0;
        this.ballCount = 1;
        this.canShoot = false;
        this.shootTimer = 0;
        this.brickTimer = 0;
        this.brickMoveTimer = 0;
        this.bulletRows = 1;
        this.hasBoss = false;
        this.boss = {
            x: 0,
            y: 50,
            width: 100,
            height: 40,
            health: 10000,
            maxHealth: 10000,
            speed: 3,
            direction: 1
        };
        this.paddleHealth = 100;
        this.paddleMaxHealth = 100;
        this.isTransforming = false;
        this.transformed = false;
        this.transformTimer = 0;
        this.gameOver = false;
        this.gameResult = '';
        this.hasMissile = false;
        this.missileTimer = 0;
        this.missiles = [];
        this.missilePowerupTimer = 0;
        this.missileLevel = 0;
        this.explosions = [];
        
        this.mouseX = this.canvas.width / 2;
        
        this.initBalls();
        this.initBricks();
        this.setupEventListeners();
        this.gameLoop();
    }
    
    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }
    
    initBalls() {
        this.balls = [];
        const ball = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 40,
            dx: (Math.random() - 0.5) * 6,
            dy: -5,
            radius: 8
        };
        this.balls.push(ball);
        this.ballCount = this.balls.length;
        document.getElementById('ballCount').textContent = this.ballCount;
    }
    
    initBricks() {
        this.bricks = [];
        const brickRowCount = Math.floor(this.canvas.height * 0.6 / 30);
        const brickColCount = Math.floor(this.canvas.width / 80);
        
        for (let r = 0; r < brickRowCount; r++) {
            for (let c = 0; c < brickColCount; c++) {
                const brick = {
                    x: c * 80 + 10,
                    y: r * 30 + 50,
                    width: 70,
                    height: 20,
                    color: this.getRandomColor(),
                    status: 1
                };
                this.bricks.push(brick);
            }
        }
    }
    
    getRandomColor() {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9', '#e17055', '#00b894'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    setupEventListeners() {
        window.addEventListener('resize', () => this.resizeCanvas());
        window.addEventListener('mousemove', (e) => {
            this.mouseX = Math.max(0, Math.min(e.clientX, this.canvas.width));
        });
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.gameOver) {
                this.resetGame();
            }
        });
    }
    
    update() {
        if (!this.gameOver) {
            this.updatePaddle();
            this.updateBalls();
            this.updatePowerups();
            this.updateBullets();
            this.updateMissiles();
            this.updateExplosions();
            if (this.hasBoss) {
                this.updateBoss();
                this.updateMissilePowerupTimer();
            }
            if (this.isTransforming) {
                this.updateTransformation();
            }
            this.checkCollisions();
            this.checkLevelComplete();
            this.updateBrickTimer();
            this.updateBrickMoveTimer();
        }
    }
    
    updateExplosions() {
        for (let i = 0; i < this.explosions.length; i++) {
            const explosion = this.explosions[i];
            explosion.radius += 2;
            explosion.alpha -= 0.05;
            
            if (explosion.radius > explosion.maxRadius || explosion.alpha <= 0) {
                this.explosions.splice(i, 1);
                i--;
            }
        }
    }
    
    updateTransformation() {
        this.transformTimer++;
        const animationDuration = 300;
        
        if (this.transformTimer < animationDuration) {
            const progress = this.transformTimer / animationDuration;
            this.paddle.width = 100 + (this.boss.width - 100) * progress;
            this.paddle.height = 10 + (this.boss.height - 10) * progress;
        } else {
            this.paddle.width = this.boss.width;
            this.paddle.height = this.boss.height;
            this.isTransforming = false;
            this.transformed = true;
        }
    }
    
    updateBoss() {
        this.boss.x += this.boss.speed * this.boss.direction;
        
        if (this.boss.x <= 0 || this.boss.x + this.boss.width >= this.canvas.width) {
            this.boss.direction *= -1;
        }
        
        if (Math.random() < 0.01) {
            this.bossShoot();
        }
    }
    
    bossShoot() {
        const bullet = {
            x: this.boss.x + this.boss.width / 2 - 2,
            y: this.boss.y + this.boss.height,
            width: 4,
            height: 10,
            speed: 5,
            isBossBullet: true
        };
        this.bullets.push(bullet);
    }
    
    updateBrickMoveTimer() {
        this.brickMoveTimer++;
        if (this.brickMoveTimer >= 300) {
            this.moveBricksDown();
            this.brickMoveTimer = 0;
        }
    }
    
    moveBricksDown() {
        const layerHeight = 30;
        for (const brick of this.bricks) {
            if (brick.status === 1) {
                brick.y += layerHeight;
            }
        }
    }
    
    updateBrickTimer() {
        if (!this.hasBoss) {
            this.brickTimer++;
            if (this.brickTimer >= 60) {
                this.addBricks();
                this.brickTimer = 0;
            }
        }
    }
    
    addBricks() {
        const brickRowCount = Math.floor(this.canvas.height * 0.6 / 30);
        const brickColCount = Math.floor(this.canvas.width / 80);
        const maxBricksToAdd = 30;
        let bricksAdded = 0;
        
        for (let r = 0; r < brickRowCount && bricksAdded < maxBricksToAdd; r++) {
            for (let c = 0; c < brickColCount && bricksAdded < maxBricksToAdd; c++) {
                const brickX = c * 80 + 10;
                const brickY = r * 30 + 50;
                
                const brickExists = this.bricks.some(brick => 
                    brick.status === 1 && 
                    brick.x === brickX && 
                    brick.y === brickY
                );
                
                if (!brickExists) {
                    const newBrick = {
                        x: brickX,
                        y: brickY,
                        width: 70,
                        height: 20,
                        color: this.getRandomColor(),
                        status: 1
                    };
                    this.bricks.push(newBrick);
                    bricksAdded++;
                }
            }
        }
    }
    
    checkLevelComplete() {
        const remainingBricks = this.bricks.filter(brick => brick.status === 1);
        if (remainingBricks.length === 0 && !this.hasBoss) {
            this.spawnBoss();
        }
    }
    
    spawnBoss() {
        this.hasBoss = true;
        this.boss.x = (this.canvas.width - this.boss.width) / 2;
        this.boss.y = 50;
        this.boss.health = this.boss.maxHealth;
        this.isTransforming = true;
        this.transformTimer = 0;
    }
    
    resetGame() {
        this.balls = [];
        this.bullets = [];
        this.bricks = [];
        this.powerups = [];
        this.missiles = [];
        this.score = 0;
        this.ballCount = 1;
        this.canShoot = false;
        this.shootTimer = 0;
        this.brickTimer = 0;
        this.brickMoveTimer = 0;
        this.bulletRows = 1;
        this.hasBoss = false;
        this.paddleHealth = 100;
        this.isTransforming = false;
        this.transformed = false;
        this.transformTimer = 0;
        this.gameOver = false;
        this.gameResult = '';
        this.hasMissile = false;
        this.missileTimer = 0;
        this.missilePowerupTimer = 0;
        this.missileLevel = 0;
        this.explosions = [];
        
        this.paddle.width = 100;
        this.paddle.height = 10;
        
        document.getElementById('score').textContent = this.score;
        document.getElementById('ballCount').textContent = this.ballCount;
        
        this.initBalls();
        this.initBricks();
    }
    
    updateMissiles() {
        this.missileTimer++;
        
        const fireInterval = Math.max(10, 60 / (this.missileLevel + 1));
        if (this.hasMissile && this.hasBoss && this.missileTimer % Math.floor(fireInterval) === 0) {
            this.shootMissile();
        }
        
        for (let i = 0; i < this.missiles.length; i++) {
            const missile = this.missiles[i];
            
            const dx = this.boss.x + this.boss.width / 2 - missile.x;
            const dy = this.boss.y + this.boss.height / 2 - missile.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 0) {
                missile.dx = (dx / distance) * missile.speed;
                missile.dy = (dy / distance) * missile.speed;
            }
            
            missile.x += missile.dx;
            missile.y += missile.dy;
            
            if (missile.x < 0 || missile.x > this.canvas.width || missile.y < 0 || missile.y > this.canvas.height) {
                this.missiles.splice(i, 1);
                i--;
            } else {
                this.checkMissileBossCollision(missile, i);
            }
        }
    }
    
    shootMissile() {
        const missile = {
            x: this.paddle.x + this.paddle.width / 2,
            y: this.paddle.y,
            dx: 0,
            dy: -5,
            speed: 5,
            trail: []
        };
        this.missiles.push(missile);
    }
    
    checkMissileBossCollision(missile, missileIndex) {
        if (
            missile.x > this.boss.x &&
            missile.x < this.boss.x + this.boss.width &&
            missile.y > this.boss.y &&
            missile.y < this.boss.y + this.boss.height
        ) {
            this.missiles.splice(missileIndex, 1);
            this.boss.health -= 10;
            
            if (Math.random() < 0.1) {
                this.createYellowPowerup(this.boss.x + this.boss.width / 2, this.boss.y + this.boss.height / 2);
            }
            
            if (this.boss.health <= 0) {
                this.bossDefeated();
            }
        }
    }
    
    updateMissilePowerupTimer() {
        this.missilePowerupTimer++;
        if (this.missilePowerupTimer >= 600) {
            this.createMissilePowerup(this.boss.x + this.boss.width / 2, this.boss.y + this.boss.height / 2);
            this.missilePowerupTimer = 0;
        }
    }
    
    createMissilePowerup(x, y) {
        const powerup = {
            x: x,
            y: y,
            type: 'missile'
        };
        this.powerups.push(powerup);
    }
    
    updatePaddle() {
        this.paddle.x = this.mouseX - this.paddle.width / 2;
        
        if (this.paddle.x < 0) {
            this.paddle.x = 0;
        }
        if (this.paddle.x + this.paddle.width > this.canvas.width) {
            this.paddle.x = this.canvas.width - this.paddle.width;
        }
    }
    
    updateBalls() {
        for (let i = 0; i < this.balls.length; i++) {
            const ball = this.balls[i];
            
            ball.x += ball.dx;
            ball.y += ball.dy;
            
            if (ball.x + ball.radius > this.canvas.width || ball.x - ball.radius < 0) {
                ball.dx = -ball.dx;
            }
            
            if (ball.y - ball.radius < 0) {
                ball.dy = -ball.dy;
            }
            
            if (ball.y + ball.radius > this.canvas.height) {
                this.balls.splice(i, 1);
                i--;
                this.ballCount = this.balls.length;
                document.getElementById('ballCount').textContent = this.ballCount;
                if (this.balls.length === 0) {
                    this.resetGame();
                }
            }
        }
    }
    
    updatePowerups() {
        for (let i = 0; i < this.powerups.length; i++) {
            const powerup = this.powerups[i];
            powerup.y += 3;
            
            if (powerup.y > this.canvas.height) {
                this.powerups.splice(i, 1);
                i--;
            } else if (this.checkPowerupCollision(powerup)) {
                this.activatePowerup(powerup);
                this.powerups.splice(i, 1);
                i--;
            }
        }
    }
    
    updateBullets() {
        this.shootTimer++;
        
        if (this.canShoot && this.shootTimer % 15 === 0) {
            this.shootBullet();
        }
        
        for (let i = 0; i < this.bullets.length; i++) {
            const bullet = this.bullets[i];
            
            if (bullet.dx && bullet.dy) {
                bullet.x += bullet.dx;
                bullet.y += bullet.dy;
            } else if (bullet.isBossBullet) {
                bullet.y += bullet.speed;
            } else {
                bullet.y -= bullet.speed;
            }
            
            if (bullet.y < 0 || bullet.y > this.canvas.height || bullet.x < 0 || bullet.x > this.canvas.width) {
                this.bullets.splice(i, 1);
                i--;
            } else if (!bullet.isBossBullet) {
                this.checkBulletBrickCollision(bullet, i);
                if (this.hasBoss) {
                    this.checkBulletBossCollision(bullet, i);
                }
            } else {
                this.checkBossBulletPaddleCollision(bullet, i);
            }
        }
    }
    
    checkBulletBossCollision(bullet, bulletIndex) {
        if (
            bullet.x + bullet.width > this.boss.x &&
            bullet.x < this.boss.x + this.boss.width &&
            bullet.y + bullet.height > this.boss.y &&
            bullet.y < this.boss.y + this.boss.height
        ) {
            this.bullets.splice(bulletIndex, 1);
            this.boss.health--;
            
            if (Math.random() < 0.1) {
                this.createYellowPowerup(this.boss.x + this.boss.width / 2, this.boss.y + this.boss.height / 2);
            }
            
            if (this.boss.health <= 0) {
                this.bossDefeated();
            }
        }
    }
    
    checkBossBulletPaddleCollision(bullet, bulletIndex) {
        if (
            bullet.y + bullet.height > this.paddle.y &&
            bullet.y < this.paddle.y + this.paddle.height &&
            bullet.x + bullet.width > this.paddle.x &&
            bullet.x < this.paddle.x + this.paddle.width
        ) {
            this.bullets.splice(bulletIndex, 1);
            this.paddleHealth--;
            if (this.paddleHealth <= 0) {
                this.gameOver = true;
                this.gameResult = '失败!';
            }
        }
    }
    
    shootBullet() {
        const spacing = this.paddle.width / (this.bulletRows + 1);
        
        for (let i = 1; i <= this.bulletRows; i++) {
            const bulletX = this.paddle.x + spacing * i - 2;
            const bullet = {
                x: bulletX,
                y: this.paddle.y - 10,
                width: 4,
                height: 10,
                speed: 10
            };
            
            if (this.bulletRows >= 10) {
                bullet.dx = (Math.random() - 0.5) * 3;
                bullet.dy = -8 + (Math.random() - 0.5) * 2;
            }
            
            this.bullets.push(bullet);
        }
    }
    
    checkCollisions() {
        this.checkBallPaddleCollision();
        this.checkBallBrickCollision();
    }
    
    checkBallPaddleCollision() {
        for (const ball of this.balls) {
            if (
                ball.y + ball.radius > this.paddle.y &&
                ball.y - ball.radius < this.paddle.y + this.paddle.height &&
                ball.x > this.paddle.x &&
                ball.x < this.paddle.x + this.paddle.width
            ) {
                ball.dy = -ball.dy;
                
                const hitPosition = (ball.x - (this.paddle.x + this.paddle.width / 2)) / (this.paddle.width / 2);
                ball.dx = hitPosition * 8;
            }
        }
    }
    
    checkBallBrickCollision() {
        for (let j = 0; j < this.balls.length; j++) {
            const ball = this.balls[j];
            let collided = false;
            
            for (let i = 0; i < this.bricks.length && !collided; i++) {
                const brick = this.bricks[i];
                if (brick.status === 1) {
                    if (
                        ball.x + ball.radius > brick.x &&
                        ball.x - ball.radius < brick.x + brick.width &&
                        ball.y + ball.radius > brick.y &&
                        ball.y - ball.radius < brick.y + brick.height
                    ) {
                        ball.dy = -ball.dy;
                        brick.status = 0;
                        this.score += 10;
                        document.getElementById('score').textContent = this.score;
                        
                        if (Math.random() < 0.3) {
                            this.createPowerup(brick.x + brick.width / 2, brick.y + brick.height / 2);
                        }
                        
                        collided = true;
                    }
                }
            }
            
            if (!collided && this.hasBoss) {
                if (
                    ball.x + ball.radius > this.boss.x &&
                    ball.x - ball.radius < this.boss.x + this.boss.width &&
                    ball.y + ball.radius > this.boss.y &&
                    ball.y - ball.radius < this.boss.y + this.boss.height
                ) {
                    ball.dy = -ball.dy;
                    this.boss.health--;
                    
                    if (Math.random() < 0.1) {
                        this.createYellowPowerup(this.boss.x + this.boss.width / 2, this.boss.y + this.boss.height / 2);
                    }
                    
                    if (this.boss.health <= 0) {
                        this.bossDefeated();
                    }
                }
            }
        }
    }
    
    bossDefeated() {
        this.hasBoss = false;
        this.gameOver = true;
        this.gameResult = '胜利!';
    }
    
    checkBulletBrickCollision(bullet, bulletIndex) {
        for (let i = 0; i < this.bricks.length; i++) {
            const brick = this.bricks[i];
            if (brick.status === 1) {
                if (
                    bullet.x + bullet.width > brick.x &&
                    bullet.x < brick.x + brick.width &&
                    bullet.y + bullet.height > brick.y &&
                    bullet.y < brick.y + brick.height
                ) {
                    this.bullets.splice(bulletIndex, 1);
                    brick.status = 0;
                    this.score += 10;
                    document.getElementById('score').textContent = this.score;
                    
                    if (Math.random() < 0.3) {
                        this.createPowerup(brick.x + brick.width / 2, brick.y + brick.height / 2);
                    }
                    
                    break;
                }
            }
        }
    }
    
    checkPowerupCollision(powerup) {
        return (
            powerup.y + 10 > this.paddle.y &&
            powerup.y - 10 < this.paddle.y + this.paddle.height &&
            powerup.x > this.paddle.x &&
            powerup.x < this.paddle.x + this.paddle.width
        );
    }
    
    createPowerup(x, y) {
        const maxPaddleWidth = this.canvas.width / 2;
        const shootAtMax = this.bulletRows >= 10;
        const paddleAtMax = this.paddle.width >= maxPaddleWidth;
        
        let type;
        if (Math.random() < 0.02) {
            type = 'bomb';
        } else if (shootAtMax && paddleAtMax) {
            type = 'multiply';
        } else {
            const availableTypes = ['multiply'];
            if (!shootAtMax) availableTypes.push('shoot');
            if (!paddleAtMax) availableTypes.push('paddle');
            type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
        }
        
        const powerup = {
            x: x,
            y: y,
            type: type
        };
        this.powerups.push(powerup);
    }
    
    createYellowPowerup(x, y) {
        const powerup = {
            x: x,
            y: y,
            type: 'multiply'
        };
        this.powerups.push(powerup);
    }
    
    activatePowerup(powerup) {
        if (powerup.type === 'multiply') {
            for (let i = 0; i < 10 && this.ballCount < 300; i++) {
                const newBall = {
                    x: this.paddle.x + this.paddle.width / 2,
                    y: this.paddle.y - 10,
                    dx: (Math.random() - 0.5) * 4,
                    dy: -4,
                    radius: 8
                };
                this.balls.push(newBall);
                this.ballCount++;
                document.getElementById('ballCount').textContent = this.ballCount;
            }
        } else if (powerup.type === 'shoot') {
            this.canShoot = true;
            if (this.bulletRows < 10) {
                this.bulletRows++;
            }
        } else if (powerup.type === 'paddle') {
            const maxPaddleWidth = this.canvas.width / 2;
            if (this.paddle.width < maxPaddleWidth) {
                this.paddle.width *= 1.5;
                if (this.paddle.width > maxPaddleWidth) {
                    this.paddle.width = maxPaddleWidth;
                }
            }
        } else if (powerup.type === 'missile') {
            this.hasMissile = true;
            this.missileLevel++;
        } else if (powerup.type === 'bomb') {
            this.explodeAllBricks();
        }
    }
    
    explodeAllBricks() {
        for (const brick of this.bricks) {
            if (brick.status === 1) {
                brick.status = 0;
                this.score += 10;
                this.createExplosion(brick.x + brick.width / 2, brick.y + brick.height / 2);
            }
        }
        document.getElementById('score').textContent = this.score;
    }
    
    createExplosion(x, y) {
        const explosion = {
            x: x,
            y: y,
            radius: 5,
            maxRadius: 30,
            alpha: 1,
            color: '#ff6b6b'
        };
        this.explosions.push(explosion);
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawBalls();
        this.drawPaddle();
        this.drawBricks();
        if (this.hasBoss) {
            this.drawBoss();
            this.drawBossHealthBar();
            this.drawPaddleHealthBar();
        }
        this.drawPowerups();
        this.drawBullets();
        this.drawMissiles();
        this.drawExplosions();
        
        if (this.gameOver) {
            this.drawGameOver();
        }
    }
    
    drawExplosions() {
        for (const explosion of this.explosions) {
            this.ctx.beginPath();
            this.ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255, 107, 107, ${explosion.alpha})`;
            this.ctx.fill();
            this.ctx.strokeStyle = `rgba(255, 160, 122, ${explosion.alpha})`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.closePath();
        }
    }
    
    drawMissiles() {
        for (const missile of this.missiles) {
            missile.trail.push({x: missile.x, y: missile.y, alpha: 1});
            
            if (missile.trail.length > 15) {
                missile.trail.shift();
            }
            
            for (let i = 0; i < missile.trail.length; i++) {
                const trail = missile.trail[i];
                trail.alpha -= 0.08;
                
                this.ctx.beginPath();
                this.ctx.arc(trail.x, trail.y, 3, 0, Math.PI * 2);
                this.ctx.fillStyle = `rgba(0, 191, 255, ${trail.alpha})`;
                this.ctx.fill();
                this.ctx.closePath();
            }
            
            this.ctx.beginPath();
            this.ctx.arc(missile.x, missile.y, 6, 0, Math.PI * 2);
            this.ctx.fillStyle = '#00bfff';
            this.ctx.fill();
            this.ctx.strokeStyle = '#87ceeb';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.closePath();
        }
    }
    
    drawGameOver() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.gameResult, this.canvas.width / 2, this.canvas.height / 2 - 50);
        
        this.ctx.font = '24px Arial';
        this.ctx.fillText('按空格键重新开始游戏', this.canvas.width / 2, this.canvas.height / 2);
    }
    
    drawPaddleHealthBar() {
        const healthBarWidth = 200;
        const healthBarHeight = 10;
        const healthPercentage = this.paddleHealth / this.paddleMaxHealth;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(this.canvas.width - healthBarWidth - 20, 60, healthBarWidth, healthBarHeight);
        
        this.ctx.fillStyle = '#4CAF50';
        this.ctx.fillRect(this.canvas.width - healthBarWidth - 20, 60, healthBarWidth * healthPercentage, healthBarHeight);
        
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(this.canvas.width - healthBarWidth - 20, 60, healthBarWidth, healthBarHeight);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '12px Arial';
        this.ctx.fillText('Paddle HP: ' + this.paddleHealth + '/' + this.paddleMaxHealth, this.canvas.width - healthBarWidth - 20, 85);
    }
    
    drawBoss() {
        this.ctx.fillStyle = '#45b7d1';
        this.ctx.fillRect(this.boss.x, this.boss.y, this.boss.width, this.boss.height);
        
        this.ctx.fillStyle = '#3498db';
        this.ctx.fillRect(this.boss.x + 10, this.boss.y - 5, this.boss.width - 20, 5);
        
        this.ctx.fillStyle = '#2980b9';
        this.ctx.fillRect(this.boss.x + 15, this.boss.y + 5, 10, 30);
        this.ctx.fillRect(this.boss.x + this.boss.width - 25, this.boss.y + 5, 10, 30);
        
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.beginPath();
        this.ctx.moveTo(this.boss.x + 40, this.boss.y + this.boss.height);
        this.ctx.lineTo(this.boss.x + 60, this.boss.y + this.boss.height);
        this.ctx.lineTo(this.boss.x + 50, this.boss.y + this.boss.height + 10);
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    drawBossHealthBar() {
        const healthBarWidth = 200;
        const healthBarHeight = 10;
        const healthPercentage = this.boss.health / this.boss.maxHealth;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(this.canvas.width - healthBarWidth - 20, 20, healthBarWidth, healthBarHeight);
        
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.fillRect(this.canvas.width - healthBarWidth - 20, 20, healthBarWidth * healthPercentage, healthBarHeight);
        
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(this.canvas.width - healthBarWidth - 20, 20, healthBarWidth, healthBarHeight);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '12px Arial';
        this.ctx.fillText('BOSS HP: ' + this.boss.health + '/' + this.boss.maxHealth, this.canvas.width - healthBarWidth - 20, 45);
    }
    
    drawBalls() {
        for (const ball of this.balls) {
            this.ctx.beginPath();
            this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = '#fff';
            this.ctx.fill();
            this.ctx.closePath();
        }
    }
    
    drawPaddle() {
        if (this.transformed) {
            this.ctx.fillStyle = '#96ceb4';
            this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
            
            this.ctx.fillStyle = '#74b9ff';
            this.ctx.fillRect(this.paddle.x + 10, this.paddle.y - 5, this.paddle.width - 20, 5);
            
            this.ctx.fillStyle = '#6c5ce7';
            this.ctx.fillRect(this.paddle.x + 15, this.paddle.y + 5, 10, 30);
            this.ctx.fillRect(this.paddle.x + this.paddle.width - 25, this.paddle.y + 5, 10, 30);
            
            this.ctx.fillStyle = '#fd79a8';
            this.ctx.beginPath();
            this.ctx.moveTo(this.paddle.x + 40, this.paddle.y + this.paddle.height);
            this.ctx.lineTo(this.paddle.x + 60, this.paddle.y + this.paddle.height);
            this.ctx.lineTo(this.paddle.x + 50, this.paddle.y + this.paddle.height + 10);
            this.ctx.closePath();
            this.ctx.fill();
        } else {
            this.ctx.fillStyle = '#4ecdc4';
            this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        }
    }
    
    drawBricks() {
        for (const brick of this.bricks) {
            if (brick.status === 1) {
                this.ctx.fillStyle = brick.color;
                this.ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
                this.ctx.strokeStyle = '#fff';
                this.ctx.lineWidth = 1;
                this.ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);
            }
        }
    }
    
    drawPowerups() {
        for (const powerup of this.powerups) {
            if (powerup.type === 'multiply') {
                this.ctx.beginPath();
                this.ctx.arc(powerup.x, powerup.y, 10, 0, Math.PI * 2);
                this.ctx.fillStyle = '#ffeb3b';
                this.ctx.fill();
                this.ctx.strokeStyle = '#ffc107';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                this.ctx.closePath();
            } else if (powerup.type === 'shoot') {
                this.ctx.beginPath();
                this.ctx.arc(powerup.x, powerup.y, 10, 0, Math.PI * 2);
                this.ctx.fillStyle = '#ff6b6b';
                this.ctx.fill();
                this.ctx.strokeStyle = '#ee5a52';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                this.ctx.closePath();
            } else if (powerup.type === 'paddle') {
                this.ctx.beginPath();
                this.ctx.arc(powerup.x, powerup.y, 10, 0, Math.PI * 2);
                this.ctx.fillStyle = '#45b7d1';
                this.ctx.fill();
                this.ctx.strokeStyle = '#2980b9';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                this.ctx.closePath();
            } else if (powerup.type === 'missile') {
                this.ctx.beginPath();
                this.ctx.arc(powerup.x, powerup.y, 10, 0, Math.PI * 2);
                this.ctx.fillStyle = '#ff9800';
                this.ctx.fill();
                this.ctx.strokeStyle = '#f57c00';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                this.ctx.closePath();
            } else if (powerup.type === 'bomb') {
                this.ctx.beginPath();
                this.ctx.arc(powerup.x, powerup.y, 10, 0, Math.PI * 2);
                this.ctx.fillStyle = '#9c27b0';
                this.ctx.fill();
                this.ctx.strokeStyle = '#673ab7';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                this.ctx.closePath();
            }
        }
    }
    
    drawBullets() {
        for (const bullet of this.bullets) {
            if (bullet.isBossBullet) {
                this.ctx.fillStyle = '#e74c3c';
                this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
            } else if (this.bulletRows >= 10) {
                this.ctx.fillStyle = '#ffeb3b';
                this.ctx.beginPath();
                this.ctx.arc(bullet.x + 2, bullet.y + 5, 3, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.closePath();
                
                this.ctx.fillStyle = '#ffc107';
                this.ctx.beginPath();
                this.ctx.arc(bullet.x + 2, bullet.y + 5, 2, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.closePath();
                
                this.ctx.fillStyle = '#ffffff';
                this.ctx.beginPath();
                this.ctx.arc(bullet.x + 2, bullet.y + 5, 1, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.closePath();
                
                this.ctx.strokeStyle = '#ffeb3b';
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                this.ctx.arc(bullet.x + 2, bullet.y + 5, 4, 0, Math.PI * 2);
                this.ctx.stroke();
                this.ctx.closePath();
            } else {
                this.ctx.fillStyle = '#4ecdc4';
                this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
            }
        }
    }
    
    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

window.addEventListener('load', () => {
    new Game();
});