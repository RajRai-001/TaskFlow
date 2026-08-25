"use strict";

const STORAGE_KEY="taskflow_tasks_v3";
const THEME_KEY="taskflow_theme_v3";

let tasks=loadTasks();
let currentPage="dashboard";
let currentFilter="all";
let editingTaskId=null;

const $=id=>document.getElementById(id);

function loadTasks(){
    try{
        const data=JSON.parse(localStorage.getItem(STORAGE_KEY));
        if(!Array.isArray(data))return[];
        return data.map(normalizeTask);
    }catch{
        return[];
    }
}

function normalizeTask(task){
    return{
        id:task.id||generateId(),
        title:String(task.title||""),
        description:String(task.description||""),
        category:task.category||"Other",
        priority:["high","medium","low"].includes(task.priority)?task.priority:"medium",
        dueDate:task.dueDate||"",
        dueTime:task.dueTime||"",
        tags:Array.isArray(task.tags)?task.tags:[],
        subtasks:Array.isArray(task.subtasks)?task.subtasks.map(s=>({
            text:String(s.text||""),
            done:Boolean(s.done)
        })):[],
        completed:Boolean(task.completed),
        createdAt:Number(task.createdAt)||Date.now(),
        completedAt:task.completedAt||null
    };
}

function saveTasks(){
    localStorage.setItem(STORAGE_KEY,JSON.stringify(tasks));
}

function generateId(){
    return Date.now().toString(36)+Math.random().toString(36).slice(2);
}

function escapeHTML(value=""){
    return String(value).replace(/[&<>"']/g,char=>({
        "&":"&amp;",
        "<":"&lt;",
        ">":"&gt;",
        '"':"&quot;",
        "'":"&#039;"
    }[char]));
}

