import * as THREE from 'three';

// ============================================================
// SIMPLEX NOISE - 3D Implementation for seamless sphere textures
// ============================================================
const F3 = 1.0 / 3.0;
const G3 = 1.0 / 6.0;
const grad3 = [
    [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
    [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
    [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]
];
let perm = new Uint8Array(512);
let gradP = new Array(512);

function seedNoise(seed) {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    let s = seed;
    for (let i = 255; i > 0; i--) {
        s = (s * 16807 + 11) % 2147483647;
        const j = s % (i + 1);
        [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) {
        perm[i] = p[i & 255];
        gradP[i] = grad3[perm[i] % 12];
    }
}
seedNoise(42);

function dot3(g, x, y, z) { return g[0]*x + g[1]*y + g[2]*z; }

function simplex3(x, y, z) {
    let s = (x + y + z) * F3;
    let i = Math.floor(x + s);
    let j = Math.floor(y + s);
    let k = Math.floor(z + s);
    let t = (i + j + k) * G3;
    let X0 = i - t, Y0 = j - t, Z0 = k - t;
    let x0 = x - X0, y0 = y - Y0, z0 = z - Z0;

    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
        if (y0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=1;k2=0; }
        else if (x0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=0;k2=1; }
        else { i1=0;j1=0;k1=1;i2=1;j2=0;k2=1; }
    } else {
        if (y0 < z0) { i1=0;j1=0;k1=1;i2=0;j2=1;k2=1; }
        else if (x0 < z0) { i1=0;j1=1;k1=0;i2=0;j2=1;k2=1; }
        else { i1=0;j1=1;k1=0;i2=1;j2=1;k2=0; }
    }

    let x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    let x2 = x0 - i2 + 2*G3, y2 = y0 - j2 + 2*G3, z2 = z0 - k2 + 2*G3;
    let x3 = x0 - 1 + 3*G3, y3 = y0 - 1 + 3*G3, z3 = z0 - 1 + 3*G3;

    i &= 255; j &= 255; k &= 255;

    let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
    let t0 = 0.6 - x0*x0 - y0*y0 - z0*z0;
    if (t0 > 0) { t0 *= t0; n0 = t0 * t0 * dot3(gradP[i + perm[j + perm[k]]], x0, y0, z0); }
    let t1 = 0.6 - x1*x1 - y1*y1 - z1*z1;
    if (t1 > 0) { t1 *= t1; n1 = t1 * t1 * dot3(gradP[i+i1 + perm[j+j1 + perm[k+k1]]], x1, y1, z1); }
    let t2 = 0.6 - x2*x2 - y2*y2 - z2*z2;
    if (t2 > 0) { t2 *= t2; n2 = t2 * t2 * dot3(gradP[i+i2 + perm[j+j2 + perm[k+k2]]], x2, y2, z2); }
    let t3 = 0.6 - x3*x3 - y3*y3 - z3*z3;
    if (t3 > 0) { t3 *= t3; n3 = t3 * t3 * dot3(gradP[i+1 + perm[j+1 + perm[k+1]]], x3, y3, z3); }

    return 32 * (n0 + n1 + n2 + n3);
}

// FBM (Fractional Brownian Motion)
function fbm(x, y, z, octaves = 6, lacunarity = 2.0, gain = 0.5) {
    let value = 0, amplitude = 1.0, frequency = 1.0, maxVal = 0;
    for (let i = 0; i < octaves; i++) {
        value += amplitude * simplex3(x * frequency, y * frequency, z * frequency);
        maxVal += amplitude;
        amplitude *= gain;
        frequency *= lacunarity;
    }
    return value / maxVal;
}

// Turbulence (absolute value FBM)
function turbulence(x, y, z, octaves = 6) {
    let value = 0, amplitude = 1.0, frequency = 1.0, maxVal = 0;
    for (let i = 0; i < octaves; i++) {
        value += amplitude * Math.abs(simplex3(x * frequency, y * frequency, z * frequency));
        maxVal += amplitude;
        amplitude *= 0.5;
        frequency *= 2.0;
    }
    return value / maxVal;
}

// Ridge noise
function ridgeNoise(x, y, z, octaves = 6) {
    let value = 0, amplitude = 1.0, frequency = 1.0, maxVal = 0;
    let prev = 1.0;
    for (let i = 0; i < octaves; i++) {
        let n = 1.0 - Math.abs(simplex3(x * frequency, y * frequency, z * frequency));
        n = n * n * prev;
        prev = n;
        value += amplitude * n;
        maxVal += amplitude;
        amplitude *= 0.5;
        frequency *= 2.0;
    }
    return value / maxVal;
}

// UV to 3D spherical point
function uvToSphere(u, v) {
    const theta = u * Math.PI * 2;
    const phi = v * Math.PI;
    return [
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
    ];
}

// Color interpolation
function lerpColor(c1, c2, t) {
    return [
        c1[0] + (c2[0] - c1[0]) * t,
        c1[1] + (c2[1] - c1[1]) * t,
        c1[2] + (c2[2] - c1[2]) * t
    ];
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}

// ============================================================
// TEXTURE GENERATORS
// ============================================================

function createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

function canvasToTexture(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// ----- SUN -----
function generateSunTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(42);
    for (let y = 0; y < size / 2; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / (size / 2);
            const [sx, sy, sz] = uvToSphere(u, v);
            const scale = 4.0;
            let n = fbm(sx * scale, sy * scale, sz * scale, 8, 2.0, 0.6);
            n = n * 0.5 + 0.5;
            const turb = turbulence(sx * 6, sy * 6, sz * 6, 4) * 0.3;
            n = clamp(n + turb, 0, 1);
            // Sunspot-like dark regions
            const spots = fbm(sx * 2 + 100, sy * 2, sz * 2, 4);
            const spotMask = smoothstep(0.3, 0.5, spots) * 0.4;
            n = clamp(n - spotMask, 0, 1);

            const darkRed = [130, 25, 5];
            const orange = [235, 120, 30];
            const yellow = [255, 215, 90];
            const white = [255, 245, 220];
            let color;
            if (n < 0.3) color = lerpColor(darkRed, orange, n / 0.3);
            else if (n < 0.6) color = lerpColor(orange, yellow, (n - 0.3) / 0.3);
            else color = lerpColor(yellow, white, (n - 0.6) / 0.4);

            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(color[0], 0, 255);
            img.data[idx+1] = clamp(color[1], 0, 255);
            img.data[idx+2] = clamp(color[2], 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- MERCURY -----
function generateMercuryTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(101);
    for (let y = 0; y < size / 2; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / (size / 2);
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 5, sy * 5, sz * 5, 6) * 0.5 + 0.5;
            // Craters
            const craterNoise = turbulence(sx * 12, sy * 12, sz * 12, 5);
            const craters = smoothstep(0.4, 0.6, craterNoise) * 0.3;
            const largeFeatures = fbm(sx * 2, sy * 2, sz * 2, 3) * 0.2;
            let brightness = clamp(base - craters + largeFeatures, 0.1, 0.9);
            // Dark brownish-gray (albedo ~0.12, MESSENGER reference)
            const r = brightness * 140 + 35;
            const g = brightness * 128 + 30;
            const b = brightness * 115 + 25;
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r, 0, 255);
            img.data[idx+1] = clamp(g, 0, 255);
            img.data[idx+2] = clamp(b, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- VENUS -----
function generateVenusTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(202);
    for (let y = 0; y < size / 2; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / (size / 2);
            const [sx, sy, sz] = uvToSphere(u, v);
            // Dense atmosphere - swirling cloud patterns
            const warpX = fbm(sx * 3, sy * 3, sz * 3, 4) * 0.8;
            const warpZ = fbm(sx * 3 + 50, sy * 3, sz * 3 + 50, 4) * 0.8;
            const n = fbm(sx * 4 + warpX, sy * 4, sz * 4 + warpZ, 6) * 0.5 + 0.5;
            const bands = Math.sin(v * Math.PI * 6 + n * 3) * 0.15;
            const brightness = clamp(n + bands, 0, 1);
            // Yellowish-tan palette
            const r = 200 + brightness * 55;
            const g = 170 + brightness * 50;
            const b = 100 + brightness * 40;
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r, 0, 255);
            img.data[idx+1] = clamp(g, 0, 255);
            img.data[idx+2] = clamp(b, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- EARTH -----
function generateEarthTexture(size = 2048) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(303);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            // Continent shapes using multi-scale noise
            const continent = fbm(sx * 2.5, sy * 2.5, sz * 2.5, 6, 2.2, 0.55);
            const detail = fbm(sx * 8, sy * 8, sz * 8, 4) * 0.15;
            let elevation = continent + detail;
            // Latitude for ice caps
            const lat = Math.abs(v - 0.5) * 2;
            const iceThreshold = 0.82;
            const isIce = lat > iceThreshold;
            // Sea level
            const seaLevel = -0.02;
            let r, g, b;
            if (isIce) {
                r = 235 + Math.random() * 15;
                g = 240 + Math.random() * 10;
                b = 245 + Math.random() * 10;
            } else if (elevation < seaLevel) {
                // Ocean - depth-based coloring
                const depth = smoothstep(seaLevel, seaLevel - 0.4, elevation);
                const shallow = [25, 95, 165];
                const deep = [8, 25, 65];
                const col = lerpColor(shallow, deep, depth);
                r = col[0]; g = col[1]; b = col[2];
                // Coastal shallows
                if (elevation > seaLevel - 0.05) {
                    const coastal = smoothstep(seaLevel - 0.05, seaLevel, elevation);
                    r = r + coastal * 30;
                    g = g + coastal * 50;
                    b = b + coastal * 20;
                }
            } else {
                // Land
                const height = smoothstep(seaLevel, 0.5, elevation);
                const beach = [210, 195, 140];
                const lowland = [50, 130, 50];
                const highland = [90, 110, 40];
                const mountain = [140, 120, 90];
                const snow = [240, 240, 245];
                let col;
                if (height < 0.02) col = lerpColor(beach, lowland, height / 0.02);
                else if (height < 0.25) col = lerpColor(lowland, highland, (height - 0.02) / 0.23);
                else if (height < 0.6) col = lerpColor(highland, mountain, (height - 0.25) / 0.35);
                else col = lerpColor(mountain, snow, (height - 0.6) / 0.4);
                // Desert zones near equator in certain areas
                const desertNoise = fbm(sx * 3 + 200, sy * 3, sz * 3, 3);
                const nearEquator = 1 - smoothstep(0.0, 0.35, Math.abs(v - 0.5) * 2);
                if (desertNoise > 0.1 && nearEquator > 0.3 && height < 0.4 && height > 0.02) {
                    const desertMix = smoothstep(0.1, 0.3, desertNoise) * nearEquator * 0.7;
                    const desert = [210, 185, 120];
                    col = lerpColor(col, desert, desertMix);
                }
                r = col[0]; g = col[1]; b = col[2];
                // Transition to ice near poles
                if (lat > 0.7) {
                    const iceMix = smoothstep(0.7, iceThreshold, lat);
                    r = r + (240 - r) * iceMix;
                    g = g + (245 - g) * iceMix;
                    b = b + (250 - b) * iceMix;
                }
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r, 0, 255);
            img.data[idx+1] = clamp(g, 0, 255);
            img.data[idx+2] = clamp(b, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

function generateEarthClouds(size = 2048) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(304);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const warp = fbm(sx * 2 + 77, sy * 2, sz * 2, 3) * 0.5;
            const n = fbm(sx * 4 + warp, sy * 4, sz * 4 + warp, 6, 2.0, 0.55);
            let cloud = smoothstep(-0.05, 0.25, n);
            // More clouds near equator and mid-latitudes
            const lat = Math.abs(v - 0.5) * 2;
            const latMod = 1.0 - smoothstep(0.7, 1.0, lat) * 0.5;
            cloud *= latMod;
            const alpha = clamp(cloud * 255, 0, 255);
            const idx = (y * size + x) * 4;
            img.data[idx] = 255;
            img.data[idx+1] = 255;
            img.data[idx+2] = 255;
            img.data[idx+3] = alpha;
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function generateEarthNightLights(size = 2048) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(303); // same seed as earth for matching continents
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const continent = fbm(sx * 2.5, sy * 2.5, sz * 2.5, 6, 2.2, 0.55);
            const detail = fbm(sx * 8, sy * 8, sz * 8, 4) * 0.15;
            const elevation = continent + detail;
            const seaLevel = -0.02;
            const lat = Math.abs(v - 0.5) * 2;
            let brightness = 0;
            if (elevation >= seaLevel && lat < 0.8) {
                // City lights on land - clustered
                const cityNoise = fbm(sx * 15, sy * 15, sz * 15, 4);
                const density = smoothstep(0.0, 0.3, cityNoise);
                const clusters = turbulence(sx * 30, sy * 30, sz * 30, 3);
                brightness = density * smoothstep(0.3, 0.7, clusters);
                // More lights in mid-latitudes
                const latFactor = 1.0 - smoothstep(0.2, 0.65, lat);
                brightness *= (0.3 + latFactor * 0.7);
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(brightness * 255, 0, 255);
            img.data[idx+1] = clamp(brightness * 200, 0, 255);
            img.data[idx+2] = clamp(brightness * 100, 0, 255);
            img.data[idx+3] = clamp(brightness * 255, 0, 255);
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// ----- MARS -----
function generateMarsTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(404);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 4, sy * 4, sz * 4, 6) * 0.5 + 0.5;
            const detail = turbulence(sx * 10, sy * 10, sz * 10, 4) * 0.2;
            const darkRegions = fbm(sx * 2, sy * 2, sz * 2, 3);
            const darkMask = smoothstep(-0.1, 0.2, darkRegions) * 0.35;
            let elevation = base + detail - darkMask;
            // Olympus Mons-like feature
            const mons = simplex3(sx * 1.5 + 3, sy * 1.5, sz * 1.5);
            if (mons > 0.5) elevation += (mons - 0.5) * 0.3;
            // Polar caps
            const lat = Math.abs(v - 0.5) * 2;
            const isPolar = lat > 0.85;
            let r, g, b;
            if (isPolar) {
                const iceMix = smoothstep(0.85, 0.95, lat);
                const base_r = 180 + elevation * 60;
                const base_g = 100 + elevation * 50;
                const base_b = 60 + elevation * 30;
                r = base_r + (230 - base_r) * iceMix;
                g = base_g + (225 - base_g) * iceMix;
                b = base_b + (220 - base_b) * iceMix;
            } else {
                const dusty = [193, 120, 72];
                const dark = [130, 82, 52];
                const bright = [210, 162, 108];
                let col;
                if (elevation < 0.35) col = lerpColor(dark, dusty, elevation / 0.35);
                else col = lerpColor(dusty, bright, (elevation - 0.35) / 0.65);
                r = col[0]; g = col[1]; b = col[2];
            }
            // Valles Marineris-like canyon feature
            const canyon = fbm(sx * 3 + 10, sy * 3 + 10, sz * 3, 4);
            if (canyon < -0.2 && lat < 0.4 && v > 0.35 && v < 0.65) {
                const depth = smoothstep(-0.2, -0.4, canyon);
                r *= (1 - depth * 0.4);
                g *= (1 - depth * 0.4);
                b *= (1 - depth * 0.3);
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r, 0, 255);
            img.data[idx+1] = clamp(g, 0, 255);
            img.data[idx+2] = clamp(b, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- JUPITER -----
function generateJupiterTexture(size = 2048) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(505);
    const halfH = size / 2;
    // Jupiter band colors (muted, Cassini/Hubble true-color reference)
    const bandColors = [
        [205, 185, 155], // light zone (cream)
        [175, 145, 105], // dark belt (tan-brown)
        [215, 198, 170], // light zone
        [165, 135, 98],  // dark belt
        [225, 210, 182], // equatorial zone (brightest)
        [180, 148, 108], // dark belt
        [210, 190, 158], // light zone
        [160, 130, 95],  // dark belt
        [200, 178, 148], // light zone
        [170, 140, 102], // dark belt
    ];
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            // Horizontal bands with turbulence
            const bandFreq = 10;
            const turb = fbm(sx * 6, sy * 3, sz * 6, 5, 2.0, 0.5) * 0.15;
            const bandPos = (v + turb) * bandFreq;
            const bandIdx = Math.floor(Math.abs(bandPos)) % bandColors.length;
            const nextIdx = (bandIdx + 1) % bandColors.length;
            const bandFrac = bandPos - Math.floor(bandPos);
            const smoothFrac = smoothstep(0.3, 0.7, bandFrac);
            let color = lerpColor(bandColors[bandIdx], bandColors[nextIdx], smoothFrac);
            // Add turbulence detail
            const detail = fbm(sx * 12, sy * 8, sz * 12, 4) * 0.08;
            color[0] = clamp(color[0] + detail * 255, 0, 255);
            color[1] = clamp(color[1] + detail * 255, 0, 255);
            color[2] = clamp(color[2] + detail * 255, 0, 255);
            // Great Red Spot (roughly at 22 south, specific longitude)
            const spotLat = 0.62; // slightly south of equator
            const spotLon = 0.3;
            const spotRadX = 0.06;
            const spotRadY = 0.035;
            const dx = (u - spotLon) / spotRadX;
            const dy = (v - spotLat) / spotRadY;
            const spotDist = Math.sqrt(dx * dx + dy * dy);
            if (spotDist < 1.0) {
                const spotMix = smoothstep(1.0, 0.3, spotDist);
                const swirl = Math.atan2(dy, dx) + spotDist * 3;
                const swirlN = simplex3(Math.cos(swirl) * 2, Math.sin(swirl) * 2, spotDist * 5) * 0.3;
                // Great Red Spot: salmon/terracotta, not fire-engine red
                const spotColor = [195 + swirlN * 30, 110 + swirlN * 25, 75 + swirlN * 15];
                color = lerpColor(color, spotColor, spotMix);
            }
            // Swirling storms
            const storms = turbulence(sx * 8 + 50, sy * 4, sz * 8, 3);
            if (storms > 0.6) {
                const stormMix = smoothstep(0.6, 0.8, storms) * 0.2;
                color[0] = clamp(color[0] + stormMix * 60, 0, 255);
                color[1] = clamp(color[1] + stormMix * 50, 0, 255);
                color[2] = clamp(color[2] + stormMix * 30, 0, 255);
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(color[0], 0, 255);
            img.data[idx+1] = clamp(color[1], 0, 255);
            img.data[idx+2] = clamp(color[2], 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- SATURN -----
function generateSaturnTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(606);
    const halfH = size / 2;
    // Saturn: pale gold/butter yellow bands (Cassini reference)
    const bandColors = [
        [224, 209, 145],
        [208, 193, 138],
        [232, 218, 158],
        [198, 182, 128],
        [228, 214, 150],
        [212, 198, 142],
        [220, 206, 148],
        [202, 188, 132],
    ];
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const turb = fbm(sx * 5, sy * 3, sz * 5, 4) * 0.1;
            const bandPos = (v + turb) * 8;
            const bandIdx = Math.floor(Math.abs(bandPos)) % bandColors.length;
            const nextIdx = (bandIdx + 1) % bandColors.length;
            const bandFrac = smoothstep(0.25, 0.75, bandPos - Math.floor(bandPos));
            let color = lerpColor(bandColors[bandIdx], bandColors[nextIdx], bandFrac);
            const detail = fbm(sx * 10, sy * 6, sz * 10, 4) * 0.05;
            color[0] = clamp(color[0] + detail * 200, 0, 255);
            color[1] = clamp(color[1] + detail * 200, 0, 255);
            color[2] = clamp(color[2] + detail * 100, 0, 255);
            // Slight polar darkening
            const lat = Math.abs(v - 0.5) * 2;
            if (lat > 0.7) {
                const darkening = smoothstep(0.7, 1.0, lat) * 0.25;
                color[0] *= (1 - darkening);
                color[1] *= (1 - darkening);
                color[2] *= (1 - darkening * 0.8);
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(color[0], 0, 255);
            img.data[idx+1] = clamp(color[1], 0, 255);
            img.data[idx+2] = clamp(color[2], 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- SATURN RINGS (Cassini true-color reference) -----
function generateSaturnRingTexture(size = 1024) {
    const canvas = createCanvas(size, 64);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, 64);
    seedNoise(607);
    for (let x = 0; x < size; x++) {
        const t = x / size; // 0 = inner, 1 = outer
        let opacity = 0;
        let r = 200, g = 192, b = 168;
        // D ring (very faint, innermost)
        if (t > 0.05 && t < 0.12) {
            opacity = 0.08;
            r = 140; g = 135; b = 120;
        }
        // C ring (semi-transparent, grayish — "crepe ring")
        if (t > 0.12 && t < 0.28) {
            const local = (t - 0.12) / 0.16;
            opacity = 0.2 + Math.sin(local * Math.PI) * 0.15;
            // Cassini: grayish-blue tint
            r = 139; g = 139; b = 145;
            const fine = simplex3(t * 100, 0, 0) * 0.05;
            opacity += fine;
        }
        // B ring (brightest, most opaque — cream/off-white ice)
        if (t > 0.28 && t < 0.55) {
            const local = (t - 0.28) / 0.27;
            opacity = 0.75 + Math.sin(local * Math.PI) * 0.2;
            // Cassini: cream to off-white
            const variation = simplex3(t * 60, 0, 0) * 0.06;
            r = clamp(212 + variation * 200, 180, 240);
            g = clamp(200 + variation * 180, 170, 230);
            b = clamp(168 + variation * 100, 140, 200);
            // Fine density structure
            const fine = Math.sin(t * 500) * 0.04 + simplex3(t * 250, 0, 0) * 0.06;
            opacity = clamp(opacity + fine, 0.3, 0.95);
        }
        // Cassini Division (dark gap — very transparent)
        if (t > 0.55 && t < 0.61) {
            const edgeFade = Math.min(
                smoothstep(0.55, 0.56, t),
                smoothstep(0.61, 0.60, t)
            );
            opacity = 0.04 * edgeFade;
            r = 60; g = 55; b = 50;
        }
        // A ring (moderate brightness)
        if (t > 0.61 && t < 0.82) {
            const local = (t - 0.61) / 0.21;
            opacity = 0.45 + Math.sin(local * Math.PI) * 0.2;
            // Slightly less bright than B ring
            r = 200; g = 192; b = 160;
            const fine = Math.sin(t * 350) * 0.04 + simplex3(t * 180, 0, 0) * 0.05;
            opacity = clamp(opacity + fine, 0.15, 0.7);
            // Encke Gap (thin dark gap within A ring)
            if (t > 0.725 && t < 0.732) {
                opacity = 0.04;
                r = 50; g = 48; b = 45;
            }
            // Keeler Gap (very thin, near outer edge)
            if (t > 0.805 && t < 0.81) {
                opacity = 0.03;
            }
        }
        // F ring (thin, bright, outermost main ring)
        if (t > 0.86 && t < 0.88) {
            const local = (t - 0.86) / 0.02;
            opacity = 0.35 * Math.sin(local * Math.PI);
            r = 220; g = 210; b = 180;
        }
        opacity = clamp(opacity, 0, 1);
        for (let y = 0; y < 64; y++) {
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r, 0, 255);
            img.data[idx+1] = clamp(g, 0, 255);
            img.data[idx+2] = clamp(b, 0, 255);
            img.data[idx+3] = clamp(opacity * 255, 0, 255);
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// ----- URANUS -----
function generateUranusTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(707);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 3, sy * 3, sz * 3, 4) * 0.15;
            const bands = Math.sin(v * Math.PI * 8) * 0.04;
            const n = 0.5 + base + bands;
            // Uranus pale cyan palette (Voyager 2: nearly featureless, pale cyan-blue)
            const r = 155 + n * 30;
            const g = 205 + n * 20;
            const b = 215 + n * 15;
            // Subtle polar brightening
            const lat = Math.abs(v - 0.5) * 2;
            const polar = smoothstep(0.6, 1.0, lat) * 20;
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r + polar, 0, 255);
            img.data[idx+1] = clamp(g + polar * 0.5, 0, 255);
            img.data[idx+2] = clamp(b + polar * 0.3, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- NEPTUNE -----
function generateNeptuneTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(808);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 3, sy * 3, sz * 3, 5) * 0.2;
            const bands = Math.sin(v * Math.PI * 6 + base * 2) * 0.06;
            const n = 0.5 + base + bands;
            // Neptune blue palette (Voyager 2 true-color: richer than Uranus, not vivid)
            const r = 55 + n * 35;
            const g = 75 + n * 55;
            const b = 160 + n * 45;
            // Great Dark Spot
            const spotLat = 0.55;
            const spotLon = 0.6;
            const dx = (u - spotLon) / 0.05;
            const dy = (v - spotLat) / 0.03;
            const spotDist = Math.sqrt(dx * dx + dy * dy);
            let fr = r, fg = g, fb = b;
            if (spotDist < 1.0) {
                const spotMix = smoothstep(1.0, 0.2, spotDist) * 0.5;
                fr -= spotMix * 30;
                fg -= spotMix * 40;
                fb -= spotMix * 30;
            }
            // Bright cloud streaks
            const clouds = fbm(sx * 8, sy * 4, sz * 8, 3);
            if (clouds > 0.3) {
                const cloudMix = smoothstep(0.3, 0.6, clouds) * 0.3;
                fr += cloudMix * 80;
                fg += cloudMix * 80;
                fb += cloudMix * 60;
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(fr, 0, 255);
            img.data[idx+1] = clamp(fg, 0, 255);
            img.data[idx+2] = clamp(fb, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- MOON -----
function generateMoonTexture(size = 1024) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(900);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 4, sy * 4, sz * 4, 6) * 0.5 + 0.5;
            const craters = turbulence(sx * 10, sy * 10, sz * 10, 5);
            const craterMask = smoothstep(0.35, 0.55, craters) * 0.25;
            // Maria (dark plains)
            const maria = fbm(sx * 1.5, sy * 1.5, sz * 1.5, 3);
            const mariaMask = smoothstep(0.1, 0.4, maria) * 0.3;
            let brightness = base - craterMask - mariaMask;
            brightness = clamp(brightness, 0.1, 0.9);
            const r = brightness * 180 + 40;
            const g = brightness * 175 + 38;
            const b = brightness * 170 + 36;
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(r, 0, 255);
            img.data[idx+1] = clamp(g, 0, 255);
            img.data[idx+2] = clamp(b, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- PLUTO (New Horizons true-color) -----
function generatePlutoTexture(size = 512) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(1001);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 4, sy * 4, sz * 4, 5) * 0.5 + 0.5;
            const detail = fbm(sx * 8, sy * 8, sz * 8, 3) * 0.1;
            // Tombaugh Regio (heart-shaped bright nitrogen ice plain)
            const heartLon = 0.5, heartLat = 0.45;
            // Two lobes of the heart
            const dx1 = (u - heartLon - 0.03) / 0.08;
            const dy1 = (v - heartLat + 0.01) / 0.09;
            const dx2 = (u - heartLon + 0.03) / 0.08;
            const dy2 = (v - heartLat + 0.01) / 0.09;
            const lobe1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
            const lobe2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
            const heartDist = Math.min(lobe1, lobe2);
            const heartMask = smoothstep(1.1, 0.3, heartDist);
            // Reddish-brown tholin-rich equatorial dark regions
            const lat = Math.abs(v - 0.5) * 2;
            const equatorialDark = smoothstep(0.1, 0.4, 1.0 - lat) * 0.3;
            const tholinNoise = fbm(sx * 3 + 50, sy * 3, sz * 3, 3);
            const tholinMask = smoothstep(-0.1, 0.2, tholinNoise) * equatorialDark;
            // Base brightness — brighter than before, Pluto is surprisingly varied
            let brightness = base * 0.45 + 0.35 + detail;
            // Apply heart (bright cream nitrogen ice)
            brightness += heartMask * 0.35;
            // Apply tholin darkening
            brightness -= tholinMask * 0.2;
            brightness = clamp(brightness, 0.15, 1.0);
            // New Horizons palette:
            // Bright areas (Sputnik Planitia): cream #E8DCC8
            // Mid tones: tan/khaki #C4A882
            // Dark equatorial: reddish-brown #8B6B4A
            const cream = [232, 220, 200];
            const tan = [196, 168, 130];
            const darkBrown = [139, 107, 74];
            let color;
            if (brightness > 0.65) {
                color = lerpColor(tan, cream, (brightness - 0.65) / 0.35);
            } else if (brightness > 0.35) {
                color = lerpColor(darkBrown, tan, (brightness - 0.35) / 0.3);
            } else {
                const veryDark = [95, 70, 50];
                color = lerpColor(veryDark, darkBrown, brightness / 0.35);
            }
            // Add reddish tint to tholin areas
            if (tholinMask > 0.05) {
                color[0] = clamp(color[0] + tholinMask * 40, 0, 255);
                color[1] = clamp(color[1] - tholinMask * 15, 0, 255);
                color[2] = clamp(color[2] - tholinMask * 25, 0, 255);
            }
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(color[0], 0, 255);
            img.data[idx+1] = clamp(color[1], 0, 255);
            img.data[idx+2] = clamp(color[2], 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- IO (Jupiter moon) -----
function generateIoTexture(size = 512) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(1100);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 5, sy * 5, sz * 5, 5) * 0.5 + 0.5;
            const volcanics = turbulence(sx * 8, sy * 8, sz * 8, 4);
            const volcMask = smoothstep(0.5, 0.7, volcanics);
            // Yellow-sulfuric colors with volcanic dark spots
            const r = clamp(200 + base * 55 - volcMask * 80, 0, 255);
            const g = clamp(180 + base * 50 - volcMask * 100, 0, 255);
            const b = clamp(60 + base * 30 + volcMask * 20, 0, 255);
            const idx = (y * size + x) * 4;
            img.data[idx] = r;
            img.data[idx+1] = g;
            img.data[idx+2] = b;
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- EUROPA (Jupiter moon) -----
function generateEuropaTexture(size = 512) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(1101);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 3, sy * 3, sz * 3, 4) * 0.2 + 0.7;
            // Ice cracks
            const crack1 = ridgeNoise(sx * 6, sy * 6, sz * 6, 4);
            const crack2 = ridgeNoise(sx * 10 + 50, sy * 10, sz * 10, 3);
            const cracks = Math.max(crack1, crack2) * 0.3;
            const brightness = clamp(base - cracks * 0.4, 0.3, 1.0);
            // Icy white with brownish cracks
            const r = clamp(brightness * 220 + cracks * 80, 0, 255);
            const g = clamp(brightness * 215 + cracks * 40, 0, 255);
            const b = clamp(brightness * 230 + cracks * 10, 0, 255);
            const idx = (y * size + x) * 4;
            img.data[idx] = r;
            img.data[idx+1] = g;
            img.data[idx+2] = b;
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- TITAN (Saturn moon) -----
function generateTitanTexture(size = 512) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(1200);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const warp = fbm(sx * 2, sy * 2, sz * 2, 3) * 0.5;
            const n = fbm(sx * 3 + warp, sy * 3, sz * 3 + warp, 5) * 0.5 + 0.5;
            // Orange hazy atmosphere
            const r = clamp(180 + n * 50, 0, 255);
            const g = clamp(140 + n * 40, 0, 255);
            const b = clamp(60 + n * 30, 0, 255);
            const idx = (y * size + x) * 4;
            img.data[idx] = r;
            img.data[idx+1] = g;
            img.data[idx+2] = b;
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- GENERIC ROCKY MOON -----
function generateRockyMoonTexture(size = 256, seed = 1300) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(seed);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const base = fbm(sx * 6, sy * 6, sz * 6, 5) * 0.5 + 0.5;
            const craters = turbulence(sx * 15, sy * 15, sz * 15, 4) * 0.2;
            const brightness = clamp(base - craters, 0.15, 0.85);
            const grey = brightness * 160 + 40;
            const idx = (y * size + x) * 4;
            img.data[idx] = clamp(grey + 5, 0, 255);
            img.data[idx+1] = clamp(grey, 0, 255);
            img.data[idx+2] = clamp(grey - 5, 0, 255);
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
}

// ----- EARTH BUMP MAP -----
function generateEarthBump(size = 2048) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(303);
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const continent = fbm(sx * 2.5, sy * 2.5, sz * 2.5, 6, 2.2, 0.55);
            const detail = fbm(sx * 8, sy * 8, sz * 8, 4) * 0.15;
            let elevation = continent + detail;
            const seaLevel = -0.02;
            let bump;
            if (elevation < seaLevel) {
                bump = 0;
            } else {
                bump = clamp((elevation - seaLevel) * 2, 0, 1);
            }
            const val = bump * 255;
            const idx = (y * size + x) * 4;
            img.data[idx] = val;
            img.data[idx+1] = val;
            img.data[idx+2] = val;
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
}

// ----- EARTH ROUGHNESS MAP (ocean specular reflections) -----
function generateEarthRoughness(size = 2048) {
    const canvas = createCanvas(size, size / 2);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size / 2);
    seedNoise(303); // same seed as earth
    const halfH = size / 2;
    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size, v = y / halfH;
            const [sx, sy, sz] = uvToSphere(u, v);
            const continent = fbm(sx * 2.5, sy * 2.5, sz * 2.5, 6, 2.2, 0.55);
            const detail = fbm(sx * 8, sy * 8, sz * 8, 4) * 0.15;
            const elevation = continent + detail;
            const seaLevel = -0.02;
            const lat = Math.abs(v - 0.5) * 2;
            const isIce = lat > 0.82;
            let roughness;
            if (isIce) {
                roughness = 0.5; // ice: moderate roughness
            } else if (elevation < seaLevel) {
                roughness = 0.15; // ocean: smooth/specular
            } else {
                roughness = 0.85; // land: matte
            }
            // Coastal transition
            if (!isIce && elevation >= seaLevel && elevation < seaLevel + 0.03) {
                roughness = 0.4; // wet shoreline
            }
            const val = clamp(roughness * 255, 0, 255);
            const idx = (y * size + x) * 4;
            img.data[idx] = val;
            img.data[idx+1] = val;
            img.data[idx+2] = val;
            img.data[idx+3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
}

// ============================================================
// MAIN EXPORT
// ============================================================
export async function generateAllTextures(onProgress) {
    const textures = {};
    const generators = [
        ['sun', () => generateSunTexture(1024)],
        ['mercury', () => generateMercuryTexture(1024)],
        ['venus', () => generateVenusTexture(1024)],
        ['earth', () => generateEarthTexture(2048)],
        ['earthClouds', () => generateEarthClouds(2048)],
        ['earthNight', () => generateEarthNightLights(2048)],
        ['earthBump', () => generateEarthBump(2048)],
        ['earthRoughness', () => generateEarthRoughness(2048)],
        ['mars', () => generateMarsTexture(1024)],
        ['jupiter', () => generateJupiterTexture(2048)],
        ['saturn', () => generateSaturnTexture(1024)],
        ['saturnRing', () => generateSaturnRingTexture(1024)],
        ['uranus', () => generateUranusTexture(1024)],
        ['neptune', () => generateNeptuneTexture(1024)],
        ['moon', () => generateMoonTexture(1024)],
        ['pluto', () => generatePlutoTexture(512)],
        ['io', () => generateIoTexture(512)],
        ['europa', () => generateEuropaTexture(512)],
        ['titan', () => generateTitanTexture(512)],
        ['rockyMoon1', () => generateRockyMoonTexture(256, 1301)],
        ['rockyMoon2', () => generateRockyMoonTexture(256, 1302)],
        ['rockyMoon3', () => generateRockyMoonTexture(256, 1303)],
    ];

    for (let i = 0; i < generators.length; i++) {
        const [name, fn] = generators[i];
        textures[name] = fn();
        if (onProgress) onProgress(name, (i + 1) / generators.length);
        await new Promise(r => setTimeout(r, 0));
    }

    return textures;
}
