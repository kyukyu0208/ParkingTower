
// 1. WebGL 초기화
const canvas = document.getElementById("gl-canvas");
const gl = canvas.getContext("webgl");

if (!gl) {
    alert("WebGL을 지원하지 않는 브라우저입니다.");
    throw new Error("WebGL 초기화 실패");
}

gl.clearColor(0.06, 0.09, 0.15, 1.0);
gl.enable(gl.DEPTH_TEST);


// 2. Vertex Shader
const vertexShaderSource = `
    attribute vec3 aPosition;

    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProjection;

    void main() {
        gl_Position = uProjection
                    * uView
                    * uModel
                    * vec4(aPosition, 1.0);
    }
`;


// 3. Fragment Shader
const fragmentShaderSource = `
    precision mediump float;

    uniform vec4 uColor;

    void main() {
        gl_FragColor = uColor;
    }
`;


// 4. Shader 생성
function createShader(type, source) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
    }

    return shader;
}

const vertexShader = createShader(
    gl.VERTEX_SHADER,
    vertexShaderSource
);

const fragmentShader = createShader(
    gl.FRAGMENT_SHADER,
    fragmentShaderSource
);

const program = gl.createProgram();

gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);
gl.linkProgram(program);

if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
}

gl.useProgram(program);


// 5. 기본 큐브 정점 데이터
const vertices = new Float32Array([
    -0.5, -0.5, -0.5,
     0.5, -0.5, -0.5,
     0.5,  0.5, -0.5,
    -0.5,  0.5, -0.5,

    -0.5, -0.5,  0.5,
     0.5, -0.5,  0.5,
     0.5,  0.5,  0.5,
    -0.5,  0.5,  0.5
]);

const indices = new Uint16Array([
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    0, 4, 7, 0, 7, 3,
    1, 5, 6, 1, 6, 2,
    3, 2, 6, 3, 6, 7,
    0, 1, 5, 0, 5, 4
]);


// 6. GPU 버퍼 생성
const vertexBuffer = gl.createBuffer();

gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
gl.bufferData(
    gl.ARRAY_BUFFER,
    vertices,
    gl.STATIC_DRAW
);

const indexBuffer = gl.createBuffer();

gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    indices,
    gl.STATIC_DRAW
);

const aPosition = gl.getAttribLocation(
    program, "aPosition"
);

gl.vertexAttribPointer(
    aPosition, 3, gl.FLOAT, false, 0, 0
);

gl.enableVertexAttribArray(aPosition);


// 7. Uniform 변수 연결
const uModel = gl.getUniformLocation(program, "uModel");
const uView = gl.getUniformLocation(program, "uView");
const uProjection = gl.getUniformLocation(program, "uProjection");
const uColor = gl.getUniformLocation(program, "uColor");


// 8. 모델 변환 행렬
function modelMatrix(x, y, z, sx, sy, sz) {
    return new Float32Array([
        sx, 0,  0,  0,
        0,  sy, 0,  0,
        0,  0,  sz, 0,
        x,  y,  z,  1
    ]);
}


// 9. 원근 투영 행렬
function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);

    return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) / (near - far), -1,
        0, 0, (2 * far * near) / (near - far), 0
    ]);
}


// 10. 벡터 계산 함수
function normalize(v) {
    const length = Math.hypot(v[0], v[1], v[2]);

    return v.map(value => value / length);
}

function subtract(a, b) {
    return [
        a[0] - b[0],
        a[1] - b[1],
        a[2] - b[2]
    ];
}

