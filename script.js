let isSignup = false;

function toggleMode() {
    isSignup = !isSignup;
    if (document.getElementById("formTitle")) {
        document.getElementById("formTitle").innerText = isSignup ? "Sign Up" : "Login";
    }
    if (document.getElementById("name")) {
        document.getElementById("name").style.display = isSignup ? "block" : "none";
    }
    if (document.getElementById("role")) {
        document.getElementById("role").style.display = isSignup ? "block" : "none";
    }
}

function togglePassword() {
    let pwField = document.getElementById("password");
    let toggleBtn = document.querySelector(".password-toggle");
    if (pwField.type === "password") {
        pwField.type = "text";
        toggleBtn.innerText = "🫣";
    } else {
        pwField.type = "password";
        toggleBtn.innerText = "👁️";
    }
}

function handleAuth() {
    let name = document.getElementById("name") ? document.getElementById("name").value : "";
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;
    let role = document.getElementById("role") ? document.getElementById("role").value : "";

    let users = JSON.parse(localStorage.getItem("users")) || [];

    if (isSignup) {
        if (!name || !email || !password || !role) return alert("Please fill all fields");
        if (users.some(u => u.email === email)) return alert("Email already registered");
        users.push({ name, email, password, role, mentor: null });
        localStorage.setItem("users", JSON.stringify(users));
        alert("Signup successful! Please login.");
        toggleMode();
    } else {
        let user = users.find(u => u.email === email && u.password === password);
        if (!user) {
            document.getElementById("authMessage").innerText = "Invalid credentials";
            return;
        }
        localStorage.setItem("currentUser", JSON.stringify(user));

        if (user.role === "Admin") window.location = "admin.html";
        else if (user.role === "Mentor") window.location = "mentor.html";
        else window.location = "mentee.html";
    }
}

function notifyUser(username, message) {
    let notifications = JSON.parse(localStorage.getItem("notifications")) || [];
    notifications.push({ id: Date.now(), user: username, message, date: new Date().toLocaleString() });
    localStorage.setItem("notifications", JSON.stringify(notifications));
}

