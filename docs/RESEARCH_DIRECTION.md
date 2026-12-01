# Research direction after feedback on 27 November 2026

Status: proposed for team and supervisor approval; no interviews or field validation are claimed.

## Research question
How can an interactive map application support people with reduced mobility in planning an accessible visit to Burg Rheinfels during BUGA 2029?

German: Wie kann eine interaktive Kartenanwendung Menschen mit eingeschränkter Mobilität bei der Planung eines barrierearmen Besuchs der Burg Rheinfels im Rahmen der BUGA 2029 unterstützen?

## Scope
Burg Rheinfels, Schlossbergstraße 47, 56329 St. Goar, is the proposed single evaluation site based on the architectural overview presented by the team. Bacharach remains a secondary demonstration outside the evaluation scope. Future construction is not verified infrastructure.

## Architectural plan categories
The presented overview distinguishes Grün- und Pflanzflächen, Historische Bauwerke, Historische Elemente, Besucherservice and Kultur und Kunst. Preserve these as architectural categories, separate from accessibility status. Obtain authorized georeferenced plans before placing geometry; document source, planning state, gradients, steps, surface and entrance evidence. Do not treat proposed infrastructure as built or accessible.

## Method
Use Design Science Research as a proposed framework: identify the problem, elicit requirements, develop the artifact, demonstrate it at Burg Rheinfels, evaluate it and communicate findings. Document the methodological reference: Peffers et al., A Design Science Research Methodology for Information Systems Research (2007), DOI 10.2753/MIS0742-1222240302. The current prototype is a starting point, not evidence that requirements have been validated.

Recruit a small purposive sample (target 5–8 consenting adults with reduced mobility, subject to feasibility and university approval). Use semi-structured interviews before changing the core requirements. Ask about visit preparation, necessary information, unknown ratings, obstacles and current tools. Contact Wheelmap separately for domain expertise. Do not collect diagnoses or identifiable data in GitHub. Code interview findings into themes and retain anonymized requirement identifiers. Report sampling limitations.

Evaluate the revised prototype using realistic Burg Rheinfels tasks, without directing anyone onto an unverified physical route. Record task success, completion time, errors, perceived clarity and usefulness. Compare the prototype with the participant's usual planning method where feasible; counterbalance task order and report descriptive findings, not population-level causal claims. Perform separate keyboard, screen-reader and mobile checks. Document failed tasks and revise the artifact.

## Proposed traceability matrix

| ID | Candidate requirement (not yet user validated) | Existing feature / issue | Evaluation |
| --- | --- | --- | --- |
| R1 | Find relevant visitor facilities | Search, filters; #18 #24 | Find toilet or parking |
| R2 | Understand reported accessibility and missing information | Details and source status; #37 #55 | Distinguish unknown from reported access |
| R3 | Understand entrance and obstacle details | #19 #6 | Identify missing entrance or route evidence |
| R4 | Operate application with accessible controls | #4 #53 | Keyboard/mobile task completion |
| R5 | Understand data quality | #11 #37 | Identify source, date and coverage limitations |

Record each requirement's evidence, priority, implementation PR, test and result. Revise this matrix after interviews.

## Backlog priorities

- Now: #31 #37 #4 #53 #18 #19 #24 #11 #45 #54 #55 #56. Research and evidence first.
- Supporting technical verification: #32 #15 #48 #51 #8 #21.
- Conditional on findings or authorized data: #6 #9 #16 #17 #20 #22 #23 #25 #26 #27 #28 #29 #30.
- Outside current evaluation scope / defer: #7 #10 #12 #13 #14.

No existing issue is closed solely because its priority changes.

## Wheelmap outreach draft (not sent)

Guten Tag liebes Wheelmap-Team,

wir entwickeln im Rahmen eines Masterprojekts an der Frankfurt University of Applied Sciences einen Prototyp zur Unterstützung von Menschen mit eingeschränkter Mobilität bei der Besuchsplanung für die BUGA 2029. Unser vorgeschlagenes Untersuchungsgebiet ist die Burg Rheinfels in St. Goar.

Wir würden gerne erfahren, welche Informationen für Ihre Nutzer besonders wichtig sind, wie Sie mit fehlenden oder widersprüchlichen Bewertungen umgehen und welche Möglichkeiten zur Datenintegration und Zusammenarbeit bestehen. Wäre ein kurzer fachlicher Austausch möglich? Wir freuen uns auch über Hinweise auf geeignete öffentlich verfügbare Dokumentation oder freiwillige Kontakte zur Zielgruppe.

Vielen Dank und freundliche Grüße
Projektgruppe BUGA29 Accessibility Explorer

## Implemented research artifact (1 December 2026)

The local unified map now displays source-derived draft accessibility geometry for Burg Rheinfels. It uses a visual screenshot registration with a held-out landmark, relative image feature matching for seven detailed sheets and separately labelled manual trace geometry. See [method and validation limits](UNIFIED_RHEINFELS_MAP.md). This supports candidate requirements R2–R5 by making barriers, documented slopes, source provenance and uncertainty inspectable on one map. It does not establish that the target audience finds these features useful. The revised [usability protocol](USABILITY_STUDY.md) tests that question; interviews, permissions, surveyed registration and on-site validation remain pending.

## Completion criteria

Agree on the research question and pilot; document recruitment and consent; derive requirements from real feedback; implement and evaluate the prioritized changes; explicitly answer the research question with limitations. Do not mark participant research, outreach or field validation complete until it actually happens.
