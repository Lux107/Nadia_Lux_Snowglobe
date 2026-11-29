
// ========================================
// NADIA & LUX - SNOWGLOBE
// ========================================

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';

import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';


// ========================================
// SCENE
// ========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x101522);


// ========================================
// CAMERA
// ========================================

const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(0, 3, 8);


// ========================================
// RENDERER
// ========================================

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true
});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

document
    .getElementById('snowglobe-container')
    .appendChild(renderer.domElement);


// ========================================
// CONTROLS
// ========================================

const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.minDistance = 4;
controls.maxDistance = 12;

// ========================================
// BACKGROUND MUSIC
// ========================================

const music = new Audio('./song.mp3');

music.loop = true;
music.volume = 0.4;

// Start music on first interaction
controls.addEventListener('start', () => {

    if (music.paused) {
        music.play().catch(error => {
            console.log('Music could not start:', error);
        });
    }

});
// ========================================
// LIGHTING
// ========================================

const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);

scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    2
);

directionalLight.position.set(5, 8, 5);

directionalLight.castShadow = true;

scene.add(directionalLight);


// ========================================
// SNOW SYSTEM
// ========================================

const snowParticles = [];

let snowCenter = new THREE.Vector3();
let snowRadius = 0;

let baseFloor = null;

// 50 snowballs total
const snowCount = 50;

const snowSize = 0.025;

// Low-poly snowball geometry
const snowGeometry = new THREE.SphereGeometry(
    snowSize,
    6,
    5
);

const snowMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    flatShading: true
});


// ========================================
// SHAKE ONCE WHEN INTERACTION STARTS
// ========================================

controls.addEventListener('start', () => {

    snowParticles.forEach(particle => {

        const velocity = particle.userData.velocity;

        // Different upward force for each snowball
        velocity.y += 0.025 + Math.random() * 0.025;

        // Scatter horizontally
        velocity.x += (Math.random() - 0.5) * 0.035;
        velocity.z += (Math.random() - 0.5) * 0.035;

    });

    console.log('Snowglobe shaken!');

});


// ========================================
// MODEL LOADER
// ========================================

const loader = new GLTFLoader();

loader.load(

    './SG.glb',

    function (gltf) {

        const model = gltf.scene;

        model.scale.set(0.2, 0.2, 0.2);

        scene.add(model);

        model.updateMatrixWorld(true);


        // ========================================
        // FIND OBJECTS
        // ========================================

        const glassSphere = model.getObjectByName('Sphere');

        const globeBase =
            model.getObjectByName('Snow Globe Base') ||
            model.getObjectByName('SnowGlobeBase');


        // ========================================
        // GLASS MATERIAL
        // ========================================

        if (glassSphere && glassSphere.isMesh) {

            glassSphere.material = new THREE.MeshPhysicalMaterial({

                color: 0xffffff,
                metalness: 0,
                roughness: 0,
                transmission: 1,
                thickness: 0.5,
                ior: 1

            });

            console.log('Glass material applied!');

        } else {

            console.warn('Glass Sphere not found!');

        }


        // ========================================
        // GLASS COLLISION BOUNDARY
        // ========================================

        if (glassSphere) {

            glassSphere.geometry.computeBoundingSphere();

            const glassBounds =
                glassSphere.geometry.boundingSphere.clone();

            glassBounds.applyMatrix4(glassSphere.matrixWorld);

            snowCenter.copy(glassBounds.center);

            snowRadius = glassBounds.radius * 0.85;

            console.log('Glass boundary calculated!');

        }


        // ========================================
        // BASE COLLISION
        // ========================================

        if (globeBase) {

            const baseBounds = new THREE.Box3().setFromObject(globeBase);

            baseFloor = baseBounds.max.y;

            console.log('Snow Globe Base collision ready!');

        } else {

            console.warn('Snow Globe Base not found!');

        }


        // ========================================
        // CREATE SNOWBALLS
        // ========================================

        if (glassSphere && snowRadius > 0) {

            for (let i = 0; i < snowCount; i++) {

                const particle = new THREE.Mesh(
                    snowGeometry,
                    snowMaterial
                );

                // Random direction
                const direction = new THREE.Vector3(
                    Math.random() * 2 - 1,
                    Math.random() * 2 - 1,
                    Math.random() * 2 - 1
                ).normalize();

                // Random position inside sphere
                const distance = Math.cbrt(Math.random()) *
                    snowRadius * 0.7;

                particle.position.copy(snowCenter).add(
                    direction.multiplyScalar(distance)
                );

                // Independent velocity
                particle.userData.velocity = new THREE.Vector3(
                    (Math.random() - 0.5) * 0.01,
                    (Math.random() - 0.5) * 0.01,
                    (Math.random() - 0.5) * 0.01
                );

                snowParticles.push(particle);

                scene.add(particle);

            }

            console.log(`${snowCount} low-poly snowballs created!`);

        }

        console.log('Snowglobe loaded successfully!');

    },

    function (xhr) {

        console.log(
            `Loading: ${(xhr.loaded / xhr.total * 100).toFixed(2)}%`
        );

    },

    function (error) {

        console.error('Error loading snowglobe:', error);

    }

);


// ========================================
// ANIMATION LOOP
// ========================================

function animate() {

    requestAnimationFrame(animate);

    controls.update();


    // ========================================
    // SNOW PHYSICS
    // ========================================

    for (const particle of snowParticles) {

        const velocity = particle.userData.velocity;

        // Gravity
        velocity.y -= 0.00008;

        // Air resistance
        velocity.multiplyScalar(0.985);

        // Move snowball
        particle.position.add(velocity);


        // ========================================
        // GLASS COLLISION
        // ========================================

        const fromCenter = new THREE.Vector3()
            .subVectors(particle.position, snowCenter);

        const distance = fromCenter.length();

        const maxDistance = snowRadius * 0.85 - snowSize;

        if (distance > maxDistance) {

            const normal = fromCenter.normalize();

            // Keep snowball inside the glass
            particle.position.copy(snowCenter).addScaledVector(
                normal,
                maxDistance
            );

            // Bounce back into the globe
            const speed = velocity.dot(normal);

            if (speed > 0) {

                velocity.addScaledVector(normal, -2 * speed);

                velocity.multiplyScalar(0.5);

            }

        }


        // ========================================
        // BASE COLLISION
        // ========================================

        if (
            baseFloor !== null &&
            particle.position.y - snowSize < baseFloor
        ) {

            particle.position.y = baseFloor + snowSize;

            if (velocity.y < 0) {

                velocity.y *= -0.5;

            }

        }

    }


    // ========================================
    // RENDER
    // ========================================

    renderer.render(scene, camera);

}

animate();


// ========================================
// WINDOW RESIZE
// ========================================

window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);

});
