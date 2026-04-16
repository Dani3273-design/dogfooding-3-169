(function() {
    var scene, camera, renderer;
    var core, asteroid, stars;
    var isCorePaused = false;
    var isAsteroidPaused = false;
    var selectedObject = null;
    var coreRotationSpeed = 0.003;
    var asteroidOrbitAngle = 0;
    var asteroidOrbitRadius = 4;
    var isDragging = false;
    var previousMouseX = 0;
    var cameraAngle = 0;
    var raycaster, mouse;
    var label = document.getElementById('label');

    var coreInfo = {
        title: '神秘核心',
        info: '一颗古老的半透明二十面体，内部蕴含着土星般的神秘纹路。它缓缓自转，散发着温暖的光芒，是这片星域唯一的光源，据说已有数十亿年的历史。'
    };

    var asteroidInfo = {
        title: '浮空陨石',
        info: '一块来自远古星系的陨石，表面布满陨石坑和裂痕。它以核心为圆心公转，同时快速自转。陨石被核心的光芒照亮，呈现出神秘的金棕色。'
    };

    function init() {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x000005);

        var aspect = window.innerWidth / window.innerHeight;
        camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        camera.position.set(0, 0, 8);

        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.getElementById('container').appendChild(renderer.domElement);

        raycaster = new THREE.Raycaster();
        mouse = new THREE.Vector2();

        createCore();
        createAsteroid();
        createStars();
        createLight();

        window.addEventListener('resize', onWindowResize);
        renderer.domElement.addEventListener('mousedown', onMouseDown);
        renderer.domElement.addEventListener('mousemove', onMouseMove);
        renderer.domElement.addEventListener('mouseup', onMouseUp);
        renderer.domElement.addEventListener('click', onClick);

        animate();
    }

    function createCore() {
        var geometry = new THREE.SphereGeometry(2, 64, 64);

        var vertexShader = [
            'varying vec3 vNormal;',
            'varying vec3 vPosition;',
            'varying vec2 vUv;',
            'void main() {',
            '    vNormal = normalize(normalMatrix * normal);',
            '    vPosition = position;',
            '    vUv = uv;',
            '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
        ].join('\n');

        var fragmentShader = [
            'varying vec3 vNormal;',
            'varying vec3 vPosition;',
            'uniform float uTime;',
            '',
            'float hash(vec2 p) {',
            '    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
            '}',
            '',
            'float noise(vec2 p) {',
            '    vec2 i = floor(p);',
            '    vec2 f = fract(p);',
            '    f = f * f * (3.0 - 2.0 * f);',
            '    float a = hash(i);',
            '    float b = hash(i + vec2(1.0, 0.0));',
            '    float c = hash(i + vec2(0.0, 1.0));',
            '    float d = hash(i + vec2(1.0, 1.0));',
            '    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
            '}',
            '',
            'void main() {',
            '    vec3 lightOrange = vec3(1.0, 0.75, 0.5);',
            '    vec3 cream = vec3(0.95, 0.9, 0.8);',
            '    vec3 brown = vec3(0.5, 0.35, 0.2);',
            '    vec3 grayWhite = vec3(0.85, 0.82, 0.78);',
            '',
            '    float y = vPosition.y * 2.0;',
            '    float band = sin(y * 4.0) * 0.5 + 0.5;',
            '    float band2 = sin(y * 6.0 + 1.5) * 0.5 + 0.5;',
            '    float band3 = sin(y * 8.0 + 3.0) * 0.5 + 0.5;',
            '',
            '    float turbNoise = noise(vec2(vPosition.x * 3.0 + uTime * 0.1, y * 5.0)) * 0.3;',
            '    float turbNoise2 = noise(vec2(vPosition.z * 4.0, y * 7.0 + uTime * 0.05)) * 0.2;',
            '',
            '    band = band + turbNoise + turbNoise2;',
            '    band = smoothstep(0.2, 0.8, band);',
            '',
            '    vec3 color;',
            '    float t = band * 0.7 + band2 * 0.2 + band3 * 0.1;',
            '    t = t + noise(vec2(vPosition.x * 2.0, vPosition.z * 2.0)) * 0.15;',
            '',
            '    if (t < 0.25) {',
            '        color = mix(brown, grayWhite, t * 4.0);',
            '    } else if (t < 0.5) {',
            '        color = mix(grayWhite, cream, (t - 0.25) * 4.0);',
            '    } else if (t < 0.75) {',
            '        color = mix(cream, lightOrange, (t - 0.5) * 4.0);',
            '    } else {',
            '        color = mix(lightOrange, brown, (t - 0.75) * 4.0);',
            '    }',
            '',
            '    float edgeTurb = noise(vec2(vPosition.x * 10.0, y * 12.0)) * 0.15;',
            '    color = mix(color, brown * 0.8, edgeTurb);',
            '',
            '    float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);',
            '    color += fresnel * vec3(0.4, 0.3, 0.2);',
            '',
            '    float alpha = 0.65 + fresnel * 0.25;',
            '    gl_FragColor = vec4(color, alpha);',
            '}'
        ].join('\n');

        var material = new THREE.ShaderMaterial({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            uniforms: {
                uTime: { value: 0 }
            },
            transparent: true,
            side: THREE.DoubleSide
        });

        core = new THREE.Mesh(geometry, material);
        core.userData.type = 'core';
        scene.add(core);

        var glowGeometry = new THREE.SphereGeometry(1.85, 32, 32);
        var glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xffaa44,
            transparent: true,
            opacity: 0.25
        });
        var glow = new THREE.Mesh(glowGeometry, glowMaterial);
        core.add(glow);
    }

    function createAsteroid() {
        var geometry = new THREE.IcosahedronGeometry(0.5, 1);

        var positions = geometry.attributes.position;
        var vertexCount = positions.count;
        
        for (var i = 0; i < vertexCount; i++) {
            var x = positions.getX(i);
            var y = positions.getY(i);
            var z = positions.getZ(i);
            
            var len = Math.sqrt(x * x + y * y + z * z);
            var noise1 = (Math.random() - 0.5) * 0.3;
            var noise2 = Math.sin(x * 10) * Math.cos(y * 10) * 0.1;
            var noise3 = Math.sin(z * 8 + y * 6) * 0.08;
            
            var craterNoise = 0;
            if (Math.random() < 0.2) {
                craterNoise = -0.1 - Math.random() * 0.12;
            }
            
            var scale = 1 + noise1 + noise2 + noise3 + craterNoise;
            positions.setXYZ(i, x * scale, y * scale, z * scale);
        }
        geometry.computeVertexNormals();

        var vertexShader = [
            'varying vec3 vNormal;',
            'varying vec3 vPosition;',
            'varying vec3 vWorldPosition;',
            'void main() {',
            '    vNormal = normalize(normalMatrix * normal);',
            '    vPosition = position;',
            '    vec4 worldPos = modelMatrix * vec4(position, 1.0);',
            '    vWorldPosition = worldPos.xyz;',
            '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
        ].join('\n');

        var fragmentShader = [
            'varying vec3 vNormal;',
            'varying vec3 vPosition;',
            'varying vec3 vWorldPosition;',
            'uniform vec3 uLightPosition;',
            '',
            'float hash(vec3 p) {',
            '    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);',
            '}',
            '',
            'void main() {',
            '    vec3 darkGray = vec3(0.25, 0.23, 0.22);',
            '    vec3 grayBlack = vec3(0.15, 0.13, 0.12);',
            '    vec3 darkBrown = vec3(0.3, 0.2, 0.12);',
            '    vec3 midBrown = vec3(0.4, 0.28, 0.18);',
            '',
            '    float noise1 = hash(floor(vPosition * 20.0));',
            '    float noise2 = hash(floor(vPosition * 35.0));',
            '    float noise3 = hash(floor(vPosition * 50.0));',
            '',
            '    vec3 color;',
            '    float t = noise1 * 0.5 + noise2 * 0.3 + noise3 * 0.2;',
            '    if (t < 0.33) {',
            '        color = mix(grayBlack, darkGray, t * 3.0);',
            '    } else if (t < 0.66) {',
            '        color = mix(darkGray, darkBrown, (t - 0.33) * 3.0);',
            '    } else {',
            '        color = mix(darkBrown, midBrown, (t - 0.66) * 3.0);',
            '    }',
            '',
            '    float crackNoise = hash(floor(vPosition * 80.0));',
            '    if (crackNoise > 0.85) {',
            '        color *= 0.6;',
            '    }',
            '',
            '    vec3 lightDir = normalize(uLightPosition - vWorldPosition);',
            '    float diff = max(dot(vNormal, lightDir), 0.0);',
            '    diff = diff * 0.85 + 0.15;',
            '',
            '    vec3 ambient = color * 0.12;',
            '    vec3 diffuse = color * diff;',
            '    vec3 finalColor = ambient + diffuse;',
            '',
            '    gl_FragColor = vec4(finalColor, 1.0);',
            '}'
        ].join('\n');

        var material = new THREE.ShaderMaterial({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            uniforms: {
                uLightPosition: { value: new THREE.Vector3(0, 0, 0) }
            }
        });

        asteroid = new THREE.Mesh(geometry, material);
        asteroid.userData.type = 'asteroid';
        asteroid.position.set(asteroidOrbitRadius, 0, 0);
        scene.add(asteroid);
    }

    function createStars() {
        var starsGeometry = new THREE.BufferGeometry();
        var starCount = 2000;
        var positions = new Float32Array(starCount * 3);
        var sizes = new Float32Array(starCount);
        var twinklePhases = new Float32Array(starCount);

        for (var i = 0; i < starCount; i++) {
            var radius = 50 + Math.random() * 100;
            var theta = Math.random() * Math.PI * 2;
            var phi = Math.acos(2 * Math.random() - 1);

            positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);

            sizes[i] = Math.random() * 2 + 0.5;
            twinklePhases[i] = Math.random() * Math.PI * 2;
        }

        starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starsGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        starsGeometry.setAttribute('twinklePhase', new THREE.BufferAttribute(twinklePhases, 1));

        var vertexShader = [
            'attribute float size;',
            'attribute float twinklePhase;',
            'uniform float uTime;',
            'varying float vBrightness;',
            'void main() {',
            '    vBrightness = 0.5 + 0.5 * sin(uTime * 2.0 + twinklePhase);',
            '    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
            '    gl_PointSize = size * (300.0 / -mvPosition.z);',
            '    gl_Position = projectionMatrix * mvPosition;',
            '}'
        ].join('\n');

        var fragmentShader = [
            'varying float vBrightness;',
            'void main() {',
            '    float dist = length(gl_PointCoord - vec2(0.5));',
            '    if (dist > 0.5) discard;',
            '    float alpha = 1.0 - dist * 2.0;',
            '    alpha *= vBrightness;',
            '    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);',
            '}'
        ].join('\n');

        var starsMaterial = new THREE.ShaderMaterial({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            uniforms: {
                uTime: { value: 0 }
            },
            transparent: true,
            depthWrite: false
        });

        stars = new THREE.Points(starsGeometry, starsMaterial);
        scene.add(stars);
    }

    function createLight() {
        var pointLight = new THREE.PointLight(0xffcc66, 2, 50);
        pointLight.position.set(0, 0, 0);
        scene.add(pointLight);

        var ambientLight = new THREE.AmbientLight(0x111111);
        scene.add(ambientLight);
    }

    function onWindowResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    function onMouseDown(event) {
        isDragging = true;
        previousMouseX = event.clientX;
    }

    function onMouseMove(event) {
        if (isDragging) {
            var deltaX = event.clientX - previousMouseX;
            cameraAngle += deltaX * 0.005;
            camera.position.x = 8 * Math.sin(cameraAngle);
            camera.position.z = 8 * Math.cos(cameraAngle);
            camera.lookAt(0, 0, 0);
            previousMouseX = event.clientX;
        }
    }

    function onMouseUp() {
        isDragging = false;
    }

    function onClick(event) {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        var intersects = raycaster.intersectObjects([core, asteroid]);

        if (intersects.length > 0) {
            var object = intersects[0].object;

            if (selectedObject === object) {
                deselectObject();
            } else {
                if (selectedObject) {
                    deselectObject();
                }
                selectObject(object, event);
            }
        } else {
            if (selectedObject) {
                deselectObject();
            }
        }
    }

    function selectObject(object, event) {
        selectedObject = object;

        if (object.userData.type === 'core') {
            isCorePaused = true;
            object.material.uniforms.uTime.value = object.material.uniforms.uTime.value;
            showLabel(event.clientX, event.clientY, coreInfo);
        } else if (object.userData.type === 'asteroid') {
            isAsteroidPaused = true;
            showLabel(event.clientX, event.clientY, asteroidInfo);
        }

        object.material.emissive = new THREE.Color(0x333333);
    }

    function deselectObject() {
        if (selectedObject) {
            if (selectedObject.userData.type === 'core') {
                isCorePaused = false;
            } else if (selectedObject.userData.type === 'asteroid') {
                isAsteroidPaused = false;
            }

            if (selectedObject.material.emissive) {
                selectedObject.material.emissive = new THREE.Color(0x000000);
            }

            selectedObject = null;
        }

        label.classList.add('hidden');
    }

    function showLabel(x, y, info) {
        label.innerHTML = '<div class="title">' + info.title + '</div><div class="info">' + info.info + '</div>';
        label.style.left = x + 'px';
        label.style.top = y + 'px';
        label.classList.remove('hidden');
    }

    function animate() {
        requestAnimationFrame(animate);

        var time = performance.now() * 0.001;

        if (!isCorePaused && core) {
            core.rotation.y += coreRotationSpeed;
            core.material.uniforms.uTime.value = time;
        }

        if (!isAsteroidPaused && asteroid) {
            asteroidOrbitAngle += 0.005;
            asteroid.position.x = asteroidOrbitRadius * Math.cos(asteroidOrbitAngle) * Math.cos(Math.PI / 4);
            asteroid.position.y = -asteroidOrbitRadius * Math.sin(asteroidOrbitAngle) * Math.sin(Math.PI / 4);
            asteroid.position.z = asteroidOrbitRadius * Math.sin(asteroidOrbitAngle);
            asteroid.rotation.x += coreRotationSpeed * 2;
            asteroid.rotation.y += coreRotationSpeed * 2;
        }

        if (stars) {
            stars.material.uniforms.uTime.value = time;
        }

        renderer.render(scene, camera);
    }

    init();
})();
