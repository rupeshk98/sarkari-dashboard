# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary users are editorial and operations team members (administrators, content editors, and staff authors) responsible for publishing and updating time-sensitive Indian government recruitment notifications, hall tickets/admit cards, answer keys, exam results, admission announcements, scholarships, and government yojanas (welfare schemes).

Secondary users are platform engineers and root administrators maintaining security clearance, Google Search indexing integrations, asset pipelines, and database taxonomies.

## Product Purpose
Sarkari Career Hub exists to provide fast, reliable, structured, and authoritative access to Indian public sector job recruitments and academic examinations.

Success means zero lag between an official government gazette/bulletin release and its published notification on the portal, 100% verified application and download links, and instant search engine indexation so candidates across all Indian states receive accurate alerts immediately without predatory clickbait or bloated advertising.

## Positioning
Unlike conventional ad-heavy, slow, and confusing government job alert portals, Sarkari Career Hub combines structured gazette metadata (fees, timelines, category-wise eligibility matrices, syllabus documents) with automated Google Instant Indexing API integration and a clean, authoritative, gazette-inspired readability experience.

## Operating Context
- Operational Mode: `Operate` (data-dense management dashboard, rapid data entry, real-time publishing, taxonomy maintenance).
- Environments & Infrastructure: Next.js 16/React 19 App Router, TypeScript, PostgreSQL (Neon) via Prisma ORM, Better Auth with two-factor authentication (TOTP/authenticator apps), and ImageKit CDN for responsive image transformation.
- Production Rituals: Rapid creation and editing of posts upon official notification releases; immediate push to Google Indexing API; batch asset management; candidate inquiry resolution via support messages.

## Capabilities and Constraints
- Capabilities:
  - 10 operational entity verticals: Jobs, Admit Cards, Results, Syllabus, Answer Keys, Admissions, Scholarships, University Updates, Yojanas, and Editorial Blogs.
  - Multi-tier RBAC system: Administrator (root privilege, user management, system settings), Editor (review & publish rights), Author (draft creation).
  - Multi-faceted taxonomy system: States, Educational Qualifications, Job Categories, and Job Designations.
  - Integrated Media Library with ImageKit AI CDN thumbnail presets and direct responsive URL generation.
  - Google Indexing API integration for instant URL submission upon job publication and updates.
  - Centralized contact messages triage and support management.
- Constraints:
  - Strict preservation of Prisma data models and schema relationships.
  - Time sensitivity: Exam and job deadlines must have unambiguous date and timezone formatting (`en-IN`).
  - Zero tolerance for misleading or unverified government circular links.

## Brand Commitments
- Name: Sarkari Career Hub (SCH) / Fast Sarkari Alert.
- Visual Character: Authoritative, precise, quiet, and trustworthy. Inspired by official government gazettes translated into clean, modern digital tools.
- Design Rules: Restrained neutral surfaces (`bg-card`, `border-border`), semantic accent colors only when carrying status meaning, tabular numbers for dates and counts, zero decorative AI slop (no rainbow glows, no floating 3px pseudo-bars, no decorative sparkles, no bouncy animations).

## Evidence on Hand
- Full-stack production repository containing `frontend/` (candidate-facing portal) and `dashboard/` (administrative console).
- 26 modernized, verified components and views in `dashboard/src/` passing strict TypeScript compilation (`npx tsc --noEmit` code 0).
- Operational Prisma schema with PostgreSQL database seeds for Indian states, educational degrees, and job categories.

## Product Principles
1. **Speed to Alert:** Minimize the interval between official notification and candidate availability; optimize publication and indexing pipelines.
2. **Authoritative Gazette Accuracy:** Structure job criteria (dates, eligibility, fees, age relaxation) with precision so candidates never miss critical details.
3. **Quiet Operational Craft:** Keep interface chrome calm, high-density, and scannable so operations staff work quickly without cognitive clutter.
4. **Resilient Data Integrity:** Enforce validation, optimistic feedback, and reliable error states across all CRUD workflows.

## Accessibility & Inclusion
- Desktop and tablet accessibility for all administrative views.
- High-contrast text readability (WCAG AA compliant) with distinct dark and light mode themes.
- Clear semantic HTML structure with keyboard navigable dialogs and forms.
