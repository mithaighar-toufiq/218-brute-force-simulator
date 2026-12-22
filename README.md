# 218 Brute-Force Simulator

Project 218 - Cybersecurity (Boss 280 plan, cybersecurity item 18)

Built by MITHAIGHAR TOUFIQ

## What it does

- Educational simulation, clearly labelled on the page: it explains how fast brute-force guessing would be against a sample password. It is not an attack tool and never tries a password against any account, website or file.
- The typed password is analysed locally only. It is never stored (no localStorage at all in this project) and never sent anywhere.
- Real maths, shown on the page: character classes (lowercase 26, uppercase 26, digits 10, symbols and space 33) sum to a charset size; entropy in bits = length x log2(charset); keyspace = charset ^ length (exact integer via BigInt, scientific notation when huge).
- Average crack time = (keyspace / 2) / guessing rate, for three stated rates: online throttled at 100 guesses per hour, offline fast hash at 10 billion guesses per second, and a GPU rig at 100 billion guesses per second.
- Animated simulated attempt counter (start, pause, reset) with a log-scale progress bar against the keyspace. It only counts; it does not guess anything.
- Strength verdict, common-password warning, and improvement tips matched to what the password is missing.

Known-answer checks used in testing: `abc` gives charset 26, entropy 14.10 bits and keyspace 17,576; `Password1!` gives charset 95, entropy 65.70 bits and keyspace 95^10; a 4-digit PIN (`1234`) has keyspace 10,000 and falls in under a second at the offline rate but takes about 50 hours on average against the throttled online rate.

## Safety and scope

- For your own system and learning only. Never test other people's systems without written permission.
- Simulation for learning password strength, not an attack tool. Test made-up passwords here, not real ones you use elsewhere.
- The maths assumes a random password from its charset; human-chosen passwords are more predictable, so real crack times are usually shorter. Slow password hashing (bcrypt, scrypt, Argon2) also cuts offline rates drastically.

## How to run

Open `index.html` in a browser. It works offline from `file://` with no external assets.

## Files

- `index.html` - page structure
- `style.css` - styling
- `script.js` - entropy and keyspace maths, crack-time estimates, simulated counter, verdict and tips
