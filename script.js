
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

let todayStudySeconds = Number(
    localStorage.getItem("todayStudySeconds")
) || 0;

let timeLeft = 25 * 60;
let timerInterval = null;
let isRunning = false;
let currentSubject = "";
let sessionStartTime = null;

let sessions = JSON.parse(
    localStorage.getItem("sessions")
) || [];

let completedSessions = sessions.length;
// Daily goal (default: 4 hours)
let dailyGoalMinutes = Number(
    localStorage.getItem("dailyGoalMinutes")
) || 240;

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

            localStorage.setItem(
                "todayStudySeconds",
                todayStudySeconds
            );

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

    const minutesStudied = Math.floor(elapsedSeconds / 60);

    
    const currentDate = new Date();

    const dateISO = [
        currentDate.getFullYear(),
        String(currentDate.getMonth() + 1).padStart(2, "0"),
        String(currentDate.getDate()).padStart(2, "0")
    ].join("-");

    const newSession = {
        subject: currentSubject,
        duration: minutesStudied,
        date: currentDate.toLocaleDateString(),
        dateISO: dateISO
    };


    sessions.push(newSession);

    localStorage.setItem(
        "sessions",
        JSON.stringify(sessions)
    );

    completedSessions = sessions.length;

    completedSessionsDisplay.textContent = completedSessions;

    const activityItem = document.createElement("p");

    activityItem.textContent =
        `${currentSubject} - ${minutesStudied} minutes studied`;

    recentActivity.prepend(activityItem);

    alert("Great work! Your study session has been recorded.");

    resetTimer();
}

function displayRecentActivity() {
    recentActivity.innerHTML = "";

    sessions.slice().reverse().forEach(function(session) {
        const activityItem = document.createElement("p");

        activityItem.textContent =
            `${session.subject} - ${session.duration} minutes studied (${session.date})`;

        recentActivity.appendChild(activityItem);
    });
}


