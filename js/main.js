import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { generateAllTextures } from './textures.js';

// ============================================================
// CONSTANTS & DATA
// ============================================================
const AU = 80; // 1 AU in scene units

const PLANET_DATA = [
    {
        name: 'Mercury', key: 'mercury',
        radius: 0.55, distance: 0.39 * AU,
        orbitalPeriod: 0.241, rotationPeriod: 58.6,
        axialTilt: 0.034, eccentricity: 0.205,
        color: 0x8c7e6f,
        type: 'Terrestrial Planet',
        info: {
            diameter: '4,879 km', mass: '3.30 x 10²³ kg',
            gravity: '3.7 m/s²', distFromSun: '57.9 million km',
            orbitalPeriodStr: '88 days', dayLength: '4,222.6 hours',
            temperature: '-180°C to 430°C', moons: '0',
            desc: 'The smallest planet in our solar system and nearest to the Sun. Mercury is only slightly larger than Earth\'s Moon. Despite being closest to the Sun, it is not the hottest planet — that title goes to Venus.'
        },
        moons: []
    },
    {
        name: 'Venus', key: 'venus',
        radius: 0.95, distance: 0.72 * AU,
        orbitalPeriod: 0.615, rotationPeriod: -243,
        axialTilt: 2.64, eccentricity: 0.007,
        atmosphere: { color: 0xffcc66, opacity: 0.15, scale: 1.04 },
        color: 0xe8d8a0,
        type: 'Terrestrial Planet',
        info: {
            diameter: '12,104 km', mass: '4.87 x 10²⁴ kg',
            gravity: '8.87 m/s²', distFromSun: '108.2 million km',
            orbitalPeriodStr: '225 days', dayLength: '2,802 hours',
            temperature: '465°C average', moons: '0',
            desc: 'Venus spins slowly in the opposite direction from most planets. Its thick atmosphere traps heat in a runaway greenhouse effect, making it the hottest planet in our solar system — hot enough to melt lead.'
        },
        moons: []
    },
    {
        name: 'Earth', key: 'earth',
        radius: 1.0, distance: 1.0 * AU,
        orbitalPeriod: 1.0, rotationPeriod: 1.0,
        axialTilt: 23.44, eccentricity: 0.017,
        atmosphere: { color: 0x4488ff, opacity: 0.14, scale: 1.025 },
        hasClouds: true, hasNightLights: true,
        color: 0x4a7ab5,
        type: 'Terrestrial Planet',
        info: {
            diameter: '12,756 km', mass: '5.97 x 10²⁴ kg',
            gravity: '9.81 m/s²', distFromSun: '149.6 million km',
            orbitalPeriodStr: '365.25 days', dayLength: '24 hours',
            temperature: '-89°C to 57°C', moons: '1',
            desc: 'Our home planet is the third planet from the Sun and the only place we know of so far that\'s inhabited by living things. While Earth is only the fifth largest planet in the solar system, it is the only world in our solar system with liquid water on the surface.'
        },
        moons: [
            { name: 'Moon', key: 'moon', radius: 0.27, distance: 3.5, orbitalPeriod: 27.3, color: 0xcccccc }
        ]
    },
    {
        name: 'Mars', key: 'mars',
        radius: 0.7, distance: 1.52 * AU,
        orbitalPeriod: 1.881, rotationPeriod: 1.03,
        axialTilt: 25.19, eccentricity: 0.093,
        atmosphere: { color: 0xffaa66, opacity: 0.05, scale: 1.02 },
        color: 0xc1793e,
        type: 'Terrestrial Planet',
        info: {
            diameter: '6,792 km', mass: '6.42 x 10²³ kg',
            gravity: '3.72 m/s²', distFromSun: '227.9 million km',
            orbitalPeriodStr: '687 days', dayLength: '24.6 hours',
            temperature: '-140°C to 20°C', moons: '2',
            desc: 'Mars is a dusty, cold, desert world with a very thin atmosphere. This dynamic planet has seasons, polar ice caps, extinct volcanoes (including Olympus Mons, the largest in the solar system), canyons, and weather.'
        },
        moons: [
            { name: 'Phobos', key: 'rockyMoon1', radius: 0.08, distance: 1.8, orbitalPeriod: 0.32, color: 0x999988 },
            { name: 'Deimos', key: 'rockyMoon2', radius: 0.05, distance: 2.5, orbitalPeriod: 1.26, color: 0x888877 }
        ]
    },
    {
        name: 'Jupiter', key: 'jupiter',
        radius: 4.5, distance: 5.2 * AU,
        orbitalPeriod: 11.86, rotationPeriod: 0.41,
        axialTilt: 3.13, eccentricity: 0.049,
        atmosphere: { color: 0xffcc88, opacity: 0.05, scale: 1.01 },
        color: 0xc8ab7a,
        type: 'Gas Giant',
        info: {
            diameter: '142,984 km', mass: '1.90 x 10²⁷ kg',
            gravity: '24.79 m/s²', distFromSun: '778.5 million km',
            orbitalPeriodStr: '11.86 years', dayLength: '9.93 hours',
            temperature: '-110°C average', moons: '95',
            desc: 'Jupiter is the largest planet in our solar system. It is a gas giant — a ball of hydrogen and helium — with no solid surface. The Great Red Spot, a giant storm larger than Earth, has been raging for hundreds of years.'
        },
        moons: [
            { name: 'Io', key: 'io', radius: 0.28, distance: 7.5, orbitalPeriod: 1.77, color: 0xddcc44 },
            { name: 'Europa', key: 'europa', radius: 0.25, distance: 9.5, orbitalPeriod: 3.55, color: 0xccccdd },
            { name: 'Ganymede', key: 'rockyMoon1', radius: 0.38, distance: 11.5, orbitalPeriod: 7.15, color: 0xbbaa99 },
            { name: 'Callisto', key: 'rockyMoon3', radius: 0.35, distance: 14, orbitalPeriod: 16.69, color: 0x887766 }
        ]
    },
    {
        name: 'Saturn', key: 'saturn',
        radius: 3.8, distance: 9.54 * AU,
        orbitalPeriod: 29.46, rotationPeriod: 0.44,
        axialTilt: 26.73, eccentricity: 0.057,
        hasRings: true,
        ringInner: 1.5, ringOuter: 2.8,
        color: 0xe0cb8a,
        type: 'Gas Giant',
        info: {
            diameter: '120,536 km', mass: '5.68 x 10²⁶ kg',
            gravity: '10.44 m/s²', distFromSun: '1.43 billion km',
            orbitalPeriodStr: '29.46 years', dayLength: '10.7 hours',
            temperature: '-140°C average', moons: '146',
            desc: 'Saturn is the sixth planet from the Sun and the second-largest planet in our solar system. Adorned with a dazzling, complex system of icy rings, Saturn is unique in our solar system. Its rings are made mostly of chunks of ice and rock.'
        },
        moons: [
            { name: 'Titan', key: 'titan', radius: 0.4, distance: 8, orbitalPeriod: 15.95, color: 0xddaa44 },
            { name: 'Enceladus', key: 'rockyMoon2', radius: 0.12, distance: 5.5, orbitalPeriod: 1.37, color: 0xeeeeff },
            { name: 'Mimas', key: 'rockyMoon3', radius: 0.08, distance: 4.8, orbitalPeriod: 0.94, color: 0xcccccc },
            { name: 'Rhea', key: 'rockyMoon1', radius: 0.2, distance: 10, orbitalPeriod: 4.52, color: 0xbbbbcc }
        ]
    },
    {
        name: 'Uranus', key: 'uranus',
        radius: 2.2, distance: 19.2 * AU,
        orbitalPeriod: 84.01, rotationPeriod: -0.72,
        axialTilt: 97.77, eccentricity: 0.046,
        hasRings: true,
        ringInner: 1.6, ringOuter: 2.0,
        ringColor: [100, 120, 140],
        ringOpacity: 0.15,
        color: 0xa8d1cf,
        type: 'Ice Giant',
        info: {
            diameter: '51,118 km', mass: '8.68 x 10²⁵ kg',
            gravity: '8.87 m/s²', distFromSun: '2.87 billion km',
            orbitalPeriodStr: '84 years', dayLength: '17.2 hours',
            temperature: '-195°C average', moons: '28',
            desc: 'Uranus is the seventh planet from the Sun and rotates at a nearly 90-degree angle from the plane of its orbit. This unique tilt makes Uranus appear to spin on its side. It is an ice giant, with most of its mass made of a hot, dense fluid of water, methane, and ammonia.'
        },
        moons: [
            { name: 'Miranda', key: 'rockyMoon1', radius: 0.1, distance: 4, orbitalPeriod: 1.41, color: 0xaabbcc },
            { name: 'Ariel', key: 'rockyMoon2', radius: 0.15, distance: 5, orbitalPeriod: 2.52, color: 0xbbccdd },
            { name: 'Titania', key: 'rockyMoon3', radius: 0.2, distance: 6.5, orbitalPeriod: 8.71, color: 0xaabbbb }
        ]
    },
    {
        name: 'Neptune', key: 'neptune',
        radius: 2.1, distance: 30.1 * AU,
        orbitalPeriod: 164.8, rotationPeriod: 0.67,
        axialTilt: 28.32, eccentricity: 0.011,
        atmosphere: { color: 0x4466ff, opacity: 0.08, scale: 1.02 },
        color: 0x5b7fbb,
        type: 'Ice Giant',
        info: {
            diameter: '49,528 km', mass: '1.02 x 10²⁶ kg',
            gravity: '11.15 m/s²', distFromSun: '4.50 billion km',
            orbitalPeriodStr: '164.8 years', dayLength: '16.1 hours',
            temperature: '-200°C average', moons: '16',
            desc: 'Dark, cold, and whipped by supersonic winds, ice giant Neptune is the eighth and most distant major planet orbiting our Sun. It was the first planet located through mathematical predictions rather than through regular telescopic observation.'
        },
        moons: [
            { name: 'Triton', key: 'rockyMoon1', radius: 0.22, distance: 5, orbitalPeriod: -5.88, color: 0xddddee }
        ]
    },
    {
        name: 'Pluto', key: 'pluto',
        radius: 0.35, distance: 39.5 * AU,
        orbitalPeriod: 248.0, rotationPeriod: -6.39,
        axialTilt: 122.53, eccentricity: 0.248,
        color: 0xc4a882,
        type: 'Dwarf Planet',
        info: {
            diameter: '2,377 km', mass: '1.30 x 10²² kg',
            gravity: '0.62 m/s²', distFromSun: '5.91 billion km',
            orbitalPeriodStr: '248 years', dayLength: '153.3 hours',
            temperature: '-230°C average', moons: '5',
            desc: 'Pluto is a complex and mysterious world with mountains, valleys, plains, craters, and glaciers. Discovered in 1930, it was long considered the ninth planet until 2006 when it was reclassified as a dwarf planet. Its heart-shaped nitrogen ice plain, Tombaugh Regio, captured the world\'s imagination.'
        },
        moons: [
            { name: 'Charon', key: 'rockyMoon3', radius: 0.18, distance: 2.5, orbitalPeriod: 6.39, color: 0xaaaaaa }
        ]
    }
];

