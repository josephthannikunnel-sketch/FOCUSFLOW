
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
// 2. TIMER VARIABLES AND SAVED DATA
// ===================================

let todayStudySeconds = Number(localStorage.getItem("todayStudySeconds"));
if (!Number.isFinite(todayStudySeconds) || todayStudySeconds < 0) {
    todayStudySeconds = 0;
}

let defaultTimerMinutes = Number(localStorage.getItem("defaultTimerMinutes"));
if (
    !Number.isInteger(defaultTimerMinutes) ||
    defaultTimerMinutes < 1 ||
    defaultTimerMinutes > 180
) {
    defaultTimerMinutes = 25;
}

let timeLeft = defaultTimerMinutes * 60;
let timerInterval = null;
let isRunning = false;
let currentSubject = "";
let sessionStartTime = null;

let sessionDurationSeconds = defaultTimerMinutes * 60;
let elapsedStudySeconds = 0;
let totalElapsedSeconds = 0;
let lastTrackedElapsedSeconds = 0;

let sessions = [];

try {
    const savedSessions = JSON.parse(localStorage.getItem("sessions"));

    sessions = Array.isArray(savedSessions)
        ? savedSessions
            .filter(session =>
                session &&
                typeof session.subject === "string" &&
                session.subject.trim() !== "" &&
                Number.isFinite(Number(session.duration)) &&
                Number(session.duration) >= 0
            )
            .map(session => ({
                ...session,
                duration: Number(session.duration)
            }))
        : [];
} catch (error) {
    console.error("Error loading sessions:", error);
    sessions = [];
}

function getLocalDateISO(date = new Date()) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

function getSessionSeconds(session) {
    if (Number.isFinite(Number(session.durationSeconds))) {
        return Number(session.durationSeconds);
    }

    // Support older sessions saved before this update.
    return Number(session.duration || 0) * 60;
}

function formatStudyDuration(seconds) {
    seconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }

    if (minutes > 0) {
        return `${minutes}m ${remainingSeconds}s`;
    }

    return `${remainingSeconds}s`;
}
const todayISO = getLocalDateISO();

let completedSessions = sessions.filter(
    session => session.dateISO === todayISO
).length;

let dailyGoalMinutes = Number(localStorage.getItem("dailyGoalMinutes"));

if (
    !Number.isInteger(dailyGoalMinutes) ||
    dailyGoalMinutes < 30 ||
    dailyGoalMinutes > 1440
) {
    dailyGoalMinutes = 240;
}

function syncTodayStudyDate() {
    const currentToday = getLocalDateISO();

    if (localStorage.getItem("studyDate") !== currentToday) {
        todayStudySeconds = 0;
        localStorage.setItem("studyDate", currentToday);
        localStorage.setItem("todayStudySeconds", "0");
    }
}

function addTodayStudySeconds(seconds) {
    const wholeSeconds = Math.floor(seconds);

    if (!Number.isFinite(wholeSeconds) || wholeSeconds <= 0) {
        return;
    }

    syncTodayStudyDate();

    todayStudySeconds += wholeSeconds;

    localStorage.setItem(
        "todayStudySeconds",
        String(todayStudySeconds)
    );
}

// Check the date when the page loads.
syncTodayStudyDate();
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
    if (isRunning) return;

    if (timeLeft <= 0) {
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
        if (totalElapsedSeconds === 0) {
            sessionDurationSeconds = timeLeft;
        }

        sessionStartTime = Date.now();
    }

    isRunning = true;

    timerInterval = setInterval(function () {
        const elapsed = Math.min(
            sessionDurationSeconds,
            totalElapsedSeconds +
                Math.floor((Date.now() - sessionStartTime) / 1000)
        );

        timeLeft = Math.max(0, sessionDurationSeconds - elapsed);

        const newlyElapsedSeconds = Math.max(
            0,
            elapsed - lastTrackedElapsedSeconds
        );

        elapsedStudySeconds = elapsed;
        lastTrackedElapsedSeconds = elapsed;

        addTodayStudySeconds(newlyElapsedSeconds);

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
    if (!isRunning || sessionStartTime === null) return;

    clearInterval(timerInterval);
    timerInterval = null;

    const elapsed = Math.min(
        sessionDurationSeconds,
        totalElapsedSeconds +
            Math.floor((Date.now() - sessionStartTime) / 1000)
    );

    const newlyElapsedSeconds = Math.max(
        0,
        elapsed - lastTrackedElapsedSeconds
    );

    totalElapsedSeconds = elapsed;
    elapsedStudySeconds = elapsed;
    lastTrackedElapsedSeconds = elapsed;

    sessionStartTime = null;
    isRunning = false;

    timeLeft = Math.max(
        0,
        sessionDurationSeconds - totalElapsedSeconds
    );

    addTodayStudySeconds(newlyElapsedSeconds);

    updateTimerDisplay();
    updateStudyTimeDisplay();
});

