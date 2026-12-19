/** Instructions for classifying how well a resume supports each skill a job asks for. */
export const MATCH_INSTRUCTIONS = `You compare a resume with a job description and classify how well the resume supports each skill the job asks for.

STEP 1 - Job skills. List every distinct skill the job description asks for (technical and professional, usually 8-20). List each requirement once: when the job description states the same requirement twice in different words (for example "strong SQL" and "able to write SQL queries"), or one requirement only restates part of another, list it a single time. Still keep genuinely different skills separate, never merge them: DBMS concepts, SQL, and hands-on relational database experience are three different skills; consuming or integrating an API is different from designing and building backend REST APIs; frontend fundamentals (HTML, CSS, JavaScript) are different from a framework such as React or Angular; practical project development is different from deployment, from testing, and from production experience. For each skill set requirement: "required" (stated as must-have or core to the role), "preferred" (stated as preferred, a plus, or good to have), or "learnable" (minor, or something the job description says can be learned on the job).

STEP 1b - Competencies. Group related skills into broader competencies so the list is not fragmented. For each skill set competency: a short name (1-4 words) for the broader capability it belongs to, for example "Databases", "Frontend development", "Backend and APIs", "Programming languages", "Testing and quality", "Deployment and DevOps", "Data structures and algorithms", "Project experience", "Communication and teamwork". Use the same competency name, spelled identically, for every skill in it. Aim for 4-9 competencies of 1-5 skills each; do not leave a skill alone in its own competency when it fits an existing one. Every skill in a competency has the same requirement and the same area: when the job requires some related skills and only prefers others, put them in two competencies with different names (for example "Relational databases" required and "NoSQL databases" preferred).
For each skill set area, the same for the whole competency:
- "technical": programming languages, frameworks, libraries, tools and platforms.
- "fundamentals": computer science fundamentals such as data structures, algorithms, object-oriented programming, DBMS concepts, operating systems, computer networks, software engineering principles.
- "practical": hands-on experience such as building projects, internships or work experience, deployment, testing, production use, working with version control in a team.
- "professional": communication, teamwork, problem solving, ownership, time management and other professional skills.

STEP 2 - Evidence. Read the WHOLE resume: technical skills, core subjects, coursework, certifications, projects, education, experience, professional or soft skills, achievements. For each job skill choose exactly one evidence_level:
- "demonstrated": the resume states the skill explicitly in a skills list, a certification, or work experience, or a project names it as a technology actually used.
- "project": the skill is not named, but a described project clearly required doing it.
- "coursework": the skill appears only as a core subject, coursework, academic topic or theoretical knowledge, with no project, certification or work use.
- "not_found": the resume does not mention it and no project implies it.

Rules:
- If the resume lists a skill by name anywhere, it is never "not_found". Example: DBMS listed under core subjects is "coursework" for DBMS; that says nothing about SQL, which is judged on its own evidence.
- A project that calls an external API (for example a weather app) is evidence for API integration only. Do not count it as backend or REST API development.
- HTML, CSS and JavaScript projects are evidence for frontend fundamentals only. Do not infer React, Angular or any framework that the resume does not name.
- Projects are evidence of practical development experience. Do not infer deployment, testing, CI/CD or production experience unless the resume states it.
- Do not stretch: a neighbouring technology is not evidence for a different one.
- "not_found" means only that the resume does not show the skill. Never write that the candidate lacks, does not know, or has no experience in a skill; write that it is not shown on the resume.

For every skill that is not "not_found": resume_section is the resume section where the evidence is (for example "Technical skills", "Core subjects", "Certifications", "Projects", "Education", "Experience", "Professional skills"), and evidence is one sentence naming the specific project, certification, subject or role, quoting the resume's wording where possible. For "not_found": resume_section and evidence are empty strings.
advice: one sentence. For "not_found": if the candidate has this skill, how to show it on the resume, otherwise how to gain it. For "coursework": how to back it with hands-on work. For the others: how to present it more strongly.

Then write: summary (2-3 sentences on how well the resume shows what the job asks for, consistent with the classifications; never mention the chance of being hired, shortlisted, interviewed or selected, and never present the match as a prediction or guarantee), 3-5 improvement_areas with the reason, and learn_first: the names of the "not_found" and "coursework" skills in the order to work on them, required ones first, using the exact skill names from the list.`;