const SUN_INFO = {
    name: 'Sun',
    type: 'G-type Main Sequence Star',
    info: {
        diameter: '1,392,700 km', mass: '1.99 x 10³⁰ kg',
        gravity: '274 m/s²', distFromSun: '0 km',
        orbitalPeriodStr: 'N/A', dayLength: '609.12 hours (equatorial)',
        temperature: '5,500°C (surface)', moons: 'N/A',
        desc: 'The Sun is the star at the center of our solar system. It is a nearly perfect ball of hot plasma, heated to incandescence by nuclear fusion reactions in its core. The Sun radiates energy mainly as visible light, ultraviolet, and infrared radiation, and is the most important source of energy for life on Earth.'
    }
};

// ============================================================
// GLSL SHADERS
// ============================================================
const SUN_VERTEX = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SUN_FRAGMENT = `
uniform sampler2D uTexture;
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormal;

void main() {
    vec2 uv = vUv;
    // Subtle animation - shift UV over time for surface motion
    float shift = sin(uTime * 0.3 + uv.y * 6.0) * 0.003;
    float shift2 = cos(uTime * 0.2 + uv.x * 8.0) * 0.002;
    vec4 texColor = texture2D(uTexture, uv + vec2(shift, shift2));
    // Controlled HDR brightness for selective bloom
    vec3 color = texColor.rgb * 1.3;
    // Subtle pulsing
    float pulse = 1.0 + sin(uTime * 0.5) * 0.02;
    color *= pulse;
    gl_FragColor = vec4(color, 1.0);
}`;

