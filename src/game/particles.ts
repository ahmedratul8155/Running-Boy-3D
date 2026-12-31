import * as THREE from 'three';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  size: number;
  life: number;
  maxLife: number;
}

export class ParticleManager {
  private particles: Particle[] = [];
  private maxParticles = 600;
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  public points: THREE.Points;
  private positions: Float32Array;
  private colors: Float32Array;

  constructor() {
    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  public spawnCoinBurst(x: number, y: number, z: number) {
    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      this.addParticle({
        x,
        y,
        z,
        vx: Math.cos(angle) * speed,
        vy: 2 + Math.random() * 5,
        vz: Math.sin(angle) * speed,
        r: 1.0,
        g: 0.85 + Math.random() * 0.15,
        b: 0.1,
        size: 0.25,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  public spawnJetpackFlames(x: number, y: number, z: number) {
    [-0.12, 0.12].forEach((offset) => {
      this.addParticle({
        x: x + offset,
        y: y + 0.6,
        z: z + 0.4,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -3 - Math.random() * 3,
        vz: 6 + Math.random() * 4,
        r: 1.0,
        g: 0.4 + Math.random() * 0.5,
        b: 0.05,
        size: 0.35,
        life: 0.25,
        maxLife: 0.25,
      });
    });
  }

  public spawnHoverboardSparks(x: number, y: number, z: number) {
    for (let i = 0; i < 3; i++) {
      this.addParticle({
        x: x + (Math.random() - 0.5) * 0.5,
        y: y + 0.1,
        z: z + 0.4,
        vx: (Math.random() - 0.5) * 3,
        vy: 0.5 + Math.random() * 1.5,
        vz: 3 + Math.random() * 4,
        r: 0.0,
        g: 0.9 + Math.random() * 0.1,
        b: 1.0,
        size: 0.2,
        life: 0.3,
        maxLife: 0.3,
      });
    }
  }

  public spawnSlideSparks(x: number, y: number, z: number) {
    for (let i = 0; i < 4; i++) {
      this.addParticle({
        x: x + (Math.random() - 0.5) * 0.4,
        y: y + 0.05,
        z: z + 0.2,
        vx: (Math.random() - 0.5) * 4,
        vy: 1 + Math.random() * 2,
        vz: 4 + Math.random() * 5,
        r: 1.0,
        g: 0.7 + Math.random() * 0.3,
        b: 0.2,
        size: 0.18,
        life: 0.25,
        maxLife: 0.25,
      });
    }
  }

  public spawnCrashExplosion(x: number, y: number, z: number) {
    for (let i = 0; i < 45; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = 4 + Math.random() * 8;
      this.addParticle({
        x,
        y: y + 0.8,
        z,
        vx: Math.cos(angle) * v,
        vy: 2 + Math.random() * 8,
        vz: Math.sin(angle) * v,
        r: 1.0,
        g: 0.2 + Math.random() * 0.4,
        b: 0.1,
        size: 0.35,
        life: 0.7,
        maxLife: 0.7,
      });
    }
  }

  public spawnEnergyBurst(x: number, y: number, z: number) {
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6;
      this.addParticle({
        x,
        y: y + 0.8,
        z,
        vx: Math.cos(angle) * speed,
        vy: 2 + Math.random() * 6,
        vz: Math.sin(angle) * speed,
        r: 0.1,
        g: 0.9 + Math.random() * 0.1,
        b: 1.0,
        size: 0.3,
        life: 0.55,
        maxLife: 0.55,
      });
    }
  }

  public spawnOverdriveTrail(x: number, y: number, z: number) {
    for (let i = 0; i < 4; i++) {
      const ang = Math.random() * Math.PI * 2;
      this.addParticle({
        x: x + Math.cos(ang) * 0.65,
        y: y + 0.6 + Math.random() * 0.8,
        z: z + 0.3,
        vx: (Math.random() - 0.5) * 2,
        vy: 1.5 + Math.random() * 2,
        vz: 5 + Math.random() * 4,
        r: Math.random() > 0.5 ? 0.0 : 1.0,
        g: 0.9,
        b: Math.random() > 0.5 ? 1.0 : 0.2,
        size: 0.28,
        life: 0.35,
        maxLife: 0.35,
      });
    }
  }

  private addParticle(p: Particle) {
    if (this.particles.length < this.maxParticles) {
      this.particles.push(p);
    } else {
      // Overwrite oldest
      this.particles[Math.floor(Math.random() * this.maxParticles)] = p;
    }
  }

  public update(dt: number) {
    const posAttr = this.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = this.geometry.attributes.color as THREE.BufferAttribute;

    let activeCount = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 9.8 * dt; // gravity

      const lifeRatio = p.life / p.maxLife;
      const idx = activeCount * 3;
      this.positions[idx] = p.x;
      this.positions[idx + 1] = p.y;
      this.positions[idx + 2] = p.z;

      this.colors[idx] = p.r * lifeRatio;
      this.colors[idx + 1] = p.g * lifeRatio;
      this.colors[idx + 2] = p.b * lifeRatio;
      activeCount++;
    }

    // Hide remainder
    for (let i = activeCount; i < this.maxParticles; i++) {
      const idx = i * 3;
      this.positions[idx + 1] = -9999;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }
}
