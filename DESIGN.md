# Design

`app/site.css` holds the layout and type, `app/lens.ts` draws the glass and the rooms, `app/layers.ts` builds the same scene for slower computers, `app/flight.ts` holds the front page's movement, and `app/passage.tsx` opens a card into its page. Each project's colour and typeface are in its own file in `app/projects/`. This page records the choices behind them.

## The idea

There is one object on the site: a drop of clear glass. On the opening it lies over a drum that shows how every project is made: code, a database, a workflow, test results, logs. My name runs across the full width underneath. The drop sits on the pointer, and through it you see the finished screen of the project it lies on. One line under the intro says so.

Over a button the drop takes the button's shape and the button lights up. It leans a little with the pointer, tightens when you press and goes straight from one button to the next. Over the text under my name it shrinks to a small bead that keeps its rim, so the words can be read and the pointer never goes missing.

Scrolling opens the drop. The first project is inside, and it grows until you are in its room. There the drop waits at the bottom of the screen with the next project in it. After the last one it opens onto the drum again, dim and out of focus, behind the list of projects.

From there the picture or its button opens the project's page. The view moves into the picture until it fills the window, then out of it into the page, where the same picture hangs in the same place. The browser's Back button plays the move in reverse.

My name in the header goes back to the opening in one move from anywhere on the front page. On a phone it joins the header once the opening, where it is written large, has gone. It never runs back through the projects in between.

The name is written straight onto the room, with no glass behind it, in Redaction and in that room's own text colour, and it changes colour as the next room opens over it. On the other pages it takes the colour of the page's first screen. Once a page has scrolled, it would lie over the content with nothing under it, so on a computer it steps aside and only the links stay. On a phone it comes back on the menu's glass instead, so the way home is always one tap away. The links sit on clear glass, only lightly blurred, with a bright edge where the light catches it and a shadow in two layers where it meets the wall. In Chrome and Edge it also bends what lies behind it at the rim, as the drop on the front page does. Safari and Firefox can't bend what is behind a page element, so there it stays clear glass. The menu and the plate behind the name share one set of values, so they can't drift apart. Where the drop is not holding them, a small pane of glass slides under the link you point at, from one link to the next, and the menu's own glass rises behind my name, which turns the menu's pale colour. A finger has no hover, so on a phone a press answers instead: the same glass under the link or behind the name, a slight shrink on buttons, and other links dim.

A button on the opening goes straight to the list. There each project is a card in its own colours. A card opens into its page: it grows until it fills the window while its picture moves to its place. Going back, the page shrinks into its card again. Every other link to a project opens the same way: the next project at the end of a page, the prize on the opening, and the ongoing projects on the Stack page.

Under the cards, a smaller row called "Building now" shows the projects still in progress that have no page yet. Each picture is drawn from the project itself: Lodestar's orbits with my real projects on them, the CloakOS boot menu, a FixCity report sorted into its department, and the design plugin choosing a skill for a "make it feel premium" request. The row is smaller and darker than the cards, has no links, and each picture is marked "In progress", so it never competes with the finished work.

A link in the menu grows into a sheet with the dim drum already on it and the page's title in its final place. The page then takes over without a jump, because its own drum starts where the sheet's stood.

## What keeps it simple

- The drop is the only thing that moves you. The scroll position decides how far it has opened, and scrolling back closes it. When the scrolling stops halfway, it carries on to the next place.
- A place has one picture, one name, one line and two links.
- Everything on the drum comes from the projects' own code, data and test runs, cut to fit. A row has six different pictures and the rows next to it have others, so none shows twice.
- The pictures of the projects are real screens, 2400px wide, because a big monitor shows them at about 1500.
- Glass is used for three things: the drop, the menu and the rim round a project's picture. Light bends at their edges and nowhere else, so the work inside them stays readable.
- The menu leaves when you scroll down and comes back when you scroll up. By then it is frosted glass, blurred enough that nothing behind it can be read. Over a pale page the glass turns pale and its words turn dark.
- Corners are tight, about 10px on glass and 7px on buttons. Only the drop is round, and it gives that up while it holds a button.

## Depth

A project's room is lit by its own screen. The picture is spread large over the far wall, seen through moving water and mixed into the project's colour. The bright lines the water throws cross the room in a few seconds, so a page nobody touches still moves. A still of that light (`public/img/light-*.webp`) shows until the moving one has been drawn, so a room looks the same whichever way you came in. The picture in front is a slab with a clear rim. It casts a shadow in two layers, a tight one where it meets the wall and a faint wide one, sized by the shorter side of the screen so a phone's picture gets the same shadow as a desktop's. It turns slightly towards the pointer. Rooms with dark words stay lighter so that the words can be read.

The plain pages (Stack, How I work, 404) stand in front of the dim drum, with the drop beside the title.

## A project's page

Under the first screen each page takes after its own project: the mattress agent's white shop page and its prize in gold, n8n's canvas with its nodes for CRM Cleanup, Samepage's speech bubbles, Oriel & Reed's paper and serif, FixCity's navy, the honeypot's terminal. `paper` in the project's file holds the colours, and `app/figures/board.css` and `figures.css` the rest.