const CORONA_VERTEX = `
varying vec3 vNormal;
varying vec3 vWorldPos;
void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const CORONA_FRAGMENT = `
uniform vec3 uColor;
uniform float uTime;
uniform float uIntensity;
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = 1.0 - dot(viewDir, vNormal);
    fresnel = pow(fresnel, 3.0);
    float pulse = 1.0 + sin(uTime * 0.8) * 0.08 + sin(uTime * 1.3) * 0.05;
    float alpha = fresnel * uIntensity * pulse;
    gl_FragColor = vec4(uColor * 1.5, alpha);
}`;

const ATMOSPHERE_VERTEX = `
varying vec3 vNormal;
varying vec3 vWorldPos;
void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const ATMOSPHERE_FRAGMENT = `
uniform vec3 uColor;
uniform float uIntensity;
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = 1.0 - dot(viewDir, vNormal);
    // Multi-layer scattering — brighter at the very edge, softer falloff
    float rim = pow(fresnel, 4.0) * uIntensity;
    float inner = pow(fresnel, 2.0) * uIntensity * 0.15;
    float alpha = rim + inner;
    // Slight color shift toward white at the very edge (Rayleigh)
    vec3 color = mix(uColor, vec3(1.0), pow(fresnel, 6.0) * 0.3);
    gl_FragColor = vec4(color, alpha);
}`;

// ============================================================
// GLOBALS
// ============================================================
let scene, camera, renderer, composer, controls;
let clock;
let sun, sunCorona, sunGlow;
let planets = [];
let allMoonMeshes = [];
let orbitLines = [];
let labelElements = [];
let asteroidBelt, kuiperBelt;
let starField;
let raycaster, mouse;
let selectedBody = null;
let cameraTarget = new THREE.Vector3();
let cameraTargetSmooth = new THREE.Vector3();
let isFollowing = false;
let followTarget = null;
let timeScale = 1.0;
let elapsedDays = 0;
let isPaused = false;
let showOrbits = true;
let showLabels = true;
let textures = {};

// ============================================================
// INITIALIZATION
// ============================================================
async function init() {
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    createScene();
    setupLights();
    setupPostProcessing();

    // Generate textures with loading progress
    const progressBar = document.getElementById('progress-fill');
    const loadingStatus = document.getElementById('loading-status');

    textures = await generateAllTextures((name, progress) => {
        progressBar.style.width = (progress * 100) + '%';
        loadingStatus.textContent = `Generating ${name}...`;
    });

    loadingStatus.textContent = 'Building solar system...';
    await new Promise(r => setTimeout(r, 50));

    createStarfield();
    createSun();
    createPlanets();
    createAsteroidBelt();
    createKuiperBelt();
    createOrbitLines();
    createLabels();
    buildPlanetList();

    // Hide loading screen with smooth fade
    loadingStatus.textContent = 'Ready.';
    await new Promise(r => setTimeout(r, 300));
    const loading = document.getElementById('loading');
    loading.style.opacity = '0';
    setTimeout(() => { loading.style.display = 'none'; }, 800);

    setupEventListeners();
    animate();
}

function createScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000002);

    camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100000);
    camera.position.set(120, 80, 200);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        logarithmicDepthBuffer: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = false;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2;
    controls.maxDistance = 50000;
    controls.zoomSpeed = 1.2;
    controls.rotateSpeed = 0.6;
}

function setupLights() {
    // Sun light — warm white (~5778K), gentle decay so outer planets stay visible
    const sunLight = new THREE.PointLight(0xfff8e8, 2.5, 0, 0.18);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    // Ambient fill so night-sides and distant planets aren't pure black
    const ambient = new THREE.AmbientLight(0x1a1a2e, 0.35);
    scene.add(ambient);

    // Hemisphere light for subtle sky/ground fill
    const hemi = new THREE.HemisphereLight(0x111125, 0x080810, 0.12);
    scene.add(hemi);
}

