# 当前原型素材来源

## Homepage motion studies · 2026-09-21

`dist/media/observe.mp4`, `make.mp4`, `live.mp4` and matching JPG posters were generated locally with FFmpeg: 640×400, 24 fps, 5 seconds, H.264/yuv420p, fast-start, no audio. RGB channels use sinusoidal spatial/time functions (`geq`), with three color palettes. No third-party footage or personal photos were used. They are explicitly labelled procedural demonstration clips, not Huang Lingbo's real life recordings. HTML overlays provide OBSERVE / MAKE / LIVE labels. Replace with author-approved footage and captions before using this section as a real personal portfolio.

## v2.7.0 Product case study

`case-content.mjs` and `project-scene.mjs` present actual pages and component crops from this prototype. `project-cover.svg` is an original vector composition using the prototype's own copy; it is not a screenshot of an implemented product. Film clips remain the original procedural samples described above. No Anime.js models, images or implementation code were copied. Earlier mechanical concepts are retained only in Git history.

## v2.8.0 页面截图与书封 · 2026-09-22

- `dist/media/site-home.jpg`（1344×930）：本原型 v2.8.0 首页在 1440×1000 浏览器下截取 x=48、y=34、宽1344、高930，覆盖页头、首屏与部分文章列表。不要把首页作品区再次截入图片，避免递归套图。
- `dist/media/site-reading.jpg`（980×1000）：本原型 `#/article/small` 在 980×1000 下的首屏截图。两图用浏览器生成 JPEG（质量87），不是第三方作品或正式上线证明。
- 书封由 `book-display.mjs/css` 的原创文字排版、色块与 CSS 纸页构成，复用于最新动态、书架和书籍页。仅第一本是可读示例；另外两张是未来位置，不代表已出版或在写的新书。
- 旧 `project-cover.svg` 保留为已有本地素材，当前作品卡改用上述实际截图。程序样片及其标注不变；没有生成或下载参考视频素材。

2026-09-23：site-home.jpg 与 site-reading.jpg 按上述相同尺寸/裁切重新拍摄原型 v2.9.0，反映新增搜索入口与阅读要点。没有增加外部素材。

## v2.10.0 暖色视觉 · 2026-11-11

- `dist/media/editorial-still-life.jpg`：内置 imagegen 生成的静物示意，1024×1280 JPEG，质量84，约284KiB；无真实人物、无品牌标识，不代表黄凌波的书桌或藏书。图注与alt注明AI生成。生成原图保留于 Codex generated_images，本项目使用压缩副本。只做格式与尺寸转换，没有从参考作品复制摄影素材。
- `site-home.jpg` 与 `site-reading.jpg` 重新截取本轮实际原型，尺寸、裁切与 v2.8.0 说明一致，更新作品卡里的旧界面。
- AESTY、ELEVA、FORME、RATIO 只作设计观察，未打包它们的图片/代码；参考链接和取舍见模块01。原程序视频保留真实的“动态样片，非个人实拍”标识，不伪装成生活记录。

内置 imagegen 的完整提示词（可重用，随机生成不保证逐像素相同）：

> Use case: photorealistic-natural. Asset type: editorial hero photograph for a Chinese personal writing and independent-projects website. Create a sophisticated, quiet still-life photograph: one open blank ivory notebook with visibly tactile thick paper, a dark forest green linen-bound book, a small unglazed terracotta cup, and a single olive branch in a slender ceramic vase on a warm wooden writing desk. Natural late-afternoon window light casts long soft leaf shadows across a pale apricot limewash wall. Composition: portrait 4:5, generous empty wall in upper half, objects arranged asymmetrically in lower half, intimate straight-on slightly elevated camera angle, refined magazine photography with subtle film grain, lifelike material texture, muted warm colors, calm unpretentious atmosphere. Keep main objects centrally framed so it works cropped into a tall arched image. No people, no lettering, no logos, no computer, no interface, no watermark. This is a decorative AI-generated still life, not a real person's room.
