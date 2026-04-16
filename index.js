// 3D太空场景
(function() {
    // 检查屏幕宽度
    if (window.innerWidth < 1000) {
        return;
    }

    // 场景配置
    const config = {
        coreRotationSpeed: 0.003,
        meteorRotationSpeed: 0.006,
        meteorOrbitSpeed: 0.005,
        orbitRadius: 12,
        orbitAngle: Math.PI / 4
    };

    // 状态管理
    const state = {
        isPaused: false,
        selectedObject: null,
        cameraAngle: 0,
        isDragging: false,
        lastMouseX: 0
    };

    // 对象信息
    const objectInfo = {
        core: {
            title: "星核 · Saturn Core",
            description: "来自土星系的神秘能量核心，半透明晶体结构中流淌着古老的星际能量。它缓慢自转，散发出温暖而神秘的光芒，是这片虚空唯一的生命之源。传说它曾是一颗濒死恒星的心脏，如今成为漂泊陨石的永恒灯塔。"
        },
        meteor: {
            title: "漂泊者 · Wanderer",
            description: "一块穿越亿万光年的星际陨石，表面布满岁月侵蚀的沟壑与伤痕。它在星核的引力场中永恒起舞，以两倍于核心的速度疯狂自转，仿佛在诉说着某个失落文明的往事。"
        }
    };

    // 初始化场景
    const canvas = document.getElementById('space-canvas');
    const scene = new THREE.Scene();
    
    // 设置相机
    const camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        0.1,
        2000
    );
    camera.position.set(0, 0, 20);

    // 设置渲染器
    const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: false,
        powerPreference: 'low-power'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;

    // 创建星空背景 - 球形分布，确保视角旋转时无黑色区域
    function createStarfield() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 3000;
        const positions = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);
        const twinkleSpeed = new Float32Array(starCount);
        const twinklePhase = new Float32Array(starCount);
        const baseSizes = new Float32Array(starCount);
        const twinkleFlag = new Float32Array(starCount);

        for (let i = 0; i < starCount; i++) {
            const i3 = i * 3;
            
            // 球形分布，确保全方位覆盖
            const radius = 800 + Math.random() * 400;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = radius * Math.cos(phi);
            
            // 基础大小减半
            baseSizes[i] = (Math.random() * 0.8 + 0.2);
            sizes[i] = baseSizes[i];
            
            // 只有30%的星星会闪烁，且每个闪烁频率不同
            twinkleFlag[i] = Math.random() > 0.7 ? 1 : 0;
            twinkleSpeed[i] = Math.random() * 2 + 0.5;
            twinklePhase[i] = Math.random() * Math.PI * 2;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 1,
            transparent: true,
            opacity: 0.9,
            sizeAttenuation: true
        });

        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);
        return { 
            mesh: stars, 
            twinkleSpeed: twinkleSpeed, 
            twinklePhase: twinklePhase,
            baseSizes: baseSizes,
            twinkleFlag: twinkleFlag
        };
    }

    const starfield = createStarfield();

    // 创建土星纹理 - 浅橙、米黄、棕褐与灰白相间的带状云纹
    function createSaturnTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // 土星颜色定义
        const colors = {
            lightOrange: '#F4A460',  // 浅橙
            cream: '#F5F5DC',        // 米黄
            brown: '#8B7355',        // 棕褐
            grayWhite: '#E8E8E8',    // 灰白
            darkBrown: '#654321',    // 深褐
            paleYellow: '#F0E68C'    // 淡黄
        };

        // 创建基础渐变背景
        const gradient = ctx.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0, colors.cream);
        gradient.addColorStop(0.5, colors.lightOrange);
        gradient.addColorStop(1, colors.cream);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1024, 512);

        // 绘制平行于赤道的带状云纹
        const bands = [
            { y: 0.1, height: 0.08, color: colors.grayWhite, alpha: 0.8 },
            { y: 0.18, height: 0.05, color: colors.brown, alpha: 0.6 },
            { y: 0.25, height: 0.1, color: colors.lightOrange, alpha: 0.7 },
            { y: 0.35, height: 0.06, color: colors.cream, alpha: 0.9 },
            { y: 0.42, height: 0.08, color: colors.paleYellow, alpha: 0.6 },
            { y: 0.5, height: 0.12, color: colors.lightOrange, alpha: 0.8 },
            { y: 0.62, height: 0.06, color: colors.brown, alpha: 0.7 },
            { y: 0.7, height: 0.08, color: colors.grayWhite, alpha: 0.5 },
            { y: 0.8, height: 0.1, color: colors.darkBrown, alpha: 0.4 },
            { y: 0.9, height: 0.08, color: colors.cream, alpha: 0.7 }
        ];

        bands.forEach(band => {
            const y = band.y * 512;
            const h = band.height * 512;
            
            // 主带
            ctx.globalAlpha = band.alpha;
            ctx.fillStyle = band.color;
            ctx.fillRect(0, y, 1024, h);
            
            // 湍流状边缘效果
            ctx.globalAlpha = band.alpha * 0.5;
            for (let i = 0; i < 50; i++) {
                const tx = Math.random() * 1024;
                const ty = y + Math.random() * h;
                const tw = Math.random() * 100 + 20;
                const th = Math.random() * 10 + 2;
                ctx.fillRect(tx, ty, tw, th);
            }
        });

        // 添加湍流细节
        ctx.globalAlpha = 0.3;
        for (let i = 0; i < 200; i++) {
            const x = Math.random() * 1024;
            const y = Math.random() * 512;
            const w = Math.random() * 60 + 10;
            const h = Math.random() * 8 + 2;
            const colorList = [colors.lightOrange, colors.cream, colors.brown, colors.grayWhite];
            ctx.fillStyle = colorList[Math.floor(Math.random() * colorList.length)];
            ctx.fillRect(x, y, w, h);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    // 创建中央核心 - 半透明二十面体，自转轴垂直于赤道
    function createCore() {
        // 使用球体几何体，纹理是水平的（平行于赤道）
        const geometry = new THREE.SphereGeometry(5, 64, 32);
        const texture = createSaturnTexture();
        
        const material = new THREE.MeshPhysicalMaterial({
            map: texture,
            color: 0xffffff,
            transparent: true,
            opacity: 0.75,
            roughness: 0.4,
            metalness: 0.0,
            transmission: 0.3,
            thickness: 3,
            clearcoat: 0.3,
            clearcoatRoughness: 0.4,
            emissive: 0xffaa44,
            emissiveIntensity: 0.4,
            emissiveMap: texture,
            side: THREE.DoubleSide
        });

        const core = new THREE.Mesh(geometry, material);
        core.castShadow = true;
        core.userData = { type: 'core', originalEmissive: 0.4 };
        scene.add(core);
        return core;
    }

    const core = createCore();

    // 创建核心光源
    function createCoreLight() {
        const light = new THREE.PointLight(0xffaa44, 4, 200);
        light.position.set(0, 0, 0);
        light.castShadow = true;
        light.shadow.mapSize.width = 2048;
        light.shadow.mapSize.height = 2048;
        light.shadow.bias = -0.001;
        scene.add(light);
        return light;
    }

    const coreLight = createCoreLight();

    // 创建不规则陨石 - 灰黑与暗褐色，布满坑洞裂痕，尺寸减半
    function createMeteor() {
        // 使用DodecahedronGeometry作为基础，创建闭合的不规则多面体
        const geometry = new THREE.DodecahedronGeometry(0.9, 0);
        const positions = geometry.attributes.position.array;
        
        // 使用噪声使形状不规则，但要保持闭合
        const seed = Math.random() * 100;
        for (let i = 0; i < positions.length; i += 3) {
            // 获取顶点方向
            const x = positions[i];
            const y = positions[i + 1];
            const z = positions[i + 2];
            
            // 计算噪声因子（基于位置）
            const noise = 0.7 + Math.sin(x * 2 + seed) * 0.15 + 
                         Math.cos(y * 1.5 + seed) * 0.15 + 
                         Math.sin(z * 1.8 + seed) * 0.15;
            
            // 沿法线方向缩放，保持闭合
            positions[i] = x * noise;
            positions[i + 1] = y * noise;
            positions[i + 2] = z * noise;
        }
        
        geometry.computeVertexNormals();

        // 陨石纹理 - 灰黑与暗褐色相间
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        // 填充深灰黑色背景
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, 512, 512);
        
        // 绘制大块灰黑色面
        const grayBlackPatches = [
            { x: 0, y: 0, w: 200, h: 180, color: '#2d2d2d' },
            { x: 300, y: 50, w: 212, h: 150, color: '#252525' },
            { x: 50, y: 250, w: 180, h: 150, color: '#333333' },
            { x: 280, y: 300, w: 232, h: 212, color: '#282828' }
        ];
        
        grayBlackPatches.forEach(patch => {
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = patch.color;
            ctx.fillRect(patch.x, patch.y, patch.w, patch.h);
        });
        
        // 绘制大块暗褐色面
        const brownPatches = [
            { x: 180, y: 120, w: 150, h: 140, color: '#3d2f1f' },
            { x: 350, y: 200, w: 162, h: 120, color: '#2f2318' },
            { x: 100, y: 350, w: 200, h: 162, color: '#352818' },
            { x: 20, y: 200, w: 120, h: 100, color: '#3d2f1f' }
        ];
        
        brownPatches.forEach(patch => {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = patch.color;
            ctx.fillRect(patch.x, patch.y, patch.w, patch.h);
        });
        
        // 添加陨石坑 - 深坑效果
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const radius = Math.random() * 20 + 10;
            
            // 陨石坑内部（更深的黑色）
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
            gradient.addColorStop(0, '#0a0a0a');
            gradient.addColorStop(0.7, '#151515');
            gradient.addColorStop(1, 'transparent');
            
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
            
            // 陨石坑边缘（稍微亮一点）
            ctx.globalAlpha = 0.5;
            ctx.strokeStyle = '#4a4a4a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, radius * 0.9, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // 添加裂痕
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#050505';
        ctx.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
            ctx.beginPath();
            let x = Math.random() * 512;
            let y = Math.random() * 512;
            ctx.moveTo(x, y);
            
            for (let j = 0; j < 4; j++) {
                x += (Math.random() - 0.5) * 100;
                y += (Math.random() - 0.5) * 100;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        
        // 添加细裂痕
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.6;
        for (let i = 0; i < 20; i++) {
            ctx.beginPath();
            let x = Math.random() * 512;
            let y = Math.random() * 512;
            ctx.moveTo(x, y);
            
            for (let j = 0; j < 3; j++) {
                x += (Math.random() - 0.5) * 60;
                y += (Math.random() - 0.5) * 60;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            color: 0x888888,
            roughness: 0.98,
            metalness: 0.02,
            bumpMap: texture,
            bumpScale: 0.4,
            emissive: 0x000000,
            emissiveIntensity: 0
        });

        const meteor = new THREE.Mesh(geometry, material);
        meteor.castShadow = true;
        meteor.receiveShadow = true;
        meteor.userData = { type: 'meteor', originalEmissive: 0 };
        
        // 初始位置在轨道上
        meteor.position.set(
            config.orbitRadius * Math.cos(config.orbitAngle),
            config.orbitRadius * Math.sin(config.orbitAngle) * 0.5,
            config.orbitRadius * Math.sin(config.orbitAngle) * 0.3
        );
        
        scene.add(meteor);
        return meteor;
    }

    const meteor = createMeteor();

    // 轨道角度
    let orbitAngle = config.orbitAngle;

    // Raycaster用于点击检测
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // 鼠标交互
    function onMouseDown(event) {
        state.isDragging = true;
        state.lastMouseX = event.clientX;
    }

    function onMouseMove(event) {
        if (state.isDragging && !state.isPaused) {
            const deltaX = event.clientX - state.lastMouseX;
            state.cameraAngle += deltaX * 0.005;
            state.lastMouseX = event.clientX;
        }
    }

    function onMouseUp(event) {
        state.isDragging = false;
    }

    function onClick(event) {
        if (Math.abs(event.clientX - state.lastMouseX) > 5) {
            return;
        }

        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects([core, meteor]);

        if (intersects.length > 0) {
            const object = intersects[0].object;
            selectObject(object);
        } else {
            deselectObject();
        }
    }

    // 选择对象
    function selectObject(object) {
        state.isPaused = true;
        state.selectedObject = object;

        if (object.userData.type === 'core') {
            object.material.emissiveIntensity = 1.0;
        } else {
            object.material.emissive = new THREE.Color(0x221100);
            object.material.emissiveIntensity = 0.15;
        }

        showInfoPanel(object.userData.type);
    }

    // 取消选择
    function deselectObject() {
        if (state.selectedObject) {
            if (state.selectedObject.userData.type === 'core') {
                state.selectedObject.material.emissiveIntensity = 
                    state.selectedObject.userData.originalEmissive;
            } else {
                state.selectedObject.material.emissive = new THREE.Color(0x000000);
                state.selectedObject.material.emissiveIntensity = 0;
            }
        }
        
        state.isPaused = false;
        state.selectedObject = null;
        hideInfoPanel();
    }

    // 显示信息面板
    function showInfoPanel(type) {
        const panel = document.getElementById('info-panel');
        const title = document.getElementById('info-title');
        const description = document.getElementById('info-description');
        
        const info = objectInfo[type];
        title.textContent = info.title;
        description.textContent = info.description;
        
        panel.classList.remove('hidden');
    }

    // 隐藏信息面板
    function hideInfoPanel() {
        const panel = document.getElementById('info-panel');
        panel.classList.add('hidden');
    }

    // 事件监听
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('click', onClick);

    document.getElementById('close-info').addEventListener('click', deselectObject);

    // 窗口大小调整
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // 动画循环
    let time = 0;
    
    function animate() {
        requestAnimationFrame(animate);
        time += 0.016;

        // 星星闪烁 - 只有部分星星闪烁，不同频率
        const sizes = starfield.mesh.geometry.attributes.size.array;
        const twinkleSpeed = starfield.twinkleSpeed;
        const twinklePhase = starfield.twinklePhase;
        const baseSizes = starfield.baseSizes;
        const twinkleFlag = starfield.twinkleFlag;
        
        for (let i = 0; i < sizes.length; i++) {
            if (twinkleFlag[i] > 0) {
                // 闪烁的星星 - 更明显的大小变化
                const twinkle = Math.sin(time * twinkleSpeed[i] + twinklePhase[i]);
                const twinkleAmount = twinkle * 0.5 + 0.5;
                sizes[i] = baseSizes[i] * (0.3 + twinkleAmount * 1.2);
            } else {
                // 不闪烁的星星保持恒定
                sizes[i] = baseSizes[i];
            }
        }
        starfield.mesh.geometry.attributes.size.needsUpdate = true;

        if (!state.isPaused) {
            // 核心自转 - 绕Y轴（垂直于赤道）
            core.rotation.y += config.coreRotationSpeed;

            // 陨石自转（2倍速度）- 3D自转
            meteor.rotation.y += config.meteorRotationSpeed;
            meteor.rotation.x += config.meteorRotationSpeed * 0.7;
            meteor.rotation.z += config.meteorRotationSpeed * 0.4;

            // 陨石公转
            orbitAngle += config.meteorOrbitSpeed;
            meteor.position.x = config.orbitRadius * Math.cos(orbitAngle);
            meteor.position.y = config.orbitRadius * Math.sin(orbitAngle) * 0.5;
            meteor.position.z = config.orbitRadius * Math.sin(orbitAngle) * 0.3;
        }

        // 相机位置（支持横向旋转）
        const cameraRadius = 20;
        camera.position.x = cameraRadius * Math.sin(state.cameraAngle);
        camera.position.z = cameraRadius * Math.cos(state.cameraAngle);
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
    }

    animate();
})();