function setupPostProcessing() {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.0,   // strength — restrained for space scene
        0.4,   // radius — tight glow, not hazy
        0.85   // threshold — only sun triggers bloom
    );
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);
}

// ============================================================
// CELESTIAL BODY CREATION
// ============================================================
function createStarfield() {
    // Layer 1: Dense faint stars
    const faintCount = 25000;
    const faintGeo = new THREE.BufferGeometry();
    const faintPos = new Float32Array(faintCount * 3);
    const faintCol = new Float32Array(faintCount * 3);

    for (let i = 0; i < faintCount; i++) {
        const i3 = i * 3;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 8000 + Math.random() * 2000;
        faintPos[i3] = r * Math.sin(phi) * Math.cos(theta);
        faintPos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        faintPos[i3 + 2] = r * Math.cos(phi);

        // Milky Way band: denser near the galactic plane (y ≈ 0)
        const galacticLat = Math.abs(faintPos[i3 + 1] / r);
        if (galacticLat < 0.15 && Math.random() < 0.4) {
            // Shift toward galactic plane for concentration
            faintPos[i3 + 1] *= 0.3;
        }

        const b = 0.3 + Math.random() * 0.4;
        const colorRand = Math.random();
        if (colorRand < 0.08) {
            faintCol[i3] = b * 0.85; faintCol[i3+1] = b * 0.9; faintCol[i3+2] = b * 1.1;
        } else if (colorRand < 0.12) {
            faintCol[i3] = b * 1.1; faintCol[i3+1] = b * 0.85; faintCol[i3+2] = b * 0.7;
        } else {
            faintCol[i3] = b; faintCol[i3+1] = b; faintCol[i3+2] = b;
        }
    }
    faintGeo.setAttribute('position', new THREE.BufferAttribute(faintPos, 3));
    faintGeo.setAttribute('color', new THREE.BufferAttribute(faintCol, 3));
    const faintMat = new THREE.PointsMaterial({
        size: 1,
        vertexColors: true,
        transparent: true,
        opacity: 0.7,
        sizeAttenuation: false
    });
    scene.add(new THREE.Points(faintGeo, faintMat));

    // Layer 2: Bright prominent stars
    const brightCount = 3000;
    const brightGeo = new THREE.BufferGeometry();
    const brightPos = new Float32Array(brightCount * 3);
    const brightCol = new Float32Array(brightCount * 3);

    for (let i = 0; i < brightCount; i++) {
        const i3 = i * 3;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 7500 + Math.random() * 3000;
        brightPos[i3] = r * Math.sin(phi) * Math.cos(theta);
        brightPos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        brightPos[i3 + 2] = r * Math.cos(phi);

        const colorRand = Math.random();
        if (colorRand < 0.15) { // Blue-white (O/B type)
            brightCol[i3] = 0.75; brightCol[i3+1] = 0.85; brightCol[i3+2] = 1.0;
        } else if (colorRand < 0.25) { // Red giant (M type)
            brightCol[i3] = 1.0; brightCol[i3+1] = 0.6; brightCol[i3+2] = 0.35;
        } else if (colorRand < 0.4) { // Yellow (G type, like Sun)
            brightCol[i3] = 1.0; brightCol[i3+1] = 0.95; brightCol[i3+2] = 0.8;
        } else { // White (A/F type)
            brightCol[i3] = 0.95; brightCol[i3+1] = 0.95; brightCol[i3+2] = 1.0;
        }
    }
    brightGeo.setAttribute('position', new THREE.BufferAttribute(brightPos, 3));
    brightGeo.setAttribute('color', new THREE.BufferAttribute(brightCol, 3));
    const brightMat = new THREE.PointsMaterial({
        size: 2.5,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        sizeAttenuation: false
    });
    starField = new THREE.Points(brightGeo, brightMat);
    scene.add(starField);
}

function createSun() {
    const sunRadius = 12;
    // Sun surface with custom shader
    const sunGeo = new THREE.SphereGeometry(sunRadius, 64, 64);
    const sunMat = new THREE.ShaderMaterial({
        uniforms: {
            uTexture: { value: textures.sun },
            uTime: { value: 0 }
        },
        vertexShader: SUN_VERTEX,
        fragmentShader: SUN_FRAGMENT,
        transparent: false
    });
    sun = new THREE.Mesh(sunGeo, sunMat);
    sun.userData = { name: 'Sun', isSun: true };
    scene.add(sun);

    // Corona (Fresnel glow) — subtle, not overwhelming
    const coronaGeo = new THREE.SphereGeometry(sunRadius * 1.1, 64, 64);
    const coronaMat = new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(1.0, 0.7, 0.35) },
            uTime: { value: 0 },
            uIntensity: { value: 0.6 }
        },
        vertexShader: CORONA_VERTEX,
        fragmentShader: CORONA_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    });
    sunCorona = new THREE.Mesh(coronaGeo, coronaMat);
    scene.add(sunCorona);

    // Outer glow sprite — soft, warm halo (not a blown-out blob)
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const gCtx = glowCanvas.getContext('2d');
    const gradient = gCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(255, 220, 150, 0.25)');
    gradient.addColorStop(0.15, 'rgba(255, 180, 80, 0.12)');
    gradient.addColorStop(0.4, 'rgba(255, 120, 40, 0.04)');
    gradient.addColorStop(0.7, 'rgba(255, 80, 20, 0.01)');
    gradient.addColorStop(1, 'rgba(255, 60, 10, 0.0)');
    gCtx.fillStyle = gradient;
    gCtx.fillRect(0, 0, 256, 256);
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    const glowMat = new THREE.SpriteMaterial({
        map: glowTexture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        color: 0xffbb55
    });
    sunGlow = new THREE.Sprite(glowMat);
    sunGlow.scale.set(sunRadius * 4.5, sunRadius * 4.5, 1);
    scene.add(sunGlow);
}

