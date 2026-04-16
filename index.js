let scene, camera, renderer, core, meteor, stars = [];
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let cameraAngle = 0;
let selectedObject = null;
let raycaster, mouse;
let coreRotationSpeed = 0.002;
let meteorRotationSpeed = 0.004;
let meteorOrbitAngle = 0;
let meteorOrbitSpeed = 0.005;
let isPaused = false;

const infoLabel = document.getElementById('info-label');
const labelTitle = document.getElementById('label-title');
const labelContent = document.getElementById('label-content');

function init() {
    scene = new THREE.Scene();
    
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.z = 8;
    
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.getElementById('container').appendChild(renderer.domElement);
    
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();
    
    createStarField();
    createCore();
    createMeteor();
    createLightSource();
    
    addEventListeners();
    animate();
}

function createStarField() {
    const starCount = 1200;
    
    for (let s = 0; s < 15; s++) {
        const starGeometry = new THREE.BufferGeometry();
        const batchSize = starCount / 15;
        const positions = new Float32Array(batchSize * 3);
        
        for (let i = 0; i < batchSize; i++) {
            const i3 = i * 3;
            const radius = 50 + Math.random() * 100;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            
            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = radius * Math.cos(phi);
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const shouldTwinkle = s % 3 !== 0;
        const baseOpacity = 0.6 + Math.random() * 0.4;
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.1 + Math.random() * 0.15,
            transparent: true,
            opacity: baseOpacity,
            sizeAttenuation: true
        });
        
        const starField = new THREE.Points(starGeometry, starMaterial);
        scene.add(starField);
        
        stars.push({
            mesh: starField,
            twinkleSpeed: shouldTwinkle ? (Math.random() * 0.0015 + 0.001) : 0,
            phase: Math.random() * Math.PI * 2,
            baseOpacity: baseOpacity
        });
    }
}

