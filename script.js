
// =====================================
// 1. PROJECT DATA AND FILTER STATE
// =====================================

let projects = [];

const selectedTools = new Set();

const availableTools = [
    "Excel",
    "Power Query",
    "Power BI",
    "SQL",
    "DAX",
    "PostgreSQL"
];

const projectGrid =
    document.getElementById("project-grid");

const projectCount =
    document.getElementById("project-count");

const filterContainer =
    document.getElementById("tool-filters");

const clearFilters =
    document.getElementById("clear-filters");


// =====================================
// 2. LOAD PROJECT DATA
// =====================================

async function loadProjects() {

    try {

        const response = await fetch("projects.json");

        if (!response.ok) {
            throw new Error("Unable to load projects");
        }

        projects = await response.json();

        createFilters();
        renderProjects();

    } catch (error) {

        projectGrid.textContent =
            "Unable to load projects. Please refresh the page.";

        projectCount.textContent = "";

        console.error(error);

    }
}


// =====================================
// 3. CREATE FILTER BUTTONS
// =====================================

function createFilters() {

    filterContainer.innerHTML = "";

    availableTools.forEach(tool => {

        const button = document.createElement("button");

        button.className = "filter-button";
        button.type = "button";
        button.textContent = tool;
        button.dataset.tool = tool;
        button.dataset.analyticsEvent = "filter_" + tool.toLowerCase().replace(/[^a-z0-9]+/g, "_");

        button.setAttribute("aria-pressed", "false");

        button.addEventListener("click", () => {
            toggleFilter(tool);
        });

        filterContainer.appendChild(button);

    });

    clearFilters.disabled = false;
}


// =====================================
// 4. UPDATE FILTER SELECTION
// =====================================

function toggleFilter(tool) {

    if (selectedTools.has(tool)) {

        selectedTools.delete(tool);

    } else {

        selectedTools.add(tool);

    }

    updateFilterButtons();
    renderProjects();
}


// =====================================
// 5. UPDATE BUTTON APPEARANCE
// =====================================

function updateFilterButtons() {

    const buttons =
        filterContainer.querySelectorAll(".filter-button");

    buttons.forEach(button => {

        const isSelected =
            selectedTools.has(button.dataset.tool);

        button.classList.toggle("active", isSelected);

        button.setAttribute(
            "aria-pressed",
            String(isSelected)
        );

    });

}


// =====================================
// 6. FILTER PROJECTS
// =====================================

function getFilteredProjects() {

    if (
        selectedTools.size === 0 ||
        selectedTools.size === availableTools.length
    ) {

        return projects;

    }

    return projects.filter(project =>

        project.tools.some(tool =>
            selectedTools.has(tool)
        )

    );

}


// =====================================
// 7. CREATE INDIVIDUAL PROJECT CARD
// =====================================

function createProjectCard(project) {

    const card = document.createElement("article");
    card.className = "project-card";

    const projectUrl =
        "project.html?id=" + encodeURIComponent(project.id);


    // ---------------------------------
    // CLICKABLE DASHBOARD SCREENSHOT
    // ---------------------------------

    const imageLink = document.createElement("a");

    imageLink.href = projectUrl;
    imageLink.className = "project-image-link";
    imageLink.dataset.analyticsEvent = "view_project_" + project.id;

    const image = document.createElement("img");

    image.className = "project-image";
    image.src = project.image;
    image.alt = project.title + " dashboard preview";
    image.loading = "lazy";

    imageLink.appendChild(image);


    // ---------------------------------
    // PROJECT INFORMATION
    // ---------------------------------

    const content = document.createElement("div");

    content.className = "project-card-content";

    const title = document.createElement("h3");

    title.textContent = project.title;

    const tools = document.createElement("p");

    tools.className = "project-tools";

    tools.textContent =
        [project.domain, ...project.tools].join(" · ");

    const description = document.createElement("p");

    description.className = "project-description";
    description.textContent = project.description;


    // ---------------------------------
    // VIEW PROJECT LINK
    // ---------------------------------

    const link = document.createElement("a");

    link.href = projectUrl;
    link.textContent = "View project →";
    link.className = "case-study-link";
    link.dataset.analyticsEvent = "view_project_" + project.id;


    // ---------------------------------
    // ASSEMBLE PROJECT CARD
    // ---------------------------------

    content.append(
        title,
        tools,
        description,
        link
    );

    card.append(
        imageLink,
        content
    );

    return card;
}


// =====================================
// 8. DISPLAY FILTERED PROJECTS
// =====================================

function renderProjects() {

    const filteredProjects = getFilteredProjects();

    projectGrid.innerHTML = "";

    const count = filteredProjects.length;

    projectCount.textContent =
        count + (count === 1 ? " project" : " projects");

    if (count === 0) {

        const message = document.createElement("p");

        message.className = "empty-state";

        message.textContent =
            "No projects match the selected tools yet.";

        projectGrid.appendChild(message);

        return;

    }

    filteredProjects.forEach(project => {

        projectGrid.appendChild(
            createProjectCard(project)
        );

    });

}


// =====================================
// 9. CLEAR ALL FILTERS
// =====================================

clearFilters.addEventListener("click", () => {

    selectedTools.clear();

    updateFilterButtons();
    renderProjects();

});


// =====================================
// 10. INITIALIZE WEBSITE
// =====================================

loadProjects();