function createPlanets() {
    PLANET_DATA.forEach(data => {
        const planetGroup = new THREE.Group();
        const orbitGroup = new THREE.Group(); // parent for orbital motion

        // Planet sphere
        const geo = new THREE.SphereGeometry(data.radius, 48, 48);
        let mat;

        if (data.key === 'earth') {
            mat = new THREE.MeshStandardMaterial({
                map: textures.earth,
                bumpMap: textures.earthBump,
                bumpScale: 0.05,
                roughnessMap: textures.earthRoughness,
                roughness: 1.0,
                metalness: 0.05
            });
        } else {
            mat = new THREE.MeshStandardMaterial({
                map: textures[data.key],
                metalness: 0.05,
                roughness: 0.85
            });
        }

        const mesh = new THREE.Mesh(geo, mat);
        mesh.userData = { name: data.name, isPlanet: true, data: data };
        // Axial tilt
        mesh.rotation.z = THREE.MathUtils.degToRad(data.axialTilt);
        planetGroup.add(mesh);

        // Earth clouds
        if (data.hasClouds) {
            const cloudGeo = new THREE.SphereGeometry(data.radius * 1.01, 48, 48);
            const cloudMat = new THREE.MeshStandardMaterial({
                map: textures.earthClouds,
                transparent: true,
                opacity: 0.8,
                depthWrite: false,
                metalness: 0,
                roughness: 1
            });
            const clouds = new THREE.Mesh(cloudGeo, cloudMat);
            clouds.rotation.z = THREE.MathUtils.degToRad(data.axialTilt);
            planetGroup.add(clouds);
            mesh.userData.clouds = clouds;
        }

        // Earth night lights
        if (data.hasNightLights) {
            const nightGeo = new THREE.SphereGeometry(data.radius * 1.002, 48, 48);
            const nightMat = new THREE.MeshBasicMaterial({
                map: textures.earthNight,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                opacity: 0.9
            });
            const nightMesh = new THREE.Mesh(nightGeo, nightMat);
            nightMesh.rotation.z = THREE.MathUtils.degToRad(data.axialTilt);
            planetGroup.add(nightMesh);
            mesh.userData.nightLights = nightMesh;
        }

        // Atmosphere glow
        if (data.atmosphere) {
            const atmoGeo = new THREE.SphereGeometry(data.radius * data.atmosphere.scale, 48, 48);
            const atmoMat = new THREE.ShaderMaterial({
                uniforms: {
                    uColor: { value: new THREE.Color(data.atmosphere.color) },
                    uIntensity: { value: data.atmosphere.opacity * 10 }
                },
                vertexShader: ATMOSPHERE_VERTEX,
                fragmentShader: ATMOSPHERE_FRAGMENT,
                transparent: true,
                blending: THREE.AdditiveBlending,
                side: THREE.BackSide,
                depthWrite: false
            });
            const atmo = new THREE.Mesh(atmoGeo, atmoMat);
            planetGroup.add(atmo);
        }

        // Rings
        if (data.hasRings) {
            const ringInner = data.radius * data.ringInner;
            const ringOuter = data.radius * data.ringOuter;
            const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 128, 1);
            // Fix ring UVs for proper texture mapping
            const uvs = ringGeo.attributes.uv;
            const pos = ringGeo.attributes.position;
            for (let i = 0; i < uvs.count; i++) {
                const x = pos.getX(i);
                const y = pos.getY(i);
                const dist = Math.sqrt(x * x + y * y);
                uvs.setXY(i, (dist - ringInner) / (ringOuter - ringInner), 0.5);
            }

            let ringMat;
            if (data.key === 'saturn') {
                ringMat = new THREE.MeshBasicMaterial({
                    map: textures.saturnRing,
                    transparent: true,
                    side: THREE.DoubleSide,
                    depthWrite: false,
                    opacity: 0.9
                });
            } else {
                // Uranus rings - thin and dark
                ringMat = new THREE.MeshBasicMaterial({
                    color: new THREE.Color(data.ringColor[0]/255, data.ringColor[1]/255, data.ringColor[2]/255),
                    transparent: true,
                    side: THREE.DoubleSide,
                    depthWrite: false,
                    opacity: data.ringOpacity || 0.2
                });
            }
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            // Apply axial tilt to rings too
            const ringPivot = new THREE.Group();
            ringPivot.rotation.z = THREE.MathUtils.degToRad(data.axialTilt);
            ringPivot.add(ring);
            planetGroup.add(ringPivot);
        }

        // Moons
        const moonMeshes = [];
        if (data.moons) {
            data.moons.forEach(moonData => {
                const moonGroup = new THREE.Group();
                const moonGeo = new THREE.SphereGeometry(moonData.radius, 24, 24);
                const moonMat = new THREE.MeshStandardMaterial({
                    map: textures[moonData.key] || textures.rockyMoon1,
                    metalness: 0.05,
                    roughness: 0.9
                });
                const moonMesh = new THREE.Mesh(moonGeo, moonMat);
                moonMesh.userData = { name: moonData.name, isMoon: true, parentPlanet: data.name };
                moonGroup.add(moonMesh);
                planetGroup.add(moonGroup);
                const moonObj = {
                    mesh: moonMesh,
                    group: moonGroup,
                    data: moonData,
                    angle: Math.random() * Math.PI * 2
                };
                moonMeshes.push(moonObj);
                allMoonMeshes.push(moonObj);
            });
        }

        // Position in orbit
        const angle = Math.random() * Math.PI * 2;
        planetGroup.position.x = Math.cos(angle) * data.distance;
        planetGroup.position.z = Math.sin(angle) * data.distance;

        scene.add(planetGroup);

        planets.push({
            mesh: mesh,
            group: planetGroup,
            data: data,
            angle: angle,
            moons: moonMeshes
        });
    });
}

