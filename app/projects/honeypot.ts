import type { Project } from "./types.ts";

export const honeypot: Project = {
  slug: "ssh-honeypot",
  name: "SSH Honeypot",
  kind: "Security tool",
  line: "A fake SSH server that records every password a bot tries and every command it types, and runs none of them.",
  facts: [["Type", "Security tool"], ["Built with", "Python and Paramiko"]],
  // It only runs on my own machine, so there is no demo to open.
  links: [{ label: "Read the code", href: "https://go.mosalah-77.workers.dev/honeypot-code" }],
  look: { ground: "#0b0e17", ink: "#4fe3f2", face: '"JetBrains Mono", monospace', weight: 500, tracking: "-0.06em" },
  paper: { ground: "#0b0e17", ink: "#e8ecf8", accent: "#4fe3f2", text: '"JetBrains Mono", monospace' },
  workings: ["wall-honeypot-login", "wall-honeypot-log", "wall-honeypot-shell"],
  picture: { name: "honeypot-log", width: 2400, height: 1688, alt: "The honeypot's dashboard: counts of logins and commands, and a live log of what was tried." },
  card: "honeypot",
  steps: [
    "A bot connects over a real SSH handshake and guesses passwords until a weak one is let in.",
    "Behind the prompt there is no shell: each command is matched against a short list and text is printed back.",
    "Every login attempt and command goes to the log and shows on the dashboard.",
  ],
  sections: [
    { title: "One visit, start to finish", text: ["A wrong password is refused, as a real server would refuse it. A weak one is let in on purpose. From then on the visitor is typing into a decoy that looks each command up in a short list and prints text back."], note: "Redrawn for this page from a test on my own machine.", log: [
      { title: "What the visitor sees", lines: ["$ ssh -p 2222 root@127.0.0.1", "root@127.0.0.1's password:", "Permission denied, please try again.", "root@127.0.0.1's password:", "root@ubuntu:~# whoami", "root", "root@ubuntu:~# cat /etc/shadow", "cat: /etc/shadow: No such file or directory"] },
      { title: "What the log keeps", at: [3, 5, 5, 7], lines: ["login    root / nope      refused", "login    root / 123456    let in", "command  whoami", "command  cat /etc/shadow"] },
    ] },
    { title: "Worth a look", facts: [
      ["It passes for a real server", "The scanner nmap reports it as OpenSSH 9.6 on Ubuntu, and the fake shell's answers match that release."],
      ["It fools a brute-force tool", "Hydra reports the weak passwords as valid logins, so the attacker's own tooling thinks it got in."],
      ["Nothing typed is ever run", "The shell has no way to run a command. It only matches what was typed against its list."],
      ["The dashboard can't be turned on its owner", "Whatever an attacker types is shown as text, never as HTML. A password written as a script tag is only characters on the screen."],
      ["Only my own machine can reach it", "It listens on 127.0.0.1, so nothing on the network or the internet gets to it."],
    ] },
    { title: "Where it stops", text: ["This is a small learning project. A person poking at the shell would see through it quickly: there are no files to read and only a handful of commands answer.", "It has only run on my own machine, so nothing here was caught from a real attacker. The README lists the other limits and what it would take to put it on the internet safely."] },
    { title: "My decisions", text: ["I wanted a small security project I could run and explain. I chose a real SSH handshake over a plain socket, because nothing less gets far enough to see a password, and I set the rule that it stays on my own machine.", "I decided how far the decoy goes and set the dashboard's look. I tested each version by hand in a terminal: guessing passwords, getting cut off, logging in with a weak one and typing into the fake shell while the log filled up."] },
  ],
};