function createCore() {
    const coreGeometry = new THREE.IcosahedronGeometry(2.5, 2);
    
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    const lightZones = ['#f5e6d3', '#ffe4c4', '#fff0e0', '#f0e6d6'];
    const darkBelts = ['#d4a574', '#c49060', '#b88050', '#a67040'];
    const grays = ['#e8e5e0', '#ddd8d0', '#d5d0c8'];
    
    ctx.fillStyle = '#ffe4c4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const bandCount = 10;
    const bandHeight = canvas.height / bandCount;
    
    for (let band = 0; band < bandCount; band++) {
        const y = band * bandHeight;
        const isLightZone = band % 2 === 0;
        
        const colorSet = isLightZone ? lightZones : darkBelts;
        const baseColor = colorSet[band % colorSet.length];
        
        if (band === 2 || band === 7) {
            ctx.fillStyle = grays[band % grays.length];
        } else {
            ctx.fillStyle = baseColor;
        }
        ctx.fillRect(0, y - 2, canvas.width, bandHeight + 4);
        
        const turbulence = 8 + Math.random() * 12;
        for (let edge = 0; edge < 2; edge++) {
            const edgeY = edge === 0 ? y : y + bandHeight;
            ctx.beginPath();
            ctx.strokeStyle = isLightZone ? 
                `rgba(${160 + edge * 30}, ${120 + edge * 20}, ${80 + edge * 10}, 0.6)` :
                `rgba(${220 - edge * 30}, ${180 - edge * 20}, ${140 - edge * 10}, 0.5)`;
            ctx.lineWidth = 3 + Math.random() * 4;
            
            for (let x = 0; x <= canvas.width; x += 3) {
                const waveY = edgeY + Math.sin(x * 0.02 + band * 0.5) * turbulence + 
                              Math.sin(x * 0.05 + band) * (turbulence * 0.5);
                if (x === 0) {
                    ctx.moveTo(x, waveY);
                } else {
                    ctx.lineTo(x, waveY);
                }
            }
            ctx.stroke();
        }
        
        for (let spot = 0; spot < 5; spot++) {
            const spotX = Math.random() * canvas.width;
            const spotY = y + bandHeight / 2 + (Math.random() - 0.5) * bandHeight * 0.6;
            const spotR = 10 + Math.random() * 25;
            const gradient = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, spotR);
            gradient.addColorStop(0, isLightZone ? 'rgba(200, 160, 120, 0.25)' : 'rgba(240, 210, 180, 0.2)');
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(spotX, spotY, spotR, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    
    const coreMaterial = new THREE.MeshPhongMaterial({
        map: texture,
        transparent: true,
        opacity: 0.4,
        emissive: 0xffe4b5,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    
    core = new THREE.Mesh(coreGeometry, coreMaterial);
    core.userData = {
        name: '中央核心',
        info: '神秘的二十面体能量核心，源自远古土星文明遗迹。内部蕴含恒星级能量，散发着温暖而神秘的金色光芒，是这片星域唯一的光源。'
    };
    scene.add(core);
    
    const glowGeometry = new THREE.IcosahedronGeometry(2.9, 1);
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xffe4b5,
        transparent: true,
        opacity: 0.12,
        side: THREE.BackSide
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    core.add(glow);
}

function createMeteor() {
    const meteorGeometry = new THREE.IcosahedronGeometry(0.6, 1);
    
    const positions = meteorGeometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
        const noise = (Math.random() - 0.5) * 0.25;
        positions.setX(i, positions.getX(i) * (1 + noise));
        positions.setY(i, positions.getY(i) * (1 + noise * 1.1));
        positions.setZ(i, positions.getZ(i) * (1 + noise * 0.9));
    }
    
    for (let i = 0; i < positions.count; i += 3) {
        if (Math.random() > 0.65) {
            const craterDepth = 0.05 + Math.random() * 0.08;
            const centerX = (positions.getX(i) + positions.getX(i + 1) + positions.getX(i + 2)) / 3;
            const centerY = (positions.getY(i) + positions.getY(i + 1) + positions.getY(i + 2)) / 3;
            const centerZ = (positions.getZ(i) + positions.getZ(i + 1) + positions.getZ(i + 2)) / 3;
            const len = Math.sqrt(centerX * centerX + centerY * centerY + centerZ * centerZ);
            if (len > 0.1) {
                for (let j = 0; j < 3; j++) {
                    positions.setX(i + j, positions.getX(i + j) - (centerX / len) * craterDepth);
                    positions.setY(i + j, positions.getY(i + j) - (centerY / len) * craterDepth);
                    positions.setZ(i + j, positions.getZ(i + j) - (centerZ / len) * craterDepth);
                }
            }
        }
    }
    
    meteorGeometry.computeVertexNormals();
    
    const colors = [];
    const colorPalette = [
        new THREE.Color(0x4a3f35),
        new THREE.Color(0x554535),
        new THREE.Color(0x4d4030),
        new THREE.Color(0x5a4a3a),
        new THREE.Color(0x453a30)
    ];
    
    for (let i = 0; i < positions.count; i++) {
        const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
        colors.push(color.r, color.g, color.b);
    }
    
    meteorGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    const meteorMaterial = new THREE.MeshLambertMaterial({
        vertexColors: true,
        flatShading: true
    });
    
    meteor = new THREE.Mesh(meteorGeometry, meteorMaterial);
    meteor.userData = {
        name: '浮空陨石',
        info: '漂浮在虚空中的远古陨石碎片。表面布满星际尘埃与晶体矿物，沿着45度倾角轨道永恒环绕核心运行，见证着宇宙的无尽岁月。'
    };
    
    updateMeteorPosition();
    scene.add(meteor);
}

function updateMeteorPosition() {
    const orbitRadius = 5;
    const angleRad = meteorOrbitAngle;
    const tiltAngle = Math.PI / 4;
    
    meteor.position.x = orbitRadius * Math.cos(angleRad) * Math.cos(tiltAngle);
    meteor.position.y = orbitRadius * Math.sin(angleRad) * Math.sin(tiltAngle);
    meteor.position.z = orbitRadius * Math.sin(angleRad);
}

function createLightSource() {
    const pointLight = new THREE.PointLight(0xffe4b5, 2.5, 50);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);
    
    const ambientLight = new THREE.AmbientLight(0x2a2520, 0.35);
    scene.add(ambientLight);
}

function addEventListeners() {
    const container = document.getElementById('container');
    
    container.addEventListener('mousedown', (e) => {
        isDragging = true;
        previousMousePosition = { x: e.clientX, y: e.clientY };
    });
    
    container.addEventListener('mousemove', (e) => {
        if (isDragging) {
            const deltaX = e.clientX - previousMousePosition.x;
            cameraAngle += deltaX * 0.005;
            camera.position.x = 8 * Math.sin(cameraAngle);
            camera.position.z = 8 * Math.cos(cameraAngle);
            camera.lookAt(0, 0, 0);
            previousMousePosition = { x: e.clientX, y: e.clientY };
        }
    });
    
    container.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    container.addEventListener('mouseleave', () => {
        isDragging = false;
    });
    
    container.addEventListener('click', (e) => {
        if (isDragging) return;
        
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects([core, meteor]);
        
        if (intersects.length > 0) {
            const clickedObject = intersects[0].object;
            handleObjectClick(clickedObject, e.clientX, e.clientY);
        } else {
            hideLabel();
        }
    });
    
    window.addEventListener('resize', onWindowResize);
}

function handleObjectClick(object, x, y) {
    if (selectedObject === object) {
        hideLabel();
        return;
    }
    
    selectedObject = object;
    isPaused = true;
    
    object.material.emissive = new THREE.Color(0x00ffff);
    object.material.emissiveIntensity = 0.5;
    
    showLabel(object.userData.name, object.userData.info, x, y);
}

function showLabel(title, content, x, y) {
    labelTitle.textContent = title;
    labelContent.textContent = content;
    infoLabel.classList.remove('hidden');
    
    const labelRect = infoLabel.getBoundingClientRect();
    let posX = x + 20;
    let posY = y - 20;
    
    if (posX + labelRect.width > window.innerWidth) {
        posX = x - labelRect.width - 20;
    }
    if (posY + labelRect.height > window.innerHeight) {
        posY = window.innerHeight - labelRect.height - 20;
    }
    if (posY < 20) posY = 20;
    
    infoLabel.style.left = posX + 'px';
    infoLabel.style.top = posY + 'px';
}

function hideLabel() {
    if (selectedObject) {
        selectedObject.material.emissive = selectedObject === core ? 
            new THREE.Color(0xffd700) : new THREE.Color(0x000000);
        selectedObject.material.emissiveIntensity = selectedObject === core ? 0.3 : 0;
    }
    selectedObject = null;
    isPaused = false;
    infoLabel.classList.add('hidden');
}

function onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function animate() {
    requestAnimationFrame(animate);
    
    if (!isPaused) {
        core.rotation.y += coreRotationSpeed;
        
        meteor.rotation.x += meteorRotationSpeed;
        meteor.rotation.y += meteorRotationSpeed * 0.7;
        
        meteorOrbitAngle += meteorOrbitSpeed;
        updateMeteorPosition();
    }
    
    stars.forEach(star => {
        star.mesh.rotation.y += 0.00003;
        if (star.twinkleSpeed > 0) {
            const time = Date.now() * star.twinkleSpeed * 0.25 + star.phase;
            star.mesh.material.opacity = star.baseOpacity * (0.75 + Math.sin(time) * 0.25);
        }
    });
    
    renderer.render(scene, camera);
}

init();
