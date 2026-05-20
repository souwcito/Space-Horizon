export class InputManager {
    constructor() {
        this.keys = {};
        this.mouse = { x: 0, y: 0, leftDown: false, rightDown: false };
        this.mouseInCanvas = false;

        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Weapon switching specific tracking
        this.weaponSelect = 1; // 1: Bullets, 2: Missiles, 3: Tech
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Digit1') this.weaponSelect = 1;
            if (e.code === 'Digit2') this.weaponSelect = 2;
            if (e.code === 'Digit3') this.weaponSelect = 3;
        });

        const canvas = document.getElementById('gameCanvas');
        
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        window.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.leftDown = true;
            if (e.button === 2) this.mouse.rightDown = true;
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.leftDown = false;
            if (e.button === 2) this.mouse.rightDown = false;
        });

        // Prevent context menu on right click
        window.addEventListener('contextmenu', e => e.preventDefault());
    }

    isKeyDown(code) {
        return this.keys[code] === true;
    }
}
