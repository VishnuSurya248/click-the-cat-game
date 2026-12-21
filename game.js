// --- This entire script will NOT run on mobile ---

const root = document.documentElement;
const scoreDisplay = document.getElementById('score-display');
const catEmoji = document.getElementById('cat-emoji');
const bombEmoji = document.getElementById('bomb-emoji'); // Moving trap template
const contentDiv = document.querySelector('.content');
const welcomeMessage = document.getElementById('welcome-message');

// --- PRE-LOAD AUDIO FILES ---
const meowSound = new Audio('meow.mp3');
const bombSound = new Audio('trap.mp3');
// ----------------------------

let nextMilestone = 10;
let inactivityTimer = null;
let score = 0;
let highScore = 0;
let isGamePaused = false;
const highScoreDisplay = document.getElementById('high-score-display');
const HIGH_SCORE_KEY = 'catGameHighScore'; 

let stickyTraps = []; // Holds all static/sticky traps placed randomly on the page
let catInterval = null;
let bombInterval = null; 
let bombTimer = null;

// --- CREATE GAME OVER / PAUSE OVERLAY ---
const trapOverlay = document.createElement('div');
trapOverlay.id = 'trap-overlay';
trapOverlay.classList.add('hidden');

const trapOverlayImg = document.createElement('img');
trapOverlayImg.id = 'trap-overlay-img';
trapOverlayImg.src = 'mousetrap.png'; // <-- Change to your exact filename
trapOverlayImg.alt = 'Caught in Trap';

const trapOverlayTitle = document.createElement('h2');
trapOverlayTitle.textContent = 'CAUGHT IN A TRAP!';

const trapOverlayScore = document.createElement('p');
const trapOverlayBest = document.createElement('p');

const restartBtn = document.createElement('button');
restartBtn.id = 'restart-game-btn';
restartBtn.textContent = 'Restart Game';

if (trapOverlayImg.src) {
    trapOverlay.appendChild(trapOverlayImg);
}
trapOverlay.appendChild(trapOverlayTitle);
trapOverlay.appendChild(trapOverlayScore);
trapOverlay.appendChild(trapOverlayBest);
trapOverlay.appendChild(restartBtn);
document.body.appendChild(trapOverlay);
// ----------------------------------------

// --- CUSTOM GLITCH & AVOIDANCE CURSOR ---
const fakeCursor = document.createElement('div');
fakeCursor.id = 'fake-cursor';
fakeCursor.textContent = '➤';
document.body.appendChild(fakeCursor);
document.body.classList.add('custom-cursor-active');

let realMouseX = window.innerWidth / 2;
let realMouseY = window.innerHeight / 2;
let displayCursorX = realMouseX;
let displayCursorY = realMouseY;

const DANGER_RADIUS = 170;
const MAX_ESCAPE_PUSH = 95;
const MAX_SHAKE = 14;

function updateCursorEffect() {
    let targetX = realMouseX;
    let targetY = realMouseY;
    let isNearTrap = false;

    if (!isGamePaused) {
        // Collect the moving trap (if visible) + all sticky traps
        const allTraps = [...stickyTraps];
        if (!bombEmoji.classList.contains('hidden')) {
            allTraps.push(bombEmoji);
        }

        let closestTrap = null;
        let closestDist = DANGER_RADIUS;

        for (const trap of allTraps) {
            const rect = trap.getBoundingClientRect();
            const trapX = rect.left + rect.width / 2;
            const trapY = rect.top + rect.height / 2;
            const dist = Math.hypot(realMouseX - trapX, realMouseY - trapY);

            if (dist < closestDist) {
                closestDist = dist;
                closestTrap = { x: trapX, y: trapY, dist };
            }
        }

        if (closestTrap) {
            isNearTrap = true;
            const dx = realMouseX - closestTrap.x;
            const dy = realMouseY - closestTrap.y;
            const intensity = 1 - closestTrap.dist / DANGER_RADIUS;

            const angle = Math.atan2(dy, dx);
            const push = intensity * MAX_ESCAPE_PUSH;
            targetX += Math.cos(angle) * push;
            targetY += Math.sin(angle) * push;

            targetX += (Math.random() - 0.5) * 2 * MAX_SHAKE * intensity;
            targetY += (Math.random() - 0.5) * 2 * MAX_SHAKE * intensity;
        }
    }

    displayCursorX += (targetX - displayCursorX) * (isNearTrap ? 0.35 : 0.75);
    displayCursorY += (targetY - displayCursorY) * (isNearTrap ? 0.35 : 0.75);

    fakeCursor.style.left = `${displayCursorX}px`;
    fakeCursor.style.top = `${displayCursorY}px`;
    fakeCursor.classList.toggle('glitch', isNearTrap);

    requestAnimationFrame(updateCursorEffect);
}
requestAnimationFrame(updateCursorEffect);
// ----------------------------------------

