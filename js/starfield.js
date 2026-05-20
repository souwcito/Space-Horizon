export class Starfield {
    constructor(canvasWidth, canvasHeight, starCount = 150) {
        this.stars = [];
        this.width = canvasWidth;
        this.height = canvasHeight;
        
        for (let i = 0; i < starCount; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 2 + 0.5,
                speed: Math.random() * 0.5 + 0.1,
                alpha: Math.random() * 0.8 + 0.2
            });
        }
    }

    resize(width, height) {
        const widthRatio = width / (this.width || width);
        const heightRatio = height / (this.height || height);
        this.width = width;
        this.height = height;
        this.stars.forEach(star => {
            star.x *= widthRatio;
            star.y *= heightRatio;
        });
    }

    update() {
        this.stars.forEach(star => {
            star.y += star.speed;
            if (star.y > this.height) {
                star.y = 0;
                star.x = Math.random() * this.width;
            }
        });
    }

    draw(ctx) {
        ctx.save();
        this.stars.forEach(star => {
            ctx.globalAlpha = star.alpha;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }
}
