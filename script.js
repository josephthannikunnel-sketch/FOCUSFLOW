
// ===================================
// 1. GET HTML ELEMENTS
// ===================================

const timerDisplay = document.getElementById("timer");

const subjectSelect = document.getElementById("subjectSelect");

const startBtn = document.getElementById("startBtn");

const pauseBtn = document.getElementById("pauseBtn");

const completeBtn = document.getElementById("completeBtn");

const completedSessionsDisplay =
    document.getElementById("completedSessions");

const recentActivity =
    document.getElementById("recentActivity");


// ===================================
// 2. TIMER VARIABLES
// ===================================
let todayStudySeconds = 0;

let timeLeft = 25 * 60;

let timerInterval = null;

let isRunning = false;

let currentSubject = "";

let sessionStartTime = null;

let completedSessions = 0;


// ===================================
// 3. DISPLAY TIMER
// ===================================

function updateTimerDisplay() {

    const minutes = Math.floor(timeLeft / 60);

    const seconds = timeLeft % 60;

    const formattedMinutes = String(minutes).padStart(2, "0");

    const formattedSeconds = String(seconds).padStart(2, "0");

    timerDisplay.textContent =
        `${formattedMinutes}:${formattedSeconds}`;

}


// ===================================
// 4. START TIMER
// ===================================

startBtn.addEventListener("click", function () {

    if (isRunning) {
        return;
    }

    if (timeLeft === 0) {
        alert("Complete or reset your previous session first.");
        return;
    }

    if (!currentSubject) {

        currentSubject = subjectSelect.value;

    }

    if (!currentSubject) {

        alert("Please select a subject first!");

        return;

    }

    if (!sessionStartTime) {

        sessionStartTime = Date.now();

    }

    isRunning = true;

    timerInterval = setInterval(function () {

        timeLeft--;

        todayStudySeconds++;

        updateTimerDisplay();

        updateStudyTimeDisplay();

        if (timeLeft <= 0) {

            clearInterval(timerInterval);

            timerInterval = null;

            isRunning = false;

            completeSession();

        }

    }, 1000);

});


// ===================================
// 5. PAUSE TIMER
// ===================================

pauseBtn.addEventListener("click", function () {

    if (!isRunning) {
        return;
    }

    clearInterval(timerInterval);

    timerInterval = null;

    isRunning = false;

});


// ===================================
// 6. COMPLETE SESSION
// ===================================

function completeSession() {

    clearInterval(timerInterval);

    timerInterval = null;

    isRunning = false;

    const elapsedSeconds = 25 * 60 - timeLeft;

    if (elapsedSeconds <= 0 || !currentSubject) {

        alert("No study time recorded.");

        return;

    }

    completedSessions++;

    completedSessionsDisplay.textContent = completedSessions;

    const minutesStudied = Math.floor(elapsedSeconds / 60);

    const activityItem = document.createElement("p");

    activityItem.textContent =
        `${currentSubject} - ${minutesStudied} minutes studied`;

    recentActivity.prepend(activityItem);

    alert("Great work! Your study session has been recorded.");

    resetTimer();

}

function updateStudyTimeDisplay() {

    const hours = Math.floor(todayStudySeconds / 3600);

    const minutes = Math.floor((todayStudySeconds % 3600) / 60);

    document.getElementById("todayTime").textContent =
        `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;

}


// ===================================
// 7. RESET TIMER
// ===================================

function resetTimer() {

    clearInterval(timerInterval);

    timerInterval = null;

    timeLeft = 25 * 60;

    isRunning = false;

    currentSubject = "";

    sessionStartTime = null;

    subjectSelect.value = "";

    updateTimerDisplay();

}


// ===================================
// 8. COMPLETE BUTTON
// ===================================

completeBtn.addEventListener("click", function () {

    if (isRunning || sessionStartTime) {

        completeSession();

    } else {

        alert("Start a study session first!");

    }

});


// ===================================
// 9. INITIAL DISPLAY
// ===================================

updateTimerDisplay();
updateStudyTimeDisplay();