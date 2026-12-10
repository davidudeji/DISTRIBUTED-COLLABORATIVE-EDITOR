Project overview
1.1 Project description
The proposed system is an AI-powered writing assistant that helps individuals and organisations write grammatically correct, clear, professional and original content.

The platform will combine conventional grammar-checking technology, natural language processing (NLP), machine learning and large language models (LLMs).

Users should be able to write, edit, proofread, analyse, rewrite and evaluate documents without losing control of their original writing style.
1.2 Project objectives
The system should:
1. Detect and correct grammatical errors.
2. Identify spelling and punctuation mistakes.
3. Improve sentence clarity and readability.
4. Analyse writing tone and communication style.
5. Generate and rewrite content using AI.
6. Detect similarities with existing published content.
7. Estimate whether content resembles AI-generated writing.
8. Help users manage documents.
9. Provide writing performance analytics.
10. Support individual and organisational writing preferences.
1.3 Project scope
The system will consist of the following major modules:
Platform modules
Writing editor


Grammar and spelling


Clarity and proofreading


Tone analysis


AI writing assistant


Plagiarism checker


AI detection


Citation management


Writing analytics


Team management





2. User roles and permissions
The system will support five primary user roles.
Role	Permissions
Guest	Access public pages and try limited demonstrations.
Free user	Write, edit and access limited writing features.
Premium user	Access advanced writing and AI tools.
Team administrator	Manage members, team settings and brand preferences.
System administrator	Manage users, subscriptions, security and platform configurations.

2.1 User registration and authentication
Functional requirements
- FR-001: Users shall be able to register using email and password.
- FR-002: Users shall be able to sign in and sign out.
- FR-003: Users shall be able to reset forgotten passwords.
- FR-004: Users shall be able to authenticate using supported third-party identity providers.
- FR-005: Users shall be able to manage their profile.
- FR-006: Users shall be able to view their subscription status.
- FR-007: The system shall enforce role-based permissions.
3. Functional requirements by module
Module 1: Writing editor








onei.ai


The writing editor is the central workspace.
ID	Requirement	Description
FR-008	Create document	Users can create new documents.
FR-009	Edit document	Users can modify existing content.
FR-010	Auto-save	Changes are saved automatically.
FR-011	Word counter	Display total words.
FR-012	Character counter	Display total characters.
FR-013	Paragraph counter	Display paragraph count.
FR-014	Document upload	Support selected document formats.
FR-015	Document export	Export documents into supported formats.
FR-016	Version history	Preserve earlier document versions.
FR-017	Document organisation	Organise documents into folders.
FR-018	Document sharing	Allow authorised document sharing.

Module 2: Grammar and spelling checker
ID	Requirement	Description
FR-019	Grammar detection	Identify grammatical mistakes.
FR-020	Spelling detection	Identify misspelled words.
FR-021	Punctuation detection	Identify punctuation errors.
FR-022	Tense detection	Identify inconsistent verb tenses.
FR-023	Agreement detection	Identify subject-verb disagreement.
FR-024	Article correction	Correct incorrect article usage.
FR-025	Preposition correction	Suggest appropriate prepositions.
FR-026	Pronoun correction	Detect pronoun-related errors.
FR-027	Contextual suggestions	Recommend corrections based on context.
FR-028	Error explanations	Explain why an error was detected.
FR-029	Accept/reject	Allow users to accept or reject corrections.
FR-030	Ignore suggestion	Allow users to dismiss a recommendation.

Module 3: Clarity and readability
ID	Requirement	Description
FR-031	Clarity analysis	Identify confusing sentences.
FR-032	Conciseness	Identify unnecessary words.
FR-033	Readability scoring	Calculate readability metrics.
FR-034	Repetition detection	Detect repeated words and phrases.
FR-035	Sentence improvement	Suggest clearer sentence structures.
FR-036	Vocabulary suggestions	Recommend appropriate alternatives.
FR-037	Paragraph analysis	Assess paragraph structure and flow.
FR-038	Passive voice detection	Identify passive constructions.