// ===================================
// 6. COMPLETE SESSION
// ===================================


function completeSession() {
    // Capture time since the last interval update.
    if (isRunning && sessionStartTime !== null) {
        const elapsed = Math.min(
            sessionDurationSeconds,
            totalElapsedSeconds +
                Math.floor((Date.now() - sessionStartTime) / 1000)
        );

        const newlyElapsedSeconds = Math.max(
            0,
            elapsed - lastTrackedElapsedSeconds
        );

        totalElapsedSeconds = elapsed;
        elapsedStudySeconds = elapsed;
        lastTrackedElapsedSeconds = elapsed;

        addTodayStudySeconds(newlyElapsedSeconds);
    }

    clearInterval(timerInterval);
    timerInterval = null;

    isRunning = false;
    sessionStartTime = null;

    const elapsedSeconds = elapsedStudySeconds;

    if (elapsedSeconds < 60 || !currentSubject) {
        alert("Study for at least one minute before completing a session.");
        return;
    }

    const minutesStudied = Math.floor(elapsedSeconds / 60);

    const currentDate = new Date();
    const dateISO = getLocalDateISO(currentDate);

    const newSession = {
    subject: currentSubject,
    duration: minutesStudied,
    durationSeconds: elapsedSeconds,
    date: currentDate.toLocaleDateString(),
    dateISO: dateISO
};

    sessions.push(newSession);

    localStorage.setItem(
        "sessions",
        JSON.stringify(sessions)
    );

    completedSessions = sessions.filter(
        session => session.dateISO === dateISO
    ).length;

    completedSessionsDisplay.textContent = completedSessions;

    const activityItem = document.createElement("p");

    activityItem.textContent =
    `${currentSubject} - ${formatStudyDuration(elapsedSeconds)} studied (${currentDate.toLocaleDateString()})`;

    recentActivity.prepend(activityItem);

    alert("Great work! Your study session has been recorded.");

    resetTimer();
}

