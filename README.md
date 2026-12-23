# Lenin Miranda

**Full-Stack Software Engineer** · Las Vegas, NV<br>
[Portfolio](https://www.leninmiranda.com) · [LinkedIn](https://www.linkedin.com/in/lenin-miranda-0b74b4288/) · [Email](mailto:lenin9073@gmail.com) · English & Spanish

At **Lawgical**, I build **AI voice systems** for law firms, from the React dashboard to the NestJS services that handle calls. I also automated onboarding for **50+ client accounts**.

*“Can I speak to a person?”* My Twilio integration gives staff a quick summary before they join the call. If nobody answers, the AI assistant picks up where it left off.

*“When should we call back?”* My scheduler lets teams set how often to follow up. I connected ElevenLabs to Lawmatics so each call’s outcome goes straight into the CRM.

*“How did our clients first reach us?”* I built a dashboard that traces signed cases back to the first interaction and shows where callers drop off during intake.

In my previous role in print production, I wrote Python tools that processed **100,000+ records a day** and cut manual prep time by **70%**.

`TypeScript` `React` `Next.js` `Node.js` `NestJS` `PostgreSQL` `Python`

## Three projects, three edge cases

**[Impostor Fútbol](https://github.com/Lenin-Miranda/impostor-online-game)** · Real-time multiplayer game<br>
Two players voting at once could stall a round. I fixed the race condition with a [PostgreSQL row lock](https://github.com/Lenin-Miranda/impostor-online-game/blob/1b816acada292b07cb9ae5b659ec1520e7850f71/supabase/migrations/20260625100000_register_vote_fn.sql#L9-L29).

**[Offerly](https://github.com/Lenin-Miranda/OfferlyBE)** · Job application tracker<br>
When AI suggests a résumé edit, the [PDF renderer](https://github.com/Lenin-Miranda/OfferlyBE/blob/5229b5a3cf094bfcb952abebc83e149512dd10ab/src/integrations/resumePdf.ts#L473-L490) skips it if the new text won’t fit on the original line.

**[AI Changelog Generator](https://github.com/Lenin-Miranda/AI-Changelog-Generator)** · GitHub release notes<br>
A [Playwright test](https://github.com/Lenin-Miranda/AI-Changelog-Generator/blob/1d1a331286f33b6ef432a4586ad92b2d9f736594/frontend/e2e/workspace.spec.ts#L43-L81) checks that retrying a failed save doesn’t trigger a second AI request.

## 2026 on GitHub

<picture>
  <source media="(max-width: 860px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Lenin-Miranda/Lenin-Miranda/main/assets/github-2026-mobile-dark.svg?v=2">
  <source media="(max-width: 860px)" srcset="https://raw.githubusercontent.com/Lenin-Miranda/Lenin-Miranda/main/assets/github-2026-mobile-light.svg?v=2">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Lenin-Miranda/Lenin-Miranda/main/assets/github-2026-dark.svg?v=2">
  <img width="100%" src="https://raw.githubusercontent.com/Lenin-Miranda/Lenin-Miranda/main/assets/github-2026-light.svg?v=2" alt="258 of my pull requests were merged across public and private repositories. My public commits across 37 repositories reached 297 in June and 381 in December. By repository language, 250 were in TypeScript, 75 in JavaScript, 36 in Python, 11 in other languages and 9 unclassified.">
</picture>

<sub>Dec 23, 2026 · My merged PRs include public and private repositories. Both charts show public commits only.</sub>