// --- HIGH SCORE FUNCTIONS ---
function loadHighScore() {
    const savedHighScore = localStorage.getItem(HIGH_SCORE_KEY) || 0;
    highScore = Number(savedHighScore);
    highScoreDisplay.textContent = `Best: ${highScore}`;
}
function updateAndSaveHighScore() {
    if (score > highScore) {
        highScore = score;
        highScoreDisplay.textContent = `Best: ${highScore}`;
        localStorage.setItem(HIGH_SCORE_KEY, highScore);
    }
}

// --- COLOR GENERATION ---
const numColors = 50000;
const colors = [];
for (let i = 0; i < numColors; i++) {
    let hue = (i / numColors) * 360;
    colors.push(`hsl(${hue}, 100%, 50%)`);
}
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}
shuffle(colors);

// --- MOUSE/COLOR INTERACTION ---
function handleInteraction(x, y) {
    let percentX = x / window.innerWidth;
    let percentY = y / window.innerHeight;
    let combinedPercent = (percentX + percentY) / 2;
    let index = Math.floor(combinedPercent * numColors);
    if (index === numColors) index = numColors - 1;
    root.style.setProperty('--dot-color', colors[index]);
}
window.addEventListener('mousemove', (event) => {
    realMouseX = event.clientX;
    realMouseY = event.clientY;
    handleInteraction(event.clientX, event.clientY);
    if (isGamePaused) return;

    contentDiv.classList.add('hidden');
    if (inactivityTimer) {
        clearTimeout(inactivityTimer);
    }
    inactivityTimer = setTimeout(() => {
        contentDiv.classList.remove('hidden');
    }, 3000); 
});

// --- GAME LOGIC FUNCTIONS ---
function moveCatRandomly() {
    if (isGamePaused) return;
    const maxX = window.innerWidth - catEmoji.offsetWidth;
    const maxY = window.innerHeight - catEmoji.offsetHeight;
    const newX = Math.random() * Math.max(0, maxX);
    const newY = Math.random() * Math.max(0, maxY);
    catEmoji.style.left = `${newX}px`;
    catEmoji.style.top = `${newY}px`;
}
catInterval = setInterval(moveCatRandomly, 1000);

function moveElementRandomly(el) {
    const w = el.offsetWidth || 100;
    const h = el.offsetHeight || 100;
    const maxX = Math.max(0, window.innerWidth - w);
    const maxY = Math.max(0, window.innerHeight - h);
    const newX = Math.random() * maxX;
    const newY = Math.random() * maxY;
    el.style.left = `${newX}px`;
    el.style.top = `${newY}px`;
}

function moveMovingTrap() {
    if (isGamePaused) return;
    if (!bombEmoji.classList.contains('hidden')) {
        moveElementRandomly(bombEmoji);
    }
}

// --- PAUSE GAME & SHOW TRAP OVERLAY (KEEPS SCORE VISIBLE) ---
function handleTrapClick() {
    if (isGamePaused) return;
    isGamePaused = true;

    // Play trap sound and screen shake
    bombSound.currentTime = 0;
    bombSound.play();
    document.body.classList.add('shake');
    setTimeout(() => { document.body.classList.remove('shake'); }, 500);

    // Stop movement and hide active traps/glitch
    if (bombInterval) { clearInterval(bombInterval); bombInterval = null; }
    if (bombTimer) { clearTimeout(bombTimer); bombTimer = null; }
    fakeCursor.classList.remove('glitch');

    // Keep score as-is (do NOT reset to 0) and display it in the popup
    trapOverlayScore.textContent = `Your Score: ${score}`;
    trapOverlayBest.textContent = `Best Score: ${highScore}`;
    trapOverlay.classList.remove('hidden');
}

// --- RESTART GAME FROM THE BEGINNING ---
function restartGame() {
    isGamePaused = false;
    score = 0;
    scoreDisplay.textContent = `Score: ${score}`;
    nextMilestone = 10;
    updateWelcomeMessage();

    hideAllTraps();
    trapOverlay.classList.add('hidden');
    moveCatRandomly();
}
restartBtn.addEventListener('click', restartGame);