window.onload = function () {
    let user = JSON.parse(localStorage.getItem("currentUser"));
    let users = JSON.parse(localStorage.getItem("users")) || [];
    let issues = JSON.parse(localStorage.getItem("issues")) || [];
    let sessions = JSON.parse(localStorage.getItem("sessions")) || [];
    let notifications = JSON.parse(localStorage.getItem("notifications")) || [];

    if (!user && !window.location.pathname.includes("login.html") && !window.location.pathname.includes("superlogin.html") && !window.location.pathname.includes("index.html")) {
        window.location = "login.html";
        return;
    }

    // specific block for unauthorized superadmin access
    if (window.location.pathname.includes("superadmin.html")) {
        if (!user || user.role !== "Super Admin") {
            window.location = "superlogin.html";
            return;
        }
    }

    if (user && document.getElementById("userName")) {
        document.getElementById("userName").innerText = user.name;
    }

    // --- MENTEE DASHBOARD ---
    if (user && user.role === "Mentee" && window.location.pathname.includes("mentee.html")) {
        // Find if user was updated in 'users' array (e.g., mapped by admin)
        let freshUser = users.find(u => u.email === user.email);
        if (freshUser) {
            user = freshUser;
            localStorage.setItem("currentUser", JSON.stringify(user));
        }

        document.getElementById("assignedMentor").innerText = user.mentor || "Not Assigned";

        // Render Sessions
        let list = document.getElementById("sessionList");
        let remindersList = document.getElementById("upcomingRemindersList");
        let hasReminders = false;

        sessions.filter(s => s.mentee === user.name).forEach(s => {
            let li = document.createElement("li");
            li.innerHTML = `<strong>${s.date}</strong> - ${s.type} with ${s.mentor}<br>
                            <em>Duration: ${s.duration} mins</em><br>
                            Note: ${s.note || s.link}`;
            list.appendChild(li);

            // Populate upcoming reminders
            if (s.type === 'Scheduled' && remindersList) {
                let rLi = document.createElement("li");
                rLi.innerHTML = `📅 <strong>${new Date(s.date).toLocaleString()}</strong> - Session with Mentor ${s.mentor}<br><a href="${s.link}" target="_blank" style="color:#818cf8;">Join Link</a>`;
                rLi.style.marginBottom = "10px";
                rLi.style.padding = "10px";
                rLi.style.background = "rgba(251, 169, 24, 0.1)";
                rLi.style.borderLeft = "4px solid #fba918";
                remindersList.appendChild(rLi);
                hasReminders = true;
            }
        });

        if (!hasReminders && remindersList) {
            remindersList.innerHTML = `<li style="color:#94a3b8; font-size:14px;">No upcoming sessions scheduled.</li>`;
        }

        // Render Notifications
        let notifList = document.getElementById("notificationList");
        notifications.filter(n => n.user === user.name).reverse().forEach(n => {
            let li = document.createElement("li");
            li.innerHTML = `<small style="color:#94a3b8">${n.date}</small><br>${n.message}`;
            notifList.appendChild(li);
        });

        // Render Open/Resolved Issues
        let myIssues = document.getElementById("myIssuesList");
        issues.filter(i => i.user === user.name).forEach(i => {
            let li = document.createElement("li");
            let statusColor = i.status === 'Resolved' ? '#10b981' : '#f59e0b';
            li.innerHTML = `<span style="color:${statusColor}; font-weight:bold;">[${i.status}]</span> ${i.text}`;
            myIssues.appendChild(li);
        });

        // Render Mentee Grievances
        let grievances = JSON.parse(localStorage.getItem("grievances")) || [];
        let myGrievanceList = document.getElementById("myGrievanceList");
        if (myGrievanceList) {
            grievances.filter(g => g.submitterIdentifier.includes(user.name) || g.submitterIdentifier === "Anonymous User").forEach(g => {
                // Only show anonymous ones if they actually submitted it (we can't definitively track anonymous across sessions without complex IDs, but we show it if they just submitted it, or we just show them all their known ones).
                // Actually, to keep it simple and secure, if it's Anonymous, we shouldn't leak it back to them unless we used a session ID. Let's just filter by name for history, or say "Anonymous submissions are hidden for security."
                if (g.submitterIdentifier.includes(user.name)) {
                    let li = document.createElement("li");
                    li.style.background = 'rgba(255,255,255,0.05)';
                    li.style.padding = '10px';
                    li.style.marginBottom = '10px';
                    li.style.borderRadius = '5px';
                    let statusColor = g.status === 'Resolved' ? '#10b981' : '#f59e0b';
                    li.innerHTML = `<span style="color:${statusColor}; font-weight:bold;">[${g.status}]</span> <em>${g.date}</em>: ${g.text}`;
                    myGrievanceList.appendChild(li);
                }
            });
        }
    }

    // --- MENTOR DASHBOARD ---
    if (user && user.role === "Mentor" && window.location.pathname.includes("mentor.html")) {
        let mentees = users.filter(u => u.role === "Mentee" && u.mentor === user.name);

        let list = document.getElementById("menteeList");
        let logSelect = document.getElementById("menteeSelect");
        let schedSelect = document.getElementById("scheduleMenteeSelect");
        let progSelect = document.getElementById("progressMenteeSelect");

        mentees.forEach(m => {
            let riskAlert = "";
            let isAtRisk = m.progress && (m.progress.attendance < 75 || m.progress.marks < 40 || m.progress.emotional === "High");
            if (isAtRisk) riskAlert = `<span style="color:#ef4444; font-weight:bold; font-size:12px; margin-left:10px;">[AT RISK ⚠️]</span>`;

            let li = document.createElement("li");
            li.innerHTML = `${m.name} ${riskAlert}`;
            list.appendChild(li);

            let opt1 = document.createElement("option"); opt1.value = m.name; opt1.innerText = m.name;
            let opt2 = document.createElement("option"); opt2.value = m.name; opt2.innerText = m.name;
            let opt3 = document.createElement("option"); opt3.value = m.name; opt3.innerText = m.name;

            if (logSelect) logSelect.appendChild(opt1);
            if (schedSelect) schedSelect.appendChild(opt2);
            if (progSelect) progSelect.appendChild(opt3);
        });

        // Render Mentor Grievances
        let grievances = JSON.parse(localStorage.getItem("grievances")) || [];
        let myGrievanceList = document.getElementById("myGrievanceList");
        if (myGrievanceList) {
            grievances.forEach(g => {
                if (g.submitterIdentifier.includes(user.name)) {
                    let li = document.createElement("li");
                    li.style.background = 'rgba(255,255,255,0.05)';
                    li.style.padding = '10px';
                    li.style.marginBottom = '10px';
                    li.style.borderRadius = '5px';
                    let statusColor = g.status === 'Resolved' ? '#10b981' : '#f59e0b';
                    li.innerHTML = `<span style="color:${statusColor}; font-weight:bold;">[${g.status}]</span> <em>${g.date}</em>: ${g.text}`;
                    myGrievanceList.appendChild(li);
                }
            });
        }
    }

    // --- ADMIN DASHBOARD ---
    if (user && user.role === "Admin" && window.location.pathname.includes("admin.html")) {
        document.getElementById("totalUsers").innerText = users.length;
        if (document.getElementById("totalSessions")) document.getElementById("totalSessions").innerText = sessions.length;

        let allMentors = users.filter(u => u.role === "Mentor");
        let allMentees = users.filter(u => u.role === "Mentee");

        // Render Mentee Risk Overview & Detailed Analytics
        let riskOverviewList = document.getElementById("atRiskStudentsOverview");
        let detailedRiskList = document.getElementById("detailedRiskList");

        let atRiskCount = 0;
        allMentees.forEach(m => {
            if (m.progress) {
                let isAtRisk = (m.progress.attendance < 75 || m.progress.marks < 40 || m.progress.emotional === "High");
                if (isAtRisk) {
                    atRiskCount++;
                    let reason = [];
                    if (m.progress.attendance < 75) reason.push(`Low Attendance (${m.progress.attendance}%)`);
                    if (m.progress.marks < 40) reason.push(`Low Marks (${m.progress.marks}%)`);
                    if (m.progress.emotional === "High") reason.push(`High Emotional Risk`);

                    if (riskOverviewList) {
                        let li = document.createElement("li");
                        li.style.color = "#f87171";
                        li.style.marginBottom = "8px";
                        li.innerHTML = `<strong>${m.name}</strong> (Mentor: ${m.mentor || 'None'}) - ${reason.join(', ')}`;
                        riskOverviewList.appendChild(li);
                    }
                    if (detailedRiskList) {
                        let li = document.createElement("li");
                        li.style.marginBottom = "12px";
                        li.innerHTML = `<strong>${m.name}</strong><br><span style="color:#94a3b8; font-size:13px;">Mentor: ${m.mentor || 'None'}<br>Flags: ${reason.join(' | ')}</span>`;
                        detailedRiskList.appendChild(li);
                    }
                }
            }
        });

        if (atRiskCount === 0) {
            if (riskOverviewList) riskOverviewList.innerHTML = `<li style="color:#10b981;">No students currently at risk.</li>`;
            if (detailedRiskList) detailedRiskList.innerHTML = `<li style="color:#10b981;">All students are performing well.</li>`;
        }

        // Mentor Activity Report
        let mentorActivityList = document.getElementById("mentorActivityList");
        if (mentorActivityList) {
            allMentors.forEach(mentor => {
                let menteesCount = allMentees.filter(m => m.mentor === mentor.name).length;
                let sessionCount = sessions.filter(s => s.mentor === mentor.name && s.type === 'Logged').length;

                let li = document.createElement("li");
                li.style.marginBottom = "15px";
                li.innerHTML = `<strong>${mentor.name}</strong><br>
                                <span style="font-size:13px; color:#cbd5e1;">Mentees Assigned: <strong>${menteesCount}</strong> | Sessions Logged: <strong>${sessionCount}</strong></span>`;
                mentorActivityList.appendChild(li);
            });
        }

        // Render Issues
        let issueList = document.getElementById("allIssues");
        issueList.innerHTML = "";
        issues.forEach(i => {
            let li = document.createElement("li");
            li.style.display = 'flex';
            li.style.justifyContent = 'space-between';
            li.style.alignItems = 'center';
            let statusBadge = i.status === 'Resolved' ? `<span style="color:#10b981">[Resolved]</span>` : `<span style="color:#f59e0b">[Open]</span>`;

            let btnHtml = i.status === 'Open' ? `<button onclick="resolveIssue(${i.id})" style="padding:6px 12px; font-size:12px;">Resolve</button>` : '';

            li.innerHTML = `<div>${statusBadge} <strong>${i.user}:</strong> ${i.text}</div> ${btnHtml}`;
            issueList.appendChild(li);
        });

        // Render Formal Grievances
        let allGrievancesList = document.getElementById("allGrievances");
        let grievances = JSON.parse(localStorage.getItem("grievances")) || [];
        if (allGrievancesList) {
            allGrievancesList.innerHTML = "";
            grievances.forEach(g => {
                let li = document.createElement("li");
                li.style.background = 'rgba(255,255,255,0.05)';
                li.style.padding = '15px';
                li.style.marginBottom = '15px';
                li.style.borderRadius = '8px';

                let statusColor = g.status === 'Resolved' ? '#10b981' : '#f59e0b';
                let btnHtml = g.status === 'Under Review' ? `<button onclick="resolveGrievance(${g.id})" style="background:#ef4444; padding:6px 12px; font-size:12px; float:right;">Mark Resolved</button>` : '';

                li.innerHTML = `
                    <div style="color:${statusColor}; font-weight:bold; margin-bottom:5px;">[${g.status}] ${btnHtml}</div>
                    <div style="font-size:13px; color:#94a3b8; margin-bottom:8px;">Submitted by: <strong>${g.submitterIdentifier}</strong> (${g.submitterRole}) on ${g.date}</div>
                    <div style="color:#e2e8f0; line-height:1.5;">${g.text}</div>
                `;
                allGrievancesList.appendChild(li);
            });
            if (grievances.length === 0) {
                allGrievancesList.innerHTML = `<li style="color:#94a3b8;">No formal grievances submitted.</li>`;
            }
        }

        // Automated Mapping Tool
        let unmappedMentees = users.filter(u => u.role === "Mentee" && !u.mentor);
        let allMentorsSelect = users.filter(u => u.role === "Mentor");

        let menteeSelect = document.getElementById("adminMenteeSelect");
        unmappedMentees.forEach(m => {
            let opt = document.createElement("option"); opt.value = m.email; opt.innerText = m.name;
            menteeSelect.appendChild(opt);
        });

        let mentorSelect = document.getElementById("adminMentorSelect");
        allMentorsSelect.forEach(m => {
            let opt = document.createElement("option"); opt.value = m.name; opt.innerText = m.name;
            mentorSelect.appendChild(opt);
        });

        // Render Current Mappings
        let mappingList = document.getElementById("mappingList");
        users.filter(u => u.role === "Mentee").forEach(m => {
            let li = document.createElement("li");
            li.innerText = `${m.name} --> ${m.mentor || 'Unassigned'}`;
            mappingList.appendChild(li);
        });
    }

    // --- SUPER ADMIN DASHBOARD ---
    if (user && user.role === "Super Admin" && window.location.pathname.includes("superadmin.html")) {
        let superTotalUsers = document.getElementById("superTotalUsers");
        if (superTotalUsers) superTotalUsers.innerText = users.length;

        let superMenteeList = document.getElementById("superMenteeList");
        let superMentorList = document.getElementById("superMentorList");
        let superAdminList = document.getElementById("superAdminList");

        users.forEach(u => {
            if (u.role === "Super Admin") return; // Don't allow deleting other super admins here

            let li = document.createElement("li");
            li.style.display = 'flex';
            li.style.justifyContent = 'space-between';
            li.style.alignItems = 'center';
            li.style.background = 'rgba(255,255,255,0.05)';
            li.style.marginBottom = '10px';
            li.style.padding = '12px 20px';
            li.style.borderRadius = '8px';

            li.innerHTML = `
                <div>
                    <strong>${u.name}</strong> <span style="color:#94a3b8; font-size:13px;">(${u.email})</span>
                </div>
                <button onclick="deleteUser('${u.email}')" style="background:#ef4444; padding:6px 12px; font-size:12px;">Delete</button>
            `;

            if (u.role === "Mentee" && superMenteeList) superMenteeList.appendChild(li);
            if (u.role === "Mentor" && superMentorList) superMentorList.appendChild(li);
            if (u.role === "Admin" && superAdminList) superAdminList.appendChild(li);
        });

        // Render Formal Grievances for Super Admin
        let superGrievanceList = document.getElementById("superGrievanceList");
        let grievances = JSON.parse(localStorage.getItem("grievances")) || [];
        if (superGrievanceList) {
            superGrievanceList.innerHTML = "";
            grievances.forEach(g => {
                let li = document.createElement("li");
                li.style.background = 'rgba(255,255,255,0.05)';
                li.style.padding = '15px';
                li.style.marginBottom = '15px';
                li.style.borderRadius = '8px';
                li.style.borderLeft = g.status === 'Resolved' ? '4px solid #10b981' : '4px solid #ef4444';

                let btnHtml = `
                    <button onclick="deleteGrievance(${g.id})" style="background:#b91c1c; padding:6px 12px; font-size:12px; float:right; margin-left:10px;">Purge Record</button>
                    ${g.status === 'Under Review' ? `<button onclick="resolveGrievance(${g.id})" style="background:#f59e0b; padding:6px 12px; font-size:12px; float:right;">Mark Resolved</button>` : ''}
                `;

                li.innerHTML = `
                    <div style="font-weight:bold; margin-bottom:5px;">[${g.status}] ${btnHtml}</div>
                    <div style="font-size:13px; color:#94a3b8; margin-bottom:8px;">Submitted by: <strong>${g.submitterIdentifier}</strong> (${g.submitterRole}) on ${g.date}</div>
                    <div style="color:#e2e8f0; line-height:1.5;">${g.text}</div>
                `;
                superGrievanceList.appendChild(li);
            });
            if (grievances.length === 0) {
                superGrievanceList.innerHTML = `<li style="color:#94a3b8;">No formal grievances submitted.</li>`;
            }
        }
    }
};