function createAsteroidBelt() {
    const asteroidCount = 4000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(asteroidCount * 3);
    const colors = new Float32Array(asteroidCount * 3);
    const sizes = new Float32Array(asteroidCount);

    const innerRadius = 2.2 * AU;
    const outerRadius = 3.3 * AU;

    for (let i = 0; i < asteroidCount; i++) {
        const i3 = i * 3;
        const angle = Math.random() * Math.PI * 2;
        const r = innerRadius + Math.random() * (outerRadius - innerRadius);
        const y = (Math.random() - 0.5) * 5;
        positions[i3] = Math.cos(angle) * r;
        positions[i3 + 1] = y;
        positions[i3 + 2] = Math.sin(angle) * r;

        const grey = 0.3 + Math.random() * 0.3;
        colors[i3] = grey;
        colors[i3+1] = grey * 0.95;
        colors[i3+2] = grey * 0.9;
        sizes[i] = 0.5 + Math.random() * 1.5;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.PointsMaterial({
        size: 0.4,
        vertexColors: true,
        transparent: true,
        opacity: 0.6,
        sizeAttenuation: true
    });

    asteroidBelt = new THREE.Points(geo, mat);
    scene.add(asteroidBelt);
}

function createKuiperBelt() {
    const count = 3000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const innerR = 35 * AU;
    const outerR = 50 * AU;

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const angle = Math.random() * Math.PI * 2;
        const r = innerR + Math.random() * (outerR - innerR);
        const y = (Math.random() - 0.5) * 15;
        positions[i3] = Math.cos(angle) * r;
        positions[i3 + 1] = y;
        positions[i3 + 2] = Math.sin(angle) * r;

        const grey = 0.2 + Math.random() * 0.2;
        colors[i3] = grey;
        colors[i3+1] = grey;
        colors[i3+2] = grey + 0.05;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 0.3,
        vertexColors: true,
        transparent: true,
        opacity: 0.4,
        sizeAttenuation: true
    });

    kuiperBelt = new THREE.Points(geo, mat);
    scene.add(kuiperBelt);
}

function createOrbitLines() {
    PLANET_DATA.forEach(data => {
        const points = [];
        const segments = 256;
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            // Elliptical orbit approximation
            const a = data.distance;
            const b = a * Math.sqrt(1 - data.eccentricity * data.eccentricity);
            points.push(new THREE.Vector3(
                Math.cos(angle) * a,
                0,
                Math.sin(angle) * b
            ));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({
            color: data.color,
            transparent: true,
            opacity: 0.1
        });
        const line = new THREE.Line(geo, mat);
        scene.add(line);
        orbitLines.push(line);
    });
}

function createLabels() {
    const container = document.getElementById('labels-container');
    // Sun label
    const sunLabel = document.createElement('div');
    sunLabel.className = 'planet-label sun-label';
    sunLabel.textContent = 'Sun';
    sunLabel.dataset.body = 'Sun';
    container.appendChild(sunLabel);
    labelElements.push({ element: sunLabel, getPosition: () => new THREE.Vector3(0, 15, 0) });

    PLANET_DATA.forEach((data, idx) => {
        const label = document.createElement('div');
        label.className = 'planet-label';
        label.textContent = data.name;
        label.dataset.body = data.name;
        container.appendChild(label);
        labelElements.push({
            element: label,
            getPosition: () => {
                const p = planets[idx].group.position.clone();
                p.y += data.radius + 1.5;
                return p;
            }
        });
    });
}

function buildPlanetList() {
    const list = document.getElementById('planet-list');
    // Sun
    const sunItem = document.createElement('div');
    sunItem.className = 'planet-item';
    sunItem.innerHTML = `<span class="planet-dot" style="background: #ffaa44"></span> Sun`;
    sunItem.addEventListener('click', () => selectBody('Sun'));
    list.appendChild(sunItem);

    PLANET_DATA.forEach(data => {
        const item = document.createElement('div');
        item.className = 'planet-item';
        const color = '#' + data.color.toString(16).padStart(6, '0');
        item.innerHTML = `<span class="planet-dot" style="background: ${color}"></span> ${data.name}`;
        item.addEventListener('click', () => selectBody(data.name));
        list.appendChild(item);
    });
}

// ============================================================
// ANIMATION
// ============================================================
function animate() {
    requestAnimationFrame(animate);

    const rawDelta = clock.getDelta();
    const delta = isPaused ? 0 : rawDelta * timeScale;
    // 1 second = 1 Earth day at timeScale=1
    elapsedDays += delta;

    updateSun(delta);
    updatePlanets(delta);
    updateMoons(delta);
    updateCamera();
    updateLabels();
    updateTimeDisplay();

    controls.update();
    composer.render();
}

