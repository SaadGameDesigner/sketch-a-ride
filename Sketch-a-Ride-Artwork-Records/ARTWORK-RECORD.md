# Sketch a Ride • Environment artwork record

**Private release documentation** · 29 December 2026 · Five campaign backgrounds

## Finding

The source files and the stated basis for commercial use are documented for all five environments. The Windows RC2 audit reports that its backgrounds match the originals. This review independently verified the saved Phase 3B assets. Run the included read-only comparison on the exact Windows release ZIP to tie this record to its bytes.

## Developer confirmation

On 29 December 2026, the developer identified the account used to generate all five images as “My personal ChatGPT account” and described the inputs as “Text only or my own drawings.” These statements come from the developer. Each corresponding ChatGPT Library record marks the image as model-generated. The file metadata alone cannot establish account type or input permissions.

## Evidence

| Environment | Original PNG | Production source WebP | SHA-256 prefix |
|---|---|---|---|
| Alpine Mountains | Quiet Alpine Valley Watercolor.png | 01-alpine.webp | 915b4e557ef8 |
| European Rooftops | Hazy French Rooftops by the River.png | 02-rooftops.webp | 0adf18b36ec0 |
| Pine Forest | Tranquil misty pine creek.png | 03-pine-forest.webp | 494272c01130 |
| Desert Canyons | Golden Hour Colorado River Canyon.png | 04-canyons.webp | 8e67096bacde |
| Moonlit Mountains | Moonlit mountains over a still lake.png | 05-moonlit.webp | 3ed6d55d0aa0 |

The originals folder preserves the five PNGs as saved. The environments folder contains the WebPs from Sketch-a-Ride-3B-Revision.zip. The private manifest records the full hashes, storage timestamps, sizes, original file IDs and source archive digest.

- Each saved PNG exactly matched the generated file in the project workspace.
- Converting each original in memory with ImageMagick 7.1.1-43 Q16 at WebP quality 91 and method 6 reproduced the corresponding archived WebP byte for byte. All five also matched the environment folder kept with that package.
- A visual review of the five landscapes found no obvious brand marks or recognizable characters. This was a visual check only. No exhaustive third-party rights search was performed.

## Commercial use and scope

OpenAI's guidance permits commercial use of ChatGPT output subject to applicable terms and policies. For personal accounts, OpenAI's terms assign its rights, if any, in the output to the user to the extent allowed by law. Users must hold the necessary permissions for what they provide, and outputs can resemble other outputs. Combined with the developer's confirmation, this supports retaining these backgrounds in a commercial game.

CrazyGames requires the developer to have authority to grant publishing rights, to meet its originality conditions and to address third-party rights. This document covers only the listed backgrounds. The publisher remains responsible for the whole game and any marketing materials. It provides a record of origin and commercial-use terms without certifying exclusive copyright, guaranteeing clearance or recording platform approval.

## Primary sources

1. [OpenAI Help Center, What is ChatGPT?](https://help.openai.com/en/articles/6783457-what-is-chatgpt) — see the commercial-use question.
2. [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/) — effective January 1, 2026. See Content, including ownership, input permissions and similarity.
3. [CrazyGames Developer Portal Terms](https://files.crazygames.com/documents/developer_terms_20250818.pdf) — August 18, 2025 edition linked by the [official FAQ](https://docs.crazygames.com/faq/). See sections 3.1–3.2, 4.3–4.4, 5.3 and 7.1, especially 7.1(f)–(h). Check the version presented in the portal on submission.
4. [Vite license](https://github.com/vitejs/vite/blob/main/packages/vite/LICENSE.md) — separate packaging consideration. Use the actual installed version's notices for any distributed code that requires them.