function today(){
    const d=new Date();

    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function tomorrow(){
    const d=new Date();
    d.setDate(d.getDate()+1);

    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function formatDate(date){
    if(!date)return"No date";

    const parts=date.split("-");

    if(parts.length!==3)return date;

    const d=new Date(
        Number(parts[0]),
        Number(parts[1])-1,
        Number(parts[2])
    );

    return d.toLocaleDateString(undefined,{
        day:"numeric",
        month:"short",
        year:"numeric"
    });
}

function formatTime(time){
    if(!time)return"";

    const parts=time.split(":");

    if(parts.length<2)return time;

    let hour=Number(parts[0]);
    const minute=parts[1];

    if(Number.isNaN(hour))return time;

    const period=hour>=12?"PM":"AM";
    hour=hour%12||12;

    return `${hour}:${minute} ${period}`;
}

function isOverdue(task){
    if(!task.dueDate||task.completed)return false;

    const currentDate=today();

    if(task.dueDate<currentDate)return true;

    if(task.dueDate===currentDate&&task.dueTime){
        const now=new Date();
        const currentTime=
            `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;

        return task.dueTime<currentTime;
    }

    return false;
}

function priorityValue(priority){
    return{
        high:3,
        medium:2,
        low:1
    }[priority]||0;
}

function updateGreeting(){

    const greeting = $("greeting");
    const subtitle = $("greetingSubtitle");

    const headerDate = $("headerDate");
    const morningDate = $("morningDate");

    if(!greeting) return;

    const now = new Date();
    const hour = now.getHours();

    if(hour >= 5 && hour < 12){

        greeting.textContent = "Good Morning 👋";

        if(subtitle)
            subtitle.textContent =
                "Let's make today productive.";

    }else if(hour >= 12 && hour < 17){

        greeting.textContent = "Good Afternoon ☀️";

        if(subtitle)
            subtitle.textContent =
                "Keep the momentum going.";

    }else if(hour >= 17 && hour < 21){

        greeting.textContent = "Good Evening 🌆";

        if(subtitle)
            subtitle.textContent =
                "Finish strong and stay consistent.";

    }else{

        greeting.textContent = "Good Night 🌙";

        if(subtitle)
            subtitle.textContent =
                "Wrap things up and get some rest.";
    }

    const formattedDate =
        now.toLocaleDateString(undefined,{
            weekday:"long",
            month:"long",
            day:"numeric",
            year:"numeric"
        });

    if(headerDate)
        headerDate.textContent = formattedDate;

    if(morningDate)
        morningDate.textContent = formattedDate;
}

function updateMorningProgress(){

    const percent =
        $("morningPercent");

    const circle =
        document.querySelector(
            ".morning-progress-circle"
        );

    if(!percent || !circle) return;

    const total = tasks.length;

    const completed =
        tasks.filter(
            task => task.completed
        ).length;

    const value = total
        ? Math.round(completed / total * 100)
        : 0;

    percent.textContent = value + "%";

    circle.style.background =
        `conic-gradient(
            white ${value * 3.6}deg,
            rgba(255,255,255,.2)
            ${value * 3.6}deg
        )`;
}

function updateDate(){
    if(!$("headerDate"))return;

    $("headerDate").textContent=
        new Date().toLocaleDateString(undefined,{
            weekday:"long",
            month:"long",
            day:"numeric",
            year:"numeric"
        });
}

/* DASHBOARD */

function updateDashboard(){
    const total=tasks.length;
    const completed=tasks.filter(t=>t.completed).length;
    const pending=total-completed;
    const overdue=tasks.filter(isOverdue).length;
    const percent=total?
        Math.round(completed/total*100):0;

    if($("totalTasks"))
        $("totalTasks").textContent=total;

    if($("completedTasks"))
        $("completedTasks").textContent=completed;

    if($("pendingTasks"))
        $("pendingTasks").textContent=pending;

    if($("overdueTasks"))
        $("overdueTasks").textContent=overdue;

    if($("progressNumber"))
        $("progressNumber").textContent=percent+"%";

    if($("circlePercent"))
        $("circlePercent").textContent=percent+"%";

    if($("progressDone"))
        $("progressDone").textContent=completed;

    if($("progressTotal"))
        $("progressTotal").textContent=total;

    if($("progressBar"))
        $("progressBar").style.width=percent+"%";

    if($("progressCircle")){
        $("progressCircle").style.background=
            `conic-gradient(var(--primary) ${percent*3.6}deg,var(--card-soft) 0deg)`;
    }

    if($("progressMessage")){
        if(percent===100&&total){
            $("progressMessage").textContent=
                "Amazing! Everything is completed. 🎉";
        }else if(percent>=70){
            $("progressMessage").textContent=
                "You're doing great. Keep going! 💪";
        }else if(percent>0){
            $("progressMessage").textContent=
                "Good start. Keep building momentum.";
        }else{
            $("progressMessage").textContent=
                "Start completing tasks to build momentum.";
        }
    }

    updatePriority();
    updateStreak();
}

function updatePriority(){
    const high=tasks.filter(t=>t.priority==="high").length;
    const medium=tasks.filter(t=>t.priority==="medium").length;
    const low=tasks.filter(t=>t.priority==="low").length;
    const total=tasks.length;

    if($("highCount"))
        $("highCount").textContent=high;

    if($("mediumCount"))
        $("mediumCount").textContent=medium;

    if($("lowCount"))
        $("lowCount").textContent=low;

    if($("donutTotal"))
        $("donutTotal").textContent=total;

    if(!$("priorityDonut"))return;

    if(total===0){
        $("priorityDonut").style.background=
            "conic-gradient(var(--border) 0deg 360deg)";
        return;
    }

    const highDeg=high/total*360;
    const mediumDeg=medium/total*360;

    $("priorityDonut").style.background=
        `conic-gradient(
            var(--red) 0deg ${highDeg}deg,
            var(--orange) ${highDeg}deg ${highDeg+mediumDeg}deg,
            var(--green) ${highDeg+mediumDeg}deg 360deg
        )`;
}

/* STREAK */

function getDateKey(date){
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

function getCompletedDays(){
    const days=new Set();

    tasks.forEach(task=>{
        if(task.completedAt){
            days.add(
                getDateKey(new Date(task.completedAt))
            );
        }
    });

    return days;
}

function getCurrentStreak(){
    const days=getCompletedDays();
    const d=new Date();
    let streak=0;

    while(days.has(getDateKey(d))){
        streak++;
        d.setDate(d.getDate()-1);
    }

    return streak;
}

function getBestStreak(){
    const days=[...getCompletedDays()].sort();

    if(!days.length)return 0;

    let best=1;
    let current=1;

    for(let i=1;i<days.length;i++){
        const previous=new Date(days[i-1]+"T00:00:00");
        const currentDate=new Date(days[i]+"T00:00:00");

        const difference=
            Math.round(
                (currentDate-previous)/(1000*60*60*24)
            );

        if(difference===1){
            current++;
            best=Math.max(best,current);
        }else{
            current=1;
        }
    }

    return best;
}

function updateStreak(){
    const current=getCurrentStreak();
    const best=getBestStreak();

    if($("currentStreak"))
        $("currentStreak").textContent=current;

    if($("bestStreak"))
        $("bestStreak").textContent=best;

    if(!$("streakDays"))return;

    const completedDays=getCompletedDays();
    const names=["S","M","T","W","T","F","S"];

    $("streakDays").innerHTML="";

    for(let i=6;i>=0;i--){
        const date=new Date();
        date.setDate(date.getDate()-i);

        const active=
            completedDays.has(getDateKey(date));

        const div=document.createElement("div");
        div.className="streak-day";

        div.innerHTML=`
            ${names[date.getDay()]}
            <div class="streak-circle ${active?"active":""}">
                ${active?"✓":""}
            </div>
        `;

        $("streakDays").appendChild(div);
    }
}

/* WEEKLY CHART */

function getWeeklyData(){
    const result=[];

    for(let i=6;i>=0;i--){
        const date=new Date();
        date.setDate(date.getDate()-i);

        const key=getDateKey(date);

        const count=tasks.filter(task=>{
            if(!task.completedAt)return false;

            return getDateKey(
                new Date(task.completedAt)
            )===key;
        }).length;

        result.push({
            day:date.toLocaleDateString(
                undefined,
                {weekday:"short"}
            ),
            count
        });
    }

    return result;
}

function renderWeeklyChart(){
    if(!$("weeklyChart"))return;

    const data=getWeeklyData();
    const max=Math.max(
        1,
        ...data.map(item=>item.count)
    );

    $("weeklyChart").innerHTML=data.map(item=>{
        const height=Math.max(
            5,
            item.count/max*100
        );

        return`
            <div class="chart-column">
                <span class="chart-value">${item.count}</span>
                <div class="chart-bar" style="height:${height}%"></div>
                <span class="chart-day">${item.day}</span>
            </div>
        `;
    }).join("");
}

/* RECENT TASKS */

function renderRecentTasks(){
    if(!$("recentTasks"))return;

    const recent=[...tasks]
        .sort((a,b)=>b.createdAt-a.createdAt)
        .slice(0,5);

    if(!recent.length){
        $("recentTasks").innerHTML=`
            <div class="empty-state">
                No tasks yet.<br><br>
                Click "New Task" to create one.
            </div>
        `;
        return;
    }

    $("recentTasks").innerHTML=recent.map(task=>`
        <div class="recent-task" data-id="${escapeHTML(task.id)}">
            <button class="complete-check ${task.completed?"checked":""}" data-action="toggle">
                ${task.completed?"✓":""}
            </button>

            <span class="recent-task-name">
                ${escapeHTML(task.title)}
            </span>

            <span class="category-tag">
                ${escapeHTML(task.category)}
            </span>

            <span class="task-date">
                ${formatDate(task.dueDate)}
            </span>

            <span class="task-time">
                ${formatTime(task.dueTime)}
            </span>

            <div class="task-actions">
                <button data-action="edit" title="Edit">✎</button>
                <button data-action="delete" title="Delete">🗑</button>
            </div>
        </div>
    `).join("");
}

/* UPCOMING */

function renderUpcoming(){
    if(!$("upcomingTasks"))return;

    const upcoming=[...tasks]
        .filter(task=>
            task.dueDate&&
            !task.completed&&
            task.dueDate>=today()
        )
        .sort((a,b)=>{
            const dateCompare=
                a.dueDate.localeCompare(b.dueDate);

            if(dateCompare!==0)return dateCompare;

            return (a.dueTime||"").localeCompare(
                b.dueTime||""
            );
        })
        .slice(0,5);

    if(!upcoming.length){
        $("upcomingTasks").innerHTML=
            `<div class="empty-state">No upcoming tasks.</div>`;
        return;
    }

    $("upcomingTasks").innerHTML=
        upcoming.map(task=>`
            <div class="upcoming-item">
                <div class="upcoming-title">
                    <span class="task-dot ${task.priority}"></span>
                    ${escapeHTML(task.title)}
                </div>

                <div class="upcoming-meta">
                    <span class="upcoming-date">
                        ${formatDate(task.dueDate)}
                        ${task.dueTime?
                            " • "+formatTime(task.dueTime):
                            ""}
                    </span>

                    <span class="priority-tag ${task.priority}">
                        ${task.priority}
                    </span>
                </div>
            </div>
        `).join("");
}

/* FILTER */

function getFilteredTasks(){
    let result=[...tasks];

    const search=
        ($("taskSearch")?.value||
        $("globalSearch")?.value||
        "").trim().toLowerCase();

    if(search){
        result=result.filter(task=>{
            const searchable=[
                task.title,
                task.description,
                task.category,
                ...(task.tags||[])
            ].join(" ").toLowerCase();

            return searchable.includes(search);
        });
    }

    const category=
        $("categoryFilter")?.value||"all";

    if(category!=="all"){
        result=result.filter(
            task=>task.category===category
        );
    }

    if(currentPage==="today"){
        result=result.filter(
            task=>task.dueDate===today()
        );
    }

    if(currentPage==="upcoming"){
        result=result.filter(task=>
            task.dueDate&&
            task.dueDate>today()&&
            !task.completed
        );
    }

    if(currentPage==="completed"){
        result=result.filter(
            task=>task.completed
        );
    }

    if(currentPage==="high"){
        result=result.filter(
            task=>task.priority==="high"
        );
    }

    if(currentPage==="overdue"){
        result=result.filter(isOverdue);
    }

    if(currentPage==="categories"){
        result=result.filter(
            task=>category==="all"||
            task.category===category
        );
    }

    if(currentFilter==="active"){
        result=result.filter(
            task=>!task.completed
        );
    }

    if(currentFilter==="completed"){
        result=result.filter(
            task=>task.completed
        );
    }

    if(currentFilter==="high"){
        result=result.filter(
            task=>task.priority==="high"
        );
    }

    if(currentFilter==="overdue"){
        result=result.filter(isOverdue);
    }

    const sort=
        $("sortTasks")?.value||"newest";

    if(sort==="oldest"){
        result.sort(
            (a,b)=>a.createdAt-b.createdAt
        );
    }else if(sort==="priority"){
        result.sort(
            (a,b)=>
                priorityValue(b.priority)-
                priorityValue(a.priority)
        );
    }else if(sort==="due"){
        result.sort((a,b)=>
            (a.dueDate||"9999-99-99")
                .localeCompare(
                    b.dueDate||"9999-99-99"
                )
        );
    }else if(sort==="alphabetical"){
        result.sort((a,b)=>
            a.title.localeCompare(b.title)
        );
    }else{
        result.sort(
            (a,b)=>b.createdAt-a.createdAt
        );
    }

    return result;
}

/* ALL TASKS */

function renderAllTasks(){
    if(!$("allTasksList"))return;

    const list=getFilteredTasks();

    if(!list.length){
        $("allTasksList").innerHTML=`
            <div class="empty-state">
                📋<br><br>
                No tasks found.
            </div>
        `;
        return;
    }

    $("allTasksList").innerHTML=list.map(task=>{
        const tags=(task.tags||[])
            .map(tag=>`
                <span class="meta-tag">
                    #${escapeHTML(tag)}
                </span>
            `).join("");

        const subtaskDone=
            (task.subtasks||[])
                .filter(s=>s.done).length;

        return`
            <div class="task-item ${task.completed?"completed":""}" data-id="${escapeHTML(task.id)}">
                <button class="complete-check ${task.completed?"checked":""}" data-action="toggle">
                    ${task.completed?"✓":""}
                </button>

                <div>
                    <div class="task-item-title">
                        ${escapeHTML(task.title)}
                    </div>

                    ${task.description?
                        `<div class="task-description">
                            ${escapeHTML(task.description)}
                        </div>`:""}

                    <div class="task-meta">
                        <span class="meta-tag">
                            ${escapeHTML(task.category)}
                        </span>

                        <span class="meta-tag">
                            ${escapeHTML(task.priority)}
                        </span>

                        ${task.dueDate?
                            `<span class="meta-tag">
                                📅 ${formatDate(task.dueDate)}
                            </span>`:""}

                        ${task.dueTime?
                            `<span class="meta-tag">
                                ⏰ ${formatTime(task.dueTime)}
                            </span>`:""}

                        ${task.subtasks?.length?
                            `<span class="meta-tag">
                                ✓ ${subtaskDone}/${task.subtasks.length}
                            </span>`:""}

                        ${tags}
                    </div>
                </div>

                <div class="task-actions">
                    <button data-action="edit" title="Edit">✎</button>
                    <button data-action="delete" title="Delete">🗑</button>
                </div>
            </div>
        `;
    }).join("");
}

/* MODAL */

function openModal(task=null){
    editingTaskId=task?.id||null;

    if($("modalTitle")){
        $("modalTitle").textContent=
            task?"Edit Task":"Create New Task";
    }

    if($("taskTitle"))
        $("taskTitle").value=task?.title||"";

    if($("taskDescription"))
        $("taskDescription").value=
            task?.description||"";

    if($("taskCategory"))
        $("taskCategory").value=
            task?.category||"Coding";

    if($("taskPriority"))
        $("taskPriority").value=
            task?.priority||"medium";

    if($("taskDueDate"))
        $("taskDueDate").value=
            task?.dueDate||"";

    if($("taskDueTime"))
        $("taskDueTime").value=
            task?.dueTime||"";

    if($("taskTags"))
        $("taskTags").value=
            (task?.tags||[]).join(", ");

    renderSubtasks(task?.subtasks||[]);

    $("taskModal")?.classList.remove("hidden");

    setTimeout(()=>{
        $("taskTitle")?.focus();
    },50);
}

function closeModal(){
    $("taskModal")?.classList.add("hidden");

    editingTaskId=null;

    $("taskForm")?.reset();

    if($("taskPriority"))
        $("taskPriority").value="medium";

    renderSubtasks([]);
}

function renderSubtasks(subtasks){
    if(!$("subtaskContainer"))return;

    $("subtaskContainer").innerHTML=
        subtasks.map((subtask,index)=>`
            <div class="subtask-row">
                <input
                    class="subtask-input"
                    value="${escapeHTML(subtask.text)}"
                    placeholder="Subtask"
                >
                <button
                    type="button"
                    data-remove-subtask="${index}"
                >
                    ×
                </button>
            </div>
        `).join("");
}

function getSubtasks(){
    if(!$("subtaskContainer"))return[];

    return[
        ...document.querySelectorAll(".subtask-input")
    ]
    .map(input=>({
        text:input.value.trim(),
        done:false
    }))
    .filter(item=>item.text);
}

/* SAVE */

function saveTask(event){
    event.preventDefault();

    const title=
        $("taskTitle")?.value.trim();

    if(!title){
        showToast("Please enter a task title");
        $("taskTitle")?.focus();
        return;
    }

    const oldTask=tasks.find(
        task=>task.id===editingTaskId
    );

    const tags=
        ($("taskTags")?.value||"")
        .split(",")
        .map(tag=>tag.trim().replace(/^#/,""))
        .filter(Boolean);

    const newSubtasks=getSubtasks();

    if(oldTask){
        newSubtasks.forEach((subtask,index)=>{
            if(oldTask.subtasks?.[index]){
                subtask.done=
                    oldTask.subtasks[index].done;
            }
        });
    }

    const task={
        id:editingTaskId||generateId(),
        title,
        description:
            $("taskDescription")?.value.trim()||"",
        category:
            $("taskCategory")?.value||"Other",
        priority:
            $("taskPriority")?.value||"medium",
        dueDate:
            $("taskDueDate")?.value||"",
        dueTime:
            $("taskDueTime")?.value||"",
        tags,
        subtasks:newSubtasks,
        completed:oldTask?.completed||false,
        createdAt:oldTask?.createdAt||Date.now(),
        completedAt:oldTask?.completedAt||null
    };

    const wasEditing=Boolean(editingTaskId);

    if(wasEditing){
        tasks=tasks.map(item=>
            item.id===editingTaskId?
            task:
            item
        );
    }else{
        tasks.unshift(task);
    }

    saveTasks();
    closeModal();
    renderEverything();

    showToast(
        wasEditing?
        "Task updated ✓":
        "Task created ✓"
    );
}

/* TASK ACTIONS */

function handleTaskAction(event){
    const parent=event.target.closest("[data-id]");

    if(!parent)return;

    const task=tasks.find(
        item=>item.id===parent.dataset.id
    );

    if(!task)return;

    const action=
        event.target.closest("[data-action]")
            ?.dataset.action;

    if(action==="toggle"){
        task.completed=!task.completed;

        task.completedAt=
            task.completed?
            Date.now():
            null;

        saveTasks();
        renderEverything();

        showToast(
            task.completed?
            "Task completed ✓":
            "Task reopened"
        );

        return;
    }

    if(action==="edit"){
        openModal(task);
        return;
    }

    if(action==="delete"){
        if(!confirm(
            `Delete "${task.title}"?`
        ))return;

        tasks=tasks.filter(
            item=>item.id!==task.id
        );

        saveTasks();
        renderEverything();
        showToast("Task deleted");
    }
}

/* NAVIGATION */

function showPage(page){
    currentPage=page;

    const pages=[
        "dashboardPage",
        "tasksPage",
        "statisticsPage",
        "settingsPage"
    ];

    pages.forEach(id=>{
        $(id)?.classList.add("hidden");
    });

    if(page==="dashboard"){
        $("dashboardPage")?.classList.remove("hidden");
    }else if(page==="statistics"){
        $("statisticsPage")?.classList.remove("hidden");
    }else if(page==="settings"){
        $("settingsPage")?.classList.remove("hidden");
    }else{
        $("tasksPage")?.classList.remove("hidden");
    }

    document.querySelectorAll(
        ".nav-item[data-page]"
    ).forEach(button=>{
        button.classList.toggle(
            "active",
            button.dataset.page===page
        );
    });

    const titles={
        dashboard:"Dashboard",
        tasks:"All Tasks",
        today:"Today's Tasks",
        upcoming:"Upcoming Tasks",
        completed:"Completed Tasks",
        high:"High Priority",
        overdue:"Overdue Tasks",
        categories:"Categories",
        statistics:"Statistics",
        settings:"Settings"
    };

    if($("pageTitle")){
        $("pageTitle").textContent=
            page==="dashboard"?
            "Dashboard":
            titles[page]||"TaskFlow";
    }

    if($("taskPageTitle")){
        $("taskPageTitle").textContent=
            titles[page]||"All Tasks";
    }

    if($("taskPageTitle")&&page==="categories"){
        $("taskPageTitle").textContent="Categories";
    }

    currentFilter="all";

    document.querySelectorAll(
        ".filter-button"
    ).forEach(button=>{
        button.classList.toggle(
            "active",
            button.dataset.filter==="all"
        );
    });

    renderAllTasks();
    updateStatistics();

    $("sidebar")?.classList.remove("open");
}

/* STATISTICS */

function renderStatistics(){
    if(!$("statTotal"))return;

    const total=tasks.length;
    const completed=
        tasks.filter(task=>task.completed).length;

    const rate=total?
        Math.round(completed/total*100):
        0;

    $("statTotal").textContent=total;
    $("statCompleted").textContent=completed;
    $("statRate").textContent=rate+"%";
    $("statStreak").textContent=getCurrentStreak();

    renderStatisticsChart();
}

function renderStatisticsChart(){
    if(!$("statisticsChart"))return;

    const data=getWeeklyData();

    const max=Math.max(
        1,
        ...data.map(item=>item.count)
    );

    $("statisticsChart").innerHTML=
        data.map(item=>{
            const height=Math.max(
                5,
                item.count/max*100
            );

            return`
                <div class="chart-column">
                    <span class="chart-value">${item.count}</span>
                    <div
                        class="chart-bar"
                        style="height:${height}%"
                    ></div>
                    <span class="chart-day">
                        ${item.day}
                    </span>
                </div>
            `;
        }).join("");
}

function updateStatistics(){
    renderStatistics();
}

/* THEME */

function loadTheme(){
    const theme=
        localStorage.getItem(THEME_KEY)||"dark";

    document.documentElement.dataset.theme=
        theme;

    updateThemeUI(theme);
}

function updateThemeUI(theme){
    if($("themeIcon")){
        $("themeIcon").textContent=
            theme==="dark"?"☀️":"🌙";
    }

    if($("themeText")){
        $("themeText").textContent=
            theme==="dark"?
            "Light Mode":
            "Dark Mode";
    }
}

function toggleTheme(){
    const current=
        document.documentElement.dataset.theme||
        "light";

    const next=
        current==="dark"?
        "light":
        "dark";

    document.documentElement.dataset.theme=
        next;

    localStorage.setItem(
        THEME_KEY,
        next
    );

    updateThemeUI(next);

    showToast(
        next==="dark"?
        "Dark mode enabled":
        "Light mode enabled"
    );
}

/* EXPORT */

function exportTasks(){
    try{
        const data=JSON.stringify(
            tasks,
            null,
            2
        );

        const blob=new Blob(
            [data],
            {type:"application/json"}
        );

        const url=
            URL.createObjectURL(blob);

        const link=
            document.createElement("a");

        link.href=url;
        link.download=
            `taskflow-backup-${today()}.json`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(()=>{
            URL.revokeObjectURL(url);
        },1000);

        showToast("Tasks exported ✓");
    }catch{
        showToast("Export failed");
    }
}

/* IMPORT */

function importTasks(file){
    if(!file)return;

    const reader=new FileReader();

    reader.onload=event=>{
        try{
            const data=
                JSON.parse(event.target.result);

            if(!Array.isArray(data)){
                throw new Error("Invalid format");
            }

            tasks=data.map(normalizeTask);

            saveTasks();
            renderEverything();

            showToast("Tasks imported ✓");
        }catch{
            showToast(
                "Invalid TaskFlow JSON file"
            );
        }
    };

    reader.onerror=()=>{
        showToast("Could not read file");
    };

    reader.readAsText(file);
}

/* CLEAR COMPLETED */

function clearCompleted(){
    const count=
        tasks.filter(task=>task.completed).length;

    if(!count){
        showToast("No completed tasks");
        return;
    }

    if(!confirm(
        `Remove ${count} completed task${count===1?"":"s"}?`
    ))return;

    tasks=tasks.filter(
        task=>!task.completed
    );

    saveTasks();
    renderEverything();

    showToast("Completed tasks cleared");
}

/* DELETE ALL */

function deleteAll(){
    if(!tasks.length){
        showToast("There are no tasks");
        return;
    }

    if(!confirm(
        "Delete ALL tasks? This cannot be undone."
    ))return;

    tasks=[];

    saveTasks();
    renderEverything();

    showToast("All tasks deleted");
}

/* SUBTASKS */

function addSubtask(){
    const current=[
        ...document.querySelectorAll(
            ".subtask-input"
        )
    ].map(input=>({
        text:input.value,
        done:false
    }));

    current.push({
        text:"",
        done:false
    });

    renderSubtasks(current);

    const inputs=
        document.querySelectorAll(
            ".subtask-input"
        );

    inputs[inputs.length-1]?.focus();
}

/* TOAST */

function showToast(message){
    const toast=$("toast");

    if(!toast)return;

    toast.textContent=message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer=setTimeout(()=>{
        toast.classList.remove("show");
    },2200);
}

function updateNotificationCount(){

    const badge = document.getElementById(
        "notificationBadge"
    );

    if(!badge) {
        console.log(
            "Notification badge not found"
        );
        return;
    }

    const todayDate = today();

    const overdueCount = tasks.filter(task =>
        isOverdue(task)
    ).length;

    const todayCount = tasks.filter(task =>
        task.dueDate === todayDate &&
        !task.completed &&
        !isOverdue(task)
    ).length;

    const count =
        overdueCount + todayCount;

    console.log(
        "Notifications:",
        count
    );

    if(count === 0){

        badge.textContent = "";
        badge.style.display = "none";

    }else{

        badge.textContent =
            count > 99 ? "99+" : count;

        badge.style.display = "flex";
    }
}

/* RENDER EVERYTHING */

function renderEverything(){
    updateDashboard();

    // Update notification badge
    updateNotificationCount();

    updateMorningProgress();

    renderWeeklyChart();
    renderRecentTasks();
    renderUpcoming();
    renderAllTasks();
    updateStatistics();

    updateGreeting();
    updateDate();
}

/* EVENT LISTENERS */

function setupEvents(){

    $("newTaskButton")?.addEventListener(
        "click",
        ()=>openModal()
    );

    $("taskPageNew")?.addEventListener(
        "click",
        ()=>openModal()
    );

    $("quickAdd")?.addEventListener(
        "click",
        ()=>openModal()
    );

    $("closeModal")?.addEventListener(
        "click",
        closeModal
    );

    $("cancelModal")?.addEventListener(
        "click",
        closeModal
    );

    $("taskModal")?.addEventListener(
        "click",
        event=>{
            if(event.target===$("taskModal")){
                closeModal();
            }
        }
    );

    $("taskForm")?.addEventListener(
        "submit",
        saveTask
    );

    $("recentTasks")?.addEventListener(
        "click",
        handleTaskAction
    );

    $("allTasksList")?.addEventListener(
        "click",
        handleTaskAction
    );

    document.querySelectorAll(
        ".nav-item[data-page]"
    ).forEach(button=>{
        button.addEventListener(
            "click",
            ()=>showPage(button.dataset.page)
        );
    });

    document.querySelectorAll(
        "[data-page-link]"
    ).forEach(button=>{
        button.addEventListener(
            "click",
            ()=>showPage(button.dataset.pageLink)
        );
    });

    $("themeButton")?.addEventListener(
        "click",
        toggleTheme
    );

    $("settingsTheme")?.addEventListener(
        "click",
        toggleTheme
    );

    $("settingsButton")?.addEventListener(
        "click",
        ()=>showPage("settings")
    );

    $("exportButton")?.addEventListener(
        "click",
        exportTasks
    );

    $("quickExport")?.addEventListener(
        "click",
        exportTasks
    );

    $("importFile")?.addEventListener(
        "change",
        event=>{
            importTasks(event.target.files[0]);
            event.target.value="";
        }
    );

    $("quickImport")?.addEventListener(
        "click",
        ()=>{
            $("hiddenImport")?.click();
        }
    );

    $("hiddenImport")?.addEventListener(
        "change",
        event=>{
            importTasks(event.target.files[0]);
            event.target.value="";
        }
    );

    $("clearCompleted")?.addEventListener(
        "click",
        clearCompleted
    );

    $("quickClear")?.addEventListener(
        "click",
        clearCompleted
    );

    $("deleteAll")?.addEventListener(
        "click",
        deleteAll
    );

    $("addSubtask")?.addEventListener(
        "click",
        addSubtask
    );

    $("subtaskContainer")?.addEventListener(
        "click",
        event=>{
            const button=
                event.target.closest(
                    "[data-remove-subtask]"
                );

            if(!button)return;

            const inputs=[
                ...document.querySelectorAll(
                    ".subtask-input"
                )
            ];

            const index=
                Number(button.dataset.removeSubtask);

            inputs.splice(index,1);

            renderSubtasks(
                inputs.map(input=>({
                    text:input.value,
                    done:false
                }))
            );
        }
    );

    $("globalSearch")?.addEventListener(
        "input",
        event=>{
            if($("taskSearch")){
                $("taskSearch").value=
                    event.target.value;
            }

            if(currentPage!=="dashboard"){
                renderAllTasks();
            }
        }
    );

    $("taskSearch")?.addEventListener(
        "input",
        event=>{
            if($("globalSearch")){
                $("globalSearch").value=
                    event.target.value;
            }

            renderAllTasks();
        }
    );

    $("categoryFilter")?.addEventListener(
        "change",
        renderAllTasks
    );

    $("sortTasks")?.addEventListener(
        "change",
        renderAllTasks
    );

    document.querySelectorAll(
        ".filter-button"
    ).forEach(button=>{
        button.addEventListener(
            "click",
            ()=>{
                currentFilter=
                    button.dataset.filter||"all";

                document.querySelectorAll(
                    ".filter-button"
                ).forEach(item=>{
                    item.classList.remove("active");
                });

                button.classList.add("active");

                renderAllTasks();
            }
        );
    });

    $("viewAllTasks")?.addEventListener(
        "click",
        ()=>showPage("tasks")
    );

    $("mobileMenu")?.addEventListener(
        "click",
        ()=>{
            $("sidebar")?.classList.toggle("open");
        }
    );
}

/* KEYBOARD SHORTCUTS */

document.addEventListener("keydown",event=>{
    const element=
        document.activeElement;

    const typing=
        element&&(
            element.tagName==="INPUT"||
            element.tagName==="TEXTAREA"||
            element.tagName==="SELECT"
        );

    if(event.key==="/"&&!typing){
        event.preventDefault();
        $("globalSearch")?.focus();
    }

    if(
        event.key.toLowerCase()==="n"&&
        !typing
    ){
        event.preventDefault();
        openModal();
    }

    if(event.key==="Escape"){
        if(
            $("taskModal")&&
            !$("taskModal").classList.contains("hidden")
        ){
            closeModal();
        }
    }
});

/* INITIALIZE */

function initialize(){
    loadTheme();
    setupEvents();
    updateDate();
    updateGreeting();
    updateNotificationCount();
    renderEverything();

    /* Update greeting automatically */
    setInterval(()=>{
        updateGreeting();
        updateDate();
        updateDashboard();
        updateNotificationCount();
    },60000);
}

initialize();