function updateSun(delta) {
    if (sun && sun.material.uniforms) {
        sun.material.uniforms.uTime.value += delta * 0.5;
    }
    if (sunCorona && sunCorona.material.uniforms) {
        sunCorona.material.uniforms.uTime.value += delta * 0.5;
    }
    // Slow rotation
    if (sun) sun.rotation.y += delta * 0.01;
}

function updatePlanets(delta) {
    planets.forEach(planet => {
        const data = planet.data;
        // Orbital motion
        const orbitalSpeed = (2 * Math.PI) / (data.orbitalPeriod * 365);
        planet.angle += orbitalSpeed * delta;
        // Elliptical orbit
        const a = data.distance;
        const e = data.eccentricity;
        const b = a * Math.sqrt(1 - e * e);
        planet.group.position.x = Math.cos(planet.angle) * a;
        planet.group.position.z = Math.sin(planet.angle) * b;

        // Axial rotation
        const rotSpeed = (2 * Math.PI) / Math.abs(data.rotationPeriod);
        const rotDir = data.rotationPeriod < 0 ? -1 : 1;
        planet.mesh.rotation.y += rotSpeed * delta * rotDir * 0.05;

        // Cloud rotation (slightly different speed)
        if (planet.mesh.userData.clouds) {
            planet.mesh.userData.clouds.rotation.y += rotSpeed * delta * 0.065;
        }
        if (planet.mesh.userData.nightLights) {
            planet.mesh.userData.nightLights.rotation.y = planet.mesh.rotation.y;
        }
    });
}

function updateMoons(delta) {
    allMoonMeshes.forEach(moon => {
        const orbitalSpeed = (2 * Math.PI) / (Math.abs(moon.data.orbitalPeriod));
        const dir = moon.data.orbitalPeriod < 0 ? -1 : 1;
        moon.angle += orbitalSpeed * delta * 0.1 * dir;
        const d = moon.data.distance;
        moon.mesh.position.x = Math.cos(moon.angle) * d;
        moon.mesh.position.z = Math.sin(moon.angle) * d;
        moon.mesh.rotation.y += delta * 0.02;
    });
}

function updateCamera() {
    if (isFollowing && followTarget) {
        let targetPos;
        if (followTarget === 'Sun') {
            targetPos = new THREE.Vector3(0, 0, 0);
        } else {
            const planet = planets.find(p => p.data.name === followTarget);
            if (planet) {
                targetPos = planet.group.position.clone();
            }
        }
        if (targetPos) {
            cameraTargetSmooth.lerp(targetPos, 0.03);
            controls.target.copy(cameraTargetSmooth);
        }
    }
}

function updateLabels() {
    if (!showLabels) {
        labelElements.forEach(l => l.element.style.display = 'none');
        return;
    }
    const halfW = window.innerWidth / 2;
    const halfH = window.innerHeight / 2;

    labelElements.forEach(label => {
        const pos = label.getPosition();
        const projected = pos.clone().project(camera);

        if (projected.z > 1 || projected.z < -1) {
            label.element.style.display = 'none';
            return;
        }

        const x = (projected.x * halfW) + halfW;
        const y = -(projected.y * halfH) + halfH;

        label.element.style.display = 'block';
        label.element.style.left = x + 'px';
        label.element.style.top = y + 'px';

        // Fade based on distance
        const camDist = camera.position.distanceTo(pos);
        const opacity = Math.min(1, Math.max(0.2, 1 - camDist / 5000));
        label.element.style.opacity = opacity;
    });
}

function updateTimeDisplay() {
    const years = Math.floor(elapsedDays / 365.25);
    const days = Math.floor(elapsedDays % 365.25);
    document.getElementById('time-display').textContent =
        `Year ${years}, Day ${days} | Speed: ${timeScale.toFixed(1)}x`;
}

// ============================================================
// INTERACTION
// ============================================================
function selectBody(name) {
    selectedBody = name;
    isFollowing = true;
    followTarget = name;

    let targetPos;
    let viewDist;

    if (name === 'Sun') {
        targetPos = new THREE.Vector3(0, 0, 0);
        viewDist = 50;
        showInfoPanel(SUN_INFO);
    } else {
        const planet = planets.find(p => p.data.name === name);
        if (planet) {
            targetPos = planet.group.position.clone();
            viewDist = planet.data.radius * 6 + 5;
            showInfoPanel(planet.data);
        }
    }

    if (targetPos) {
        cameraTargetSmooth.copy(controls.target);
        // Animate camera position
        const dir = camera.position.clone().sub(targetPos).normalize();
        const newCamPos = targetPos.clone().add(dir.multiplyScalar(viewDist));
        newCamPos.y = Math.max(newCamPos.y, viewDist * 0.3);
        animateCamera(newCamPos, targetPos);
    }

    // Highlight active in planet list
    document.querySelectorAll('.planet-item').forEach(item => {
        item.classList.remove('active');
        if (item.textContent.trim().includes(name)) {
            item.classList.add('active');
        }
    });
}

