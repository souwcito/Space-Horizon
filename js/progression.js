export class ProgressionManager {
    constructor() {
        this.galaxy = 1;
        this.level = 1; // 1 to 3
        this.maxGalaxies = 10;
        
        this.xp = 0;
        this.xpToNextLevel = 100;
        this.playerLevel = 1;

        // Scaling factors
        this.enemyHealthMultiplier = 1.0;
        this.enemyDamageMultiplier = 1.0;
        this.enemySpawnRateMultiplier = 1.0;
        
        this.updateMultipliers();
    }

    addXp(amount) {
        this.xp += amount;
        if (this.xp >= this.xpToNextLevel) {
            this.levelUpPlayer();
        }
    }

    levelUpPlayer() {
        this.xp -= this.xpToNextLevel;
        this.playerLevel++;
        this.xpToNextLevel = Math.floor(this.xpToNextLevel * 1.5);
        
        // This would trigger an upgrade screen in the future
        console.log("Player Level Up! Now level " + this.playerLevel);
    }

    advanceStage() {
        this.level++;
        if (this.level > 3) {
            this.level = 1;
            this.galaxy++;
            if (this.galaxy > this.maxGalaxies) {
                // Game beat, or loop infinitely
                this.galaxy = this.maxGalaxies; 
            }
        }
        this.updateMultipliers();
    }

    updateMultipliers() {
        const totalStage = (this.galaxy - 1) * 3 + this.level;
        this.enemyHealthMultiplier = 1 + (totalStage * 0.2);
        this.enemyDamageMultiplier = 1 + (totalStage * 0.15);
        this.enemySpawnRateMultiplier = Math.max(0.2, 1 - (totalStage * 0.05));
    }
}
