# 肌膚的光：半寫實柔光

主角、其他玩家、二十五位精緻人物的臉、頸、手、頭髮、眼睛共用。玩家選定的畫法，永遠開著，沒有選單。
`XX.skinLook('old')` 換回以前的卡通著色，只供拍對照圖；`XX.skinLook('new')` 換回來。

| 檔 | 內容 |
|-|-|
| `src/lianyue/core/skinlight.js` | **全遊戲共用的一段 GLSL `skinLit()`** 與算三份光的 `skinLight()`。`build.mjs` 也放一份到 `XX.SKIN = { glsl, light }` |
| `src/lianyue/core/skinlook.js` | 漣月引擎的接頭：臉上的凹處與油亮處 `lkMap`、頭髮 `lkHairC`、眼睛 `lkEyeL` |
| `src/lianyue/core/fringe.js` | 額頭的髮影：每款髮型烘一張 96×72 的小圖（`bakeFringe`），著色器查三次（`lkFringe`） |
| `src/xx/51-hero-body.js` `skinFeed()` | 每幀把日光、天光交給 `XX.SKIN.light()` |
| `src/xx/36-post.js` | 畫面 alpha 是 .97 的像素（肌膚）螢幕空間遮蔽減半並帶暖色、不收接觸影：半解析度的灰影在臉上會變成髒斑 |

## 光怎麼來

`XX.SKIN.light(sun, amb, night, k)`：`sun` 受光面、`amb` 天光，都是顯示值；回傳線性的 `{ key, sky, gnd }`，對應三個 uniform：

| uniform | 意思 |
|-|-|
| `uLkKey` | 日光直射的那一份（受光面減去天光） |
| `uLkSky` | 朝上的面收到的天光 |
| `uLkGnd` | 朝下的面收到的地面反光（下巴、鼻底） |

亮度夾在 `cfg.lit` 之間、背光是受光的 `cfg.shade` 倍（日、夜），所以正午不死白、夜裡與逆光不發黑；色調只跟現場 `cfg.tint` 那麼多，所以火光下不變泥、月光下不變綠。
入夜整體收 `cfg.dim`。夕陽與燈火（受光面偏暖）時，`cfg.glow` 讓臉多跟一些色調（背光面也跟一點），和衣服在同一盞光裡。
深膚色（底色的線性綠分量低於 .55）先收一點飽和，因為畫面最後的調色會把低亮度的膚色推成磚紅。`warm`、`bounce` 是天光與地面反光帶的一點血色。要調亮度與色調只動 `cfg`，不動著色器。

## 著色

- `skinLit(base, N, V, L, d, sh, ao, sheen, fill)`：交界很寬，紅光走得最遠（暖邊由此而來）；凹處帶血色而不是灰黑；很淡的油亮與邊緣天光。
- 臉的 `d`：六成取自臉型規格的受光門檻圖（`faceT`），四成取自真正的法線。鼻、頰的低面數稜線因此看不見。
- `lkMap`：眼窩內側、眉骨下、鼻底、鼻翼溝、唇下、嘴角、髮根、下顎底的凹處；鼻尖、鼻梁、下唇、顴上的亮面。座標跟著每張臉的規格走，男女老幼共用。
- 額頭的髮影不靠陰影貼圖：近處那一層的一格與偏移，和頭髮離額頭的間隙差不多大，照不出瀏海。改由 `core/fringe.js` 在建好與換髮時，把臉與髮型的三角形畫進一張以頭的豎軸攤開的小圖（有沒有髮、離皮膚多遠），著色器沿著光往外推那段間隙再查；離得越遠越糊，到眉為止，隨 `lkSun` 淡掉。各級畫質都有。圖用靜止座標，髮絲飄動時影子不跟著動；只看 `hair:` 的部位，兜帽、冠不算。
- 臉在別人或屋簷的影子裡：沿著光往外半公尺再查一次陰影（`lkScene`），改由前上方的天光塑形。
- 描邊：膚線 .35 倍並往皮膚的顏色靠，髮線 .55 倍（`G.uLkLine`）。膚線也寫 alpha .97，否則後製的遮蔽與接觸影會把下巴的線壓成一串黑點。髮上畫好的高光化開。

低畫質（`DETAIL.tap` 為 1）定義 `LK_LITE`：頭髮與身體不多查陰影。沒有多一次繪製，也沒有多一支程式。

## 接到別的著色器

NPC 已接上：包裝與各支著色器的清單在 `npc-face.md`「膚光」一節（`XX.npcFace.GLSL`／`GLSL_LITE`）。新的人物著色器請用那一層，不要直接叫 `skinLit`：插入 `XX.npcFace.GLSL`、膚色那一支叫 `nfSkin`，uniform 由 `setCommon` 自動餵。下面是底層的接法。

1. 片元程式插入 `XX.SKIN.glsl`（只有三個 uniform 與一個函式）。
2. 每幀 `const q = XX.SKIN.light(sunV, L.amb, L.night, .97)`，`sunV[i] = L.amb[i]*.42 + L.sun[i]*.8`，再 `gl.uniform3fv` 三次。
3. 膚色那一支改成 `col = sqrt(skinLit(alb*alb, N, V, uL, dot(N,uL), sh, ao, 0., 1.))`（那兩支著色器的 `alb`、`col` 是開根號的空間）。眼白、虹膜照舊。
4. 那幾個像素輸出 alpha `.97`（不透明繪製時），後製就不會在臉上加灰影。

改了這裡的著色器文字，`tools/test-cast.mjs` 的漣月雜湊會變（它連著色器一起算）：確認幾何沒動後用 `--save` 重寫基準。
