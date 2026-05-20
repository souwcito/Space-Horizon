import { InputManager } from './InputManager.js';
import { Player } from './Player.js';
import { Bullet } from './weapons.js';
import { EnemyManager } from './enemies.js';
import { ProgressionManager } from './progression.js';
import { ParticleSystem } from './particles.js';
import { AudioManager } from './audio.js';
import { Translations } from './translations.js';
import { Starfield } from './starfield.js';
import { PowerUpManager } from './powerups.js';
import { Utils } from './utils.js';

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        this.starfield = new Starfield(this.canvas.width, this.canvas.height);
        this.powerUpManager = new PowerUpManager();

        this.inputManager = new InputManager();
        this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);
        this.bullets = [];
        this.enemyManager = new EnemyManager();
        this.progression = new ProgressionManager();
        this.particles = new ParticleSystem();
        this.audio = new AudioManager();
        this.score = 0;
        
        this.screenShakeTime = 0;
        
        this.currentLanguage = 'en';
        this.escapeWasDown = false;
        this.isSpinning = false;
        this.loadGame();
        
        this.state = 'MENU'; // MENU, PLAYING, HANGAR, PAUSE, DEATH, OPTIONS
        this.lastTime = 0;

        this.setupUIBindings();
        
        // Start audio on first interaction
        window.addEventListener('click', () => {
            this.audio.startMusic();
        }, { once: true });
        
        this.applyTranslations();
        
        // Start loop
        requestAnimationFrame((time) => this.loop(time));
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        if (this.starfield) this.starfield.resize(this.canvas.width, this.canvas.height);
    }

    setupUIBindings() {
        // Main Menu
        document.getElementById('btn-start').addEventListener('click', () => {
            this.changeState('PLAYING');
        });
        document.getElementById('btn-hangar').addEventListener('click', () => {
            this.changeState('HANGAR');
        });
        document.getElementById('btn-options').addEventListener('click', () => {
            this.changeState('OPTIONS');
        });

        // Hangar
        document.getElementById('btn-back-menu').addEventListener('click', () => {
            this.changeState('MENU');
        });
        
        document.getElementById('btn-spin').addEventListener('click', () => {
            this.spinRoulette();
        });

        // Options
        document.getElementById('btn-back-options').addEventListener('click', () => {
            this.changeState('MENU');
        });

        const langSelect = document.getElementById('select-language');
        langSelect.addEventListener('change', (e) => {
            this.currentLanguage = e.target.value;
            this.applyTranslations();
            this.saveGame();
        });

        const musicSlider = document.getElementById('slider-music');
        musicSlider.addEventListener('input', (e) => {
            const vol = e.target.value / 100;
            this.audio.setMusicVolume(vol);
            this.saveGame();
        });

        const sfxSlider = document.getElementById('slider-sfx');
        sfxSlider.addEventListener('input', (e) => {
            const vol = e.target.value / 100;
            this.audio.setSfxVolume(vol);
            this.saveGame();
        });

        document.getElementById('btn-reset-save').addEventListener('click', () => {
            const msg = this.currentLanguage === 'es' ? '¿Estás seguro de que quieres borrar tu progreso?' : 'Are you sure you want to reset all progress?';
            if (confirm(msg)) {
                localStorage.removeItem('spaceHorizonSave');
                location.reload();
            }
        });

        // Pause Menu
        document.getElementById('btn-resume').addEventListener('click', () => {
            this.changeState('PLAYING');
        });
        document.getElementById('btn-quit').addEventListener('click', () => {
            this.changeState('MENU');
        });

        // Death Menu
        document.getElementById('btn-restart').addEventListener('click', () => {
            this.startGame();
        });
        document.getElementById('btn-menu-death').addEventListener('click', () => {
            this.changeState('MENU');
        });
    }

    startGame() {
        this.player.x = this.canvas.width / 2;
        this.player.y = this.canvas.height / 2;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.hp = this.player.maxHp;
        this.player.shield = this.player.maxShield;
        this.player.ammo = { 1: Infinity, 2: this.player.maxAmmo[2], 3: this.player.maxAmmo[3] };
        this.bullets = [];
        this.enemyManager.enemies = [];
        this.particles = new ParticleSystem();
        this.progression = new ProgressionManager(); // reset progression
        this.powerUpManager = new PowerUpManager();
        this.score = 0;
        this.changeState('PLAYING');
    }

    changeState(newState) {
        this.state = newState;
        
        // Hide all screens
        document.querySelectorAll('.screen').forEach(el => {
            el.classList.add('hidden');
            el.classList.remove('active');
        });
        document.getElementById('hud').classList.add('hidden');

        // Show specific screen
        switch(this.state) {
            case 'MENU':
                document.getElementById('main-menu').classList.remove('hidden');
                document.getElementById('main-menu').classList.add('active');
                break;
            case 'DEATH':
                document.getElementById('death-menu').classList.remove('hidden');
                document.getElementById('death-menu').classList.add('active');
                document.getElementById('death-score').innerText = this.score;
                document.getElementById('death-galaxy').innerText = this.progression.galaxy;
                break;
            case 'HANGAR':
                document.getElementById('hangar-menu').classList.remove('hidden');
                document.getElementById('hangar-menu').classList.add('active');
                this.updateHangarUI();
                break;
            case 'OPTIONS':
                document.getElementById('options-menu').classList.remove('hidden');
                document.getElementById('options-menu').classList.add('active');
                break;
            case 'PLAYING':
                document.getElementById('hud').classList.remove('hidden');
                break;
            case 'PAUSED':
                document.getElementById('pause-menu').classList.remove('hidden');
                document.getElementById('pause-menu').classList.add('active');
                document.getElementById('hud').classList.remove('hidden');
                break;
        }
    }

    applyTranslations() {
        const dict = Translations[this.currentLanguage];
        if (!dict) return;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) {
                if (el.tagName === 'INPUT' && el.type === 'button') {
                    el.value = dict[key];
                } else if (el.classList.contains('glitch')) {
                    el.innerText = dict[key];
                    el.setAttribute('data-text', dict[key]);
                } else {
                    el.innerText = dict[key];
                }
            }
        });
    }

    update(dt) {
        if (this.state === 'PLAYING') {
            if (this.inputManager.isKeyDown('KeyP')) {
                if (!this.escapeWasDown) {
                    this.changeState('PAUSED');
                }
                this.escapeWasDown = true;
            } else {
                this.escapeWasDown = false;
            }

            const oldBulletsCount = this.bullets.length;
            this.player.update(this.inputManager, this.canvas.width, this.canvas.height, this.bullets);
            
            if (this.bullets.length > oldBulletsCount) {
                this.audio.playShoot();
            }

            // Update bullets
            for (let i = this.bullets.length - 1; i >= 0; i--) {
                let b = this.bullets[i];
                b.update(this.enemyManager.enemies);
                
                // Remove dead bullets or off-screen
                if (b.life <= 0 || b.x < 0 || b.x > this.canvas.width || b.y < 0 || b.y > this.canvas.height) {
                    this.bullets.splice(i, 1);
                }
            }

            // Update enemies and check collisions
            this.enemyManager.update(this.player, this.canvas.width, this.canvas.height, this.bullets, this, this.particles, this.audio);

            this.particles.update();
            this.starfield.update();
            this.powerUpManager.update(this.canvas.width, this.canvas.height);
            
            // Handle powerup collisions
            for (let i = this.powerUpManager.powerups.length - 1; i >= 0; i--) {
                let p = this.powerUpManager.powerups[i];
                if (Utils.distance(this.player.x, this.player.y, p.x, p.y) < this.player.radius + p.radius) {
                    // Collect
                    if (p.type === 'HEART') {
                        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
                        this.particles.emitDamageText(this.player.x, this.player.y, "+10 HP");
                    } else if (p.type === 'AMMO') {
                        this.player.ammo[2] = this.player.maxAmmo[2];
                        this.player.ammo[3] = this.player.maxAmmo[3];
                        this.particles.emitDamageText(this.player.x, this.player.y, "MAX AMMO");
                    } else if (p.type === 'MINI_BOMB') {
                        this.particles.emitExplosion(p.x, p.y, '#ff9900');
                        for (let j = this.enemyManager.enemies.length - 1; j >= 0; j--) {
                            let e = this.enemyManager.enemies[j];
                            if (Utils.distance(p.x, p.y, e.x, e.y) < 300) {
                                this.score += e.points;
                                this.progression.addXp(e.points * 10);
                                this.particles.emitExplosion(e.x, e.y, e.color);
                                this.enemyManager.enemies.splice(j, 1);
                            }
                        }
                        this.particles.emitDamageText(this.player.x, this.player.y, "BOOM!");
                        if (this.audio) this.audio.playExplosion();
                    } else if (p.type === 'NUKE') {
                        this.enemyManager.enemies.forEach(e => {
                            this.score += e.points;
                            this.progression.addXp(e.points * 10);
                            this.particles.emitExplosion(e.x, e.y, e.color);
                        });
                        this.enemyManager.enemies = [];
                        this.particles.emitDamageText(this.player.x, this.player.y, "NUKE!");
                        this.screenShakeTime = 20;
                        if (this.audio) this.audio.playExplosion();
                    }
                    this.powerUpManager.powerups.splice(i, 1);
                }
            }

            if (this.screenShakeTime > 0) this.screenShakeTime--;

            // Check Game Over
            if (this.player.hp <= 0) {
                this.changeState('DEATH');
            }

            // Update HUD
            this.updateHUD();
        } else if (this.state === 'PAUSED') {
            if (this.inputManager.isKeyDown('KeyP')) {
                if (!this.escapeWasDown) {
                    this.changeState('PLAYING');
                }
                this.escapeWasDown = true;
            } else {
                this.escapeWasDown = false;
            }
        }
    }

    updateHUD() {
        const hpPercent = (this.player.hp / this.player.maxHp) * 100;
        document.getElementById('hp-bar').style.width = `${hpPercent}%`;
        document.getElementById('hp-text').innerText = `${Math.floor(this.player.hp)}/${this.player.maxHp}`;

        const shieldPercent = (this.player.shield / this.player.maxShield) * 100;
        document.getElementById('shield-bar').style.width = `${shieldPercent}%`;
        document.getElementById('shield-text').innerText = `${Math.floor(this.player.shield)}/${this.player.maxShield}`;

        const dashPercent = 100 - (this.player.dashCooldownTimer / this.player.dashCooldown) * 100;
        document.getElementById('dash-bar').style.width = `${dashPercent}%`;
        
        // XP Bar
        const xpPercent = (this.progression.xp / this.progression.xpToNextLevel) * 100;
        document.getElementById('xp-bar').style.width = `${xpPercent}%`;
        
        document.getElementById('hud-level').innerText = this.progression.playerLevel;
        document.getElementById('hud-galaxy').innerText = this.progression.galaxy;
        document.getElementById('hud-score').innerText = this.score;

        let weaponName = "PISTOL";
        if (this.inputManager.weaponSelect === 2) weaponName = "MISSILE";
        if (this.inputManager.weaponSelect === 3) weaponName = "LASER";
        document.getElementById('hud-weapon-name').innerText = weaponName;
        document.querySelector('.weapon-type').innerText = `WEAPON [${this.inputManager.weaponSelect}]`;
        
        let ammoText = "∞/∞";
        const wSelect = this.inputManager.weaponSelect;
        if (wSelect !== 1) {
            ammoText = `${this.player.ammo[wSelect]}/${this.player.maxAmmo[wSelect]}`;
        }
        document.getElementById('hud-ammo').innerText = ammoText;
    }

    updateHangarUI() {
        document.getElementById('h-hp').innerText = this.player.maxHp;
        document.getElementById('h-shield').innerText = this.player.maxShield;
        document.getElementById('h-speed').innerText = this.player.maxSpeed;
        // In a full game, damage would be per-weapon, we'll just show score here to see what we can spend
        document.getElementById('h-dmg').innerText = `Your Pts: ${this.score}`;
    }

    spinRoulette() {
        if (this.score >= 50 && !this.isSpinning) {
            this.score -= 50;
            this.updateHangarUI();
            this.isSpinning = true;
            
            const btnSpin = document.getElementById('btn-spin');
            btnSpin.disabled = true;
            
            const prizes = [
                { text: "+10 Max HP", type: "hp", value: 10 },
                { text: "+10 Max Shield", type: "shield", value: 10 },
                { text: "+1 Speed", type: "speed", value: 1 },
                { text: "+1 Max Missile", type: "missile", value: 1 },
                { text: "+1 Max Laser", type: "laser", value: 1 },
                { text: "Try Again...", type: "nothing", value: 0 }
            ];
            
            const strip = document.getElementById('roulette-strip');
            strip.innerHTML = '';
            strip.style.transition = 'none';
            strip.style.transform = 'translateY(0px)';
            
            const spinItems = [];
            for (let i = 0; i < 20; i++) {
                const randomPrize = prizes[Math.floor(Math.random() * prizes.length)];
                spinItems.push(randomPrize);
                const div = document.createElement('div');
                div.className = 'roulette-item';
                div.innerText = randomPrize.text;
                strip.appendChild(div);
            }
            
            const winningIndex = 17;
            const winner = spinItems[winningIndex];
            
            void strip.offsetWidth; // Force reflow
            
            const itemHeight = 60;
            const targetY = -(winningIndex * itemHeight);
            strip.style.transition = 'transform 3s cubic-bezier(0.15, 0.85, 0.35, 1)';
            strip.style.transform = `translateY(${targetY}px)`;
            
            if (this.audio) this.audio.playShoot(); // tick sound
            
            setTimeout(() => {
                this.isSpinning = false;
                btnSpin.disabled = false;
                
                let applied = false;
                if (winner.type === "hp") {
                    if (this.player.maxHp < 200) {
                        this.player.maxHp = Math.min(200, this.player.maxHp + winner.value);
                        applied = true;
                    }
                } else if (winner.type === "shield") {
                    if (this.player.maxShield < 100) {
                        this.player.maxShield = Math.min(100, this.player.maxShield + winner.value);
                        applied = true;
                    }
                } else if (winner.type === "speed") {
                    if (this.player.maxSpeed < 15) {
                        this.player.maxSpeed = Math.min(15, this.player.maxSpeed + winner.value);
                        applied = true;
                    }
                } else if (winner.type === "missile") {
                    if (this.player.maxAmmo[2] < 15) {
                        this.player.maxAmmo[2] = Math.min(15, this.player.maxAmmo[2] + winner.value);
                        applied = true;
                    }
                } else if (winner.type === "laser") {
                    if (this.player.maxAmmo[3] < 15) {
                        this.player.maxAmmo[3] = Math.min(15, this.player.maxAmmo[3] + winner.value);
                        applied = true;
                    }
                }
                
                if (winner.type === "nothing") {
                    document.getElementById('roulette-result').innerText = "Nothing... better luck next time!";
                } else if (applied) {
                    document.getElementById('roulette-result').innerText = `Got ${winner.text}!`;
                    this.saveGame();
                    this.updateHangarUI();
                } else {
                    document.getElementById('roulette-result').innerText = `Stat Maxed Out! (No effect)`;
                }
            }, 3000);
            
        } else if (this.score < 50 && !this.isSpinning) {
            document.getElementById('roulette-result').innerText = "Not enough points (need 50)";
        }
    }

    saveGame() {
        const saveData = {
            maxHp: this.player.maxHp,
            maxShield: this.player.maxShield,
            maxSpeed: this.player.maxSpeed,
            score: this.score,
            galaxy: this.progression.galaxy,
            language: this.currentLanguage,
            musicVol: document.getElementById('slider-music').value,
            sfxVol: document.getElementById('slider-sfx').value,
            maxAmmo: this.player.maxAmmo
        };
        localStorage.setItem('spaceHorizonSave', JSON.stringify(saveData));
    }

    loadGame() {
        const saved = localStorage.getItem('spaceHorizonSave');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.player.maxHp = data.maxHp || 100;
                this.player.maxShield = data.maxShield || 50;
                this.player.maxSpeed = data.maxSpeed || 8;
                this.score = data.score || 0;
                this.progression.galaxy = data.galaxy || 1;
                if (data.maxAmmo) {
                    this.player.maxAmmo = data.maxAmmo;
                }
                this.progression.updateMultipliers();
                
                if (data.language) {
                    this.currentLanguage = data.language;
                    document.getElementById('select-language').value = data.language;
                }
                if (data.musicVol !== undefined) {
                    document.getElementById('slider-music').value = data.musicVol;
                    this.audio.setMusicVolume(data.musicVol / 100);
                }
                if (data.sfxVol !== undefined) {
                    document.getElementById('slider-sfx').value = data.sfxVol;
                    this.audio.setSfxVolume(data.sfxVol / 100);
                }
            } catch (e) {
                console.error("Save file corrupted");
            }
        }
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#050510'; // Deep space background
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();
        if (this.state === 'PLAYING' && this.screenShakeTime > 0) {
            const magnitude = 5;
            const dx = (Math.random() - 0.5) * magnitude;
            const dy = (Math.random() - 0.5) * magnitude;
            this.ctx.translate(dx, dy);
        }

        if (this.state === 'PLAYING') {
            this.starfield.draw(this.ctx);
            this.powerUpManager.draw(this.ctx);

            // Draw bullets
            this.bullets.forEach(b => b.draw(this.ctx));

            this.particles.draw(this.ctx);
            this.enemyManager.draw(this.ctx);

            this.player.draw(this.ctx);
        } else {
            // Menu Background effects (floating stars)
            // Can be implemented later
        }
        
        this.ctx.restore();
    }

    loop(time) {
        const dt = (time - this.lastTime) / 1000;
        this.lastTime = time;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }
}

// Initialize game when window loads
window.onload = () => {
    new Game();
};
