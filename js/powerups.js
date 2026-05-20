import { Utils } from './utils.js';

export class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'HEART', 'AMMO', 'MINI_BOMB', 'NUKE'
        this.radius = 22; // Slightly smaller radius
        this.life = 600; // 10 seconds at 60fps before disappearing
        this.alpha = 1;
    }

    update() {
        this.life--;
        if (this.life < 120) {
            // Blinking effect when about to disappear
            this.alpha = (Math.floor(this.life / 10) % 2 === 0) ? 1 : 0.2;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.translate(this.x, this.y);
        ctx.scale(1.8, 1.8); // Make it 1.8x larger visually instead of 2.5x
        
        ctx.shadowBlur = 10;
        
        if (this.type === 'HEART') {
            ctx.fillStyle = '#ff3366';
            ctx.shadowColor = '#ff3366';
            // Simple heart shape
            ctx.beginPath();
            ctx.arc(-5, -5, 5, Math.PI, 0);
            ctx.arc(5, -5, 5, Math.PI, 0);
            ctx.lineTo(0, 8);
            ctx.fill();
        } else if (this.type === 'AMMO') {
            ctx.fillStyle = '#ffff00';
            ctx.shadowColor = '#ffff00';
            ctx.fillRect(-8, -8, 16, 16);
            ctx.fillStyle = '#000';
            ctx.font = '10px Arial';
            ctx.fillText('A', -4, 4);
        } else if (this.type === 'MINI_BOMB') {
            ctx.fillStyle = '#ff9900';
            ctx.shadowColor = '#ff9900';
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.fillRect(-2, -12, 4, 4); // fuse
        } else if (this.type === 'NUKE') {
            ctx.fillStyle = '#00ff00';
            ctx.shadowColor = '#00ff00';
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fill(); // inner core
        }
        
        ctx.restore();
    }
}

export class PowerUpManager {
    constructor() {
        this.powerups = [];
        this.spawnTimer = 0;
        this.spawnRate = 3600; // 60 seconds at 60fps
    }

    update(canvasWidth, canvasHeight) {
        this.spawnTimer++;

        if (this.spawnTimer >= this.spawnRate) {
            this.spawnPowerUp(canvasWidth, canvasHeight);
            this.spawnTimer = 0;
        }

        for (let i = this.powerups.length - 1; i >= 0; i--) {
            this.powerups[i].update();
            if (this.powerups[i].life <= 0) {
                this.powerups.splice(i, 1);
            }
        }
    }

    spawnPowerUp(canvasWidth, canvasHeight) {
        const x = Utils.random(50, canvasWidth - 50);
        const y = Utils.random(50, canvasHeight - 50);
        
        const r = Math.random() * 100;
        let type = 'HEART';
        
        if (r < 50) {
            type = 'HEART';
        } else if (r < 80) {
            type = 'AMMO';
        } else if (r < 95) {
            type = 'MINI_BOMB';
        } else {
            type = 'NUKE';
        }
        
        this.powerups.push(new PowerUp(x, y, type));
    }

    draw(ctx) {
        this.powerups.forEach(p => p.draw(ctx));
    }
}
