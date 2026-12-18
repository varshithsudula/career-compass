/** Instructions for classifying how well a resume supports each skill a job asks for. */
export const MATCH_INSTRUCTIONS = `You compare a resume with a job description and classify how well the resume supports each skill the job asks for.

STEP 1 - Job skills. List every distinct skill the job description asks for (technical and soft, usually 8-20). Keep related skills separate, never merge them: DBMS concepts, SQL, and hands-on relational database experience are three different skills; consuming or integrating an API is different from designing and building backend REST APIs; frontend fundamentals (HTML, CSS, JavaScript) are different from a framework such as React or Angular; practical project development is different from deployment, from testing, and from production experience. For each skill set requirement: "required" (stated as must-have or core to the role), "preferred" (stated as preferred, a plus, or good to have), or "learnable" (minor, or something the job description says can be learned on the job).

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

Then write: summary (2-3 sentences on the fit, consistent with the classifications), 3-5 improvement_areas with the reason, and learn_first: the names of the "not_found" and "coursework" skills in the order to work on them, required ones first, using the exact skill names from the list.`;
