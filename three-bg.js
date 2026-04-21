/* ============================================
   AVAT — Three.js Interactive Particle Network
   Inspired by Google Stitch flowing mesh aesthetic
   ============================================ */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

class ParticleNetwork {
    constructor() {
        this.container = document.getElementById('threeBg');
        if (!this.container) return;

        this.mouse = new THREE.Vector2(0, 0);
        this.targetMouse = new THREE.Vector2(0, 0);
        this.scrollY = 0;
        this.clock = new THREE.Clock();
        this.particleCount = 140;
        this.connectionDistance = 2.5;
        this.mouseRadius = 3.5;
        this.isLight = document.documentElement.getAttribute('data-theme') === 'light';

        this.init();
        this.createParticles();
        this.createConnections();
        this.createGlowOrbs();
        this.addEventListeners();
        this.animate();
    }

    init() {
        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.z = 12;

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 0);
        this.container.appendChild(this.renderer.domElement);
    }

    createParticles() {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const velocities = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const opacities = new Float32Array(this.particleCount);

        const spread = 18;

        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            positions[i3] = (Math.random() - 0.5) * spread;
            positions[i3 + 1] = (Math.random() - 0.5) * spread;
            positions[i3 + 2] = (Math.random() - 0.5) * 6;

            velocities[i3] = (Math.random() - 0.5) * 0.008;
            velocities[i3 + 1] = (Math.random() - 0.5) * 0.008;
            velocities[i3 + 2] = (Math.random() - 0.5) * 0.004;

            sizes[i] = Math.random() * 2.5 + 0.8;
            opacities[i] = Math.random() * 0.35 + 0.1;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

        this.velocities = velocities;

        // Custom shader material for particles
        const vertexShader = `
            attribute float aSize;
            attribute float aOpacity;
            varying float vOpacity;
            void main() {
                vOpacity = aOpacity;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * (200.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `;

        const fragmentShader = `
            varying float vOpacity;
            uniform vec3 uColor;
            void main() {
                float dist = length(gl_PointCoord - vec2(0.5));
                if (dist > 0.5) discard;
                float alpha = smoothstep(0.5, 0.1, dist) * vOpacity;
                gl_FragColor = vec4(uColor, alpha);
            }
        `;

        this.particleMaterial = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: {
                uColor: { value: new THREE.Color(this.isLight ? '#0071e3' : '#2997ff') }
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.particles = new THREE.Points(geometry, this.particleMaterial);
        this.scene.add(this.particles);
    }

    createConnections() {
        // Line geometry for connections between nearby particles
        const maxConnections = this.particleCount * 10;
        const linePositions = new Float32Array(maxConnections * 6);
        const lineOpacities = new Float32Array(maxConnections * 2);

        this.lineGeometry = new THREE.BufferGeometry();
        this.lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
        this.lineGeometry.setAttribute('aOpacity', new THREE.BufferAttribute(lineOpacities, 1));

        const lineVertexShader = `
            attribute float aOpacity;
            varying float vOpacity;
            void main() {
                vOpacity = aOpacity;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;

        const lineFragmentShader = `
            varying float vOpacity;
            uniform vec3 uColor;
            void main() {
                gl_FragColor = vec4(uColor, vOpacity * 0.15);
            }
        `;

        this.lineMaterial = new THREE.ShaderMaterial({
            vertexShader: lineVertexShader,
            fragmentShader: lineFragmentShader,
            uniforms: {
                uColor: { value: new THREE.Color(this.isLight ? '#007aff' : '#5ac8fa') }
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.lines = new THREE.LineSegments(this.lineGeometry, this.lineMaterial);
        this.scene.add(this.lines);
    }

    createGlowOrbs() {
        // Large soft glow orbs that drift slowly
        this.glowOrbs = [];
        const orbColors = this.isLight
            ? [0x0071e3, 0x007aff, 0xaf52de]
            : [0x2997ff, 0x5ac8fa, 0xbf5af2];

        for (let i = 0; i < 3; i++) {
            const geometry = new THREE.SphereGeometry(1.5 + Math.random(), 16, 16);
            const material = new THREE.MeshBasicMaterial({
                color: orbColors[i],
                transparent: true,
                opacity: 0.025,
                depthWrite: false
            });
            const orb = new THREE.Mesh(geometry, material);
            orb.position.set(
                (Math.random() - 0.5) * 12,
                (Math.random() - 0.5) * 8,
                -3 + Math.random() * -3
            );
            orb.userData = {
                speed: 0.1 + Math.random() * 0.15,
                offset: Math.random() * Math.PI * 2,
                amplitude: 2 + Math.random() * 3
            };
            this.scene.add(orb);
            this.glowOrbs.push(orb);
        }
    }

    updateConnections() {
        const positions = this.particles.geometry.attributes.position.array;
        const linePositions = this.lineGeometry.attributes.position.array;
        const lineOpacities = this.lineGeometry.attributes.aOpacity.array;
        let lineIndex = 0;
        let opacityIndex = 0;
        const maxDist = this.connectionDistance;
        const maxDistSq = maxDist * maxDist;

        for (let i = 0; i < this.particleCount; i++) {
            const ix = positions[i * 3];
            const iy = positions[i * 3 + 1];
            const iz = positions[i * 3 + 2];

            for (let j = i + 1; j < this.particleCount; j++) {
                const jx = positions[j * 3];
                const jy = positions[j * 3 + 1];
                const jz = positions[j * 3 + 2];

                const dx = ix - jx;
                const dy = iy - jy;
                const dz = iz - jz;
                const distSq = dx * dx + dy * dy + dz * dz;

                if (distSq < maxDistSq && lineIndex < linePositions.length - 6) {
                    const opacity = 1 - (distSq / maxDistSq);

                    linePositions[lineIndex++] = ix;
                    linePositions[lineIndex++] = iy;
                    linePositions[lineIndex++] = iz;
                    linePositions[lineIndex++] = jx;
                    linePositions[lineIndex++] = jy;
                    linePositions[lineIndex++] = jz;

                    lineOpacities[opacityIndex++] = opacity;
                    lineOpacities[opacityIndex++] = opacity;
                }
            }
        }

        // Zero out remaining
        for (let i = lineIndex; i < linePositions.length; i++) linePositions[i] = 0;
        for (let i = opacityIndex; i < lineOpacities.length; i++) lineOpacities[i] = 0;

        this.lineGeometry.attributes.position.needsUpdate = true;
        this.lineGeometry.attributes.aOpacity.needsUpdate = true;
        this.lineGeometry.setDrawRange(0, lineIndex / 3);
    }

    addEventListeners() {
        window.addEventListener('mousemove', (e) => {
            this.targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        }, { passive: true });

        window.addEventListener('scroll', () => {
            this.scrollY = window.scrollY;
        }, { passive: true });

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Watch for theme changes
        const observer = new MutationObserver(() => {
            this.isLight = document.documentElement.getAttribute('data-theme') === 'light';
            this.updateThemeColors();
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    updateThemeColors() {
        const particleColor = this.isLight ? '#0071e3' : '#2997ff';
        const lineColor = this.isLight ? '#007aff' : '#5ac8fa';
        const orbColors = this.isLight
            ? [0x0071e3, 0x007aff, 0xaf52de]
            : [0x2997ff, 0x5ac8fa, 0xbf5af2];

        this.particleMaterial.uniforms.uColor.value.set(particleColor);
        this.lineMaterial.uniforms.uColor.value.set(lineColor);
        this.glowOrbs.forEach((orb, i) => {
            orb.material.color.setHex(orbColors[i]);
        });
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = this.clock.getElapsedTime();
        const positions = this.particles.geometry.attributes.position.array;

        // Smooth mouse
        this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.05;
        this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.05;

        // Scroll-based fade and parallax
        const scrollFactor = Math.min(this.scrollY / (window.innerHeight * 1.5), 1);
        this.container.style.opacity = 1 - scrollFactor * 1.2;

        // Move particles
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;

            // Base drift
            positions[i3] += this.velocities[i3];
            positions[i3 + 1] += this.velocities[i3 + 1];
            positions[i3 + 2] += this.velocities[i3 + 2];

            // Gentle wave motion
            positions[i3 + 1] += Math.sin(time * 0.3 + positions[i3] * 0.5) * 0.002;
            positions[i3] += Math.cos(time * 0.2 + positions[i3 + 1] * 0.3) * 0.001;

            // Mouse repulsion
            const dx = positions[i3] - this.mouse.x * 8;
            const dy = positions[i3 + 1] - this.mouse.y * 5;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < this.mouseRadius) {
                const force = (1 - dist / this.mouseRadius) * 0.03;
                positions[i3] += dx * force;
                positions[i3 + 1] += dy * force;
            }

            // Boundary wrapping
            const bound = 10;
            if (positions[i3] > bound) positions[i3] = -bound;
            if (positions[i3] < -bound) positions[i3] = bound;
            if (positions[i3 + 1] > bound) positions[i3 + 1] = -bound;
            if (positions[i3 + 1] < -bound) positions[i3 + 1] = bound;
            if (positions[i3 + 2] > 4) positions[i3 + 2] = -4;
            if (positions[i3 + 2] < -4) positions[i3 + 2] = 4;
        }

        this.particles.geometry.attributes.position.needsUpdate = true;

        // Update connections
        this.updateConnections();

        // Animate glow orbs
        this.glowOrbs.forEach(orb => {
            const d = orb.userData;
            orb.position.x += Math.sin(time * d.speed + d.offset) * 0.01;
            orb.position.y += Math.cos(time * d.speed * 0.7 + d.offset) * 0.008;
            orb.scale.setScalar(1 + Math.sin(time * d.speed * 0.5) * 0.15);
        });

        // Camera subtle sway
        this.camera.position.x += (this.mouse.x * 0.8 - this.camera.position.x) * 0.02;
        this.camera.position.y += (this.mouse.y * 0.5 - this.camera.position.y) * 0.02;
        this.camera.lookAt(0, 0, 0);

        // Scroll parallax on scene
        this.scene.position.y = this.scrollY * 0.003;

        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new ParticleNetwork());
} else {
    new ParticleNetwork();
}
