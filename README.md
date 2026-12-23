# Lenin Miranda

**Full-Stack Software Engineer** · Las Vegas, NV<br>
[Portfolio](https://www.leninmiranda.com) · [LinkedIn](https://www.linkedin.com/in/lenin-miranda-0b74b4288/) · [Email](mailto:lenin9073@gmail.com) · English & Spanish

I build **AI voice systems** for law firms. I work on the React dashboard where teams schedule follow-ups and the NestJS services that handle calls.

*“Can I speak to a person?”* My Twilio integration gives staff a quick summary before they join the call. If nobody answers, the AI assistant picks up where it left off.

In my previous role in print production, I wrote Python tools that processed **100,000+ records a day** and cut manual prep time by **70%**.

`TypeScript` `React` `Next.js` `Node.js` `NestJS` `PostgreSQL` `Python`

## Three projects, three edge cases

**[Impostor Fútbol](https://github.com/Lenin-Miranda/impostor-online-game)** · Real-time multiplayer game<br>
Two players voting at once could stall a round. I fixed the race condition with a [PostgreSQL row lock](https://github.com/Lenin-Miranda/impostor-online-game/blob/1b816acada292b07cb9ae5b659ec1520e7850f71/supabase/migrations/20260625100000_register_vote_fn.sql#L9-L29).

**[Offerly](https://github.com/Lenin-Miranda/OfferlyBE)** · Job application tracker<br>
When AI suggests a résumé edit, the [PDF renderer](https://github.com/Lenin-Miranda/OfferlyBE/blob/5229b5a3cf094bfcb952abebc83e149512dd10ab/src/integrations/resumePdf.ts#L473-L490) skips it if the new text won’t fit on the original line.

**[AI Changelog Generator](https://github.com/Lenin-Miranda/AI-Changelog-Generator)** · GitHub release notes<br>
A [Playwright test](https://github.com/Lenin-Miranda/AI-Changelog-Generator/blob/1d1a331286f33b6ef432a4586ad92b2d9f736594/frontend/e2e/workspace.spec.ts#L43-L81) checks that retrying a failed save doesn’t trigger a second AI request.