function showTab(id) {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

function logout() {
    localStorage.removeItem("currentUser");
    // Return to landing page
    window.location = "index.html";
}

function deleteGrievance(id) {
    if (!confirm("Are you sure you want to permanently delete this grievance record? It cannot be recovered.")) return;
    let grievances = JSON.parse(localStorage.getItem("grievances")) || [];
    let updatedGrievances = grievances.filter(g => g.id !== id);
    localStorage.setItem("grievances", JSON.stringify(updatedGrievances));
    alert("Grievance permanently deleted.");
    location.reload();
}

function deleteUser(email) {
    if (!confirm(`Are you sure you want to completely delete ${email}? This cannot be undone.`)) return;

    let users = JSON.parse(localStorage.getItem("users")) || [];
    let updatedUsers = users.filter(u => u.email !== email);

    // Also cleanup related sessions/issues to prevent orphan data
    let sessions = JSON.parse(localStorage.getItem("sessions")) || [];
    let updatedSessions = sessions.filter(s => s.mentee !== email && s.mentor !== email);

    let issues = JSON.parse(localStorage.getItem("issues")) || [];
    let updatedIssues = issues.filter(i => i.user !== email);

    localStorage.setItem("users", JSON.stringify(updatedUsers));
    localStorage.setItem("sessions", JSON.stringify(updatedSessions));
    localStorage.setItem("issues", JSON.stringify(updatedIssues));

    alert("User and associated data deleted successfully.");
    location.reload();
}

// Mentor Update Progress
function updateProgress() {
    let menteeName = document.getElementById("progressMenteeSelect").value;
    let attendance = parseInt(document.getElementById("progressAttendance").value);
    let marks = parseInt(document.getElementById("progressMarks").value);
    let emotional = document.getElementById("emotionalStatus").value;
    let user = JSON.parse(localStorage.getItem("currentUser"));

    if (!menteeName || isNaN(attendance) || isNaN(marks) || !emotional) return alert("Fill all progress fields!");

    let users = JSON.parse(localStorage.getItem("users")) || [];
    let menteeIndex = users.findIndex(u => u.name === menteeName && u.role === "Mentee");

    if (menteeIndex !== -1) {
        users[menteeIndex].progress = { attendance, marks, emotional, lastUpdated: new Date().toLocaleDateString() };
        localStorage.setItem("users", JSON.stringify(users));

        let isAtRisk = (attendance < 75 || marks < 40 || emotional === "High");
        if (isAtRisk) {
            notifyUser(user.name, `SYSTEM ALERT: Your mentee ${menteeName} is now flagged as AT RISK.`);
            notifyUser('Admin', `SYSTEM ALERT: ${menteeName} (Mentor: ${user.name}) flagged as AT RISK.`);
        }

        alert("Mentee Progress Updated Successfully!");
        location.reload();
    }
}

// Submit Formal Grievance
function submitGrievance() {
    let text = document.getElementById("grievanceText").value;
    let isAnonymous = document.getElementById("grievanceAnonymous").checked;
    if (!text) return alert("Please enter grievance details.");

    let user = JSON.parse(localStorage.getItem("currentUser"));
    let grievances = JSON.parse(localStorage.getItem("grievances")) || [];

    grievances.push({
        id: Date.now(),
        submitterRole: user.role,
        submitterIdentifier: isAnonymous ? "Anonymous User" : `${user.name} (${user.email})`,
        text: text,
        status: 'Under Review',
        date: new Date().toLocaleDateString()
    });

    localStorage.setItem("grievances", JSON.stringify(grievances));

    document.getElementById("grievanceText").value = "";
    document.getElementById("grievanceStatus").innerText = "Formal Grievance Submitted Successfully.";

    notifyUser('Admin', `SYSTEM ALERT: A new formal grievance has been submitted by ${isAnonymous ? 'an Anonymous user' : user.name}.`);

    setTimeout(() => location.reload(), 1500);
}

// Mentee Issue Raise
function raiseIssue() {
    let text = document.getElementById("issueText").value;
    if (!text) return;
    let user = JSON.parse(localStorage.getItem("currentUser"));
    let issues = JSON.parse(localStorage.getItem("issues")) || [];

    issues.push({ id: Date.now(), user: user.name, text, status: 'Open' });
    localStorage.setItem("issues", JSON.stringify(issues));

    document.getElementById("issueText").value = "";
    document.getElementById("issueStatus").innerText = "Issue Escalated Successfully!";
    setTimeout(() => location.reload(), 1000);
}

// Admin Issue Resolve
function resolveIssue(id) {
    let issues = JSON.parse(localStorage.getItem("issues")) || [];
    let issue = issues.find(i => i.id === id);
    if (issue) {
        issue.status = 'Resolved';
        localStorage.setItem("issues", JSON.stringify(issues));
        notifyUser(issue.user, `Admin resolved your issue: "${issue.text}"`);
        location.reload();
    }
}

// Admin Grievance Resolve
function resolveGrievance(id) {
    let grievances = JSON.parse(localStorage.getItem("grievances")) || [];
    let grievance = grievances.find(g => g.id === id);
    if (grievance) {
        grievance.status = 'Resolved';
        localStorage.setItem("grievances", JSON.stringify(grievances));
        // We only notify if they aren't fully anonymous, but we can't tell easily without a user map. 
        // We notify Admin that they did it.
        alert("Grievance marked as Resolved!");
        location.reload();
    }
}

// Admin Auto-Assign All Mentees (Round-Robin Load Balancing)
function autoAssignAllMentees() {
    let users = JSON.parse(localStorage.getItem("users")) || [];
    let unassignedMentees = users.filter(u => u.role === "Mentee" && !u.mentor);
    let mentors = users.filter(u => u.role === "Mentor");

    if (mentors.length === 0) return alert("No mentors available in the system!");
    if (unassignedMentees.length === 0) return alert("All mentees are already assigned!");

    // Map mentors to their current load
    let mentorLoad = mentors.reduce((acc, mentor) => {
        acc[mentor.name] = users.filter(u => u.role === "Mentee" && u.mentor === mentor.name).length;
        return acc;
    }, {});

    unassignedMentees.forEach(mentee => {
        // Find mentor with the minimum load
        let availableMentor = Object.keys(mentorLoad).reduce((a, b) => mentorLoad[a] < mentorLoad[b] ? a : b);

        mentee.mentor = availableMentor;
        mentorLoad[availableMentor]++; // Increment their load

        notifyUser(mentee.name, `SYSTEM AUTOMATION: You have been assigned to Mentor ${availableMentor}`);
    });

    localStorage.setItem("users", JSON.stringify(users));

    alert(`Successfully auto-assigned ${unassignedMentees.length} mentees evenly!`);
    location.reload();
}

// Admin Map Mentee to Mentor
function adminAssignMentor() {
    let menteeEmail = document.getElementById("adminMenteeSelect").value;
    let mentorName = document.getElementById("adminMentorSelect").value;
    if (!menteeEmail || !mentorName) return alert("Select both!");

    let users = JSON.parse(localStorage.getItem("users")) || [];
    let mentee = users.find(u => u.email === menteeEmail);
    if (mentee) {
        mentee.mentor = mentorName;
        localStorage.setItem("users", JSON.stringify(users));
        notifyUser(mentee.name, `You have been manually mapped to Mentor: ${mentorName}`);
        document.getElementById("mappingStatus").innerText = "Assigned successfully!";
        setTimeout(() => location.reload(), 1000);
    }
}

// Mentor Schedule Session
function scheduleSession() {
    let mentee = document.getElementById("scheduleMenteeSelect").value;
    let date = document.getElementById("sessionDate").value;
    let link = document.getElementById("sessionLink").value;
    let user = JSON.parse(localStorage.getItem("currentUser"));

    if (!mentee || !date || !link) return alert("Fill all fields");

    let sessions = JSON.parse(localStorage.getItem("sessions")) || [];
    sessions.push({ mentee, mentor: user.name, date, duration: 0, link, type: 'Scheduled', note: 'Upcoming Session' });
    localStorage.setItem("sessions", JSON.stringify(sessions));

    notifyUser(mentee, `Mentor ${user.name} scheduled a session on ${new Date(date).toLocaleString()}. Link: ${link}`);
    alert("Session Scheduled and Mentee Notified!");
    location.reload();
}

// Mentor Log Session
function logSession() {
    let mentee = document.getElementById("menteeSelect").value;
    let date = document.getElementById("logDate").value;
    let duration = document.getElementById("logDuration").value;
    let note = document.getElementById("sessionNote").value;
    let user = JSON.parse(localStorage.getItem("currentUser"));

    if (!mentee || !date || !note) return alert("Fill required fields");

    let sessions = JSON.parse(localStorage.getItem("sessions")) || [];
    sessions.push({ mentee, mentor: user.name, date, duration, note, link: '', type: 'Logged' });
    localStorage.setItem("sessions", JSON.stringify(sessions));

    notifyUser(mentee, `Mentor ${user.name} logged an interaction: ${duration} mins on ${date}.`);
    alert("Interaction Session Logged!");
    location.reload();
}