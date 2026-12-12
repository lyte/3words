# 3WORDS

Guess the Bible character, place, event or thing from three clue words. Every clue starts with the same letter as the answer.

Made by futuristicvlad.

This is a small website in one container. There is no account, no database and no leaderboard. Each player's correct answers, skips, revealed answers and hint use stay in that player's browser until they press **Reset progress**.

## Install on CasaOS

You need CasaOS open in a browser on your home server.

1. Open your CasaOS home screen.
2. In **Apps**, click the **+** button.
3. Choose **Install a customized app**.
4. At the top right, click **Import**, then **Docker Compose**.
5. Paste the compose file below (it is also saved as `docker-compose.yml` in this project).
6. Check the port. The game is published on host port **7767**, and the container listens on **7777** (`7767:7777`). That stays clear of Phil-ament (7720 and 7730) and SmugglerWars (7747 and 7757). If 7767 is already in use on your server, change only the number on the left in `"7767:7777"`.
7. Click **Submit**, then **Install**.
8. When it finishes, click the **3WORDS** tile.

The first start copies 63 puzzles into the app folder. To change them later:

1. In CasaOS, open **Files**.
2. Go to **AppData**, then **3words**, then **data**.
3. Edit `puzzles.json` in any text editor. Keep the quotes, commas and brackets.
4. Refresh the game. You do not need to restart the container.

If the file has a mistake, the game says which puzzle and which field, instead of going blank.

Menu names can differ a little between CasaOS versions. The path above is the custom install that imports a Docker Compose file.

### Compose file

```yaml
name: 3words
services:
  3words:
    image: ghcr.io/lyte/3words:latest
    container_name: 3words
    restart: unless-stopped
    ports:
      - "7767:7777"
    volumes:
      - /DATA/AppData/3words/data:/usr/share/nginx/html/data
    x-casaos:
      envs: []
      ports:
        - container: "7777"
          host: "7767"
          description:
            en_us: Web port for the game
x-casaos:
  architectures:
    - amd64
    - arm64
  main: 3words
  title:
    en_us: 3WORDS
  tagline:
    en_us: Guess the Bible character, place, event or thing from three words
  port_map: "7767"
```

## Play

**Instructions** explains the rules. **Play** shows one puzzle. The puzzles are shuffled every time you reload the page.

- **Check Your Answer** ignores capitals, spaces and small misspellings. Very short answers have to be exact. A near miss still counts, and the game shows the usual spelling.
- **SKIP** leaves the puzzle and counts it as skipped. It replaces the old Previous and Next arrows.
- **REVEAL ANSWER** is the faded button. It asks "Are you sure you want to see the answer?" Closing the answer window moves on. A revealed puzzle is not correct and not skipped.
- The icons at the top are a reminder of the category. They are not filters. Next to them you see the position, then Correct and Skipped.
- Hint use is remembered quietly and shown on the All done screen and in Settings.
- **Play again** walks through the puzzles once more. The counts stay until you reset them.
- Settings has dark mode (System, Light or Dark) and Group Mode. A tablet starts in Group Mode. A phone or a desktop starts in the normal view.

You can add the site to a phone's home screen. After it has been opened once, it also works with no connection. Installing from outside your house needs HTTPS. On the home network, over plain HTTP, it still works in the browser.

Anyone who can open the game can also open `puzzles.json` and see the answers, because the browser has to read that file.

### Puzzle fields

| Field | Meaning |
| --- | --- |
| `id` | Stable name. Progress is saved by this, so don't rename it unless you mean to reset that puzzle. |
| `category` | `person`, `place`, `event` or `thing` |
| `words` | The three clue words |
| `answer` | The correct answer |
| `accept` | Other spellings that also count. Use `[]` if there are none. |
| `hints` | 0, 1 or 2 hints |

## Run it without CasaOS

```bash
docker compose up -d
```

Then open `http://localhost:7767`.

To keep your own puzzle file in a folder next to the compose file, change the volume line to:

```yaml
- ./my-puzzles:/usr/share/nginx/html/data
```

If that folder has no `puzzles.json`, the container copies the built-in one in on first start.

The public image is `ghcr.io/lyte/3words`. It is built for amd64 (most PCs, a ZimaBoard or ZimaBlade) and arm64 (a Raspberry Pi). GitHub Actions publishes it on every push to `main` and on tags. The code repository stays private.

The first time the image is published, GitHub may leave the package private. The workflow tries to make it public. If that step cannot, open the package on GitHub, then **Package settings**, **Change visibility**, **Public**.

## Develop

You need Node.js 22.

```bash
npm install
npm test
npm run dev
```

`npm test` checks answer matching and the puzzle file. `npm run build` writes the site into `dist/`.

The original puzzle XML and the conversion tools are in `tools/`:

```bash
python3 tools/convert.py tools/puzzles-original.xml public/data/puzzles.json
python3 tools/validate.py tools/puzzles-original.xml public/data/puzzles.json
```

Headings and text use [Inter](https://rsms.me/inter/), bundled in the app so it works offline, under the SIL Open Font License (`public/licenses/Inter-OFL.txt`).
