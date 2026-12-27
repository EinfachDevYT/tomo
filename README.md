<p align="center">
  <img src="docs/banner.png" alt="Tomo, a small purple creature: in a knitted hat with a laptop on top of his own name, with crown and cape, with glasses and a coffee, and at home behind a lit window" width="100%">
</p>

<p align="center">
  <b>A tiny coworker who lives on top of your message box.</b><br>
  He codes when Claude codes. He takes more breaks than Claude does.
</p>

<p align="center">
  <sub>An unofficial hobby project. Not made, endorsed or sponsored by Anthropic.</sub>
</p>

---

**Tomo** is a mod for Claude Code in the Claude desktop app. He walks along the
edge of the message box, runs over when you start to type, and goes to bed when
you leave.

> **Why "Tomo"?** Two open syllables, *to-mo*, that are easy to say in almost any
> language. In Japanese *tomo* (友) means "friend". In Spanish *tomo* means
> "I drink". He takes both seriously.

## He knows how to make an entrance

![A new chat: Tomo drops from the sky, hits the message box and lies there flat as a pancake, his hat lands on him, stars circle, then he does a somersault into a burst of confetti and gets out his laptop](docs/arrival.gif)

Start a new chat and he drops in from above, lands flat, pulls himself together
and pretends it was planned. In a chat you open again he is simply there.

## He has a wardrobe

![A right click on Tomo opens his wardrobe: he tries on a top hat, a moustache, a bow tie, headphones, shades and a cape, and runs off](docs/wardrobe.gif)

Right click him, or type `/tomo`. Pick one thing of each kind, or none:

| Hats | Face | Neck |
| --- | --- | --- |
| Knitted hat, cap, crown, top hat, straw hat, headband, headphones | Glasses, shades, moustache | Scarf, bow tie, cape |

He remembers what he wears for the next session.

## Claude works, Tomo works

![Tomo types on a laptop, eats a pizza, hits a bug and jumps when Claude is done](docs/work.gif)

As soon as Claude starts on something, he gets out his laptop. In between there
is pizza, a burger, a donut, and now and then a bug that he takes personally.

## Breaks are part of the job

![Tomo drinks coffee, then a beer, gets a click and fetches a ball](docs/breaks.gif)

## You leave, he goes to bed

![Tomo follows the text being typed, then goes into his little house, the lights go out, and he comes back when typing starts again](docs/night.gif)

After two minutes without you, he builds his house, turns the lights off and
snores. If Claude is still busy, he works a night shift by the window instead.
Type something, and he is back.

## Things to try

| You do | He does |
| --- | --- |
| Type | Runs to the caret and follows it |
| Send, or clear the box | Cheers |
| Right click him, or type `/tomo` | Opens his wardrobe |
| Click him | Hearts, a jump, a wave, a twirl, or a break |
| Click him twice, quickly | Brings a ball |
| Click the ball | It hops, and he plays with it |
| Stroke him with the pointer | Hearts |
| Click him six times in a row | Sulks, with his back to you |
| Nothing for two minutes | Goes to bed |

By himself he also walks, dances, builds a snowman, throws snowballs, and stands
outside the door at night with a cigarette. Fictional pixels only: he is not a
role model.

## Install

You need Claude Code. Tomo shows up in the **Code tab of the Claude desktop
app**; in the terminal there is nothing to see.

At the prompt of a Claude Code session in a terminal:

```
/plugin install tomo --marketplace EinfachDevYT/tomo
```

Answer `y` to add the marketplace, then choose the user scope. Or from a shell:

```
claude plugin install tomo --marketplace EinfachDevYT/tomo
```

Then quit the desktop app completely and open it again. So far Tomo has only been
used on Windows.

## What he sees

He has to know where you are typing, so the mod reads the text in the message box
while it runs. It works out the text's length and the caret's place from it, and
only those reach the figure. To tell a new chat from an old one, it also asks how
many prompts the chat has: the number, not the prompts. The text is not stored or sent anywhere: the mod
opens no network connection and starts no programs. The one thing it keeps is what
Tomo wears, in the store Claude Code gives each mod on your own computer.

He stands still if your system asks for reduced motion. The wardrobe still opens.

## Inside

| File | What it does |
| --- | --- |
| `hooks/register.tsx` | Puts him beside the prompt, answers his questions, keeps his outfit |
| `hooks/pet.tsx` | The figure: drawings, behaviour, movement |
| `hooks/wardrobe.ts` | Hats and accessories, as rows of pixels |
| `hooks/answer.ts` | What he is told: the text's length and the caret's place, no words |
| `hooks/caret.ts` | Works out where on the screen the caret is |
| `hooks/*.test.tsx`, `hooks/stage.ts` | The tests and what they share |

A new hat is a few rows of text in `wardrobe.ts`, its name in the list above them,
and its colour behind a window in `CAP` in `pet.tsx`.

```
claude plugin validate .
claude plugin test .
```

## Rights and origins

**Tomo is an unofficial hobby project. It is not affiliated with, endorsed by or
sponsored by Anthropic.** "Claude", "Claude Code" and "Anthropic" belong to
Anthropic and appear here only to say what the mod works with. This repository
contains no Anthropic logo, mascot, screenshot or source code.

| Part | Origin |
| --- | --- |
| Tomo, his clothes, the house, food and all other drawings | Drawn for this project, as rows of characters and rectangles in `hooks/` |
| Banner and films in `docs/` | Rendered from this project's own code. The message box in them is a drawing, not a screenshot. The captions are set in Segoe UI. |
| Code, tests and this text | Written with Claude, Anthropic's AI, to EinfachDev's ideas and instructions |
| Sounds, fonts, photos, third-party packages | None included |

## License

Tomo is © 2026 EinfachDev, under [CC BY-NC 4.0](LICENSE). In short, while the
license text is what counts:

- **Use him, and change him for yourself** as you like. No need to ask.
- **Publish him or your own version of him**, and you have to name EinfachDev,
  link to this repository and to the license, and say that you changed something.
- **Do not make money with him**: no selling, neither him nor your version.
- **Do not pass him off as your own work**, or your version as approved by
  EinfachDev.

A line like this will do:

> Based on [Tomo](https://github.com/EinfachDevYT/tomo) by EinfachDev,
> [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), with changes.

The license covers this project's own work. It gives no rights to Anthropic's
names.

If you hold rights to something and think it should not be here, please open an
issue.
