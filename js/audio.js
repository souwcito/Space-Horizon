export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.sfxVolume = 0.5;
        this.musicVolume = 0.5;
        
        this.songs = [
            'assets/audio/CRAZY MASTER.wav',
            'assets/audio/COMO FUE.wav',
            'assets/audio/JAZZ Y BOOM BAP (COMPLETO).wav',
            'assets/audio/MADITA NAVIDAD MASTER.wav',
            'assets/audio/MEDIO MUERTO FT LA SCD.wav',
            'assets/audio/MY LOVE VOCES.wav',
            'assets/audio/NO-SOMOS-IGUALES.wav',
            'assets/audio/PESTE MASTER.wav',
            'assets/audio/PLON-Y-VIRTUD-MIX.wav',
            'assets/audio/POLARITY-MASTER.wav',
            'assets/audio/RAPERRO MASTER.wav',
            'assets/audio/RAPPERS VOCES.wav',
            'assets/audio/VOCES.wav'
        ];
        
        this.bgMusic = new Audio();
        this.bgMusic.addEventListener('ended', () => this.playRandomSong());
        this.musicStarted = false;
    }

    setMusicVolume(vol) {
        this.musicVolume = vol;
        this.bgMusic.volume = vol;
    }

    setSfxVolume(vol) {
        this.sfxVolume = vol;
    }

    playRandomSong() {
        const randIndex = Math.floor(Math.random() * this.songs.length);
        this.bgMusic.src = this.songs[randIndex];
        this.bgMusic.volume = this.musicVolume;
        this.bgMusic.play().catch(e => console.log("Audio play blocked until interaction."));
    }

    startMusic() {
        if (!this.musicStarted) {
            this.musicStarted = true;
            this.playRandomSong();
        } else if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    playTone(freq, type, duration, vol = 0.1) {
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        const finalVol = vol * (this.sfxVolume * 2); // Scale relative to sfxVolume
        gain.gain.setValueAtTime(finalVol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playShoot() {
        this.playTone(400, 'square', 0.1, 0.05);
        setTimeout(() => this.playTone(300, 'square', 0.1, 0.05), 50);
    }

    playExplosion() {
        this.playTone(100, 'square', 0.3, 0.2);
        setTimeout(() => this.playTone(50, 'sawtooth', 0.4, 0.2), 50);
    }
}
