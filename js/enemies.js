import { Utils } from './utils.js';

export class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'BASIC', 'MEDIUM', 'HARD', etc.
        this.vx = 0;
        this.vy = 0;
        this.radius = 15;
        this.color = '#ff3333';
        
        // Stats
        this.hp = 10;
        this.speed = 1.0; // Normal speed
        this.damage = 10;
        this.points = 1;
        
        if (type === 'MEDIUM') {
            this.hp = 30;
            this.speed = 0.8;
            this.radius = 20;
            this.color = '#ff8800';
            this.points = 2;
            this.damage = 20;
        } else if (type === 'HARD') {
            this.hp = 50;
            this.speed = 0.5;
            this.radius = 25;
            this.color = '#cc00ff';
            this.points = 3;
            this.damage = 30;
        }
    }

    update(playerX, playerY) {
        // Simple follow AI
        const angle = Utils.angle(this.x, this.y, playerX, playerY);
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;

        this.x += this.vx;
        this.y += this.vy;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Draw pixel-art placeholder (square with a hole)
        ctx.fillStyle = 'transparent';
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        if (this.type === 'BASIC') {
            ctx.rect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
        } else if (this.type === 'MEDIUM') {
            ctx.moveTo(0, -this.radius);
            ctx.lineTo(this.radius, 0);
            ctx.lineTo(0, this.radius);
            ctx.lineTo(-this.radius, 0);
            ctx.closePath();
        } else if (this.type === 'HARD') {
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        }
        ctx.stroke();

        ctx.restore();
    }
}

export class EnemyManager {
    constructor() {
        this.enemies = [];
        this.spawnTimer = 60; // Wait 1 second before first spawn
        this.spawnRate = 360; // Slower initial spawn rate (1 enemy every 6s at 60fps)
        this.safeSpawnRadius = 300; // Minimum distance from player
    }

    update(player, canvasWidth, canvasHeight, bulletsArray, gameInstance, particleSystem, audioManager) {
        this.spawnTimer--;

        if (this.spawnTimer <= 0) {
            this.spawnEnemy(player.x, player.y, canvasWidth, canvasHeight, gameInstance.progression);
            this.spawnTimer = this.spawnRate * gameInstance.progression.enemySpawnRateMultiplier;
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            let e = this.enemies[i];
            e.update(player.x, player.y);
            
            // Check collision with bullets/weapons
            for (let j = bulletsArray.length - 1; j >= 0; j--) {
                let b = bulletsArray[j];
                let hit = false;
                
                if (b.constructor.name === 'Laser') {
                    // Simple line collision estimation: check distance from enemy center to line
                    // y - y1 = m(x - x1) -> mx - y + (y1 - mx1) = 0
                    const p1x = b.x;
                    const p1y = b.y;
                    const p2x = b.x + Math.cos(b.angle) * b.length;
                    const p2y = b.y + Math.sin(b.angle) * b.length;
                    
                    // Vector math for distance to line segment
                    const A = e.x - p1x;
                    const B = e.y - p1y;
                    const C = p2x - p1x;
                    const D = p2y - p1y;
                    
                    const dot = A * C + B * D;
                    const len_sq = C * C + D * D;
                    let param = -1;
                    if (len_sq != 0) param = dot / len_sq;
                    
                    let xx, yy;
                    if (param < 0) { xx = p1x; yy = p1y; }
                    else if (param > 1) { xx = p2x; yy = p2y; }
                    else { xx = p1x + param * C; yy = p1y + param * D; }
                    
                    if (Utils.distance(e.x, e.y, xx, yy) < e.radius) {
                        hit = true;
                    }
                } else if (b.constructor.name === 'Missile') {
                    if (Utils.distance(e.x, e.y, b.x, b.y) < e.radius + b.radius) {
                        hit = true;
                        // Area of effect damage (simplified, damage all nearby enemies)
                        this.enemies.forEach(otherE => {
                            if (Utils.distance(otherE.x, otherE.y, b.x, b.y) < b.explosionRadius) {
                                otherE.hp -= b.damage;
                            }
                        });
                        b.life = 0; // kill missile
                    }
                } else {
                    // Normal Bullet
                    if (Utils.distance(e.x, e.y, b.x, b.y) < e.radius + b.radius) {
                        hit = true;
                        bulletsArray.splice(j, 1); // remove bullet
                    }
                }

                if (hit) {
                    e.hp -= b.damage;
                    particleSystem.emitDamageText(e.x, e.y, b.damage);
                    
                    if (e.hp <= 0) {
                        particleSystem.emitExplosion(e.x, e.y, e.color);
                        if (audioManager) audioManager.playExplosion();
                        gameInstance.score += e.points;
                        gameInstance.progression.addXp(e.points * 10);
                        this.enemies.splice(i, 1);
                        
                        if (gameInstance.score > 0 && gameInstance.score % 50 === 0) {
                            gameInstance.progression.advanceStage();
                        }
                        break; // enemy dead
                    }
                }
            }

            // Check collision with player
            if (this.enemies[i]) { // Make sure enemy wasn't destroyed by bullet
                if (Utils.distance(e.x, e.y, player.x, player.y) < e.radius + player.radius) {
                    // Apply damage to player
                    gameInstance.screenShakeTime = 10;
                    particleSystem.emitExplosion(player.x, player.y, '#ffffff');
                    
                    if (player.shield > 0) {
                        player.shield -= e.damage;
                        if (player.shield < 0) {
                            player.hp += player.shield; // carry over negative shield to HP
                            player.shield = 0;
                        }
                    } else {
                        player.hp -= e.damage;
                    }
                
                    // Destroy enemy on touch (kamikaze style for now)
                    this.enemies.splice(i, 1);
                }
            }
        }
    }

    spawnEnemy(playerX, playerY, canvasWidth, canvasHeight, progression) {
        let spawnX, spawnY;
        let validSpawn = false;
        
        // SAFE SPAWN LOGIC: Try up to 10 times to find a safe spot
        for (let tries = 0; tries < 10; tries++) {
            // Pick a random edge or random spot far away
            spawnX = Utils.random(0, canvasWidth);
            spawnY = Utils.random(0, canvasHeight);
            
            // Or force spawn on edges:
            if (Math.random() > 0.5) {
                spawnX = Math.random() > 0.5 ? -50 : canvasWidth + 50;
            } else {
                spawnY = Math.random() > 0.5 ? -50 : canvasHeight + 50;
            }

            if (Utils.distance(spawnX, spawnY, playerX, playerY) > this.safeSpawnRadius) {
                validSpawn = true;
                break;
            }
        }

        if (validSpawn) {
            const r = Math.random();
            let type = 'BASIC';
            if (r > 0.9) type = 'HARD';
            else if (r > 0.6) type = 'MEDIUM';
            
            let e = new Enemy(spawnX, spawnY, type);
            e.hp *= progression.enemyHealthMultiplier;
            e.damage *= progression.enemyDamageMultiplier;
            this.enemies.push(e);
        }
    }

    draw(ctx) {
        this.enemies.forEach(e => e.draw(ctx));
    }
}
