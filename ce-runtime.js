/* DOL 作弊扩展 2.0 - 运行时辅助与 Bug 防护库 (scriptFileList) */
(function () {
	"use strict";

	const NPC_CN_FALLBACK = {
		Avery: "艾弗里",
		Bailey: "贝利",
		Briar: "布莱尔",
		Charlie: "查理",
		Darryl: "达里尔",
		Doren: "多伦",
		Eden: "伊甸",
		Gwylan: "格威岚",
		Harper: "哈珀",
		Jordan: "约旦",
		Kylar: "凯拉尔",
		Landry: "兰德里",
		Leighton: "礼顿",
		Mason: "梅森",
		Morgan: "摩根",
		River: "瑞沃",
		Robin: "罗宾",
		Sam: "萨姆",
		Sirris: "西里斯",
		Whitney: "惠特尼",
		Winter: "温特",
		Niki: "尼奇",
		Quinn: "奎恩",
		Remy: "雷米",
		Alex: "艾利克斯",
		Wren: "伦恩",
		Sydney: "悉尼",
		Taylor: "泰勒",
		Casey: "凯西",
		"Ivory Wraith": "象牙怨灵",
		"Black Wolf": "黑狼",
		"Great Hawk": "巨鹰",
		Zephyr: "泽菲尔",
	};

	const CORE_NUMERIC_DEFAULTS = {
		pain: 0,
		arousal: 0,
		tiredness: 0,
		stress: 0,
		trauma: 0,
		control: 1000,
		money: 0,
		milk_amount: 0,
		milk_volume: 30,
		milk_max: 3000,
	};

	function getV() {
		return typeof V !== "undefined" ? V : window.SugarCube && window.SugarCube.State && window.SugarCube.State.variables;
	}

	function sanitizeNum(val, fallback, minVal, maxVal, asInt) {
		const n = Number(val);
		if (!Number.isFinite(n)) return fallback;
		let out = asInt ? Math.floor(n) : n;
		if (typeof minVal === "number") out = Math.max(minVal, out);
		if (typeof maxVal === "number") out = Math.min(maxVal, out);
		return out;
	}

	function passageExists(name) {
		if (!name || typeof name !== "string") return false;
		try {
			if (typeof Story !== "undefined" && typeof Story.has === "function") return Story.has(name);
			if (window.SugarCube && window.SugarCube.Story && typeof window.SugarCube.Story.has === "function") {
				return window.SugarCube.Story.has(name);
			}
		} catch (e) {}
		return true;
	}

	const CE = {
		version: "2.0.1",

		toNum(val, fallback) {
			const n = Number(val);
			return Number.isFinite(n) ? n : fallback;
		},

		/* 每次切换段落与初始化时自动校验并清理异常变量，防止 NaN / undefined 爆红 */
		sanitizeVars() {
			const vars = getV();
			if (!vars) return 0;
			let fixed = 0;

			const setIfBad = (key, def, minV, maxV, asInt) => {
				const cur = vars[key];
				const next = sanitizeNum(cur, def, minV, maxV, asInt);
				if (cur !== next || (typeof cur === "number" && Number.isNaN(cur))) {
					vars[key] = next;
					if (cur !== undefined) fixed++;
				}
			};

			const setToggle = (key, def) => {
				if (vars[key] !== 0 && vars[key] !== 1) {
					if (vars[key] !== undefined) fixed++;
					vars[key] = def;
				}
			};

			setToggle("swich", 0);
			setToggle("HP_AP_display_swich", 0);
			setToggle("black_storeswich", 0);
			setToggle("dance_reward_swich", 0);
			setToggle("brothel_basement_swich", 0);
			setToggle("study_hard", 0);
			setToggle("bigest_wardrobe_swich", 0);
			setToggle("milk_releasedswich", 0);
			setToggle("ce_fishing_easy", 0);
			setToggle("ce_wardrobe_all", 1);
			setToggle("ce_feat_bypass", 1);

			setIfBad("damage", 1, 0, 100000, false);
			setIfBad("painfix", 1, 0, 10, false);
			const expectedPainSet = Math.round((1 - Math.min(1, vars.painfix)) * 100);
			if (!Number.isFinite(Number(vars.painfixset)) || vars.painfixset < 0 || vars.painfixset > 100) {
				vars.painfixset = expectedPainSet;
			} else {
				vars.painfixset = Math.round(Number(vars.painfixset));
			}

			setIfBad("black_store_FIX_MIN", 11, 1, 99999, true);
			setIfBad("black_store_FIX_MAX", 30, vars.black_store_FIX_MIN, 99999, true);
			setIfBad("stall_cost_FIX", 1, 0.1, 100000, false);
			setIfBad("dancetip_FIX", 1, 1, 100000, false);
			setIfBad("brothel_basement_price_FIX", 1, 1, 100000, false);

			setIfBad("milk_releasedFIX", 0, 0, 100000, true);
			setIfBad("milk_releasedFIX_MIN", 0, 0, 100000, true);
			setIfBad("milk_releasedFIX_MAX", 0, vars.milk_releasedFIX_MIN, 100000, true);

			const defaultWardrobe = CE.getDefaultWardrobeSpace();
			if (vars.bigest_wardrobe_fix === undefined || !Number.isFinite(Number(vars.bigest_wardrobe_fix))) {
				vars.bigest_wardrobe_fix = sanitizeNum(vars.wardrobe && vars.wardrobe.space, defaultWardrobe, 20, 10000, true);
			} else {
				const clampedW = sanitizeNum(vars.bigest_wardrobe_fix, defaultWardrobe, 20, 10000, true);
				if (clampedW !== vars.bigest_wardrobe_fix) {
					vars.bigest_wardrobe_fix = clampedW;
					fixed++;
				}
			}

			if (vars.ce_last_spell_msg === undefined) vars.ce_last_spell_msg = "";
			if (vars.ce_diag_msg === undefined) vars.ce_diag_msg = "";
			if (vars.ce_tab === undefined) vars.ce_tab = "quick";

			// 修复核心状态变量意外变为 NaN（防止旧版存档或错误言灵拖垮存档）
			Object.keys(CORE_NUMERIC_DEFAULTS).forEach(k => {
				if (k in vars && (typeof vars[k] !== "number" || !Number.isFinite(vars[k]))) {
					vars[k] = CORE_NUMERIC_DEFAULTS[k];
					fixed++;
				}
			});

			// 清理无效的返回段落记录
			if (vars.ce_wardrobe_return && (!passageExists(vars.ce_wardrobe_return) || vars.ce_wardrobe_return === "随身衣柜")) {
				delete vars.ce_wardrobe_return;
				fixed++;
			}
			if (vars.ce_orgy_return && (!vars.ce_orgy_return.passage || !passageExists(vars.ce_orgy_return.passage))) {
				delete vars.ce_orgy_return;
				fixed++;
			}

			return fixed;
		},

		ensureInit() {
			CE.sanitizeVars();
		},

		/* 一键诊断与深度修复 */
		repairAllVars() {
			const vars = getV();
			const fixed = CE.sanitizeVars();
			if (vars) {
				if (vars.bigest_wardrobe_swich === 1) {
					CE.applyWardrobeSpace(vars.bigest_wardrobe_fix, vars.ce_wardrobe_all !== 0);
				}
				vars.ce_diag_msg = fixed > 0 ? `已扫描并修复 ${fixed} 项异常变量` : "所有扩展与核心变量状态正常，未发现异常";
			}
			return fixed;
		},

		resetExtendConfig() {
			const vars = getV();
			if (!vars) return;
			vars.swich = 0;
			vars.HP_AP_display_swich = 0;
			vars.damage = 1;
			vars.painfix = 1;
			vars.painfixset = 0;
			vars.black_storeswich = 0;
			vars.black_store_FIX_MIN = 11;
			vars.black_store_FIX_MAX = 30;
			vars.stall_cost_FIX = 1;
			vars.dance_reward_swich = 0;
			vars.dancetip_FIX = 1;
			vars.brothel_basement_swich = 0;
			vars.brothel_basement_price_FIX = 1;
			vars.study_hard = 0;
			vars.milk_releasedswich = 0;
			vars.milk_releasedFIX = 0;
			vars.milk_releasedFIX_MIN = 0;
			vars.milk_releasedFIX_MAX = 0;
			vars.ce_fishing_easy = 0;
			vars.ce_feat_bypass = 1;
			CE.resetWardrobeSpace();
			delete vars.ce_wardrobe_return;
			delete vars.ce_orgy_return;
			vars.ce_diag_msg = "已将作弊扩展全部开关恢复默认安全状态";
		},

		getPatchReport() {
			const s = window.__CE_PATCH_SUMMARY || { ok: 0, total: 0, failed: [] };
			return s;
		},

		/* 随身衣柜 / 原地开干 / 快捷传送 安全上下文保护 */
		prepareWardrobeReturn() {
			const vars = getV();
			if (!vars) return;
			const cur = vars.passage;
			if (cur && cur !== "随身衣柜" && cur !== "Start" && cur !== "Start2" && passageExists(cur)) {
				vars.ce_wardrobe_return = cur;
			}
		},

		getSafeWardrobeExit() {
			const vars = getV();
			if (!vars) return "Bedroom";
			const cands = [vars.ce_wardrobe_return, vars.safePassage, "Bedroom"];
			for (let i = 0; i < cands.length; i++) {
				const p = cands[i];
				if (p && p !== "随身衣柜" && p !== "Start" && p !== "Start2" && passageExists(p)) {
					return p;
				}
			}
			return "Bedroom";
		},

		prepareOrgyReturn() {
			const vars = getV();
			if (!vars) return;
			const cur = vars.passage;
			if (
				cur &&
				cur !== "Temple Confess Self Sex" &&
				cur !== "Temple Confess Self Sex Finish" &&
				cur !== "Temple Confess Self End Alone" &&
				cur !== "Start" &&
				cur !== "Start2" &&
				passageExists(cur)
			) {
				vars.ce_orgy_return = {
					passage: cur,
					location: vars.location,
					outside: vars.outside,
				};
			}
		},

		restoreOrgyReturn() {
			const vars = getV();
			if (!vars || !vars.ce_orgy_return) return;
			const ret = vars.ce_orgy_return;
			if (ret.location !== undefined) vars.location = ret.location;
			if (ret.outside !== undefined) vars.outside = ret.outside;
			delete vars.ce_orgy_return;
		},

		safeTeleportCleanup() {
			const vars = getV();
			if (!vars) return;
			if ((vars.bus === "clothingshop" || vars.bus === "baitShop") && vars.tryOn) {
				vars.tryOn.autoReset = true;
			}
		},

		/* 言灵执行器：支持 Twine 宏 (<<...>>) 以及 JS 表达式 ($var 自动映射到 V.var) */
		runSpell(rawCode) {
			const vars = getV();
			const code = (rawCode || "").trim();
			if (!code) {
				if (vars) vars.ce_last_spell_msg = "请输入言灵代码";
				return false;
			}
			try {
				if (code.includes("<<") && code.includes(">>")) {
					const frag = document.createDocumentFragment();
					new Wikifier(frag, code);
					const text = (frag.textContent || "").trim();
					CE.sanitizeVars();
					if (vars) vars.ce_last_spell_msg = text ? "已执行: " + text : "言灵宏已执行";
					return true;
				}
				const jsCode = code.replace(/(?<![\w.])\$([A-Za-z_]\w*)/g, "V.$1");
				const fn = new Function("V", "T", "C", "Time", "Weather", "Skin", "Furniture", "setup", "State", jsCode);
				const res = fn(
					vars,
					typeof T !== "undefined" ? T : {},
					typeof C !== "undefined" ? C : {},
					typeof Time !== "undefined" ? Time : {},
					typeof Weather !== "undefined" ? Weather : {},
					typeof Skin !== "undefined" ? Skin : {},
					typeof Furniture !== "undefined" ? Furniture : {},
					typeof setup !== "undefined" ? setup : {},
					typeof State !== "undefined" ? State : {}
				);
				CE.sanitizeVars();
				if (vars) vars.ce_last_spell_msg = res !== undefined ? "结果: " + String(res) : "JS言灵已执行";
				return true;
			} catch (err) {
				console.error("[CheatExtend] runSpell error:", err);
				if (vars) vars.ce_last_spell_msg = "执行失败: " + (err && err.message ? err.message : String(err));
				return false;
			}
		},

		/* 时间安全跳转（修复 24 点问题） */
		setTime(hour, minute) {
			if (typeof Time === "undefined" || typeof Time.setTime !== "function") return;
			const h = Math.max(0, Math.min(23, Number(hour) || 0));
			const m = Math.max(0, Math.min(59, Number(minute) || 0));
			Time.setTime(h, m);
		},

		/* 成就锁一键解除 */
		unlockFeats() {
			const vars = getV();
			if (!vars) return;
			if (!vars.feats) vars.feats = {};
			vars.feats.locked = false;
			vars.feats.soft = false;
			vars.feats.pregnancyLocked = false;
			vars.debug = 0;
		},

		/* 状态全恢复 */
		fullRestore() {
			const vars = getV();
			if (!vars) return;
			vars.pain = 0;
			vars.arousal = 0;
			vars.tiredness = 0;
			vars.stress = 0;
			vars.trauma = 0;
			vars.control = vars.controlmax || 1000;
			vars.drunk = 0;
			vars.drugged = 0;
			vars.hallucinogen = 0;
			if (typeof Weather !== "undefined" && Weather.BodyTemperature && typeof Weather.BodyTemperature.set === "function") {
				try {
					Weather.BodyTemperature.set(37);
				} catch (e) {}
			}
		},

		/* 衣服烘干与加固 */
		dryClothes() {
			const vars = getV();
			if (!vars) return;
			vars.upperwet = 0;
			vars.lowerwet = 0;
			vars.underlowerwet = 0;
			vars.underupperwet = 0;
		},

		reinforceClothes(amount) {
			const vars = getV();
			if (!vars || !vars.worn) return;
			const add = amount || 1000;
			["over_upper", "over_lower", "upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "legs", "feet"].forEach(slot => {
				if (vars.worn[slot] && typeof vars.worn[slot].integrity === "number" && vars.worn[slot].name !== "naked") {
					vars.worn[slot].integrity += add;
				}
			});
		},

		/* 恢复全童真 */
		restoreAllVirginity() {
			const vars = getV();
			if (!vars || !vars.player || !vars.player.virginity) return;
			const v = vars.player.virginity;
			v.vaginal = true;
			v.penile = true;
			v.anal = true;
			v.oral = true;
			v.handholding = true;
			v.kiss = true;
		},

		/* 衣柜容量设置（兼容 0.5.12 多地点衣柜 V.wardrobes，限幅防 1000+ 循环崩溃） */
		getDefaultWardrobeSpace() {
			try {
				if (typeof Furniture !== "undefined" && typeof Furniture.get === "function") {
					const fw = Furniture.get("wardrobe");
					if (fw && Array.isArray(fw.type)) {
						if (fw.type.includes("organiser") || fw.type.includes("organised")) return 40;
						if (fw.type.includes("spacious")) return 30;
					}
				}
			} catch (e) {}
			return 20;
		},

		applyWardrobeSpace(space, allLocations) {
			const vars = getV();
			if (!vars) return;
			const val = sanitizeNum(space, 40, 20, 10000, true);
			if (vars.wardrobe && typeof vars.wardrobe === "object") {
				vars.wardrobe.space = val;
			}
			if (allLocations && vars.wardrobes && typeof vars.wardrobes === "object") {
				Object.keys(vars.wardrobes).forEach(k => {
					const w = vars.wardrobes[k];
					if (w && typeof w === "object" && typeof w.space === "number") {
						w.space = val;
					}
				});
			}
		},

		resetWardrobeSpace() {
			const vars = getV();
			if (!vars) return;
			const def = CE.getDefaultWardrobeSpace();
			vars.bigest_wardrobe_swich = 0;
			vars.bigest_wardrobe_fix = def;
			if (vars.wardrobe && typeof vars.wardrobe === "object") {
				vars.wardrobe.space = def;
			}
			if (vars.wardrobes && vars.wardrobes.wardrobe) {
				vars.wardrobes.wardrobe.space = def;
			}
		},

		/* 肤色晒黑/变白（适配 0.5.12 Skin 系统） */
		adjustTan(delta) {
			const vars = getV();
			try {
				if (typeof Skin !== "undefined" && Skin.tanningLayers && typeof Skin.tanningLayers.set === "function") {
					const cur = typeof Skin.totalTan === "number" ? Skin.totalTan : 0;
					const next = Math.max(0, Math.min(100, cur + delta));
					Skin.tanningLayers.set(next);
					if (typeof Skin.recache === "function") Skin.recache();
					return;
				}
			} catch (e) {
				console.warn("[CheatExtend] Skin.tanningLayers fallback:", e);
			}
			if (vars && vars.player && vars.player.skin && Array.isArray(vars.player.skin.layers)) {
				vars.player.skin.layers.forEach(l => {
					if (typeof l.value === "number") {
						l.value = Math.max(0, Math.min(100, l.value + delta));
					}
				});
				if (typeof Skin !== "undefined" && typeof Skin.recache === "function") Skin.recache();
			}
		},

		/* 天气与体温（0.5.12 Weather 系统） */
		setWeather(type) {
			try {
				if (typeof Weather !== "undefined" && typeof Weather.set === "function") {
					Weather.set(type, true, 6 * 60);
				}
			} catch (e) {
				console.error("[CheatExtend] setWeather error:", e);
			}
		},

		clearFog() {
			try {
				if (typeof Weather !== "undefined" && Weather.FogGeneration && typeof Weather.FogGeneration.setFog === "function") {
					Weather.FogGeneration.setFog(0);
				}
			} catch (e) {}
		},

		/* 耳史莱姆完全控制（0.5.12 $earSlime 系统） */
		earSlimeZeroCorruption() {
			const vars = getV();
			if (!vars) return;
			if (vars.earSlime) {
				vars.earSlime.corruption = 0;
				vars.earSlime.startedThreats = false;
			}
			vars.corruption_slime = 0;
		},

		earSlimeClearConstraints() {
			const vars = getV();
			if (!vars || !vars.earSlime) return;
			vars.earSlime.event = "";
			vars.earSlime.eventTimer = 0;
			vars.earSlime.forcedCommando = 0;
			vars.earSlime.forcedDressing = { type: "none", days: 0 };
			vars.earSlime.noSleep = 0;
			vars.earSlime.defyCooldown = 0;
		},

		earSlimeResetAll() {
			const vars = getV();
			if (!vars) return;
			CE.earSlimeZeroCorruption();
			CE.earSlimeClearConstraints();
			if (vars.earSlime) {
				vars.earSlime.growth = 0;
				vars.earSlime.focus = "none";
			}
		},

		/* 钓鱼系统扩展（0.5.12 Fishing） */
		addAllBait(amount) {
			const vars = getV();
			if (!vars || typeof setup === "undefined" || !setup.foodstuff) return 0;
			const add = amount || 50;
			if (!vars.foodstuff) vars.foodstuff = {};
			let count = 0;
			Object.keys(setup.foodstuff).forEach(key => {
				if (setup.foodstuff[key] && setup.foodstuff[key].is_fishing_bait === true) {
					if (!vars.foodstuff[key]) vars.foodstuff[key] = { amount: 0 };
					vars.foodstuff[key].amount = (vars.foodstuff[key].amount || 0) + add;
					count++;
				}
			});
			return count;
		},

		discoverAllFishing() {
			try {
				if (typeof window.debugDiscoverAllFishing === "function") {
					window.debugDiscoverAllFishing();
				}
			} catch (e) {
				console.error("[CheatExtend] discoverAllFishing error:", e);
			}
		},

		/* 农场与食材系统扩展（0.5.12 Foodstuff & Plots） */
		instaGrowAllPlots() {
			const vars = getV();
			if (!vars || !vars.plots) return 0;
			let count = 0;
			Object.keys(vars.plots).forEach(loc => {
				if (Array.isArray(vars.plots[loc])) {
					vars.plots[loc].forEach(plot => {
						if (plot && plot.stage > 0 && plot.stage < 5) {
							plot.stage = 5;
							count++;
						}
					});
				}
			});
			return count;
		},

		addAllFoodstuff(amount) {
			const vars = getV();
			if (!vars || typeof setup === "undefined" || !setup.foodstuff) return 0;
			const add = amount || 50;
			if (!vars.foodstuff) vars.foodstuff = {};
			let count = 0;
			Object.keys(setup.foodstuff).forEach(key => {
				if (!vars.foodstuff[key]) vars.foodstuff[key] = { amount: 0 };
				vars.foodstuff[key].amount = (vars.foodstuff[key].amount || 0) + add;
				count++;
			});
			return count;
		},

		/* 技能一键拉满 */
		maxSchoolSkills() {
			const vars = getV();
			if (!vars) return;
			vars.science = 1000;
			vars.maths = 1000;
			vars.english = 1000;
			vars.history = 1000;
			vars.sciencetrait = 4;
			vars.mathstrait = 4;
			vars.englishtrait = 4;
			vars.historytrait = 4;
			vars.science_exam = 120;
			vars.maths_exam = 120;
			vars.english_exam = 120;
			vars.history_exam = 120;
		},

		maxLifeSkills() {
			const vars = getV();
			if (!vars) return;
			vars.physique = vars.physiquemax || 16000;
			vars.willpower = vars.willpowermax || 1000;
			vars.athletics = 1000;
			vars.swimmingskill = 1000;
			vars.danceskill = 1000;
			vars.tending = 1000;
			vars.housekeeping = 1000;
			vars.seductionskill = 1000;
			vars.skulduggery = 1000;
			vars.handskill = 1000;
			vars.oralskill = 1000;
			vars.vaginalskill = 1000;
			vars.penileskill = 1000;
			vars.analskill = 1000;
			vars.chestskill = 1000;
			vars.bottomskill = 1000;
			vars.thighskill = 1000;
			vars.feetskill = 1000;
			if (typeof vars.fishingskill === "number") vars.fishingskill = 1000;
		},

		/* 贝利房租管理 */
		clearBaileyRent() {
			const vars = getV();
			if (!vars) return;
			vars.rentmoney = 0;
			vars.baileydefeatedchain = vars.baileydefeatedchain || 0;
		},

		delayBaileyRent(days) {
			const vars = getV();
			if (!vars) return;
			vars.renttime = (vars.renttime || 0) + (days || 7);
		},

		/* 任意命名 NPC 中文名称与安全操作 */
		npcLabel(name) {
			if (typeof setup !== "undefined" && typeof setup.NPC_CN_NAME === "function") {
				try {
					return setup.NPC_CN_NAME(name);
				} catch (e) {}
			}
			return NPC_CN_FALLBACK[name] || name;
		},

		getNpcSelectMap() {
			const vars = getV();
			const map = {};
			const list = vars && Array.isArray(vars.NPCNameList) ? vars.NPCNameList : Object.keys(NPC_CN_FALLBACK);
			list.forEach(name => {
				map[CE.npcLabel(name) + " (" + name + ")"] = name;
			});
			return map;
		},

		adjustNpc(name, prop, delta, minVal, maxVal) {
			if (typeof C === "undefined" || !C.npc || !C.npc[name]) return;
			const npc = C.npc[name];
			const cur = typeof npc[prop] === "number" ? npc[prop] : 0;
			let next = cur + delta;
			if (typeof minVal === "number") next = Math.max(minVal, next);
			if (typeof maxVal === "number") next = Math.min(maxVal, next);
			npc[prop] = next;
		},
	};

	window.CE = CE;

	/* Bug 防护 1：提高 SugarCube 循环上限，避免衣柜扩容超过 1000 件后爆红报错 */
	function ensureSafeLoopLimit() {
		try {
			const cfg = typeof Config !== "undefined" ? Config : window.SugarCube && window.SugarCube.Config;
			if (cfg && cfg.macros && typeof cfg.macros.maxLoopIterations === "number" && cfg.macros.maxLoopIterations < 25000) {
				cfg.macros.maxLoopIterations = 25000;
			}
		} catch (e) {
			console.warn("[CheatExtend] maxLoopIterations guard skipped:", e);
		}
	}

	/* Bug 防护 2：Hook <<earnFeat>> 宏，避免开启 Debug 模式后悄悄吃掉玩家成就 */
	function installFeatBypassHook() {
		try {
			const MacroRef = typeof Macro !== "undefined" ? Macro : window.SugarCube && window.SugarCube.Macro;
			if (!MacroRef || typeof MacroRef.get !== "function") return;
			const macro = MacroRef.get("earnFeat");
			if (!macro || macro._ceHooked || typeof macro.handler !== "function") return;

			const origHandler = macro.handler;
			macro.handler = function () {
				const vars = getV();
				if (!vars || vars.ce_feat_bypass === 0) {
					return origHandler.apply(this, arguments);
				}
				const backup = {
					locked: vars.feats ? vars.feats.locked : undefined,
					cheatsEnabled: vars.cheatsEnabled,
					debug: vars.debug,
					statFreeze: vars.statFreeze,
				};
				if (vars.feats) vars.feats.locked = false;
				vars.cheatsEnabled = false;
				vars.debug = 0;
				vars.statFreeze = false;
				try {
					return origHandler.apply(this, arguments);
				} finally {
					if (vars.feats && backup.locked !== undefined) vars.feats.locked = backup.locked;
					vars.cheatsEnabled = backup.cheatsEnabled;
					vars.debug = backup.debug;
					vars.statFreeze = backup.statFreeze;
				}
			};
			macro._ceHooked = true;
		} catch (e) {
			console.warn("[CheatExtend] earnFeat hook error:", e);
		}
	}

	/* Bug 防护 3：安全 Hook 钓鱼小游戏 */
	function installFishingHook() {
		try {
			if (typeof window.fishingMinigameResolveTurn === "function" && !window.fishingMinigameResolveTurn._ceHooked) {
				const orig = window.fishingMinigameResolveTurn;
				const wrapped = function (playerAction) {
					const vars = getV();
					try {
						if (vars && vars.ce_fishing_easy === 1 && vars.fishingMinigame) {
							vars.athleticsSuccess = 1;
							vars.fishingMinigame.armFatigue = 0;
							vars.fishingMinigame.lineTension = 0;
							vars.fishingMinigame.fishEscapeTimer = Math.max(vars.fishingMinigame.fishEscapeTimer || 10, 10);
							if (playerAction === "reel") {
								vars.fishingMinigame.fishDistance = 0;
								vars.fishingMinigame.fishAction = "idle";
							}
						}
						const ret = orig.apply(this, arguments);
						if (vars && vars.ce_fishing_easy === 1 && vars.fishingMinigame) {
							vars.fishingMinigame.armFatigue = 0;
							vars.fishingMinigame.lineTension = 0;
							if (playerAction === "reel") {
								vars.fishingMinigame.fishDistance = 0;
							}
						}
						return ret;
					} catch (innerErr) {
						console.error("[CheatExtend] fishingMinigame hook fallback:", innerErr);
						return orig.apply(this, arguments);
					}
				};
				wrapped._ceHooked = true;
				window.fishingMinigameResolveTurn = wrapped;
			}
		} catch (e) {
			console.warn("[CheatExtend] installFishingHook error:", e);
		}
	}

	function runLifecycleGuards() {
		ensureSafeLoopLimit();
		installFeatBypassHook();
		installFishingHook();
		CE.sanitizeVars();
		const vars = getV();
		if (vars && vars.bigest_wardrobe_swich === 1 && vars.bigest_wardrobe_fix > 0) {
			CE.applyWardrobeSpace(vars.bigest_wardrobe_fix, vars.ce_wardrobe_all !== 0);
		}
	}

	if (typeof jQuery !== "undefined") {
		jQuery(document).on(":storyready", runLifecycleGuards);
		jQuery(document).on(":passagestart", runLifecycleGuards);
	}
})();
