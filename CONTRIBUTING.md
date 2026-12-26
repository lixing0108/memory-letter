# Contributing · 参与改进

Use fictional examples. A real face, a name in a file path, a scan layer and an image embedded inside HTML can all identify someone. Keep your own project outside the public checkout. If a bug involves a printer, report the paper size, duplex edge and scale.

请用虚构素材反馈问题。不要把真实照片、手写稿、私人草稿或含个人路径的文件放入提交。反馈打印问题时，请注明纸张尺寸、翻转方向和缩放比例。

## Work on the studio

The maintainable sources live in `src/`. The full HTML inside the skill and the Lite download in `docs/` are built from them. Both run from one file. Compressed local dependencies live in `vendor/`. Check the upstream provenance and licenses in [THIRD-PARTY.txt](THIRD-PARTY.txt) as well as the uncompressed SHA-256 list before changing a module or model. The builder verifies that list. Keep the studio usable from a local file with the network off.

```sh
python tools/build.py
python tools/build.py --check
python -m unittest discover -s tests -v
```

The plan tests need Python 3.10+ only. To exercise the browser and print checks, install the optional dependencies and use Chrome, Edge or Playwright Chromium. Make sure the browser tests actually run.

```sh
python -m pip install -r dev-requirements.txt
python -m playwright install chromium
python -m unittest discover -s tests -v
```

Please check narrow screens, both languages, word wrapping, preserving handwritten dots and strokes, blank backs and odd leaf counts. For new art, include a fictional source, a paired page design and its writing rectangle. Avoid adding a network dependency to the desk.

## Package for review

Use `python tools/release.py --out dist/candidate` for a fresh folder with two standalone studios, a skill archive, a source archive and checksums. The release script uses an explicit file list. Review every change to that list and the files themselves. Never publish directly from a folder containing personal letters. Neither build command uploads anything.

修改网页请编辑 `src/` 并重新运行构建与测试。发布前请核对允许打包的文件、静态资源和压缩包内容。打包命令只在本地写入文件。
