// 99-zw-hush.js — 收斂氣息：收起角色身上的常駐特效（腳下蓮台、飄花靈光、拖尾、裝備光環、增益法陣、打坐靈陣）。
// 打到敵人的招式特效照舊。角色面板裡開關（99-zu-menu），設定存在 'hush'。
(() => {
'use strict';
const XX = window.XX; if (!XX) return;
let v = null; try { v = XX.save.get('hush', null); } catch (e) { /* storage off */ }
XX.hush = { on: !!(v && v.on), set(on) { this.on = !!on; try { XX.save.set('hush', { on: this.on }); } catch (e) { /* storage off */ } XX.emit('hush', this.on); } };
})();
