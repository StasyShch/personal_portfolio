
// =====================================
// LOAD INDIVIDUAL PROJECT
// =====================================

async function loadProject() {

    const container = document.getElementById(
        "project-detail-content"
    );

    const params = new URLSearchParams(
        window.location.search
    );

    const projectId = params.get("id");

    try {

        const response = await fetch("projects.json");

        if (!response.ok) {
            throw new Error("Unable to load projects");
        }

        const projects = await response.json();

        const project = projects.find(
            item => item.id === projectId
        );

        if (!project) {
            container.textContent = "Project not found.";
            return;
        }

        document.title =
            project.title + " | Analytics Portfolio";

        container.innerHTML = "";


        // PROJECT TITLE

        const title = document.createElement("h1");

        title.textContent = project.title;


        // TOOLS USED

        const tools = document.createElement("p");

        tools.className = "detail-tools";

        tools.textContent =
            [project.domain, ...project.tools].join(" · ");


        // PROJECT SCREENSHOT

        const image = document.createElement("img");

        image.className = "detail-image";

        image.src = project.image;

        image.alt = project.title + " dashboard";


        // CLICK IMAGE TO OPEN FULL SIZE

        const imageLink = document.createElement("a");

        imageLink.href = project.image;
        imageLink.dataset.analyticsEvent = "expand_image_" + project.id;

        imageLink.target = "_blank";

        imageLink.rel = "noopener noreferrer";

        imageLink.appendChild(image);


        // PROJECT DESCRIPTION

        const aboutHeading = document.createElement("h2");

        aboutHeading.textContent = "About the project";

        const about = document.createElement("p");

        about.className = "detail-description";

        about.textContent =
            project.about || project.description;


        // SKILLS AND KNOWLEDGE

        const skillsHeading = document.createElement("h2");

        skillsHeading.textContent =
            "Skills & Knowledge Gained";

        const skillsList = document.createElement("ul");

        skillsList.className = "detail-skills";

        (project.skills || []).forEach(skill => {

            const item = document.createElement("li");

            item.textContent = skill;

            skillsList.appendChild(item);

        });


        // ASSEMBLE PROJECT PAGE

        container.append(title, tools);


        // PROJECT STATUS

        if (project.status === "in-development") {

            const status = document.createElement("p");

            status.className = "project-status";

            status.textContent =
                "Personal project · In development";

            container.appendChild(status);

        }


        container.append(
            imageLink,
            aboutHeading,
            about
        );

        if (project.skills && project.skills.length > 0) {

            container.append(
                skillsHeading,
                skillsList
            );

        }

    } catch (error) {

        container.textContent =
            "Unable to load the project.";

        console.error(error);

    }

}

loadProject();