// --- SHOW / RESET THE 1 MOVING TRAP ---
function spawnMovingTrap() {
    if (bombInterval) { clearInterval(bombInterval); bombInterval = null; }
    if (bombTimer) { clearTimeout(bombTimer); bombTimer = null; }

    bombEmoji.classList.remove('hidden');
    bombEmoji.classList.add('intimidating');
    moveElementRandomly(bombEmoji);

    bombInterval = setInterval(moveMovingTrap, 900);
    bombTimer = setTimeout(() => {
        bombEmoji.classList.add('hidden');
        bombEmoji.classList.remove('intimidating');
        if (bombInterval) { clearInterval(bombInterval); bombInterval = null; }
        bombTimer = null;
    }, 30000);
}

// --- PLACE 1 STICKY (STATIC) TRAP RANDOMLY ON THE PAGE ---
function spawnStickyTrap() {
    const baseStyle = window.getComputedStyle(bombEmoji);
    const sticky = bombEmoji.cloneNode(true);
    sticky.removeAttribute('id');
    sticky.classList.remove('hidden');
    sticky.classList.add('sticky-trap', 'intimidating');

    sticky.style.position = 'fixed';
    sticky.style.width = baseStyle.width;
    sticky.style.height = baseStyle.height;
    sticky.style.zIndex = baseStyle.zIndex || '10';
    sticky.style.transform = baseStyle.transform || 'translate(-50%, -50%)';
    sticky.style.transition = 'none';
    sticky.style.cursor = 'pointer';
    sticky.style.display = 'block';

    sticky.addEventListener('click', handleTrapClick);
    bombEmoji.parentNode.appendChild(sticky);

    moveElementRandomly(sticky);
    stickyTraps.push(sticky);
}

function hideAllTraps() {
    bombEmoji.classList.add('hidden');
    bombEmoji.classList.remove('intimidating');

    stickyTraps.forEach(trap => trap.remove());
    stickyTraps = [];

    fakeCursor.classList.remove('glitch');
    if (bombInterval) { clearInterval(bombInterval); bombInterval = null; }
    if (bombTimer) { clearTimeout(bombTimer); bombTimer = null; }
}

function updateWelcomeMessage() {
    welcomeMessage.textContent = `Click the cat... but watch out at Score ${nextMilestone}!`;
}

// --- CLICK LISTENERS ---
catEmoji.addEventListener('click', () => {
    if (isGamePaused) return;

    score++;
    scoreDisplay.textContent = `Score: ${score}`;
    updateAndSaveHighScore();
    
    meowSound.currentTime = 0;
    meowSound.play();

    catEmoji.classList.add('clicked');
    setTimeout(() => {
        catEmoji.classList.remove('clicked');
    }, 200);

    // Score 10: 1 moving trap
    // Score 20: 1 moving trap + 1 sticky trap
    // Score 30+: 1 moving trap + another sticky trap stays on the page
    if (score > 0 && score % 10 === 0) {
        spawnMovingTrap();
        if (score >= 20) {
            spawnStickyTrap();
        }
        nextMilestone = score + 10;
        updateWelcomeMessage();
    }
});

bombEmoji.addEventListener('click', handleTrapClick);
        
// --- CHEAT CODE FUNCTION ---
function setScore(newScore) {
    isGamePaused = false;
    trapOverlay.classList.add('hidden');

    score = newScore;
    scoreDisplay.textContent = `Score: ${score}`;
    updateAndSaveHighScore(); 
    nextMilestone = Math.floor(score / 10) * 10 + 10;
    updateWelcomeMessage();
    
    hideAllTraps();

    if (score >= 10) {
        spawnMovingTrap();
        const stickyCount = Math.floor(score / 10) - 1;
        for (let i = 0; i < stickyCount; i++) {
            spawnStickyTrap();
        }
        console.log(`Cheat active! Score: ${score} (1 moving trap + ${stickyCount} sticky trap(s)).`);
    } else {
        console.log(`CHEAT ACTIVATED! Score set to ${score}. Next milestone is ${nextMilestone}.`);
    }
}
        
// --- INITIALIZATION ---
loadHighScore();
moveCatRandomly(); 
updateWelcomeMessage(); 
window.setScore = setScore;