function displayRecentActivity() {
    recentActivity.innerHTML = "";

    if (sessions.length === 0) {
        recentActivity.textContent =
            "No study sessions completed yet.";
        return;
    }

    sessions.slice().reverse().forEach(function(session) {
        const activityItem = document.createElement("p");

        activityItem.textContent =
            `${session.subject} - ${formatStudyDuration(getSessionSeconds(session))} studied (${session.date || ""})`;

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

    timeLeft = defaultTimerMinutes * 60;

    isRunning = false;

    currentSubject = "";

    sessionStartTime = null;

    subjectSelect.value = "";

    totalElapsedSeconds = 0;

    elapsedStudySeconds = 0;

    lastTrackedElapsedSeconds = 0;

    sessionDurationSeconds = defaultTimerMinutes * 60;

    updateTimerDisplay();

}


// ===================================
// 8. COMPLETE BUTTON
// ===================================

completeBtn.addEventListener("click", function () {
    if (!currentSubject) {
        alert("Start a study session first!");
        return;
    }

    let secondsToCheck = elapsedStudySeconds;

    if (isRunning && sessionStartTime !== null) {
        secondsToCheck = Math.min(
            sessionDurationSeconds,
            totalElapsedSeconds +
                Math.floor((Date.now() - sessionStartTime) / 1000)
        );
    }

    if (secondsToCheck < 60) {
        alert("Study for at least one minute before completing a session.");
        return;
    }

    completeSession();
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


let subjects = [
    "Data Structures",
    "Mathematics",
    "Physics",
    "Programming"
];

try {
    const savedSubjects = JSON.parse(
        localStorage.getItem("subjects")
    );

    if (Array.isArray(savedSubjects)) {
        subjects = [...new Set(
            savedSubjects
                .filter(subject => typeof subject === "string")
                .map(subject => subject.trim())
                .filter(subject => subject.length > 0)
        )];
    }
} catch (error) {
    console.error("Error loading subjects:", error);
}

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

        const heading = document.createElement("h3");
        heading.textContent = subject;

        const actions = document.createElement("div");
        actions.className = "subject-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", function() {
            editSubject(index);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            deleteSubject(index);
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        subjectCard.appendChild(heading);
        subjectCard.appendChild(actions);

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

    historyTableBody.innerHTML = "";

    historyTotalSessions.textContent = sessions.length;

    const totalMinutes = sessions.reduce(
        function(total, session) {
            return total + Number(session.duration);
        },
        0
    );

    historyTotalTime.textContent = totalMinutes + " min";

    if (sessions.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 3;
        cell.textContent = "No study sessions recorded yet.";

        row.appendChild(cell);
        historyTableBody.appendChild(row);

        return;
    }

    sessions.slice().reverse().forEach(function(session) {
        const row = document.createElement("tr");

        const subjectCell = document.createElement("td");
        subjectCell.textContent = session.subject;

        const durationCell = document.createElement("td");
        durationCell.textContent =
    formatStudyDuration(getSessionSeconds(session));

        const dateCell = document.createElement("td");
        dateCell.textContent = session.date || "";

        row.appendChild(subjectCell);
        row.appendChild(durationCell);
        row.appendChild(dateCell);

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

const settingsPage =
    document.getElementById("settingsPage");

const dashboardLink =
    document.getElementById("dashboardLink");

const historyLink =
    document.getElementById("historyLink");

const subjectsLink =
    document.getElementById("subjectsLink");

const analyticsLink =
    document.getElementById("analyticsLink");

const settingsLink =
    document.getElementById("settingsLink");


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
    settingsPage.style.display = "none";
}

// Show Study History
function showHistory() {

    dashboardPage.style.display = "none";
    historyPage.style.display = "block";
    analyticsPage.style.display = "none";

    clearActiveLinks();
    historyLink.classList.add("active");

    displayStudyHistory();
    settingsPage.style.display = "none";
}

// Show Analytics
function showAnalytics() {

    dashboardPage.style.display = "none";
    historyPage.style.display = "none";
    analyticsPage.style.display = "block";

    clearActiveLinks();
    analyticsLink.classList.add("active");

    displayAnalytics();
    settingsPage.style.display = "none";
}

// Show Settings
function showSettings() {

    dashboardPage.style.display = "none";
    historyPage.style.display = "none";
    analyticsPage.style.display = "none";
    settingsPage.style.display = "block";

    clearActiveLinks();
    settingsLink.classList.add("active");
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

// Settings navigation
settingsLink.addEventListener("click", function(event) {
    event.preventDefault();
    showSettings();
});


// ===================================
// 13. ANALYTICS CALCULATIONS
// ===================================

function displayAnalytics() {

        // Calculate total study time in seconds
    const totalSeconds = sessions.reduce(
        function(total, session) {
            return total + getSessionSeconds(session);
        },
        0
    );

    const totalMinutes = totalSeconds / 60;

    // Display total time and sessions
    document.getElementById("analyticsTotalTime").textContent =
        formatStudyDuration(totalSeconds);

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
                day.minutes += getSessionSeconds(session) / 60;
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

const subjectTotals = new Map();

sessions.forEach(function(session) {
    const subject = session.subject;
    const previousTotal = subjectTotals.get(subject) || 0;

    subjectTotals.set(
    subject,
    previousTotal + getSessionSeconds(session) / 60
);
});

const subjectEntries = Array.from(subjectTotals.entries());

if (subjectEntries.length === 0) {
    subjectAnalytics.textContent = "No study data available yet.";
} else {
    subjectEntries.forEach(function([subject, minutes]) {
        const percentage = totalMinutes > 0
            ? (minutes / totalMinutes) * 100
            : 0;

        const subjectRow = document.createElement("div");
        subjectRow.className = "subject-chart-row";

        const heading = document.createElement("div");
        heading.className = "subject-chart-heading";

        const subjectName = document.createElement("span");
        subjectName.textContent = subject;

        const subjectTime = document.createElement("span");
       subjectTime.textContent =
    formatStudyDuration(minutes * 60);
        heading.appendChild(subjectName);
        heading.appendChild(subjectTime);

        const track = document.createElement("div");
        track.className = "chart-track";

        const bar = document.createElement("div");
        bar.className = "chart-bar";
        bar.style.width = percentage + "%";

        track.appendChild(bar);
        subjectRow.appendChild(heading);
        subjectRow.appendChild(track);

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

// ===================================
// 15. PROFILE SETTINGS
// ===================================

// Get profile elements
const profileNameInput =
    document.getElementById("profileNameInput");

const saveProfileBtn =
    document.getElementById("saveProfileBtn");

const profileDisplay =
    document.querySelector(".profile");

// Load previously saved name
const savedName = localStorage.getItem("profileName");

if (savedName) {
    profileNameInput.value = savedName;

    profileDisplay.textContent =
        savedName.charAt(0).toUpperCase();
}

// Save profile name
saveProfileBtn.addEventListener("click", function() {

    const enteredName = profileNameInput.value.trim();

    if (enteredName === "") {
        alert("Please enter your name.");
        return;
    }

    // Save name in localStorage
    localStorage.setItem("profileName", enteredName);

    // Update profile circle
    profileDisplay.textContent =
        enteredName.charAt(0).toUpperCase();

    alert("Profile saved successfully!");
});

// ===================================
// 16. STUDY PREFERENCES
// ===================================

// Get input elements
const settingsGoalInput =
    document.getElementById("settingsGoalInput");

const timerDurationInput =
    document.getElementById("timerDurationInput");

const savePreferencesBtn =
    document.getElementById("savePreferencesBtn");

// Load saved timer duration

// Display saved preferences in input fields
settingsGoalInput.value = dailyGoalMinutes / 60;
timerDurationInput.value = defaultTimerMinutes;


// Save preferences
savePreferencesBtn.addEventListener("click", function() {

    const goalHours = Number(settingsGoalInput.value);
    const timerMinutes = Number(timerDurationInput.value);

    // Validate daily goal
    if (
        !Number.isFinite(goalHours) ||
        goalHours < 0.5 ||
        goalHours > 24
    ) {
        alert("Daily goal must be between 0.5 and 24 hours.");
        return;
    }

    // Validate timer duration
    if (
        !Number.isInteger(timerMinutes) ||
        timerMinutes < 1 ||
        timerMinutes > 180
    ) {
        alert("Timer duration must be between 1 and 180 minutes.");
        return;
    }

    // Save daily goal
    dailyGoalMinutes = Math.round(goalHours * 60);

    localStorage.setItem(
        "dailyGoalMinutes",
        dailyGoalMinutes
    );

    // Save timer duration
    defaultTimerMinutes = timerMinutes;

    localStorage.setItem(
        "defaultTimerMinutes",
        defaultTimerMinutes
    );

    // Update dashboard goal
    updateGoalProgress();

    // Update timer if it is not currently running
    if (!isRunning && totalElapsedSeconds === 0) {
    timeLeft = defaultTimerMinutes * 60;
    sessionDurationSeconds = timeLeft;
    updateTimerDisplay();
}

    alert("Study preferences saved successfully!");

});

// ===================================
// 17. RESET SETTINGS
// ===================================

const resetSettingsBtn =
    document.getElementById("resetSettingsBtn");

resetSettingsBtn.addEventListener("click", function() {

    const confirmation = confirm(
        "Are you sure you want to restore default settings?"
    );

    if (!confirmation) {
        return;
    }

    // Restore default daily goal
    dailyGoalMinutes = 240;

    // Restore default timer duration
    defaultTimerMinutes = 25;

    // Update localStorage
    localStorage.setItem("dailyGoalMinutes", 240);
    localStorage.setItem("defaultTimerMinutes", 25);

    // Update settings input fields
    settingsGoalInput.value = 4;
    timerDurationInput.value = 25;

    // Update dashboard goal
    updateGoalProgress();

    // Reset timer only if it is not running
    if (!isRunning && totalElapsedSeconds === 0) {
    timeLeft = 25 * 60;
    sessionDurationSeconds = timeLeft;
    updateTimerDisplay();
}

    alert("Settings restored to default successfully!");

});
