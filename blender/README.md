# DOMINION 2030 · Blender field prototype

Run from the repository root with Python 3. The checked-in kit works without Blender.

    python3 blender/preview.py

Open preview.html, select 3D visuals and choose Quick battle → City defense.
Tap Armor and place it near the city, then place Infantry and start the battle.
Watch the rifle and barrel kick back as the units fire. The preview uses the
normal game storage and cloud paths. Use a separate browser profile for
review and avoid signing into a production account.

The strategic atlas adds snow caps at high mountain vertices and stepped
towers to intact capital centers. Jets and patrol ships use the new meshes
where the renderer requests jet and ship models. Classic graphics, special
units and twin-barrel upgrades retain their original artwork.

## Art iteration

    blender -b --factory-startup --python-exit-code 1 -P blender/export.py
    python3 blender/preview.py

Tested on Blender 4.3.2. The Python model definitions are the source.
Export regenerates blender/field.blend and kit.json, overwriting local edits
to those outputs. Save manual experiments separately. In Blender inspect
frames 0–4 for the stride and 0–3 for recoil. The game samples the authored
offsets with its existing movement and firing clocks. Each part stores
a color or team slot, local XYZ vertices, triangle indices and optional
X displacement samples. Keep forward along +X and up along +Z.

The preview builder inserts rendering hooks into a copy of index.html.
After editing game modules run python3 build.py first. If an anchor changes,
review the corresponding hook. The normal build stays independent.
No textures, external libraries or extra requests are needed at runtime.
Generated HTML, .blend files and screenshots are local review artifacts.

## Smoke test

With Playwright and Chromium installed, run from the root:

    node blender/smoke.cjs

Set CHROMIUM to a system executable if needed. An isolated 390 × 844
touch context blocks network access, checks generated terrain and unit
meshes, verifies rendering leaves campaign data intact, round-trips a
save through the codec and plays Quick battle until movement and recoil
are observed. Inspect battle.png. This does not measure physical device
performance or exercise cloud sync.
