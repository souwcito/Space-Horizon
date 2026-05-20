import { Utils } from './utils.js';
import { Bullet, Missile, Laser } from './weapons.js';

export class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 15; // Hitbox
        
        // Base Stats
        this.maxHp = 80;
        this.hp = this.maxHp;
        this.maxShield = 0;
        this.shield = this.maxShield;
        
        // Movement Stats
        this.speed = 0.3; // Acceleration
        this.friction = 0.92;
        this.maxSpeed = 5;
        
        // Dash
        this.isDashing = false;
        this.dashSpeed = 20;
        this.dashDuration = 10; // Frames
        this.dashTimer = 0;
        this.dashCooldown = 120; // Frames (2 seconds at 60fps)
        this.dashCooldownTimer = 0;
        
        // Shooting
        this.fireRate = 10; // Frames between shots
        this.fireTimer = 0;
        
        // Ammo
        this.ammo = { 1: Infinity, 2: 5, 3: 5 };
        this.maxAmmo = { 2: 5, 3: 5 };
        
        this.angle = 0;
    }

    update(inputManager, canvasWidth, canvasHeight, bulletsArray) {
        // Dash Cooldown
        if (this.dashCooldownTimer > 0) this.dashCooldownTimer--;

        if (this.isDashing) {
            this.dashTimer--;
            if (this.dashTimer <= 0) {
                this.isDashing = false;
            }
        } else {
            // Normal Movement
            let ax = 0;
            let ay = 0;

            if (inputManager.isKeyDown('KeyW')) ay -= this.speed;
            if (inputManager.isKeyDown('KeyS')) ay += this.speed;
            if (inputManager.isKeyDown('KeyA')) ax -= this.speed;
            if (inputManager.isKeyDown('KeyD')) ax += this.speed;

            // Normalize diagonal acceleration
            if (ax !== 0 && ay !== 0) {
                const len = Math.sqrt(ax * ax + ay * ay);
                ax = (ax / len) * this.speed;
                ay = (ay / len) * this.speed;
            }

            this.vx += ax;
            this.vy += ay;

            // Apply friction
            this.vx *= this.friction;
            this.vy *= this.friction;

            // Cap max speed
            const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            if (currentSpeed > this.maxSpeed) {
                this.vx = (this.vx / currentSpeed) * this.maxSpeed;
                this.vy = (this.vy / currentSpeed) * this.maxSpeed;
            }

            // Dash Trigger
            if (inputManager.isKeyDown('ShiftLeft') && this.dashCooldownTimer === 0 && (ax !== 0 || ay !== 0)) {
                this.isDashing = true;
                this.dashTimer = this.dashDuration;
                this.dashCooldownTimer = this.dashCooldown;
                
                // Set velocity to dash velocity
                const moveAngle = Math.atan2(ay, ax);
                this.vx = Math.cos(moveAngle) * this.dashSpeed;
                this.vy = Math.sin(moveAngle) * this.dashSpeed;
            }
        }

        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;

        // Screen boundaries
        this.x = Utils.clamp(this.x, this.radius, canvasWidth - this.radius);
        this.y = Utils.clamp(this.y, this.radius, canvasHeight - this.radius);

        // Update angle to face mouse
        this.angle = Utils.angle(this.x, this.y, inputManager.mouse.x, inputManager.mouse.y);

        // Shooting logic
        if (this.fireTimer > 0) this.fireTimer--;

        if (inputManager.mouse.leftDown && this.fireTimer <= 0) {
            this.shoot(bulletsArray, inputManager.weaponSelect);
        }
    }

    shoot(bulletsArray, weaponType) {
        if (this.ammo[weaponType] <= 0) {
            // Out of ammo (could play empty click sound here later)
            return;
        }

        const noseX = this.x + Math.cos(this.angle) * 20;
        const noseY = this.y + Math.sin(this.angle) * 20;

        if (weaponType === 1) { // Bullets (Pistol)
            this.fireRate = 20; // Slower fire rate
            const speed = 15;
            const damage = 10;
            bulletsArray.push(new Bullet(noseX, noseY, this.angle, speed, damage));
        } 
        else if (weaponType === 2) { // Missiles
            this.fireRate = 45; // slower fire rate
            const speed = 8;
            const damage = 50; // high area damage
            bulletsArray.push(new Missile(noseX, noseY, this.angle, speed, damage));
            this.ammo[2]--;
        }
        else if (weaponType === 3) { // Tech (Laser)
            this.fireRate = 60; // slow fire rate
            const damage = 100;
            bulletsArray.push(new Laser(noseX, noseY, this.angle, damage));
            this.ammo[3]--;
        }

        this.fireTimer = this.fireRate;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Draw a simple pixel-art style ship (placeholder until image/canvas art)
        ctx.fillStyle = '#00ffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        // Nose
        ctx.moveTo(20, 0);
        // Back Right
        ctx.lineTo(-15, 15);
        // Back Center indentation
        ctx.lineTo(-5, 0);
        // Back Left
        ctx.lineTo(-15, -15);
        ctx.closePath();
        
        ctx.fill();
        ctx.stroke();
        
        // Engine glow
        if (this.vx !== 0 || this.vy !== 0) {
            ctx.fillStyle = '#ff00ff';
            ctx.beginPath();
            ctx.arc(-10, 0, 5 + Math.random() * 5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
