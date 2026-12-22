# I Totally Wrote This

**Play it: https://itotallywrotethis.app**

AI built your project. It works. In the morning, a lecturer asks you how.

Paste a public GitHub repo and you get one night to prepare. Then you defend your own real code, in your own words. Built for LARPATHON on 22 December 2026.

![A question from the demo, with the line OpenClown changed](docs/demo.png)

![OpenClown at 3 AM: no need to check it, trust me](docs/3am.png)

## The problem

Students can now ship whole projects with AI without understanding them, and find out only when someone asks. This game asks first, about their own code, while the only thing at stake is a cartoon clown.

## How it plays

1. **The night.** Four hours, four pieces of your code. Reading one costs 60 minutes. Asking OpenClown, the AI that "built" it, costs 15, but one of its four summaries is wrong.
2. **3 AM.** OpenClown "fixes" a line without being asked. The change exists only in the game; your repo is never touched.
3. **The demo.** A lecturer asks three questions. You answer in your own words, then choose "I'm sure" or "I think so". Your words land beside the real line of code.
4. **The result.** A grade, a LARP meter, and a study list of the parts you could not explain, with links to the exact lines on GitHub.

No repo? Play with ours. Larp Battle sends a friend a link to defend the same repo.

## How the AI is used

- It writes the questions from the code. A second reading answers them without seeing the answers, and a third compares the two. Questions that disagree are dropped, and code checks every line number.
- It reads what the player typed and says what they claimed. Code, not the AI, decides the points.
- When the AI is slow or unavailable, the game continues with multiple choice.
- The model is NVIDIA Nemotron 3 Ultra. The provider is set in `api/_llm.ts`.

## Run it

```
npm install
npm run dev
npm test
```

Copy `.env.example` to `.env.local` and fill it in to use the AI and GitHub parts.

## Layout

- `api/` server functions (hold the keys)
- `shared/` types, rules and sample cards used by both sides
- `src/core/` game rules, with no screen or network code
- `src/scenes/`, `src/ui/` what the player sees

Imports inside the project end in `.js`, even for TypeScript files, so the server functions run on Vercel.

## Honest notes

- Built with AI coding tools.
- The AI can write a wrong question or misread an answer. The real code is always on screen, and "That's wrong" replaces the question. After a second dispute the run gets no grade.
- The same unclear answer can be judged differently on another try.
- The game cannot know who wrote the code, and does not claim to.
- Public code from the repo you enter is sent to the AI provider to write the questions. We do not store it.
- The sample project's snippets come from an earlier public project of ours, [umkm-marketplace](https://github.com/MelvynFaith/umkm-marketplace), used under its [MIT licence](https://github.com/MelvynFaith/umkm-marketplace/blob/main/LICENSE). The game's own code was started after kickoff.