function cross(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

function dot(a, b) {
    return a[0] * b[0]
         + a[1] * b[1]
         + a[2] * b[2];
}


// 11. 카메라 관측 행렬
function lookAt(eye, target, up) {
    const z = normalize(subtract(eye, target));
    const x = normalize(cross(up, z));
    const y = cross(z, x);

    return new Float32Array([
        x[0], y[0], z[0], 0,
        x[1], y[1], z[1], 0,
        x[2], y[2], z[2], 0,

        -dot(x, eye),
        -dot(y, eye),
        -dot(z, eye),
        1
    ]);
}


// 12. 큐브 그리기
function drawCube(x, y, z, sx, sy, sz, color) {
    const model = modelMatrix(
        x, y, z, sx, sy, sz
    );

    gl.uniformMatrix4fv(uModel, false, model);
    gl.uniform4fv(uColor, color);

    gl.drawElements(
        gl.TRIANGLES,
        indices.length,
        gl.UNSIGNED_SHORT,
        0
    );
}


// 13. 주차 타워 기본 설정
const FLOORS = 5;
const SLOTS_PER_FLOOR = 4;
const FLOOR_HEIGHT = 2.5;

const parkingSpaces = [];

const slotPositions = [
    [-3.0, -2.0],
    [-3.0,  2.0],
    [ 3.0, -2.0],
    [ 3.0,  2.0]
];

for (let floor = 0; floor < FLOORS; floor++) {
    for (let slot = 0; slot < SLOTS_PER_FLOOR; slot++) {

        parkingSpaces.push({
            floor: floor,
            slot: slot,
            x: slotPositions[slot][0],
            y: floor * FLOOR_HEIGHT,
            z: slotPositions[slot][1],
            status: "empty",
            carId: null
        });
    }
}


// 14. 색상 설정
const COLORS = {
    ground: [0.20, 0.24, 0.30, 1.0],
    floor: [0.45, 0.50, 0.57, 1.0],
    pillar: [0.72, 0.76, 0.82, 1.0],
    empty: [0.12, 0.65, 0.32, 1.0],
    reserved: [0.95, 0.70, 0.10, 1.0],
    occupied: [0.85, 0.18, 0.18, 1.0],
    elevator: [0.15, 0.50, 0.95, 1.0],
    rail: [0.95, 0.75, 0.20, 1.0]
};


// 15. 주차 타워 그리기
function drawTower() {

    // 전체 지면
    // 전체 지면
drawCube(
    0, -0.4, 1.5,
    12, 0.5, 15,
    COLORS.ground
);

    // 각 층의 바닥
    for (let floor = 0; floor < FLOORS; floor++) {
        const y = floor * FLOOR_HEIGHT;

        // 왼쪽 바닥
        drawCube(
            -3, y - 0.15, 0,
            4, 0.3, 8,
            COLORS.floor
        );

        // 오른쪽 바닥
        drawCube(
            3, y - 0.15, 0,
            4, 0.3, 8,
            COLORS.floor
        );
    }

    // 외곽 기둥
    for (const x of [-5, 5]) {
        for (const z of [-4, 4]) {

            drawCube(
                x, 5.5, z,
                0.3, 12, 0.3,
                COLORS.pillar
            );
        }
    }

    // 층별 주차 공간
    for (const space of parkingSpaces) {

        drawCube(
            space.x,
            space.y + 0.04,
            space.z,
            2.5, 0.08, 3.2,
            COLORS[space.status]
        );
    }

    // 승강 장치 레일
    for (const x of [-0.9, 0.9]) {
        drawCube(
            x, 5.5, 0,
            0.15, 12, 0.15,
            COLORS.rail
        );
    }
}


// 16. 승강 장치
let elevatorY = 0;

function drawElevator() {

    drawCube(
        0, elevatorY - 0.1, 0,
        1.8, 0.2, 3.5,
        COLORS.elevator
    );
}


// 17. 층별 주차 현황 표시
function updateParkingGrid() {
    const grid = document.getElementById("parking-grid");

    grid.innerHTML = "";

    for (let floor = FLOORS - 1; floor >= 0; floor--) {

        const row = document.createElement("div");
        row.className = "floor-row";

        const label = document.createElement("span");
        label.textContent = `${floor + 1}층`;

        row.appendChild(label);

        for (let slot = 0; slot < SLOTS_PER_FLOOR; slot++) {

            const space =
                parkingSpaces[floor * SLOTS_PER_FLOOR + slot];

            const cell = document.createElement("div");

            cell.className = `slot ${space.status}`;
            cell.textContent = `${floor + 1}-${slot + 1}`;

            row.appendChild(cell);
        }

        grid.appendChild(row);
    }

    document.getElementById("total-count").textContent =
        parkingSpaces.length;

    document.getElementById("parked-count").textContent =
        parkingSpaces.filter(s => s.status === "occupied").length;

    document.getElementById("empty-count").textContent =
        parkingSpaces.filter(s => s.status === "empty").length;
}


// 18. 카메라 설정
let angleX = 0.35;
let angleY = 0.75;
let distance = 25;

let dragging = false;
let lastX = 0;
let lastY = 0;


// 19. 마우스 드래그
canvas.addEventListener("mousedown", event => {
    dragging = true;

    lastX = event.clientX;
    lastY = event.clientY;

    canvas.style.cursor = "grabbing";
});

window.addEventListener("mouseup", () => {
    dragging = false;

    canvas.style.cursor = "grab";
});

window.addEventListener("mousemove", event => {
    if (!dragging) return;

    angleY += (event.clientX - lastX) * 0.01;
    angleX += (event.clientY - lastY) * 0.01;

    angleX = Math.max(-0.2, Math.min(1.4, angleX));

    lastX = event.clientX;
    lastY = event.clientY;
});


// 20. 마우스 휠 확대 및 축소
canvas.addEventListener("wheel", event => {

    event.preventDefault();

    distance += event.deltaY * 0.02;

    distance = Math.max(12, Math.min(45, distance));

}, { passive: false });



// 21. 렌더링 함수
function render(currentTime) {

    // 프레임 사이의 시간 계산
    const dt = lastTime === 0
        ? 0
        : Math.min(
            (currentTime - lastTime) / 1000,
            0.05
        );

    lastTime = currentTime;

    // 시뮬레이션 상태 갱신
    updateSimulation(dt * simulationSpeed);

    // 화면 초기화
    gl.viewport(0, 0, canvas.width, canvas.height);

    gl.clear(
        gl.COLOR_BUFFER_BIT |
        gl.DEPTH_BUFFER_BIT
    );

    // 카메라 관측 대상
    const target = [0, 5, 0];

    // 카메라 위치 계산
    const eye = [
        distance * Math.cos(angleX) * Math.sin(angleY),

        5 + distance * Math.sin(angleX),

        distance * Math.cos(angleX) * Math.cos(angleY)
    ];

    const view = lookAt(
        eye,
        target,
        [0, 1, 0]
    );

    const projection = perspective(
        Math.PI / 4,
        canvas.width / canvas.height,
        0.1,
        100
    );

    gl.uniformMatrix4fv(
        uView, false, view
    );

    gl.uniformMatrix4fv(
        uProjection, false, projection
    );

    // 주차 타워 그리기
    drawTower();

    // 승강 장치 그리기
    drawElevator();

    // 차량 이송 장치 그리기
    drawTransferDevice();

    // 모든 자동차 그리기
    drawCars();

    // 다음 프레임 요청
    requestAnimationFrame(render);
}



// 22. 차량 및 시뮬레이션 변수
let cars = [];
let nextCarId = 1;

let currentTask = null;
let paused = false;
let simulationSpeed = 1;
let lastTime = 0;

const CAR_COLORS = [
    [0.90, 0.15, 0.15, 1],
    [0.15, 0.45, 0.95, 1],
    [0.95, 0.95, 0.95, 1],
    [0.95, 0.75, 0.10, 1],
    [0.15, 0.75, 0.65, 1],
    [0.45, 0.25, 0.80, 1]
];


// 23. 자동차 모델링
function drawCar(car) {
    const x = car.x;
    const y = car.y;
    const z = car.z;

    // 자동차 몸체
    drawCube(
        x, y + 0.35, z,
        1.45, 0.45, 2.7,
        car.color
    );

    // 자동차 지붕
    drawCube(
        x, y + 0.72, z - 0.15,
        1.2, 0.35, 1.4,
        car.color
    );

    // 앞 유리
    drawCube(
        x, y + 0.67, z + 0.56,
        1.1, 0.25, 0.06,
        [0.25, 0.55, 0.75, 1]
    );

    // 뒤 유리
    drawCube(
        x, y + 0.67, z - 0.86,
        1.1, 0.25, 0.06,
        [0.25, 0.55, 0.75, 1]
    );

    // 좌우 창문
    for (const side of [-1, 1]) {
        drawCube(
            x + side * 0.61,
            y + 0.73,
            z - 0.15,
            0.04, 0.23, 1.1,
            [0.25, 0.55, 0.75, 1]
        );
    }

    // 자동차 바퀴 4개
    for (const wx of [-0.68, 0.68]) {
        for (const wz of [-0.85, 0.85]) {
            drawCube(
                x + wx, y + 0.17, z + wz,
                0.25, 0.34, 0.45,
                [0.05, 0.05, 0.05, 1]
            );
        }
    }

    // 전조등
    for (const lx of [-0.45, 0.45]) {
        drawCube(
            x + lx, y + 0.38, z + 1.36,
            0.3, 0.15, 0.06,
            [1.0, 0.95, 0.65, 1]
        );
    }

    // 후미등
    for (const lx of [-0.45, 0.45]) {
        drawCube(
            x + lx, y + 0.38, z - 1.36,
            0.3, 0.15, 0.06,
            [1.0, 0.05, 0.05, 1]
        );
    }
}


// 24. 모든 자동차 그리기
function drawCars() {
    for (const car of cars) {
        drawCar(car);
    }
}

// 25. 현재 작업 상태 표시
function setStatus(message) {
    document.getElementById("status").textContent = message;
}


// 26. 출차 차량 선택 목록 갱신
function updateCarSelect() {
    const select = document.getElementById("car-select");
    const previousValue = select.value;

    select.innerHTML =
        '<option value="">출차할 차량 선택</option>';

    for (const car of cars) {
        if (car.status === "parked") {
            const option = document.createElement("option");

            option.value = car.id;

            option.textContent =
                `차량 ${car.id}번 - ` +
                `${car.space.floor + 1}층 ` +
                `${car.space.slot + 1}번`;

            select.appendChild(option);
        }
    }

    select.value = previousValue;

    if (select.selectedIndex === -1) {
        select.selectedIndex = 0;
    }
}


// 27. 부드러운 이동 함수
function moveToward(current, target, speed, dt) {
    const difference = target - current;
    const step = speed * dt;

    if (Math.abs(difference) <= step) {
        return target;
    }

    return current + Math.sign(difference) * step;
}

// 28. 자동 입차 시작
function startParking() {
    if (currentTask !== null) {
        setStatus("현재 다른 작업이 진행 중입니다.");
        return;
    }

    // 가장 낮은 층부터 빈자리 탐색
    const space = parkingSpaces.find(
        s => s.status === "empty"
    );

    if (!space) {
        setStatus("만차입니다. 입차할 수 없습니다.");
        return;
    }

    const carId = nextCarId++;

    // 주차 공간 예약
    space.status = "reserved";
    space.carId = carId;

    // 입구에 자동차 생성
    const car = {
        id: carId,
        x: 0,
        y: 0,
        z: 6,
        color: CAR_COLORS[
            (carId - 1) % CAR_COLORS.length
        ],
        status: "entering",
        space: space
    };

    cars.push(car);

    // 입차 작업 생성
    currentTask = {
        type: "parking",
        stage: 0,
        car: car,
        space: space
    };

    updateParkingGrid();

    setStatus(`차량 ${carId}번 입차 시작`);
}


// 29. 자동 입차 애니메이션
function updateParking(dt) {
    const task = currentTask;
    const car = task.car;
    const space = task.space;

    switch (task.stage) {

        // 승강 장치를 1층으로 이동
        case 0:
            elevatorY = moveToward(
                elevatorY, 0, 3, dt
            );

            setStatus("승강 장치가 1층으로 이동 중");

            if (elevatorY === 0) {
                task.stage = 1;
            }
            break;

        // 자동차를 승강 장치로 이동
        case 1:
            car.z = moveToward(
                car.z, 0, 3, dt
            );

            setStatus("차량이 승강 장치에 탑재되는 중");

            if (car.z === 0) {
                task.stage = 2;
            }
            break;

        // 승강 장치와 자동차를 목표 층으로 이동
        case 2:
            elevatorY = moveToward(
                elevatorY, space.y, 3, dt
            );

            car.y = elevatorY;

            setStatus(
                `${space.floor + 1}층으로 이동 중`
            );

            if (elevatorY === space.y) {
                task.stage = 3;
            }
            break;

        // 중앙 통로에서 목표 Z좌표로 이동
        case 3:
            car.z = moveToward(
                car.z, space.z, 2, dt
            );

            setStatus("차량 이송 장치 작동 중");

            if (car.z === space.z) {
                task.stage = 4;
            }
            break;

        // 좌우 주차 공간으로 이동
        case 4:
            car.x = moveToward(
                car.x, space.x, 2, dt
            );

            setStatus("차량이 주차 공간으로 이동 중");

            if (car.x === space.x) {
                task.stage = 5;
            }
            break;

        // 주차 완료
        case 5:
            space.status = "occupied";
            car.status = "parked";

            currentTask = null;

            updateParkingGrid();
            updateCarSelect();

            setStatus(
                `차량 ${car.id}번 주차 완료 ` +
                `(${space.floor + 1}층 ` +
                `${space.slot + 1}번)`
            );
            break;
    }
}

// 30. 자동 출차 시작
function startExit() {
    if (currentTask !== null) {
        setStatus("현재 다른 작업이 진행 중입니다.");
        return;
    }

    const selectedId =
        document.getElementById("car-select").value;

    if (selectedId === "") {
        setStatus("출차할 차량을 선택해주세요.");
        return;
    }

    const car = cars.find(
        c => c.id === Number(selectedId)
          && c.status === "parked"
    );

    if (!car) {
        setStatus("선택한 차량이 존재하지 않습니다.");
        return;
    }

    car.status = "exiting";

    currentTask = {
        type: "exit",
        stage: 0,
        car: car,
        space: car.space
    };

    updateCarSelect();

    setStatus(`차량 ${car.id}번 출차 시작`);
}


// 31. 자동 출차 애니메이션
function updateExit(dt) {
    const task = currentTask;
    const car = task.car;
    const space = task.space;

    switch (task.stage) {

        // 승강 장치를 차량이 있는 층으로 이동
        case 0:
            elevatorY = moveToward(
                elevatorY, space.y, 3, dt
            );

            setStatus(
                `승강 장치가 ${space.floor + 1}층으로 이동 중`
            );

            if (elevatorY === space.y) {
                task.stage = 1;
            }
            break;

        // 차량을 중앙 통로로 이동
        case 1:
            car.x = moveToward(
                car.x, 0, 2, dt
            );

            setStatus("주차 차량 회수 중");

            if (car.x === 0) {
                task.stage = 2;
            }
            break;

        // 차량을 승강 장치에 탑재
        case 2:
            car.z = moveToward(
                car.z, 0, 2, dt
            );

            setStatus("차량이 승강 장치에 탑재되는 중");

            if (car.z === 0) {
                task.stage = 3;
            }
            break;

        // 승강 장치와 차량을 1층으로 이동
        case 3:
            elevatorY = moveToward(
                elevatorY, 0, 3, dt
            );

            car.y = elevatorY;

            setStatus("차량이 1층으로 이동 중");

            if (elevatorY === 0) {
                task.stage = 4;
            }
            break;

        // 차량을 외부로 이동
        case 4:
            car.z = moveToward(
                car.z, 6, 3, dt
            );

            setStatus("차량이 출구로 이동 중");

            if (car.z === 6) {
                task.stage = 5;
            }
            break;

        // 출차 완료
        case 5:
            space.status = "empty";
            space.carId = null;

            cars = cars.filter(
                c => c.id !== car.id
            );

            currentTask = null;

            updateParkingGrid();
            updateCarSelect();

            setStatus(`차량 ${car.id}번 출차 완료`);
            break;
    }
}

// 32. 이송 장치 모델링
function drawTransferDevice() {
    if (!currentTask) return;

    const task = currentTask;
    const car = task.car;

    const transferring =
        (task.type === "parking" &&
            (task.stage === 3 || task.stage === 4)) ||
        (task.type === "exit" &&
            (task.stage === 1 || task.stage === 2));

    if (transferring) {
        drawCube(
            car.x,
            car.y - 0.05,
            car.z,
            1.7, 0.1, 3.0,
            [0.95, 0.65, 0.1, 1]
        );
    }
}


// 33. 시뮬레이션 상태 갱신
function updateSimulation(dt) {
    if (paused || currentTask === null) {
        return;
    }

    if (currentTask.type === "parking") {
        updateParking(dt);
    } else if (currentTask.type === "exit") {
        updateExit(dt);
    }
}

// 34. 초기화 기능
function resetSimulation() {
    cars = [];
    nextCarId = 1;

    currentTask = null;
    elevatorY = 0;
    paused = false;
    simulationSpeed = 1;

    angleX = 0.35;
    angleY = 0.75;
    distance = 25;

    for (const space of parkingSpaces) {
        space.status = "empty";
        space.carId = null;
    }

    document.getElementById("speed").value = 1;

    document.getElementById("speed-value").textContent =
        "1.0";

    updateParkingGrid();
    updateCarSelect();

    setStatus("초기화 완료 - 대기 중");
}


// 35. 버튼 이벤트 연결
document.getElementById("park-btn")
    .addEventListener("click", startParking);

document.getElementById("exit-btn")
    .addEventListener("click", startExit);

document.getElementById("pause-btn")
    .addEventListener("click", () => {
        paused = true;
        setStatus("일시정지 상태");
    });

document.getElementById("resume-btn")
    .addEventListener("click", () => {
        paused = false;
        setStatus("시뮬레이션 재개");
    });

document.getElementById("reset-btn")
    .addEventListener("click", resetSimulation);


// 36. 재생 속도 조절
document.getElementById("speed")
    .addEventListener("input", event => {

        simulationSpeed = Number(event.target.value);

        document.getElementById("speed-value")
            .textContent = simulationSpeed.toFixed(1);
    });


// 37. 프로그램 실행
updateParkingGrid();
updateCarSelect();

requestAnimationFrame(render);