Module 4: Tone and writing style
ID	Requirement	Description
FR-039	Tone detection	Identify the tone of writing.
FR-040	Formality analysis	Evaluate formal and informal language.
FR-041	Confidence analysis	Assess confidence in communication.
FR-042	Politeness analysis	Identify potentially impolite expressions.
FR-043	Tone rewriting	Rewrite text using a selected tone.
FR-044	Audience selection	Allow users to specify their target readers.
FR-045	Style preferences	Save preferred writing styles.

Module 5: AI writing assistant
ID	Requirement	Description
FR-046	AI content generation	Generate text from user instructions.
FR-047	Paragraph generation	Create paragraphs.
FR-048	AI rewriting	Rewrite existing content.
FR-049	Paraphrasing	Express existing ideas differently.
FR-050	Summarisation	Summarise lengthy documents.
FR-051	Email writing	Generate professional emails.
FR-052	Brainstorming	Generate ideas and outlines.
FR-053	Content expansion	Expand existing content.
FR-054	Content shortening	Reduce unnecessary content.
FR-055	AI chat	Provide a conversational writing assistant.

Module 6: Plagiarism and originality
ID	Requirement	Description
FR-056	Document scanning	Scan submitted documents.
FR-057	Similarity detection	Identify matching passages.
FR-058	Source identification	Display matching sources.
FR-059	Similarity report	Generate a report showing matches.
FR-060	Source highlighting	Highlight matching passages.
FR-061	Citation assistance	Recommend appropriate citations.
FR-062	Exclusion options	Allow users to exclude selected quotations or references from similarity calculations.

Module 7: AI detection
ID	Requirement	Description
FR-063	AI text analysis	Analyse text for AI-like characteristics.
FR-064	Passage analysis	Analyse sections of a document.
FR-065	Detection report	Display an estimated AI likelihood.
FR-066	Confidence information	Explain uncertainty and limitations.
FR-067	Document comparison	Compare different versions of a document.

The platform must not present AI detection as definitive proof that a person used AI.
Module 8: Citation management
ID	Requirement	Description
FR-068	APA citation	Generate APA-style references.
FR-069	MLA citation	Generate MLA-style references.
FR-070	Chicago citation	Generate Chicago-style references.
FR-071	Reference management	Store and organise references.
FR-072	In-text citations	Insert citations into documents.
FR-073	Bibliography generation	Create reference lists.

Module 9: Writing analytics
ID	Requirement	Description
FR-074	Writing score	Display an overall writing assessment.
FR-075	Grammar statistics	Show grammar mistakes and corrections.
FR-076	Readability statistics	Display readability results.
FR-077	Writing history	Display historical writing activity.
FR-078	Improvement tracking	Track progress over time.
FR-079	Writing goals	Allow users to establish writing targets.

Module 10: Business and team management
ID	Requirement	Description
FR-080	Team creation	Administrators can create teams.
FR-081	Member invitations	Invite employees.
FR-082	Brand tone	Configure organisation-specific tones.
FR-083	Style guide	Establish organisational writing rules.
FR-084	Custom dictionary	Store company terminology.
FR-085	Usage analytics	Monitor feature usage.
FR-086	Team reporting	Generate team performance reports.
FR-087	Access management	Assign permissions to members.


4. Non-functional requirements
These requirements describe how well the platform must operate.
ID	Requirement	Acceptance target
NFR-001	Performance	Basic grammar suggestions should generally appear within 2 seconds under normal conditions.
NFR-002	Availability	Target 99.9% monthly uptime.
NFR-003	Security	Encrypt data in transit and at rest.
NFR-004	Scalability	Support increasing numbers of concurrent users.
NFR-005	Responsiveness	Support desktop, tablet and mobile screens.
NFR-006	Privacy	Give users control over document storage and deletion.
NFR-007	Reliability	Prevent document loss during editing.
NFR-008	Accessibility	Support keyboard navigation and screen readers.
NFR-009	Maintainability	Use modular and documented application services.
NFR-010	Compatibility	Support current versions of major browsers.

These are proposed acceptance targets, not existing Grammarly service guarantees.