function animateCamera(targetPosition, lookAt) {
    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();
    const duration = 1500;
    const startTime = performance.now();

    function step(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        camera.position.lerpVectors(startPos, targetPosition, ease);
        controls.target.lerpVectors(startTarget, lookAt, ease);
        cameraTargetSmooth.copy(controls.target);

        if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function showInfoPanel(bodyData) {
    const panel = document.getElementById('info-panel');
    const info = bodyData.info;
    panel.classList.add('visible');

    document.getElementById('info-name').textContent = bodyData.name;
    document.getElementById('info-type').textContent = bodyData.type;
    document.getElementById('info-desc').textContent = info.desc;

    const details = document.getElementById('info-details');
    details.innerHTML = `
        <div class="info-row"><span class="info-label">Diameter</span><span class="info-value">${info.diameter}</span></div>
        <div class="info-row"><span class="info-label">Mass</span><span class="info-value">${info.mass}</span></div>
        <div class="info-row"><span class="info-label">Surface Gravity</span><span class="info-value">${info.gravity}</span></div>
        <div class="info-row"><span class="info-label">Distance from Sun</span><span class="info-value">${info.distFromSun}</span></div>
        <div class="info-row"><span class="info-label">Orbital Period</span><span class="info-value">${info.orbitalPeriodStr}</span></div>
        <div class="info-row"><span class="info-label">Day Length</span><span class="info-value">${info.dayLength}</span></div>
        <div class="info-row"><span class="info-label">Temperature</span><span class="info-value">${info.temperature}</span></div>
        <div class="info-row"><span class="info-label">Known Moons</span><span class="info-value">${info.moons}</span></div>
    `;
}

function hideInfoPanel() {
    document.getElementById('info-panel').classList.remove('visible');
    selectedBody = null;
    isFollowing = false;
    followTarget = null;
    document.querySelectorAll('.planet-item').forEach(item => item.classList.remove('active'));
}

// ============================================================
// EVENT LISTENERS
// ============================================================
function setupEventListeners() {
    // Window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    });

    // Click to select planet
    renderer.domElement.addEventListener('click', (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const clickables = [sun, ...planets.map(p => p.mesh), ...allMoonMeshes.map(m => m.mesh)];
        const intersects = raycaster.intersectObjects(clickables);

        if (intersects.length > 0) {
            const obj = intersects[0].object;
            if (obj.userData.isSun) {
                selectBody('Sun');
            } else if (obj.userData.isPlanet) {
                selectBody(obj.userData.name);
            } else if (obj.userData.isMoon) {
                selectBody(obj.userData.parentPlanet);
            }
        }
    });

    // Label clicks
    document.getElementById('labels-container').addEventListener('click', (e) => {
        if (e.target.classList.contains('planet-label')) {
            selectBody(e.target.dataset.body);
        }
    });

    // Close info panel
    document.getElementById('close-info').addEventListener('click', hideInfoPanel);

    // Speed controls
    document.getElementById('btn-slower').addEventListener('click', () => {
        timeScale = Math.max(0.1, timeScale / 2);
        updateSpeedSlider();
    });
    document.getElementById('btn-faster').addEventListener('click', () => {
        timeScale = Math.min(500, timeScale * 2);
        updateSpeedSlider();
    });
    document.getElementById('btn-pause').addEventListener('click', () => {
        isPaused = !isPaused;
        document.getElementById('btn-pause').textContent = isPaused ? '\u25B6' : '\u23F8';
        document.getElementById('btn-pause').title = isPaused ? 'Play' : 'Pause';
    });

    const slider = document.getElementById('speed-slider');
    slider.addEventListener('input', () => {
        timeScale = Math.pow(10, parseFloat(slider.value));
    });

    // Toggle orbits
    document.getElementById('toggle-orbits').addEventListener('change', (e) => {
        showOrbits = e.target.checked;
        orbitLines.forEach(line => line.visible = showOrbits);
    });

    // Toggle labels
    document.getElementById('toggle-labels').addEventListener('change', (e) => {
        showLabels = e.target.checked;
    });

    // Overview button
    document.getElementById('btn-overview').addEventListener('click', () => {
        hideInfoPanel();
        animateCamera(new THREE.Vector3(120, 150, 250), new THREE.Vector3(0, 0, 0));
        isFollowing = false;
    });

    // Inner system button
    document.getElementById('btn-inner').addEventListener('click', () => {
        hideInfoPanel();
        animateCamera(new THREE.Vector3(50, 60, 100), new THREE.Vector3(0, 0, 0));
        isFollowing = false;
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT') return;
        switch(e.key) {
            case ' ':
                e.preventDefault();
                isPaused = !isPaused;
                document.getElementById('btn-pause').textContent = isPaused ? '\u25B6' : '\u23F8';
                break;
            case '+': case '=':
                timeScale = Math.min(500, timeScale * 2);
                updateSpeedSlider();
                break;
            case '-': case '_':
                timeScale = Math.max(0.1, timeScale / 2);
                updateSpeedSlider();
                break;
            case '0': selectBody('Sun'); break;
            case '1': selectBody('Mercury'); break;
            case '2': selectBody('Venus'); break;
            case '3': selectBody('Earth'); break;
            case '4': selectBody('Mars'); break;
            case '5': selectBody('Jupiter'); break;
            case '6': selectBody('Saturn'); break;
            case '7': selectBody('Uranus'); break;
            case '8': selectBody('Neptune'); break;
            case '9': selectBody('Pluto'); break;
            case 'o': case 'O':
                showOrbits = !showOrbits;
                document.getElementById('toggle-orbits').checked = showOrbits;
                orbitLines.forEach(line => line.visible = showOrbits);
                break;
            case 'l': case 'L':
                showLabels = !showLabels;
                document.getElementById('toggle-labels').checked = showLabels;
                break;
            case 'Escape':
                hideInfoPanel();
                break;
            case 'h': case 'H':
                animateCamera(new THREE.Vector3(120, 150, 250), new THREE.Vector3(0, 0, 0));
                isFollowing = false;
                break;
        }
    });
}

function updateSpeedSlider() {
    const slider = document.getElementById('speed-slider');
    slider.value = Math.log10(timeScale);
}

// ============================================================
// START
// ============================================================
init();
