import { Utils } from './utils.js';

export class Bullet {
    constructor(x, y, angle, speed, damage, color = '#ffff00') {
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.damage = damage;
        this.color = color;
        this.radius = 3;
        this.life = 100; // frames before disappearing
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

export class Missile {
    constructor(x, y, angle, speed, damage) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = speed;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.damage = damage;
        this.radius = 5;
        this.life = 150;
        this.color = '#ffaa00';
        this.explosionRadius = 60;
    }

    update(enemies = []) {
        if (enemies.length > 0) {
            let closest = null;
            let minDist = Infinity;
            
            for (let e of enemies) {
                const dist = Utils.distance(this.x, this.y, e.x, e.y);
                if (dist < minDist) {
                    minDist = dist;
                    closest = e;
                }
            }
            
            if (closest) {
                const targetAngle = Utils.angle(this.x, this.y, closest.x, closest.y);
                let diff = targetAngle - this.angle;
                
                // Normalize to -PI to PI
                while (diff < -Math.PI) diff += Math.PI * 2;
                while (diff > Math.PI) diff -= Math.PI * 2;
                
                const turnSpeed = 0.08;
                if (Math.abs(diff) < turnSpeed) {
                    this.angle = targetAngle;
                } else {
                    this.angle += Math.sign(diff) * turnSpeed;
                }
                
                this.vx = Math.cos(this.angle) * this.speed;
                this.vy = Math.sin(this.angle) * this.speed;
            }
        }

        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        // Add simple smoke particles here later
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle = '#cccccc';
        ctx.fillRect(-10, -3, 20, 6);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(5, -3, 5, 6);
        ctx.restore();
    }
}

export class Laser {
    constructor(x, y, angle, damage) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.damage = damage;
        this.life = 5; // very short life, hits instantly
        this.length = 800; // screen length
        this.color = '#00ffff';
    }

    update() {
        this.life--;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 20;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.length, 0);
        ctx.stroke();
        ctx.restore();
    }
}