function updateStudyTimeDisplay() {

    const hours = Math.floor(todayStudySeconds / 3600);

    const minutes = Math.floor((todayStudySeconds % 3600) / 60);

    document.getElementById("todayTime").textContent =
        `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;
    updateGoalProgress();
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
displayRecentActivity();

completedSessionsDisplay.textContent = completedSessions;
// ===================================
// 10. SUBJECT MANAGEMENT
// ===================================


let subjects = JSON.parse(localStorage.getItem("subjects")) || [
    "Data Structures",
    "Mathematics",
    "Physics",
    "Programming"
];


function saveSubjects() {
    localStorage.setItem("subjects", JSON.stringify(subjects));
}

function updateSubjectDropdown() {
    subjectSelect.innerHTML =
        '<option value="">Select a subject</option>';

    subjects.forEach(function(subject) {
        const option = document.createElement("option");

        option.value = subject;
        option.textContent = subject;

        subjectSelect.appendChild(option);
    });
}

function displaySubjects() {

    const subjectsGrid = document.getElementById("subjectsGrid");

    subjectsGrid.innerHTML = "";

    subjects.forEach(function(subject, index) {

        const subjectCard = document.createElement("div");

        subjectCard.className = "subject-card";

        subjectCard.innerHTML = `
            <h3>${subject}</h3>

            <div class="subject-actions">
                <button onclick="editSubject(${index})">
                    Edit
                </button>

                <button onclick="deleteSubject(${index})">
                    Delete
                </button>
            </div>
        `;

        subjectsGrid.appendChild(subjectCard);

    });

    document.getElementById("totalSubjects").textContent =
        subjects.length;
    updateSubjectDropdown();

}
function addSubject() {

    const subjectName = prompt("Enter the subject name:");

    if (!subjectName || subjectName.trim() === "") {
        return;
    }

    subjects.push(subjectName.trim());
    saveSubjects();
    displaySubjects();

}
function editSubject(index) {

    const newName = prompt(
        "Enter the new subject name:",
        subjects[index]
    );

    if (!newName || newName.trim() === "") {
        return;
    }

    subjects[index] = newName.trim();
    saveSubjects();
    displaySubjects();

}
function deleteSubject(index) {

    const confirmation = confirm(
        "Are you sure you want to delete this subject?"
    );

    if (!confirmation) {
        return;
    }

    subjects.splice(index, 1);
    saveSubjects();
    displaySubjects();

}
document.getElementById("addSubjectBtn")
    .addEventListener("click", addSubject);

displaySubjects();

// ===================================
// 11. STUDY HISTORY
// ===================================

function displayStudyHistory() {

    const historyTableBody =
        document.getElementById("historyTableBody");

    const historyTotalSessions =
        document.getElementById("historyTotalSessions");

    const historyTotalTime =
        document.getElementById("historyTotalTime");

    // Clear previous table contents
    historyTableBody.innerHTML = "";

    // Calculate total sessions
    historyTotalSessions.textContent = sessions.length;

    // Calculate total study minutes
    const totalMinutes = sessions.reduce(
        function(total, session) {
            return total + session.duration;
        },
        0
    );

    historyTotalTime.textContent = totalMinutes + " min";

    // Show message if there are no sessions
    if (sessions.length === 0) {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td colspan="3">No study sessions recorded yet.</td>
        `;

        historyTableBody.appendChild(row);
        return;
    }

    // Display sessions, newest first
    sessions.slice().reverse().forEach(function(session) {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${session.subject}</td>
            <td>${session.duration} min</td>
            <td>${session.date}</td>
        `;

        historyTableBody.appendChild(row);

    });

}


// ===================================
// 12. PAGE NAVIGATION
// ===================================

const dashboardPage =
    document.getElementById("dashboardPage");

const historyPage =
    document.getElementById("historyPage");

const analyticsPage =
    document.getElementById("analyticsPage");

const dashboardLink =
    document.getElementById("dashboardLink");

const historyLink =
    document.getElementById("historyLink");

const subjectsLink =
    document.getElementById("subjectsLink");

const analyticsLink =
    document.getElementById("analyticsLink");

// Remove active status from all navigation links
function clearActiveLinks() {
    document.querySelectorAll(".nav-link").forEach(function(link) {
        link.classList.remove("active");
    });
}

// Show Dashboard
function showDashboard() {

    dashboardPage.style.display = "block";
    historyPage.style.display = "none";
    analyticsPage.style.display = "none";

    clearActiveLinks();
    dashboardLink.classList.add("active");
}

// Show Study History
function showHistory() {

    dashboardPage.style.display = "none";
    historyPage.style.display = "block";
    analyticsPage.style.display = "none";

    clearActiveLinks();
    historyLink.classList.add("active");

    displayStudyHistory();
}

// Show Analytics
function showAnalytics() {

    dashboardPage.style.display = "none";
    historyPage.style.display = "none";
    analyticsPage.style.display = "block";

    clearActiveLinks();
    analyticsLink.classList.add("active");

    displayAnalytics();
}

// Dashboard navigation
dashboardLink.addEventListener("click", function(event) {
    event.preventDefault();
    showDashboard();
});

// Study History navigation
historyLink.addEventListener("click", function(event) {
    event.preventDefault();
    showHistory();
});

// My Subjects navigation
subjectsLink.addEventListener("click", function(event) {
    event.preventDefault();

    showDashboard();

    document.querySelector(".subjects-section").scrollIntoView({
        behavior: "smooth"
    });
});

// Analytics navigation
analyticsLink.addEventListener("click", function(event) {
    event.preventDefault();
    showAnalytics();
});

// ===================================
// 13. ANALYTICS CALCULATIONS
// ===================================

function displayAnalytics() {

    // Calculate total study minutes
    const totalMinutes = sessions.reduce(
        function(total, session) {
            return total + Number(session.duration);
        },
        0
    );

    // Display total time and sessions
    document.getElementById("analyticsTotalTime").textContent =
        totalMinutes + " min";

    document.getElementById("analyticsTotalSessions").textContent =
        sessions.length;


    // ===================================
    // WEEKLY STUDY ACTIVITY
    // ===================================

    const weeklyChart = document.getElementById("weeklyChart");

    weeklyChart.innerHTML = "";

    const today = new Date();

    // Prepare the last seven days
    const weekData = [];

    for (let i = 6; i >= 0; i--) {

        const day = new Date(today);

        day.setDate(today.getDate() - i);

        weekData.push({
            date: day,
            minutes: 0
        });
    }

    // Match saved sessions with the days
    sessions.forEach(function(session) {

        const sessionDate = session.dateISO
            ? new Date(session.dateISO + "T00:00:00")
            : new Date(session.date);

        if (isNaN(sessionDate.getTime())) return;

        weekData.forEach(function(day) {

            if (
                sessionDate.getFullYear() === day.date.getFullYear() &&
                sessionDate.getMonth() === day.date.getMonth() &&
                sessionDate.getDate() === day.date.getDate()
            ) {
                day.minutes += Number(session.duration);
            }

        });

    });

    // Find the maximum for bar scaling
    const maximumMinutes = Math.max(
        ...weekData.map(function(day) {
            return day.minutes;
        }),
        1
    );

    // Display weekly bars
    weekData.forEach(function(day) {

        const dayName = day.date.toLocaleDateString("en-US", {
            weekday: "short"
        });

        const percentage =
            (day.minutes / maximumMinutes) * 100;

        const chartRow = document.createElement("div");

        chartRow.className = "chart-row";

        chartRow.innerHTML = `
            <span class="chart-day">${dayName}</span>

            <div class="chart-track">
                <div class="chart-bar" style="width: ${percentage}%"></div>
            </div>

            <span class="chart-value">${day.minutes} min</span>
        `;

        weeklyChart.appendChild(chartRow);

    });


    // ===================================
    // SUBJECT-WISE STUDY TIME
    // ===================================

    const subjectAnalytics =
        document.getElementById("subjectAnalytics");

    subjectAnalytics.innerHTML = "";

    const subjectTotals = {};

    sessions.forEach(function(session) {

        if (!subjectTotals[session.subject]) {
            subjectTotals[session.subject] = 0;
        }

        subjectTotals[session.subject] +=
            Number(session.duration);

    });

    const subjectNames = Object.keys(subjectTotals);

    if (subjectNames.length === 0) {

        subjectAnalytics.textContent =
            "No study data available yet.";

    } else {

        subjectNames.forEach(function(subject) {

            const minutes = subjectTotals[subject];

            const percentage =
                (minutes / totalMinutes) * 100;

            const subjectRow = document.createElement("div");

            subjectRow.className = "subject-chart-row";

            subjectRow.innerHTML = `
                <div class="subject-chart-heading">
                    <span>${subject}</span>
                    <span>${minutes} min</span>
                </div>

                <div class="chart-track">
                    <div class="chart-bar" style="width: ${percentage}%"></div>
                </div>
            `;

            subjectAnalytics.appendChild(subjectRow);

        });

    }

}

// ===================================
// 14. DAILY GOAL MANAGEMENT
// ===================================



// ===================================
// UPDATE GOAL PROGRESS
// ===================================

function updateGoalProgress() {

    // Convert today's study seconds into minutes
    const studiedMinutes = Math.floor(todayStudySeconds / 60);

    // Calculate percentage
    const percentage = Math.min(
        (studiedMinutes / dailyGoalMinutes) * 100,
        100
    );

    // Calculate remaining minutes
    const remainingMinutes = Math.max(
        dailyGoalMinutes - studiedMinutes,
        0
    );

    // Display goal
    const goalHours = dailyGoalMinutes / 60;

    document.getElementById("dailyGoalDisplay").textContent =
    goalHours + (goalHours === 1 ? " Hour" : " Hours");

    // Display percentage
    document.getElementById("goalProgressText").textContent =
        percentage.toFixed(1) + "% completed";

    // Update progress bar
    document.getElementById("goalProgressBar").style.width =
        percentage + "%";

    // Display remaining time
    const remainingHours = Math.floor(remainingMinutes / 60);

    const remainingMins = remainingMinutes % 60;

    document.getElementById("goalRemaining").textContent =
        remainingHours + "h " + remainingMins + "m remaining";
}


// ===================================
// CHANGE DAILY GOAL
// ===================================

document.getElementById("editGoalBtn")
    .addEventListener("click", function() {

        const newGoal = prompt(
            "Enter your daily study goal in hours:",
            dailyGoalMinutes / 60
        );

        if (newGoal === null) return;

        const hours = Number(newGoal);

        if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
            alert("Please enter a goal between 0 and 24 hours.");
            return;
        }

        dailyGoalMinutes = Math.round(hours * 60);

        localStorage.setItem(
            "dailyGoalMinutes",
            dailyGoalMinutes
        );

        updateGoalProgress();

        alert("Your daily goal has been updated!");
    });


// Initial display
updateGoalProgress();