Every page has something to try under "How it works": answer the agent's six questions, approve three matches and crash the run halfway, answer a brief and approve it, filter a gallery, move a report through three roles, or guess a password and type a command. They run in the page and send nothing.

Two pages also answer to the scroll. The honeypot's log lights up line by line as you read down it, and FixCity's stages do the same.

Selected text takes the colours of the page it is on.

## How I work

Each answer takes the shape of what it says. How I build is three numbered steps. What testing caught is three tiles, one per project in that project's own colours, and each opens its project. My background is a short list of labels and details. A fine rule separates the questions.

## Getting in touch

The menu has GitHub in it, and on a computer it ends in a small "Email me" button, so I can be reached from any screen. A phone has no room for it there. Every page ends with the same question, "Have a role or a project for me?", and an "Email me" button the size of the links beside it. Each button opens a new email and copies the address too, because on many computers an email link opens nothing. After a click it says "Copied" and keeps its width. The address is written out beside it, with LinkedIn and GitHub. The opening has a small "Email me" at the end of the line that says what I'm available for.

## The prize

Someone who has never heard of Agent Games should see in a few seconds that the mattress agent won something. Gold (`#f2deb0`) is used for that and nothing else: on the opening ("Hackathon winner", then which prize), at the project's stop, on its card and in a band on its page with the numbers.

## Colour

| Where | Ground | Ink |
| --- | --- | --- |
| Opening, project list, Stack, How I work, 404 | `#0c0d0f` | `#f1efea` |
| Mattress Fitting AI Agent | `#14405f` | `#ffffff` |
| CRM Cleanup | `#e9583f` | `#1c1415` |
| Samepage | `#1a3c9e` | `#ffffff` |
| Oriel & Reed | `#3b3f2c` | `#f4f0e7` |
| FixCity | `#c9a147` | `#16293d` |
| SSH Honeypot | `#0b0e17` | `#4fe3f2` |

Each project's colour comes from the project, made a little deeper. On a project's page the top is in that colour and the text below sits on the project's own paper. `npm test` fails if a project's ink and ground have less than 4.5 to 1 contrast.

## Type

Redaction is for large type: my name across the opening and the site's own titles. The one small use is my name in the header, where it stands for the large one. Figtree is for what the site itself says: the header's links, the contact block and the plain pages. Everything about a project is in that project's type, from its card to the end of its page: Jost for the mattress agent, Hanken Grotesk for CRM Cleanup, Figtree for Samepage, Bodoni Moda for Oriel & Reed, Work Sans for FixCity and JetBrains Mono for the honeypot. All of them are self-hosted.

Text grows with the window, up to one and a half times its size on a 2560px screen. The header and the buttons are measured in `rem`, so their boxes grow with it.

## Motion

| When | What happens |
| --- | --- |
| On load | The drum spins down and the drop swells into place in under three seconds |
| At rest on the opening | The rows of screens turn slowly in opposite directions. They never stop, whatever the mouse or the scrolling does. Without a mouse the drop drifts by itself |
| At rest in a project | Light moves over the walls and the picture sways slightly |
| On scroll | The drop opens into the next place |
| Opening a project from its stop | The view moves into the picture and out into the page in 0.96 seconds. The page's own picture is there before the first one fades, and the words come last. Back takes 0.76 |
| Clicking my name on the front page | One move back to the opening in 0.95 seconds, however far down you are |
| Opening a project from a card or a link | It grows to fill the window in 0.64 seconds and the picture moves to its place, then the words come in. Going back, the same thing runs the other way in 0.52 |
| Opening another page from the menu | A sheet grows out of the link in 0.48 seconds, the title rises on it and the page fades in under it |

Where the full-screen shader would be slow, `app/layers.ts` shows the rooms and the pictures as ordinary page elements. The shader then draws three small things: the drum as flat screens, the drop, and the soft light on the walls. On a screen faster than 72 pictures a second it draws every second one, because an even pace looks smoother. A computer without a graphics chip starts that way. One whose chip falls under 48 frames a second on a monitor goes over to it as soon as the page is at rest, and the two pictures blend. Where there is no WebGL at all, the drum is made of page elements too and the drop is a plain ring. The picture stays as sharp as the screen either way. Phones and Safari have pixels to spare, so they get a slightly coarser picture instead. If the graphics driver stops while the page is open, the same stand-ins take over.

On a phone the header, the picture, the words and the small drop never touch. Under 750px tall the picture gets smaller and the line about tools stays on the project's own page. A phone on its side puts the picture beside the words.

With reduced motion the drum only drifts, one project fades into the next through its colour, and the drop follows the pointer.

Without JavaScript, or on a screen under 480px tall, the front page is an ordinary page: a picture of the opening (`public/img/opening.webp`, a capture of the real one) and one block for each project with its picture in the same glass frame. Take the capture again when the projects on the drum change. `public/img/wall.webp` is a small picture of the dim drum, shown until the real one has been drawn.

## References

An Instagram reel by Kopp on page openings, for the idea of showing all the work at once and then going into the first piece. The clear glass takes after Apple's Liquid Glass.
